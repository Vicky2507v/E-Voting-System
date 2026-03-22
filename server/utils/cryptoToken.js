const crypto = require("crypto");

function hashOtpCode(code) {
  return crypto.createHash("sha256").update(String(code).trim()).digest("hex");
}

function randomDigits6() {
  const n = crypto.randomInt(0, 1_000_000);
  return String(n).padStart(6, "0");
}

function randomUrlToken() {
  return crypto.randomBytes(32).toString("hex");
}

function hashUrlToken(token) {
  return crypto.createHash("sha256").update(String(token).trim()).digest("hex");
}

module.exports = { hashOtpCode, randomDigits6, randomUrlToken, hashUrlToken };
