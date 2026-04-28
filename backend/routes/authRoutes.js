const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const sendEmail = require("../utils/sendEmail");
const { validateEmail } = require("../utils/emailValidation");
const {
  ensureSingleAdminAccount,
  getConfiguredAdminCredentials,
  isConfiguredAdminEmail,
} = require("../utils/adminAccount");
const { authenticateToken, authorizeRoles, JWT_SECRET } = require("../middleware/auth");

const router = express.Router();
const pendingRegistrations = new Map();
const OTP_TTL_MS = 10 * 60 * 1000;

const buildOtp = () => String(Math.floor(100000 + Math.random() * 900000));
const resolveRegistrationRole = (role) =>
  String(role || "").trim().toLowerCase() === "faculty" ? "faculty" : "student";
const resolveLoginRole = (role) => {
  const normalizedRole = String(role || "").trim().toLowerCase();
  return ["student", "faculty", "admin"].includes(normalizedRole) ? normalizedRole : "";
};
const resolveApprovalStatus = (user) => (user.role === "faculty" ? user.approvalStatus || "approved" : "approved");
const buildFacultyApprovalMessage = (status) =>
  status === "rejected"
    ? "Faculty signup was rejected by the admin. Contact the administrator for access."
    : "Faculty signup request submitted. Wait for admin approval before logging in.";

const buildLoginResponse = (user) => {
  const approvalStatus = resolveApprovalStatus(user);
  const token = jwt.sign(
    {
      id: user._id,
      role: user.role,
      email: user.email,
      name: user.name,
      approvalStatus,
    },
    JWT_SECRET,
    { expiresIn: "1d" }
  );

  return {
    message: "Login successful",
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      approvalStatus,
    },
  };
};

const validateRegistrationPayload = ({ name, firstName, lastName, email, password }) => {
  const emailCheck = validateEmail(email);
  const resolvedName =
    String(name || "").trim() ||
    `${String(firstName || "").trim()} ${String(lastName || "").trim()}`.trim();

  if (!resolvedName || !String(email || "").trim() || !password) {
    return { error: "Name, email, and password are required" };
  }

  if (emailCheck.error) {
    return { error: emailCheck.error };
  }

  return {
    normalizedEmail: emailCheck.normalizedEmail,
    resolvedName,
  };
};

router.post("/request-register-otp", async (req, res) => {
  try {
    const {
      name,
      firstName,
      lastName,
      email,
      password,
      role,
      college,
      branch,
      year,
      age,
    } = req.body;

    const payloadCheck = validateRegistrationPayload({
      name,
      firstName,
      lastName,
      email,
      password,
    });

    if (payloadCheck.error) {
      return res.status(400).json({ message: payloadCheck.error });
    }

    const { normalizedEmail, resolvedName } = payloadCheck;
    if (String(role || "").trim().toLowerCase() === "admin") {
      return res.status(403).json({
        message: "Admin signup is disabled. Only the configured admin account can use admin access.",
      });
    }

    if (isConfiguredAdminEmail(normalizedEmail)) {
      return res.status(403).json({
        message: "This email is reserved for the single admin account and cannot be registered.",
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const otp = buildOtp();
    const expiresAt = Date.now() + OTP_TTL_MS;

    pendingRegistrations.set(normalizedEmail, {
      name: resolvedName,
      email: normalizedEmail,
      password,
      role: resolveRegistrationRole(role),
      college,
      branch,
      year,
      age,
      otp,
      expiresAt,
    });

    await sendEmail(
      normalizedEmail,
      "Online Exam Portal verification code",
      `Your verification code is ${otp}. It will expire in 10 minutes.`
    );

    res.json({
      message: "Verification code sent to your email",
      email: normalizedEmail,
    });
  } catch (err) {
    const errorMessage = String(err.message || "");
    const isConfigError =
      errorMessage.includes("Email service is not configured") ||
      errorMessage.includes("Missing credentials") ||
      errorMessage.includes("Invalid login");

    res.status(500).json({
      message: isConfigError
        ? errorMessage
        : "Failed to send verification code. Check your email configuration and internet access.",
      error: err.message,
    });
  }
});

router.post("/verify-register-otp", async (req, res) => {
  try {
    const emailCheck = validateEmail(req.body.email);
    const otp = String(req.body.otp || "").trim();

    if (emailCheck.error) {
      return res.status(400).json({ message: emailCheck.error });
    }

    if (!otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const normalizedEmail = emailCheck.normalizedEmail;

    const pending = pendingRegistrations.get(normalizedEmail);
    if (!pending) {
      return res.status(400).json({ message: "No pending verification found for this email" });
    }

    if (pending.role === "admin" || isConfiguredAdminEmail(normalizedEmail)) {
      pendingRegistrations.delete(normalizedEmail);
      return res.status(403).json({
        message: "Admin signup is disabled. Only the configured admin account can use admin access.",
      });
    }

    if (pending.expiresAt < Date.now()) {
      pendingRegistrations.delete(normalizedEmail);
      return res.status(400).json({ message: "OTP expired. Please request a new code." });
    }

    if (pending.otp !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      pendingRegistrations.delete(normalizedEmail);
      return res.status(400).json({ message: "User already exists" });
    }

    const user = new User({
      name: pending.name,
      email: pending.email,
      password: pending.password,
      role: pending.role,
      approvalStatus: pending.role === "faculty" ? "pending" : "approved",
      college: pending.college,
      branch: pending.branch,
      year: pending.year,
      age: pending.age,
    });

    await user.save();
    pendingRegistrations.delete(normalizedEmail);

    res.status(201).json({
      message: pending.role === "faculty" ? buildFacultyApprovalMessage("pending") : "User registered successfully",
    });
  } catch (err) {
    res.status(500).json({
      message: "Registration failed",
      error: err.message,
    });
  }
});

router.post("/register", async (req, res) => {
  res.status(410).json({
    message: "Use OTP verification before registration",
  });
});

router.post("/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;
    const emailCheck = validateEmail(email);
    const requestedRole = resolveLoginRole(role);

    if (!String(email || "").trim() || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    if (emailCheck.error) {
      return res.status(400).json({ message: emailCheck.error });
    }

    const normalizedEmail = emailCheck.normalizedEmail;
    const configuredAdmin = getConfiguredAdminCredentials();

    if (isConfiguredAdminEmail(normalizedEmail)) {
      if (!configuredAdmin) {
        return res.status(500).json({
          message: "Admin login is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env.",
        });
      }

      if (requestedRole && requestedRole !== "admin") {
        return res.status(400).json({
          message: "This email is reserved for the admin account. Choose the admin role to sign in.",
        });
      }

      if (password !== configuredAdmin.password) {
        return res.status(400).json({ message: "Invalid admin credentials" });
      }

      const adminUser = await ensureSingleAdminAccount();
      return res.json(buildLoginResponse(adminUser));
    }

    if (requestedRole === "admin") {
      return res.status(403).json({
        message: "Admin login is allowed only for the configured admin account.",
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(400).json({ message: "Invalid email" });
    }

    if (user.role === "admin") {
      return res.status(403).json({
        message: "Admin login is allowed only for the configured admin account.",
      });
    }

    let isMatch = false;

    try {
      isMatch = await user.comparePassword(password);
    } catch {
      isMatch = false;
    }

    if (!isMatch && user.password === password) {
      isMatch = true;
      user.password = password;
      user.markModified("password");
      await user.save();
    }

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid password" });
    }

    if (requestedRole && user.role !== requestedRole) {
      return res.status(400).json({ message: `This account is registered as ${user.role}` });
    }

    const approvalStatus = resolveApprovalStatus(user);
    if (user.role === "faculty" && approvalStatus !== "approved") {
      return res.status(403).json({
        message:
          approvalStatus === "pending"
            ? "Faculty account is pending admin approval"
            : "Faculty account access was rejected by the admin",
      });
    }

    res.json(buildLoginResponse(user));
  } catch (err) {
    res.status(500).json({
      message: "Login failed",
      error: err.message,
    });
  }
});

router.get("/me", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user });
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch profile",
      error: err.message,
    });
  }
});

