const bcrypt = require("bcryptjs");
const { User } = require("../models/User");
const { Vote } = require("../models/Vote");

async function listAdmins(req, res) {
  const admins = await User.find({ role: "ADMIN" }).select("-passwordHash").sort({ createdAt: -1 }).lean();

  const states = admins.map((a) => a.state).filter(Boolean);
  const voterCounts = states.length
    ? await User.aggregate([
        { $match: { role: "VOTER", state: { $in: states } } },
        { $group: { _id: "$state", count: { $sum: 1 } } },
      ])
    : [];

  const voterCountMap = voterCounts.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});

  res.json({
    admins: admins.map((admin) => ({
      ...admin,
      managedVoterCount: voterCountMap[admin.state] || 0,
    })),
  });
}

async function createAdmin(req, res) {
  const { fullName, email, password, state } = req.validated.body;
  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) return res.status(409).json({ message: "Email already exists" });
  const admin = await User.create({
    fullName,
    email: email.toLowerCase(),
    passwordHash: await bcrypt.hash(password, 12),
    role: "ADMIN",
    state,
  });
  res.status(201).json({
    admin: {
      id: admin._id,
      fullName: admin.fullName,
      email: admin.email,
      role: admin.role,
      state: admin.state,
      managedVoterCount: 0,
    },
  });
}

async function deleteAdmin(req, res) {
  const { id } = req.validated.params;
  const admin = await User.findOne({ _id: id, role: "ADMIN" });
  if (!admin) return res.status(404).json({ message: "Admin not found" });
  await admin.deleteOne();
  res.json({ ok: true });
}

async function listVoters(req, res) {
  const { role, state } = req.user;
  const query = { role: "VOTER" };
  if (role === "ADMIN") query.state = state;

  const voters = await User.find(query).select("-passwordHash -resetPasswordTokenHash -resetPasswordExpiresAt").sort({ createdAt: -1 });
  res.json({ voters });
}

async function updateVoter(req, res) {
  const { id } = req.validated.params;
  const { fullName, email, voterId, state, isActive } = req.validated.body;

  const voter = await User.findOne({ _id: id, role: "VOTER" });
  if (!voter) return res.status(404).json({ message: "Voter not found" });

  if (req.user.role === "ADMIN" && voter.state !== req.user.state) return res.status(403).json({ message: "Forbidden" });

  if (email && email.toLowerCase() !== (voter.email || "").toLowerCase()) {
    const exists = await User.findOne({ email: email.toLowerCase(), _id: { $ne: voter._id } });
    if (exists) return res.status(409).json({ message: "Email already exists" });
    voter.email = email.toLowerCase();
  }

  if (voterId && voterId !== voter.voterId) {
    const exists = await User.findOne({ voterId, _id: { $ne: voter._id } });
    if (exists) return res.status(409).json({ message: "Voter ID already exists" });
    voter.voterId = voterId;
  }

  if (fullName) voter.fullName = fullName;
  if (typeof state === "string") {
    if (req.user.role === "ADMIN") {
      voter.state = req.user.state;
    } else {
      voter.state = state;
    }
  }
  if (typeof isActive === "boolean") voter.isActive = isActive;

  await voter.save();
  res.json({ voter });
}

async function deleteVoter(req, res) {
  const { id } = req.validated.params;
  const voter = await User.findOne({ _id: id, role: "VOTER" });
  if (!voter) return res.status(404).json({ message: "Voter not found" });
  if (req.user.role === "ADMIN" && voter.state !== req.user.state) return res.status(403).json({ message: "Forbidden" });

  await Vote.deleteMany({ voterUserId: voter._id });
  await voter.deleteOne();
  res.json({ ok: true });
}

module.exports = { listAdmins, createAdmin, deleteAdmin, listVoters, updateVoter, deleteVoter };
