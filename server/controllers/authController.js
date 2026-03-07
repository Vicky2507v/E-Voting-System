const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");

const { env } = require("../config/env");
const { User } = require("../models/User");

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
  const { fullName, email, password, voterId, state } = req.validated.body;

  const existing = await User.findOne({
    $or: [{ email: email.toLowerCase() }, { voterId }],
  });
  if (existing) return res.status(409).json({ message: "Email or Voter ID already exists" });

  const idProof = req.file
    ? path.posix.join("/uploads", "idproof", path.basename(req.file.path).replace(/\\/g, "/"))
    : undefined;

  const user = await User.create({
    fullName,
    email: email.toLowerCase(),
    passwordHash: await bcrypt.hash(password, 12),
    role: "VOTER",
    voterId,
    state,
    idProofPath: idProof,
  });

  const token = signToken(user);
  return res.status(201).json({ token, user: publicUser(user) });
}

module.exports = { login, registerVoter, me };