router.get("/users", authenticateToken, authorizeRoles("admin"), async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch users",
    });
  }
});

router.get("/students", authenticateToken, authorizeRoles("admin", "faculty"), async (req, res) => {
  try {
    const students = await User.find({
      role: "student",
      isActive: true,
    })
      .select("-password")
      .sort({ createdAt: -1 });

    res.json(students);
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch students",
    });
  }
});

router.get("/faculty-requests", authenticateToken, authorizeRoles("admin"), async (req, res) => {
  try {
    const facultyUsers = await User.find({
      role: "faculty",
    })
      .select("-password")
      .sort({ createdAt: -1 });

    const sortedFacultyUsers = [...facultyUsers].sort((left, right) => {
      const leftStatus = resolveApprovalStatus(left);
      const rightStatus = resolveApprovalStatus(right);
      const statusWeight = {
        pending: 0,
        approved: 1,
        rejected: 2,
      };

      const statusDifference = (statusWeight[leftStatus] ?? 99) - (statusWeight[rightStatus] ?? 99);
      if (statusDifference !== 0) {
        return statusDifference;
      }

      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    });

    res.json(sortedFacultyUsers);
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch faculty approval requests",
    });
  }
});

router.patch("/faculty-requests/:id", authenticateToken, authorizeRoles("admin"), async (req, res) => {
  try {
    const nextStatus = String(req.body.approvalStatus || "").trim().toLowerCase();
    if (!["approved", "rejected"].includes(nextStatus)) {
      return res.status(400).json({ message: "approvalStatus must be approved or rejected" });
    }

    const facultyUser = await User.findById(req.params.id);
    if (!facultyUser) {
      return res.status(404).json({ message: "Faculty account not found" });
    }

    if (facultyUser.role !== "faculty") {
      return res.status(400).json({ message: "Only faculty accounts can be reviewed here" });
    }

    facultyUser.approvalStatus = nextStatus;
    facultyUser.approvalReviewedAt = new Date();
    facultyUser.approvalReviewedBy = req.user.email;
    await facultyUser.save();

    res.json({
      message: nextStatus === "approved" ? "Faculty account approved" : "Faculty account rejected",
      user: facultyUser,
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to update faculty approval",
      error: err.message,
    });
  }
});

router.delete("/user/:id", authenticateToken, authorizeRoles("admin"), async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "User deleted" });
  } catch (err) {
    res.status(500).json({
      message: "Delete failed",
    });
  }
});

module.exports = router;
