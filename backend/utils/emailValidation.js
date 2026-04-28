const Joi = require("joi");

const EMAIL_SCHEMA = Joi.string().trim().lowercase().email().required();

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const validateEmail = (email) => {
  const normalizedEmail = normalizeEmail(email);
  const { error, value } = EMAIL_SCHEMA.validate(normalizedEmail);

  if (error) {
    return { error: "Please enter a valid email address" };
  }

  return {
    normalizedEmail: value,
  };
};

module.exports = {
  normalizeEmail,
  validateEmail,
};
