const jwt = require("jsonwebtoken");
const User = require("../models/User");

const JWT_SECRET = process.env.JWT_SECRET || "secretkey";
const resolveApprovalStatus = (user) => (user.role === "faculty" ? user.approvalStatus || "approved" : "approved");

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentication token required" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select("name email role isActive approvalStatus");
    const approvalStatus = user ? resolveApprovalStatus(user) : "approved";

    if (!user || user.isActive === false) {
      return res.status(401).json({ message: "User no longer has access" });
    }

    if (user.role === "faculty" && approvalStatus !== "approved") {
      return res.status(401).json({
        message:
          approvalStatus === "pending"
            ? "Faculty account is pending admin approval"
            : "Faculty account access was rejected by the admin",
      });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      approvalStatus,
    };
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: "You do not have access to this resource" });
  }

  next();
};

module.exports = {
  authenticateToken,
  authorizeRoles,
  JWT_SECRET,
};
