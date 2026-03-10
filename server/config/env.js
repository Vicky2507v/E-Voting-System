const dotenv = require("dotenv");

dotenv.config();

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT || 5000),
  MONGO_URI: required("MONGO_URI"),
  JWT_SECRET: required("JWT_SECRET"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "2h",
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  UPLOADS_DIR: process.env.UPLOADS_DIR || "uploads",
  SMTP_USER: process.env.SMTP_USER || "iamdon8898@gmail.com",
  SMTP_PASS: process.env.SMTP_PASS || "nxbnvazqitnmebin",
  MAIL_FROM: process.env.MAIL_FROM || process.env.SMTP_USER || "iamdon8898@gmail.com",
};

module.exports = { env };
