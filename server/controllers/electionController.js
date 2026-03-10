const { Election } = require("../models/Election");
const { Candidate } = require("../models/Candidate");
const { recomputeAndPersist, computeElectionStatus } = require("../services/electionStatus");
const { notifyRole } = require("../services/notifications");
const { emitAdmins } = require("../config/socket");

function normalizeKey(value) {
  return String(value || "").trim().toLowerCase();
}

function parseDateOrThrow(value, fieldName) {
  const d = new Date(value);
  if (Number.isNaN(+d)) {
    const err = new Error(`${fieldName} is invalid`);
    err.statusCode = 400;
    throw err;
  }
  return d;
}

async function listElections(req, res) {
  const { role, state } = req.user;

  let query = {};
  if (role === "VOTER") query = { state };
  if (role === "ADMIN") query = { state };
  query.isDeleted = { $ne: true };

  const elections = await Election.find(query).sort({ startDate: -1 });
  for (const e of elections) await recomputeAndPersist(e);

  res.json({ elections });
}

async function listElectionHistory(req, res) {
  const { role, state } = req.user;
  const query = { isDeleted: true };
  if (role === "ADMIN") query.state = state;
  const elections = await Election.find(query).sort({ deletedAt: -1, updatedAt: -1, createdAt: -1 });
  res.json({ elections });
}

async function getElection(req, res) {
  const { id } = req.validated.params;
  const election = await Election.findById(id);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (election.isDeleted) return res.status(404).json({ message: "Election not found" });
  await recomputeAndPersist(election);

  if (req.user.role === "VOTER" && req.user.state !== election.state) return res.status(403).json({ message: "Forbidden" });

  const candidates = await Candidate.find({ electionId: election._id }).sort({ voteCount: -1, createdAt: 1 });
  res.json({ election, candidates });
}

async function createElection(req, res) {
  const { title, state, startDate, endDate } = req.validated.body;
  const targetState = req.user.role === "ADMIN" ? req.user.state : state;
  if (!targetState) return res.status(400).json({ message: "State is required" });

  const start = parseDateOrThrow(startDate, "Start date");
  const end = parseDateOrThrow(endDate, "End date");
  const now = new Date();
  if (+start < +now) return res.status(400).json({ message: "Election start date cannot be in the past" });
  if (+end <= +start) return res.status(400).json({ message: "Election end date must be after start date" });

  const titleKey = normalizeKey(title);
  const dupTitle = await Election.findOne({ titleKey, isDeleted: { $ne: true } }).select("_id");
  if (dupTitle) return res.status(409).json({ message: "Election title already exists. Choose a unique election name." });

  const existing = await Election.find({ state: targetState, locked: false }).sort({ createdAt: -1 });
  for (const item of existing) {
    await recomputeAndPersist(item);
    if (item.status !== "closed") {
      return res.status(409).json({
        message: "Only one election can run at a time in a state. End the current election first.",
      });
    }
  }

  const election = await Election.create({
    title,
    titleKey,
    state: targetState,
    startDate: start,
    endDate: end,
    createdBy: req.user._id,
  });

  election.status = computeElectionStatus(election);
  await election.save();

  await notifyRole("ADMIN", "Election created", `${title} (${targetState}) has been created.`);
  await notifyRole("SUPER_ADMIN", "Election created", `${title} (${targetState}) has been created.`);

  const io = req.app.get("io");
  emitAdmins(io, "election_created", { electionId: election._id });

  res.status(201).json({ election });
}

