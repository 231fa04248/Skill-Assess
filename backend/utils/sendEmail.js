const nodemailer = require("nodemailer");

const hasValidEmailConfig = () => {
  const user = String(process.env.EMAIL_USER || "").trim();
  const pass = String(process.env.EMAIL_PASS || "").trim();

  if (!user || !pass) {
    return false;
  }

  if (user === "yourgmail@gmail.com" || pass === "your_app_password") {
    return false;
  }

  return true;
};

const sendEmail = async (to, subject, text) => {
  if (!hasValidEmailConfig()) {
    throw new Error(
      "Email service is not configured. Set real EMAIL_USER and EMAIL_PASS values in backend/.env."
    );
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.verify();

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to,
    subject,
    text,
  });
};

module.exports = sendEmail;
