import { useCallback, useEffect, useState } from "react";
import { Card } from "../../components/ui/Card";
import { api } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useAdminSocket } from "../../hooks/useAdminSocket";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Metrics = {
  totalVotes: number;
  activeElections: number;
  totalElections: number;
  totalCandidates: number;
};
type StateSummary = {
  state: string;
  totalVotes: number;
  activeElections: number;
  totalElections: number;
  totalCandidates: number;
};

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [byState, setByState] = useState<StateSummary[]>([]);
  const [graphType, setGraphType] = useState<"bar" | "line" | "area">("bar");

  const load = useCallback(async () => {
    if (!user || user.role === "VOTER") return;
    const [dashRes, stateRes] = await Promise.all([api.get("/api/monitoring/dashboard"), api.get("/api/monitoring/state-summary")]);
    setMetrics(dashRes.data.metrics);
    setByState(stateRes.data.byState || []);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  useAdminSocket(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!user) return null;
  if (user.role === "VOTER") {
    return (
      <Card className="p-6">
        <div className="text-lg font-extrabold text-slate-900">Voter Portal</div>
        <div className="mt-1 text-sm text-slate-600">Go to the Ballot page to participate in your state elections.</div>
      </Card>
    );
  }

  const chartData = metrics
    ? [
        { name: "Votes", value: metrics.totalVotes },
        { name: "Candidates", value: metrics.totalCandidates },
        { name: "Active", value: metrics.activeElections },
        { name: "Elections", value: metrics.totalElections },
      ]
    : [];

  const stateChartData = byState.map((s) => ({
    name: s.state,
    votes: s.totalVotes,
    candidates: s.totalCandidates,
  }));

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs font-semibold text-slate-500">TOTAL VOTES CAST</div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{metrics?.totalVotes ?? "—"}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold text-slate-500">ACTIVE ELECTIONS</div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{metrics?.activeElections ?? "—"}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold text-slate-500">TOTAL ELECTIONS</div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{metrics?.totalElections ?? "—"}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold text-slate-500">TOTAL CANDIDATES</div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{metrics?.totalCandidates ?? "—"}</div>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-extrabold text-slate-900">Real-time Monitoring</div>
            <div className="text-sm text-slate-500">Real-time metrics update automatically as votes arrive.</div>
          </div>
          <select
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
            value={graphType}
            onChange={(e) => setGraphType(e.target.value as "bar" | "line" | "area")}
          >
            <option value="bar">Bar Chart</option>
            <option value="line">Line Chart</option>
            <option value="area">Area Chart</option>
          </select>
        </div>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            {graphType === "line" ? (
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="value" stroke="#ea580c" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            ) : graphType === "area" ? (
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="value" stroke="#ea580c" fill="#fdba74" />
              </AreaChart>
            ) : (
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#ea580c" radius={[10, 10, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-extrabold text-slate-900">State-wise Real-time Monitoring</div>
            <div className="text-sm text-slate-500">Live vote and candidate totals by state.</div>
          </div>
        </div>
        <div className="mt-4 h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stateChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="votes" fill="#ea580c" radius={[8, 8, 0, 0]} />
              <Bar dataKey="candidates" fill="#111827" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
