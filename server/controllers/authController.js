const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const { env } = require("../config/env");
const { User } = require("../models/User");
const { EmailOtp } = require("../models/EmailOtp");
const { PasswordResetToken } = require("../models/PasswordResetToken");
const { sendEmail } = require("../services/email");
const { hashOtpCode, randomDigits6, randomUrlToken, hashUrlToken } = require("../utils/cryptoToken");

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

function publicUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    username: user.username,
    role: user.role,
    voterId: user.voterId,
    state: user.state,
  };
}

async function login(req, res) {
  const { identifier, password } = req.validated.body;
  const ident = String(identifier).trim().toLowerCase();

  let user = null;
  if (ident.includes("@")) user = await User.findOne({ email: ident });
  if (!user) user = await User.findOne({ username: ident });
  if (!user) user = await User.findOne({ voterId: identifier });

  if (!user || !user.isActive) return res.status(401).json({ message: "Invalid credentials" });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ message: "Invalid credentials" });

  const token = signToken(user);
  return res.json({ token, user: publicUser(user) });
}

async function me(req, res) {
  return res.json({ user: req.user });
}

async function requestRegistrationOtp(req, res) {
  const { email } = req.validated.body;
  const normalized = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalized });
  if (existing) return res.status(409).json({ message: "An account with this email already exists" });

  await EmailOtp.deleteMany({ email: normalized, purpose: "REGISTER" });

  const code = randomDigits6();
  const codeHash = hashOtpCode(code);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await EmailOtp.create({
    email: normalized,
    purpose: "REGISTER",
    codeHash,
    expiresAt,
    attempts: 0,
  });

  await sendEmail({
    to: normalized,
    subject: "Your SecureVote registration code",
    text: `Your verification code is ${code}. It expires in 10 minutes. If you did not request this, ignore this email.`,
  });

  return res.json({ message: "Verification code sent to your email." });
}

async function completeRegistration(req, res) {
  const { fullName, email, password, confirmPassword, voterId, state, code } = req.validated.body;
  const normalized = email.toLowerCase().trim();

  if (password !== confirmPassword) return res.status(400).json({ message: "Passwords do not match" });

  const existing = await User.findOne({
    $or: [{ email: normalized }, { voterId }],
  });
  if (existing) return res.status(409).json({ message: "Email or Voter ID already exists" });

  const otp = await EmailOtp.findOne({ email: normalized, purpose: "REGISTER" }).sort({ createdAt: -1 });
  if (!otp || otp.expiresAt < new Date()) {
    return res.status(400).json({ message: "Invalid or expired verification code. Request a new code." });
  }
  if (otp.attempts >= 5) {
    return res.status(429).json({ message: "Too many failed attempts. Request a new code." });
  }

  const match = hashOtpCode(code) === otp.codeHash;
  if (!match) {
    otp.attempts += 1;
    await otp.save();
    return res.status(400).json({ message: "Invalid verification code" });
  }

  await User.create({
    fullName,
    email: normalized,
    passwordHash: await bcrypt.hash(password, 12),
    role: "VOTER",
    voterId,
    state,
  });

  await EmailOtp.deleteMany({ email: normalized, purpose: "REGISTER" });

  return res.status(201).json({ message: "Account created. Sign in with your email and password." });
}

async function forgotPassword(req, res) {
  const { email } = req.validated.body;
  const normalized = email.toLowerCase().trim();

  const user = await User.findOne({ email: normalized });
  const generic = { message: "If an account exists for that email, reset instructions were sent." };

  if (!user || !user.isActive) {
    return res.json(generic);
  }

  await PasswordResetToken.deleteMany({ userId: user._id });

  const raw = randomUrlToken();
  const tokenHash = hashUrlToken(raw);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await PasswordResetToken.create({ userId: user._id, tokenHash, expiresAt });

  const link = `${env.CLIENT_ORIGIN.replace(/\/$/, "")}/reset-password?token=${raw}`;

  await sendEmail({
    to: normalized,
    subject: "Reset your SecureVote password",
    text: `We received a request to reset your password. Open this link (valid for 1 hour):\n\n${link}\n\nIf you did not request this, you can ignore this email.`,
  });

  return res.json(generic);
}

async function resetPassword(req, res) {
  const { token, password, confirmPassword } = req.validated.body;

  if (password !== confirmPassword) return res.status(400).json({ message: "Passwords do not match" });

  const tokenHash = hashUrlToken(token);
  const record = await PasswordResetToken.findOne({ tokenHash });
  if (!record || record.expiresAt < new Date()) {
    return res.status(400).json({ message: "Invalid or expired reset link" });
  }

  const user = await User.findById(record.userId);
  if (!user || !user.isActive) {
    await record.deleteOne();
    return res.status(400).json({ message: "Unable to reset password for this account" });
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  await user.save();
  await PasswordResetToken.deleteMany({ userId: user._id });

  return res.json({ message: "Password updated. You can sign in now." });
}

module.exports = {
  login,
  me,
  requestRegistrationOtp,
  completeRegistration,
  forgotPassword,
  resetPassword,
};
