const path = require("path");
const { Candidate } = require("../models/Candidate");
const { Election } = require("../models/Election");

async function listCandidates(req, res) {
  const { electionId } = req.validated.query;
  const query = electionId ? { electionId } : {};
  if (req.user.role === "VOTER") query.state = req.user.state;
  const candidates = await Candidate.find(query).sort({ voteCount: -1, createdAt: 1 });
  res.json({ candidates });
}

async function createCandidate(req, res) {
  const { candidateName, partyName, state, electionId } = req.validated.body;
  const election = await Election.findById(electionId);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (election.locked) return res.status(409).json({ message: "Election is closed and locked" });

  const count = await Candidate.countDocuments({ electionId });
  if (count >= 5) return res.status(409).json({ message: "Candidate limit reached (5)" });

  const candidateImage = req.files?.candidateImage?.[0]?.path
    ? path.posix.join("/uploads", "candidates", path.basename(req.files.candidateImage[0].path).replace(/\\/g, "/"))
    : undefined;
  const partyLogo = req.files?.partyLogo?.[0]?.path
    ? path.posix.join("/uploads", "party", path.basename(req.files.partyLogo[0].path).replace(/\\/g, "/"))
    : undefined;

  const candidate = await Candidate.create({
    candidateName,
    partyName,
    state,
    electionId,
    candidateImagePath: candidateImage,
    partyLogoPath: partyLogo,
    createdBy: req.user._id,
  });

  res.status(201).json({ candidate });
}

async function updateCandidate(req, res) {
  const { id } = req.validated.params;
  const { candidateName, partyName } = req.validated.body;

  const candidate = await Candidate.findById(id);
  if (!candidate) return res.status(404).json({ message: "Candidate not found" });

  const election = await Election.findById(candidate.electionId);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (election.locked) return res.status(409).json({ message: "Election is closed and locked" });

  if (candidateName) candidate.candidateName = candidateName;
  if (partyName) candidate.partyName = partyName;

  if (req.files?.candidateImage?.[0]?.path) {
    candidate.candidateImagePath = path.posix.join("/uploads", "candidates", path.basename(req.files.candidateImage[0].path).replace(/\\/g, "/"));
  }
  if (req.files?.partyLogo?.[0]?.path) {
    candidate.partyLogoPath = path.posix.join("/uploads", "party", path.basename(req.files.partyLogo[0].path).replace(/\\/g, "/"));
  }

  await candidate.save();
  res.json({ candidate });
}

async function deleteCandidate(req, res) {
  const { id } = req.validated.params;
  const candidate = await Candidate.findById(id);
  if (!candidate) return res.status(404).json({ message: "Candidate not found" });

  const election = await Election.findById(candidate.electionId);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (election.locked) return res.status(409).json({ message: "Election is closed and locked" });

  await candidate.deleteOne();
  res.json({ ok: true });
}

module.exports = { listCandidates, createCandidate, updateCandidate, deleteCandidate };

