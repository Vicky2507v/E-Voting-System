import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, Download, PieChart as PieChartIcon, RefreshCw, Trophy, Vote } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { PageHeader } from "../../components/ui/PageHeader";
import { Select } from "../../components/ui/Select";
import { Skeleton } from "../../components/ui/Skeleton";
import { StatCard } from "../../components/ui/StatCard";
import { useAdminSocket } from "../../hooks/useAdminSocket";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { api, downloadAuthenticatedPdf } from "../../services/api";
import { formatStatusLabel } from "../../utils/format";

type Election = { _id: string; title: string; state: string; status: string };
type CandidateStat = { _id: string; candidateName: string; partyName: string; voteCount: number };

const COLORS = ["#2563eb", "#06b6d4", "#10b981", "#f59e0b", "#f43f5e"];

export function ResultsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [elections, setElections] = useState<Election[]>([]);
  const [electionId, setElectionId] = useState("");
  const [totalVotes, setTotalVotes] = useState(0);
  const [byCandidate, setByCandidate] = useState<CandidateStat[]>([]);
  const [loadingElections, setLoadingElections] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadElections = useCallback(async () => {
    setLoadingElections(true);
    try {
      const res = await api.get("/api/elections");
      setElections(res.data.elections);
      if (!electionId && res.data.elections?.[0]?._id) setElectionId(res.data.elections[0]._id);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Unable to load elections");
    } finally {
      setLoadingElections(false);
    }
  }, [electionId]);

  const loadStats = useCallback(async () => {
    if (!electionId) {
      setLoadingStats(false);
      return;
    }

    setLoadingStats(true);
    setError(null);
    try {
      const res = await api.get(`/api/monitoring/elections/${electionId}`);
      setTotalVotes(res.data.totalVotes);
      setByCandidate(res.data.byCandidate);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Unable to load result analytics");
    } finally {
      setLoadingStats(false);
    }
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

  const activeElection = elections.find((e) => e._id === electionId) || null;
  const pieData = useMemo(() => byCandidate.map((c) => ({ name: c.candidateName, value: c.voteCount })), [byCandidate]);
  const leadingCandidate = byCandidate[0] || null;

  async function downloadElectionPdf() {
    if (!electionId) return;
    try {
      await downloadAuthenticatedPdf(`/api/monitoring/elections/${electionId}/results.pdf`, `results-${electionId}.pdf`);
      showToast({ tone: "success", title: "PDF downloaded" });
    } catch (err: any) {
      showToast({ tone: "error", title: "Download failed", description: err?.message });
    }
  }

  async function downloadStatePdf() {
    try {
      await downloadAuthenticatedPdf("/api/monitoring/results/state-summary.pdf", "results-by-state.pdf");
      showToast({ tone: "success", title: "PDF downloaded" });
    } catch (err: any) {
      showToast({ tone: "error", title: "Download failed", description: err?.message });
    }
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Results"
        description="Totals by election. Export a PDF for the current election or (super admin) all states."
        actions={
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-end">
            <div className="w-full min-w-[220px] sm:w-72">
              <Select label="Election" value={electionId} onChange={(e) => setElectionId(e.target.value)} disabled={loadingElections}>
                {elections.map((e) => (
                  <option key={e._id} value={e._id}>
                    {e.title} ({e.state})
                  </option>
                ))}
              </Select>
            </div>
            <Button variant="secondary" onClick={loadStats} loading={loadingStats} className="h-10 rounded-lg border-neutral-200">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            <Button variant="secondary" onClick={downloadElectionPdf} disabled={!electionId} className="h-10 rounded-lg border-neutral-200">
              <Download className="h-4 w-4" />
              PDF (election)
            </Button>
            {user?.role === "SUPER_ADMIN" ? (
              <Button variant="secondary" onClick={downloadStatePdf} className="h-10 rounded-lg border-neutral-200">
                <Download className="h-4 w-4" />
                PDF (by state)
              </Button>
            ) : null}
          </div>
        }
      />

      {error ? (
        <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
          {error}
        </div>
      ) : null}

      {loadingStats ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Card key={index} className="p-6 border-neutral-100 shadow-sm">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-5 h-10 w-24" />
                <Skeleton className="mt-4 h-12 w-12 !rounded-lg" />
              </Card>
            ))}
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="p-6 border-neutral-100 shadow-sm">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="mt-3 h-4 w-60" />
              <Skeleton className="mt-8 h-72 w-full !rounded-lg" />
            </Card>
            <Card className="p-6 border-neutral-100 shadow-sm">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="mt-3 h-4 w-60" />
              <Skeleton className="mt-8 h-72 w-full !rounded-lg" />
            </Card>
          </div>
        </>
      ) : !activeElection ? (
        <div className="py-20">
          <EmptyState
            icon={BarChart3}
            title="Awaiting Registry Selection"
            description="Please select a certified election cycle to view live tabulation analytics and standings."
          />
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Verified Turnout"
              value={totalVotes}
              detail={`${activeElection.title}`}
              icon={Vote}
              accent="brand"
            />
            <StatCard
              label="Certified Roster"
              value={byCandidate.length}
              detail={`Status: ${formatStatusLabel(activeElection.status)}`}
              icon={PieChartIcon}
              accent="secondary"
            />
            <StatCard
              label="Projected Leader"
              value={leadingCandidate ? leadingCandidate.candidateName : "--"}
              detail={leadingCandidate ? `${leadingCandidate.voteCount} Ballots Registered` : "Registry Pending"}
              icon={Trophy}
              accent="success"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
              <div className="p-6 sm:p-8">
                <div className="border-b border-neutral-100 pb-6 mb-8">
                  <h3 className="text-xl font-bold text-neutral-900">Ballot Distribution</h3>
                  <p className="mt-1 text-sm font-medium text-neutral-500">Cryptographic share by candidate.</p>
                </div>

                <div className="h-80 w-full">
                  {pieData.length === 0 ? (
                    <EmptyState
                      icon={PieChartIcon}
                      title="Registry Analysis Pending"
                      description="Distribution metrics will populate as ballots are successfully recorded on the ledger."
                    />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Tooltip 
                          contentStyle={{ 
                            borderRadius: '12px', 
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                            fontSize: '12px',
                            fontWeight: 'bold'
                          }}
                        />
                        <Pie 
                          data={pieData} 
                          dataKey="value" 
                          nameKey="name" 
                          outerRadius={100} 
                          innerRadius={60}
                          paddingAngle={5}
                        >
                          {pieData.map((_, idx) => (
                            <Cell key={idx} fill={COLORS[idx % COLORS.length]} stroke="rgba(255,255,255,0.2)" strokeWidth={2} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </Card>

            <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
               <div className="p-6 sm:p-8">
                <div className="border-b border-neutral-100 pb-6 mb-8">
                  <h3 className="text-xl font-bold text-neutral-900">Candidate Standings</h3>
                  <p className="mt-1 text-sm font-medium text-neutral-500">Live ranking registry based on tabulated ballots.</p>
                </div>

                <div className="h-80 w-full">
                  {byCandidate.length === 0 ? (
                    <EmptyState
                      icon={BarChart3}
                      title="Registry Empty"
                      description="Candidate standings will populate once certified competitors are added to this cycle."
                    />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={byCandidate} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <XAxis 
                          dataKey="candidateName" 
                          tickLine={false} 
                          axisLine={false} 
                          tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 600 }}
                          dy={10}
                        />
                        <YAxis 
                          tickLine={false} 
                          axisLine={false} 
                          tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 600 }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            borderRadius: '12px', 
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                            fontSize: '12px',
                            fontWeight: 'bold'
                          }}
                          cursor={{ fill: '#f8fafc' }}
                        />
                        <Bar 
                          dataKey="voteCount" 
                          fill="#0f172a" 
                          radius={[6, 6, 0, 0]} 
                          barSize={40}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </Card>
          </div>

          <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
            <div className="p-6 sm:p-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
                <div>
                  <h3 className="text-xl font-bold text-neutral-900">Detailed Tabulation Registry</h3>
                  <p className="mt-1 text-sm font-medium text-neutral-500">Official ranked totals for every certified candidate in the current cycle.</p>
                </div>
                <Badge tone="brand" className="h-7 !px-4 !rounded-lg">{formatStatusLabel(activeElection.status)}</Badge>
              </div>

              {byCandidate.length === 0 ? (
                <div className="py-12">
                  <EmptyState
                    icon={Trophy}
                    title="No Rankings Available"
                    description="Formal rankings will populate once the cycle has registered ballots."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto -mx-6 sm:-mx-8">
                  <div className="inline-block min-w-full align-middle px-6 sm:px-8">
                    <table className="min-w-full">
                      <thead>
                        <tr className="border-b border-neutral-100">
                          <th className="py-4 pr-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-left">Rank</th>
                          <th className="py-4 pr-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-left">Candidate Name</th>
                          <th className="py-4 pr-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-left">Party Membership</th>
                          <th className="py-4 pr-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-left">Total Ballots</th>
                          <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-right">Vote Share</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-50">
                        {byCandidate.map((candidate, index) => {
                          const share = totalVotes > 0 ? ((candidate.voteCount / totalVotes) * 100).toFixed(1) : "0.0";
                          return (
                            <tr key={candidate._id} className="group hover:bg-neutral-50/50 transition-colors">
                              <td className="py-5 pr-4">
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-100 text-sm font-bold text-neutral-600 group-hover:bg-brand-900 group-hover:text-white transition-all">
                                  {index + 1}
                                </div>
                              </td>
                              <td className="py-5 pr-4">
                                <div className="text-sm font-bold text-neutral-900">{candidate.candidateName}</div>
                              </td>
                              <td className="py-5 pr-4">
                                <div className="text-xs font-bold text-neutral-400 uppercase tracking-widest">{candidate.partyName}</div>
                              </td>
                              <td className="py-5 pr-4">
                                <div className="text-sm font-bold text-neutral-800">{candidate.voteCount.toLocaleString()}</div>
                              </td>
                              <td className="py-5 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-neutral-100 hidden sm:block">
                                    <div 
                                      className="h-full bg-brand-900 transition-all duration-1000" 
                                      style={{ width: `${share}%` }}
                                    />
                                  </div>
                                  <span className="text-sm font-bold text-brand-900 w-12">{share}%</span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
