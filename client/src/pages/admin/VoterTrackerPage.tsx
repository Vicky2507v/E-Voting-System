import { useCallback, useEffect, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { api } from "../../services/api";

type Election = { _id: string; title: string; state: string };
type Voter = {
  _id: string;
  fullName: string;
  email: string;
  voterId: string;
  state: string;
  isActive: boolean;
  hasVoted: boolean;
  votedAt: string | null;
};

export function VoterTrackerPage() {
  const [elections, setElections] = useState<Election[]>([]);
  const [electionId, setElectionId] = useState("");
  const [voters, setVoters] = useState<Voter[]>([]);
  const [summary, setSummary] = useState({ totalVoters: 0, voted: 0, pending: 0 });
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Voter | null>(null);
  const [search, setSearch] = useState("");
  const [voteFilter, setVoteFilter] = useState<"all" | "voted" | "pending">("all");
  const [accountFilter, setAccountFilter] = useState<"all" | "active" | "inactive">("all");

  const loadElections = useCallback(async () => {
    const res = await api.get("/api/elections");
    setElections(res.data.elections);
    if (!electionId && res.data.elections?.[0]?._id) setElectionId(res.data.elections[0]._id);
  }, [electionId]);

  const loadTracker = useCallback(async () => {
    if (!electionId) return;
    const res = await api.get("/api/monitoring/voter-tracker", { params: { electionId } });
    setVoters(res.data.voters);
    setSummary(res.data.totals);
  }, [electionId]);

  useEffect(() => {
    loadElections();
  }, [loadElections]);

  useEffect(() => {
    loadTracker();
  }, [loadTracker]);

  async function saveVoter() {
    if (!editing) return;
    setError(null);
    try {
      await api.put(`/api/admins/voters/${editing._id}`, {
        fullName: editing.fullName,
        email: editing.email,
        voterId: editing.voterId,
        state: editing.state,
        isActive: editing.isActive,
      });
      setEditing(null);
      await loadTracker();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update voter");
    }
  }

  async function removeVoter(id: string) {
    setError(null);
    try {
      await api.delete(`/api/admins/voters/${id}`);
      await loadTracker();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete voter");
    }
  }

  const filteredVoters = voters.filter((v) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      v.fullName.toLowerCase().includes(q) ||
      v.email.toLowerCase().includes(q) ||
      v.voterId.toLowerCase().includes(q);
    const matchesVote = voteFilter === "all" || (voteFilter === "voted" ? v.hasVoted : !v.hasVoted);
    const matchesAccount = accountFilter === "all" || (accountFilter === "active" ? v.isActive : !v.isActive);
    return matchesSearch && matchesVote && matchesAccount;
  });

  return (
    <div className="grid gap-6">
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-lg font-extrabold text-slate-900">Voter Tracker</div>
            <div className="text-sm text-slate-500">Track participation and manage voter profiles.</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search voter" />
            <select
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
              value={voteFilter}
              onChange={(e) => setVoteFilter(e.target.value as typeof voteFilter)}
            >
              <option value="all">All Vote Status</option>
              <option value="voted">Voted</option>
              <option value="pending">Pending</option>
            </select>
            <select
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value as typeof accountFilter)}
            >
              <option value="all">All Accounts</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <select
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
              value={electionId}
              onChange={(e) => setElectionId(e.target.value)}
            >
              {elections.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.title} - {e.state}
                </option>
              ))}
            </select>
            <Button variant="secondary" onClick={loadTracker} disabled={!electionId}>
              Refresh
            </Button>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Card className="p-4"><div className="text-xs text-slate-500 font-semibold">TOTAL VOTERS</div><div className="text-2xl font-extrabold text-slate-900 mt-2">{summary.totalVoters}</div></Card>
          <Card className="p-4"><div className="text-xs text-slate-500 font-semibold">VOTED</div><div className="text-2xl font-extrabold text-emerald-700 mt-2">{summary.voted}</div></Card>
          <Card className="p-4"><div className="text-xs text-slate-500 font-semibold">PENDING</div><div className="text-2xl font-extrabold text-amber-700 mt-2">{summary.pending}</div></Card>
        </div>
      </Card>

      {error ? <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{error}</div> : null}

      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs font-bold text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Voter ID</th>
                <th className="py-3 pr-4">State</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Vote</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredVoters.map((v) => (
                <tr key={v._id} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-semibold text-slate-900">{v.fullName}</td>
                  <td className="py-3 pr-4 text-slate-700">{v.email}</td>
                  <td className="py-3 pr-4 text-slate-700">{v.voterId}</td>
                  <td className="py-3 pr-4 text-slate-700">{v.state}</td>
                  <td className="py-3 pr-4">{v.isActive ? "Active" : "Inactive"}</td>
                  <td className="py-3 pr-4">{v.hasVoted ? `Voted (${new Date(v.votedAt || "").toLocaleString()})` : "Pending"}</td>
                  <td className="py-3 text-right">
                    <div className="inline-flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => setEditing(v)}>Update</Button>
                      <Button size="sm" variant="danger" onClick={() => removeVoter(v._id)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredVoters.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-sm text-slate-500">
                    No voters match current filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>

      {editing ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4">
          <Card className="w-full max-w-xl p-6">
            <div className="text-lg font-extrabold text-slate-900">Update Voter Profile</div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <Input label="Full Name" value={editing.fullName} onChange={(e) => setEditing({ ...editing, fullName: e.target.value })} />
              <Input label="Email" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} />
              <Input label="Voter ID" value={editing.voterId} onChange={(e) => setEditing({ ...editing, voterId: e.target.value })} />
              <Input label="State" value={editing.state} onChange={(e) => setEditing({ ...editing, state: e.target.value })} />
            </div>
            <label className="mt-3 inline-flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={editing.isActive} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} />
              Active account
            </label>
            <div className="mt-6 flex gap-3">
              <Button onClick={saveVoter}>Save</Button>
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
