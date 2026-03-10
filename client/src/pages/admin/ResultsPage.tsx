import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { api } from "../../services/api";
import { useAdminSocket } from "../../hooks/useAdminSocket";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Election = { _id: string; title: string; state: string; status: string };
type CandidateStat = { _id: string; candidateName: string; partyName: string; voteCount: number };

const COLORS = ["#ea580c", "#64748b", "#10b981", "#8b5cf6", "#ef4444"];

export function ResultsPage() {
  const [elections, setElections] = useState<Election[]>([]);
  const [electionId, setElectionId] = useState("");
  const [totalVotes, setTotalVotes] = useState(0);
  const [byCandidate, setByCandidate] = useState<CandidateStat[]>([]);
  const [graphType, setGraphType] = useState<"pie" | "bar" | "both">("both");
  const [search, setSearch] = useState("");

  const loadElections = useCallback(async () => {
    const res = await api.get("/api/elections");
    setElections(res.data.elections);
    if (!electionId && res.data.elections?.[0]?._id) setElectionId(res.data.elections[0]._id);
  }, [electionId]);

  const loadStats = useCallback(async () => {
    if (!electionId) return;
    const res = await api.get(`/api/monitoring/elections/${electionId}`);
    setTotalVotes(res.data.totalVotes);
    setByCandidate(res.data.byCandidate);
  }, [electionId]);

  useEffect(() => {
    loadElections();
  }, [loadElections]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useAdminSocket(
    useCallback(
      (event, payload) => {
        if (event === "vote_cast" && payload?.electionId === electionId) loadStats();
      },
      [electionId, loadStats]
    )
  );

  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return byCandidate;
    return byCandidate.filter((c) => c.candidateName.toLowerCase().includes(q) || c.partyName.toLowerCase().includes(q));
  }, [byCandidate, search]);
  const pieData = useMemo(() => filteredCandidates.map((c) => ({ name: c.candidateName, value: c.voteCount })), [filteredCandidates]);

  return (
    <div className="grid gap-6">
      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-lg font-extrabold text-slate-900">Results Visualization</div>
            <div className="text-sm text-slate-500">Pie + bar charts update in real time for Admin/Super Admin.</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search candidate or party" />
            <select
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
              value={graphType}
              onChange={(e) => setGraphType(e.target.value as "pie" | "bar" | "both")}
            >
              <option value="both">Both Graphs</option>
              <option value="pie">Pie Only</option>
              <option value="bar">Bar Only</option>
            </select>
            <select
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
              value={electionId}
              onChange={(e) => setElectionId(e.target.value)}
            >
              {elections.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.title} — {e.state}
                </option>
              ))}
            </select>
            <Button variant="secondary" onClick={loadStats} disabled={!electionId}>
              Refresh
            </Button>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Card className="p-4 md:col-span-1">
            <div className="text-xs font-semibold text-slate-500">TOTAL VOTES</div>
            <div className="mt-2 text-3xl font-extrabold text-slate-900">{totalVotes}</div>
            {graphType !== "bar" ? (
              <div className="mt-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip />
                    <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90}>
                      {pieData.map((_, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : null}
          </Card>

          <Card className="p-4 md:col-span-2">
            <div className="text-xs font-semibold text-slate-500">CANDIDATE STANDINGS</div>
            {graphType !== "pie" ? (
              <div className="mt-3 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={filteredCandidates}>
                    <XAxis dataKey="candidateName" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Bar dataKey="voteCount" fill="#ea580c" radius={[10, 10, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : null}
          </Card>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs font-bold text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-3 pr-4">Candidate</th>
                <th className="py-3 pr-4">Party</th>
                <th className="py-3 pr-4">Votes</th>
              </tr>
            </thead>
            <tbody>
              {filteredCandidates.map((row) => (
                <tr key={row._id} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-semibold text-slate-900">{row.candidateName}</td>
                  <td className="py-3 pr-4 text-slate-700">{row.partyName}</td>
                  <td className="py-3 pr-4 font-bold text-brand-700">{row.voteCount}</td>
                </tr>
              ))}
              {filteredCandidates.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-sm text-slate-500">
                    No candidates match current filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