async function updateElection(req, res) {
  const { id } = req.validated.params;
  const { title, state, startDate, endDate } = req.validated.body;

  const election = await Election.findById(id);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (election.isDeleted) return res.status(404).json({ message: "Election not found" });
  if (req.user.role === "ADMIN" && election.state !== req.user.state) return res.status(403).json({ message: "Forbidden" });
  if (election.locked) return res.status(409).json({ message: "Election is closed and locked" });

  if (title) {
    const nextKey = normalizeKey(title);
    const dup = await Election.findOne({ _id: { $ne: election._id }, titleKey: nextKey, isDeleted: { $ne: true } }).select("_id");
    if (dup) return res.status(409).json({ message: "Election title already exists. Choose a unique election name." });
    election.title = title;
    election.titleKey = nextKey;
  }
  if (req.user.role === "SUPER_ADMIN") election.state = state ?? election.state;
  if (startDate) election.startDate = parseDateOrThrow(startDate, "Start date");
  if (endDate) election.endDate = parseDateOrThrow(endDate, "End date");

  const now = new Date();
  if (+election.startDate < +now) return res.status(400).json({ message: "Election start date cannot be in the past" });
  if (+election.endDate <= +election.startDate) return res.status(400).json({ message: "Election end date must be after start date" });

  await recomputeAndPersist(election);
  res.json({ election });
}

async function pauseElection(req, res) {
  const { id } = req.validated.params;
  const election = await Election.findById(id);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (election.isDeleted) return res.status(404).json({ message: "Election not found" });
  if (req.user.role === "ADMIN" && election.state !== req.user.state) return res.status(403).json({ message: "Forbidden" });
  if (election.locked) return res.status(409).json({ message: "Election is closed and locked" });
  election.isPaused = true;
  await recomputeAndPersist(election);

  const io = req.app.get("io");
  emitAdmins(io, "election_status", { electionId: election._id, status: election.status });
  res.json({ election });
}

async function resumeElection(req, res) {
  const { id } = req.validated.params;
  const election = await Election.findById(id);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (election.isDeleted) return res.status(404).json({ message: "Election not found" });
  if (req.user.role === "ADMIN" && election.state !== req.user.state) return res.status(403).json({ message: "Forbidden" });
  if (election.locked) return res.status(409).json({ message: "Election is closed and locked" });
  if (election.isReady === false) return res.status(409).json({ message: "Add party and candidate details before starting this election" });
  const activeOther = await Election.findOne({
    _id: { $ne: election._id },
    state: election.state,
    status: "active",
    locked: false,
    isDeleted: { $ne: true },
  });
  if (activeOther) {
    return res.status(409).json({
      message: "Another election is active in this state. End it first before resuming this election.",
    });
  }
  election.isPaused = false;
  await recomputeAndPersist(election);

  const io = req.app.get("io");
  emitAdmins(io, "election_status", { electionId: election._id, status: election.status });
  res.json({ election });
}

async function endElectionEarly(req, res) {
  const { id } = req.validated.params;
  const election = await Election.findById(id);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (election.isDeleted) return res.status(404).json({ message: "Election not found" });
  if (req.user.role === "ADMIN" && election.state !== req.user.state) return res.status(403).json({ message: "Forbidden" });
  if (election.locked) return res.status(409).json({ message: "Election is closed and locked" });
  election.isEndedEarly = true;
  election.endDate = new Date();
  election.locked = true;
  election.isPaused = false;
  await recomputeAndPersist(election);

  const io = req.app.get("io");
  emitAdmins(io, "election_status", { electionId: election._id, status: election.status });
  res.json({ election });
}

async function deleteElection(req, res) {
  const { id } = req.validated.params;
  const election = await Election.findById(id);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (election.isDeleted) return res.json({ ok: true });
  if (req.user.role === "ADMIN" && election.state !== req.user.state) return res.status(403).json({ message: "Forbidden" });
  if (election.locked) return res.status(409).json({ message: "Election is closed and locked" });

  election.isDeleted = true;
  election.deletedAt = new Date();
  election.deletedBy = req.user._id;
  await election.save();

  res.json({ ok: true });
}

module.exports = {
  listElections,
  listElectionHistory,
  getElection,
  createElection,
  updateElection,
  pauseElection,
  resumeElection,
  endElectionEarly,
  deleteElection,
};
