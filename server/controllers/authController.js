const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const crypto = require("crypto");

const { env } = require("../config/env");
const { User } = require("../models/User");
const { OtpToken } = require("../models/OtpToken");
const { notifyUser } = require("../services/notifications");
const { sendEmail } = require("../services/mailer");

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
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

async function registerVoter(req, res) {
  const { fullName, email, password, voterId, state, otp } = req.validated.body;
  const normalizedEmail = email.toLowerCase();

  const otpHash = crypto.createHash("sha256").update(String(otp)).digest("hex");
  const otpRecord = await OtpToken.findOne({
    email: normalizedEmail,
    purpose: "REGISTER_VOTER",
    otpHash,
    expiresAt: { $gt: new Date() },
  });
  if (!otpRecord) return res.status(400).json({ message: "Invalid or expired OTP" });

  const existing = await User.findOne({
    $or: [{ email: normalizedEmail }, { voterId }],
  });
  if (existing) return res.status(409).json({ message: "Email or Voter ID already exists" });

  const idProof = req.file
    ? path.posix.join("/uploads", "idproof", path.basename(req.file.path).replace(/\\/g, "/"))
    : undefined;

  await User.create({
    fullName,
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(password, 12),
    role: "VOTER",
    voterId,
    state,
    idProofPath: idProof,
  });

  await OtpToken.deleteOne({ _id: otpRecord._id });

  return res.status(201).json({ message: "Registration complete. Please log in." });
}

async function requestRegistrationOtp(req, res) {
  const { email } = req.validated.body;
  const normalizedEmail = email.toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) return res.status(409).json({ message: "Email already exists" });

  const otp = String(Math.floor(10000 + Math.random() * 90000));
  const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
  const expiresAt = new Date(Date.now() + 60 * 1000);

  await OtpToken.findOneAndUpdate(
    { email: normalizedEmail, purpose: "REGISTER_VOTER" },
    { otpHash, expiresAt, attempts: 0 },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await sendEmail({
    to: normalizedEmail,
    subject: "SecureVote Registration OTP",
    text: `Your OTP is ${otp}. It is valid for 60 seconds.`,
    html: `<p>Your OTP is <strong>${otp}</strong>. It is valid for 60 seconds.</p>`,
  });

  return res.json({ message: "OTP sent successfully", expiresInSeconds: 60 });
}

async function registerSuperAdmin(req, res) {
  const { fullName, email, password } = req.validated.body;
  const superAdminCount = await User.countDocuments({ role: "SUPER_ADMIN" });
  if (superAdminCount > 0) return res.status(409).json({ message: "Super Admin already exists. Please login." });

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ message: "Email already exists" });

  const user = await User.create({
    fullName,
    email: email.toLowerCase(),
    passwordHash: await bcrypt.hash(password, 12),
    role: "SUPER_ADMIN",
  });

  const token = signToken(user);
  return res.status(201).json({ token, user: publicUser(user) });
}

async function forgotPassword(req, res) {
  const { identifier } = req.validated.body;
  const ident = String(identifier).trim().toLowerCase();

  let user = null;
  if (ident.includes("@")) user = await User.findOne({ email: ident });
  if (!user) user = await User.findOne({ username: ident });
  if (!user) user = await User.findOne({ voterId: identifier });

  if (!user || !user.isActive) {
    return res.json({ message: "If the account exists, reset instructions have been sent." });
  }

  const resetToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");
  user.resetPasswordTokenHash = tokenHash;
  user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  await notifyUser(
    user._id,
    "Password reset requested",
    `Use this reset token within 15 minutes: ${resetToken}`
  );

  if (user.email) {
    await sendEmail({
      to: user.email,
      subject: "SecureVote Password Reset Token",
      text: `Your password reset token is ${resetToken}. It is valid for 15 minutes.`,
      html: `<p>Your password reset token is <strong>${resetToken}</strong>. It is valid for 15 minutes.</p>`,
    });
  }

  return res.json({
    message: "If the account exists, reset instructions have been sent to the registered email.",
  });
}

async function resetPassword(req, res) {
  const { token, password } = req.validated.body;
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  });

  if (!user) return res.status(400).json({ message: "Invalid or expired reset token" });

  user.passwordHash = await bcrypt.hash(password, 12);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();

  return res.json({ message: "Password reset successful" });
}

async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.validated.body;
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: "User not found" });

  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) return res.status(400).json({ message: "Current password is incorrect" });

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();

  return res.json({ message: "Password changed successfully" });
}

async function updateProfile(req, res) {
  const { fullName, email, username, state } = req.validated.body;
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: "User not found" });

  if (email && email.toLowerCase() !== (user.email || "").toLowerCase()) {
    const emailOwner = await User.findOne({ email: email.toLowerCase(), _id: { $ne: user._id } });
    if (emailOwner) return res.status(409).json({ message: "Email already exists" });
    user.email = email.toLowerCase();
  }

  if (username && username.toLowerCase() !== (user.username || "").toLowerCase()) {
    const usernameOwner = await User.findOne({ username: username.toLowerCase(), _id: { $ne: user._id } });
    if (usernameOwner) return res.status(409).json({ message: "Username already exists" });
    user.username = username.toLowerCase();
  }

  if (fullName) user.fullName = fullName;
  if (typeof state === "string" && user.role === "ADMIN") user.state = state;

  await user.save();
  return res.json({ user: publicUser(user) });
}

module.exports = {
  login,
  requestRegistrationOtp,
  registerVoter,
  registerSuperAdmin,
  forgotPassword,
  resetPassword,
  changePassword,
  updateProfile,
  me,
};
