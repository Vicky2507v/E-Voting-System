const { Election } = require("../models/Election");
const { Vote } = require("../models/Vote");
const { Candidate } = require("../models/Candidate");
const { recomputeAndPersist } = require("../services/electionStatus");
const { streamElectionResults, streamStateSummary } = require("../services/pdfDocuments");

async function dashboard(req, res) {
  const activeElections = await Election.countDocuments({ status: { $in: ["active", "paused"] } });
  const totalElections = await Election.countDocuments({});
  const totalVotes = await Vote.countDocuments({});
  const totalCandidates = await Candidate.countDocuments({});
  res.json({
    metrics: {
      totalVotes,
      activeElections,
      totalElections,
      totalCandidates,
    },
  });
}

async function electionStats(req, res) {
  const { electionId } = req.validated.params;
  const totalVotes = await Vote.countDocuments({ electionId });
  const byCandidate = await Candidate.find({ electionId }).select("candidateName partyName voteCount").sort({ voteCount: -1 });
  res.json({ totalVotes, byCandidate });
}

async function downloadElectionResultsPdf(req, res) {
  const { electionId } = req.validated.params;
  const election = await Election.findById(electionId);
  if (!election) return res.status(404).json({ message: "Election not found" });

  await recomputeAndPersist(election);

  const totalVotes = await Vote.countDocuments({ electionId });
  const byCandidate = await Candidate.find({ electionId }).select("candidateName partyName voteCount").sort({ voteCount: -1 });
  const generatedAt = new Date().toLocaleString();

  streamElectionResults(res, `election-results-${electionId}`, {
    title: election.title,
    state: election.state,
    totalVotes,
    candidates: byCandidate.map((c) => ({
      candidateName: c.candidateName,
      partyName: c.partyName,
      voteCount: c.voteCount,
    })),
    generatedAt,
  });
}

async function downloadStateSummaryPdf(req, res) {
  const states = await Election.distinct("state");
  states.sort((a, b) => String(a).localeCompare(String(b)));

  const sections = [];
  for (const state of states) {
    const elections = await Election.find({ state }).sort({ startDate: -1 });
    const electionPayloads = [];
    for (const e of elections) {
      await recomputeAndPersist(e);
      const totalVotes = await Vote.countDocuments({ electionId: e._id });
      const candidates = await Candidate.find({ electionId: e._id }).select("candidateName partyName voteCount").sort({ voteCount: -1 });
      electionPayloads.push({
        title: e.title,
        totalVotes,
        candidates: candidates.map((c) => ({
          candidateName: c.candidateName,
          partyName: c.partyName,
          voteCount: c.voteCount,
        })),
      });
    }
    sections.push({ state, elections: electionPayloads });
  }

  const generatedAt = new Date().toLocaleString();
  streamStateSummary(res, "election-results-by-state", { sections, generatedAt });
}

module.exports = { dashboard, electionStats, downloadElectionResultsPdf, downloadStateSummaryPdf };

