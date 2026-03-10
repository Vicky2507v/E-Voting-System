const path = require("path");
const { Candidate } = require("../models/Candidate");
const { Election } = require("../models/Election");

function normalizeKey(value) {
  return String(value || "").trim().toLowerCase();
}

async function recomputeElectionReady(electionId) {
  const count = await Candidate.countDocuments({ electionId });
  const election = await Election.findById(electionId);
  if (!election) return;
  const nextReady = count >= 2;
  if (election.isReady !== nextReady) {
    election.isReady = nextReady;
    await election.save();
  }
}

async function listCandidates(req, res) {
  const { electionId } = req.validated.query;
  const query = electionId ? { electionId } : {};
  if (req.user.role === "VOTER") query.state = req.user.state;
  if (req.user.role === "ADMIN") query.state = req.user.state;
  const candidates = await Candidate.find(query).sort({ voteCount: -1, createdAt: 1 });
  res.json({ candidates });
}

async function createCandidate(req, res) {
  const { candidateName, partyName, state, electionId } = req.validated.body;
  const election = await Election.findById(electionId);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (election.isDeleted) return res.status(404).json({ message: "Election not found" });
  if (req.user.role === "ADMIN" && election.state !== req.user.state) return res.status(403).json({ message: "Forbidden" });
  if (election.locked) return res.status(409).json({ message: "Election is closed and locked" });

  const targetState = req.user.role === "ADMIN" ? req.user.state : state;
  if (targetState !== election.state) return res.status(400).json({ message: "Candidate state must match election state" });

  const count = await Candidate.countDocuments({ electionId });
  if (count >= 5) return res.status(409).json({ message: "Candidate limit reached (5)" });

  const partyNameKey = normalizeKey(partyName);
  const dupParty = await Candidate.findOne({ electionId, partyNameKey }).select("_id");
  if (dupParty) return res.status(409).json({ message: "Party name already exists for this election. Use a unique party name." });

  const candidateImage = req.files?.candidateImage?.[0]?.path
    ? path.posix.join("/uploads", "candidates", path.basename(req.files.candidateImage[0].path).replace(/\\/g, "/"))
    : undefined;
  const partyLogo = req.files?.partyLogo?.[0]?.path
    ? path.posix.join("/uploads", "party", path.basename(req.files.partyLogo[0].path).replace(/\\/g, "/"))
    : undefined;

  const candidate = await Candidate.create({
    candidateName,
    partyName,
    partyNameKey,
    state: targetState,
    electionId,
    candidateImagePath: candidateImage,
    partyLogoPath: partyLogo,
    createdBy: req.user._id,
  });

  await recomputeElectionReady(electionId);

  res.status(201).json({ candidate });
}

async function updateCandidate(req, res) {
  const { id } = req.validated.params;
  const { candidateName, partyName } = req.validated.body;

  const candidate = await Candidate.findById(id);
  if (!candidate) return res.status(404).json({ message: "Candidate not found" });
  if (req.user.role === "ADMIN" && candidate.state !== req.user.state) return res.status(403).json({ message: "Forbidden" });

  const election = await Election.findById(candidate.electionId);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (election.isDeleted) return res.status(404).json({ message: "Election not found" });
  if (election.locked) return res.status(409).json({ message: "Election is closed and locked" });

  if (candidateName) candidate.candidateName = candidateName;
  if (partyName) {
    const partyNameKey = normalizeKey(partyName);
    const dup = await Candidate.findOne({ _id: { $ne: candidate._id }, electionId: candidate.electionId, partyNameKey }).select("_id");
    if (dup) return res.status(409).json({ message: "Party name already exists for this election. Use a unique party name." });
    candidate.partyName = partyName;
    candidate.partyNameKey = partyNameKey;
  }

  if (req.files?.candidateImage?.[0]?.path) {
    candidate.candidateImagePath = path.posix.join("/uploads", "candidates", path.basename(req.files.candidateImage[0].path).replace(/\\/g, "/"));
  }
  if (req.files?.partyLogo?.[0]?.path) {
    candidate.partyLogoPath = path.posix.join("/uploads", "party", path.basename(req.files.partyLogo[0].path).replace(/\\/g, "/"));
  }

  await candidate.save();
  await recomputeElectionReady(candidate.electionId);
  res.json({ candidate });
}

async function deleteCandidate(req, res) {
  const { id } = req.validated.params;
  const candidate = await Candidate.findById(id);
  if (!candidate) return res.status(404).json({ message: "Candidate not found" });
  if (req.user.role === "ADMIN" && candidate.state !== req.user.state) return res.status(403).json({ message: "Forbidden" });

  const election = await Election.findById(candidate.electionId);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (election.isDeleted) return res.status(404).json({ message: "Election not found" });
  if (election.locked) return res.status(409).json({ message: "Election is closed and locked" });

  await candidate.deleteOne();

  await recomputeElectionReady(candidate.electionId);
  res.json({ ok: true });
}

module.exports = { listCandidates, createCandidate, updateCandidate, deleteCandidate };
