const User = require("../models/User");
const { normalizeEmail, validateEmail } = require("./emailValidation");

const ADMIN_NAME = "Portal Admin";
const STALE_ADMIN_FALLBACK_ROLE = "student";

const getConfiguredAdminCredentials = () => {
  const email = normalizeEmail(process.env.ADMIN_EMAIL || "");
  const password = String(process.env.ADMIN_PASSWORD || "");

  if (!email || !password) {
    return null;
  }

  const emailCheck = validateEmail(email);
  if (emailCheck.error) {
    console.warn("Invalid ADMIN_EMAIL configured. Admin login is disabled until it is fixed.");
    return null;
  }

  return {
    email: emailCheck.normalizedEmail,
    password,
    name: ADMIN_NAME,
  };
};

const isConfiguredAdminEmail = (email) => {
  const configuredAdmin = getConfiguredAdminCredentials();
  if (!configuredAdmin) {
    return false;
  }

  return normalizeEmail(email) === configuredAdmin.email;
};

const ensureSingleAdminAccount = async () => {
  const configuredAdmin = getConfiguredAdminCredentials();
  if (!configuredAdmin) {
    return null;
  }

  await User.updateMany(
    { role: "admin", email: { $ne: configuredAdmin.email } },
    { $set: { role: STALE_ADMIN_FALLBACK_ROLE } }
  );

  let user = await User.findOne({ email: configuredAdmin.email });

  if (!user) {
    user = new User({
      name: configuredAdmin.name,
      email: configuredAdmin.email,
      password: configuredAdmin.password,
      role: "admin",
    });

    await user.save();
    return user;
  }

  let shouldSave = false;

  if (user.role !== "admin") {
    user.role = "admin";
    shouldSave = true;
  }

  if (!String(user.name || "").trim()) {
    user.name = configuredAdmin.name;
    shouldSave = true;
  }

  if (user.isActive === false) {
    user.isActive = true;
    shouldSave = true;
  }

  let passwordMatches = false;
  if (typeof user.comparePassword === "function") {
    passwordMatches = await user.comparePassword(configuredAdmin.password);
  }

  if (!passwordMatches && user.password === configuredAdmin.password) {
    passwordMatches = true;
  }

  if (!passwordMatches) {
    user.password = configuredAdmin.password;
    shouldSave = true;
  }

  if (shouldSave) {
    await user.save();
  }

  return user;
};

module.exports = {
  ensureSingleAdminAccount,
  getConfiguredAdminCredentials,
  isConfiguredAdminEmail,
};
