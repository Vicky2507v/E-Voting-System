const { Election } = require("../models/Election");
const { Vote } = require("../models/Vote");
const { Candidate } = require("../models/Candidate");
const { User } = require("../models/User");

async function dashboard(req, res) {
  const stateFilter = req.user.role === "ADMIN" ? { state: req.user.state } : {};
  const electionIds = await Election.find(stateFilter).distinct("_id");

  const activeElections = await Election.countDocuments({ ...stateFilter, status: { $in: ["active", "paused"] } });
  const totalElections = await Election.countDocuments(stateFilter);
  const totalVotes = await Vote.countDocuments(req.user.role === "ADMIN" ? { electionId: { $in: electionIds } } : {});
  const totalCandidates = await Candidate.countDocuments(stateFilter);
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
  const election = await Election.findById(electionId);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (req.user.role === "ADMIN" && election.state !== req.user.state) return res.status(403).json({ message: "Forbidden" });

  const totalVotes = await Vote.countDocuments({ electionId });
  const byCandidate = await Candidate.find({ electionId }).select("candidateName partyName voteCount").sort({ voteCount: -1 });
  res.json({ totalVotes, byCandidate });
}

async function voterTracker(req, res) {
  const { electionId } = req.validated.query;
  const election = await Election.findById(electionId);
  if (!election) return res.status(404).json({ message: "Election not found" });
  if (req.user.role === "ADMIN" && election.state !== req.user.state) return res.status(403).json({ message: "Forbidden" });

  const voters = await User.find({ role: "VOTER", state: election.state })
    .select("fullName email voterId state isActive createdAt")
    .sort({ createdAt: -1 })
    .lean();

  const votes = await Vote.find({ electionId }).select("voterUserId createdAt").lean();
  const votedByUser = votes.reduce((acc, vote) => {
    acc[String(vote.voterUserId)] = vote.createdAt;
    return acc;
  }, {});

  const rows = voters.map((voter) => ({
    ...voter,
    hasVoted: Boolean(votedByUser[String(voter._id)]),
    votedAt: votedByUser[String(voter._id)] || null,
  }));

  res.json({
    election: { id: election._id, title: election.title, state: election.state },
    totals: {
      totalVoters: voters.length,
      voted: votes.length,
      pending: Math.max(voters.length - votes.length, 0),
    },
    voters: rows,
  });
}

async function stateSummary(req, res) {
  const isAdmin = req.user.role === "ADMIN";
  const electionStateFilter = isAdmin ? { state: req.user.state } : {};
  const states = isAdmin ? [req.user.state] : await Election.distinct("state");

  const [voteAgg, electionAgg, candidateAgg] = await Promise.all([
    Vote.aggregate([
      ...(isAdmin ? [{ $match: { state: req.user.state } }] : []),
      { $group: { _id: "$state", totalVotes: { $sum: 1 } } },
    ]),
    Election.aggregate([
      ...(isAdmin ? [{ $match: electionStateFilter }] : []),
      {
        $group: {
          _id: "$state",
          activeElections: {
            $sum: {
              $cond: [{ $in: ["$status", ["active", "paused"]] }, 1, 0],
            },
          },
          totalElections: { $sum: 1 },
        },
      },
    ]),
    Candidate.aggregate([
      ...(isAdmin ? [{ $match: electionStateFilter }] : []),
      { $group: { _id: "$state", totalCandidates: { $sum: 1 } } },
    ]),
  ]);

  const voteMap = voteAgg.reduce((acc, row) => ({ ...acc, [row._id]: row.totalVotes }), {});
  const electionMap = electionAgg.reduce((acc, row) => ({ ...acc, [row._id]: row }), {});
  const candidateMap = candidateAgg.reduce((acc, row) => ({ ...acc, [row._id]: row.totalCandidates }), {});

  const byState = states
    .filter(Boolean)
    .map((stateName) => ({
      state: stateName,
      totalVotes: voteMap[stateName] || 0,
      activeElections: electionMap[stateName]?.activeElections || 0,
      totalElections: electionMap[stateName]?.totalElections || 0,
      totalCandidates: candidateMap[stateName] || 0,
    }))
    .sort((a, b) => b.totalVotes - a.totalVotes);

  res.json({ byState });
}

module.exports = { dashboard, electionStats, voterTracker, stateSummary };
