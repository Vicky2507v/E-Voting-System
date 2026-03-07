import { useCallback, useEffect, useState } from "react";
import { Card } from "../../components/ui/Card";
import { api } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useAdminSocket } from "../../hooks/useAdminSocket";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Metrics = {
  totalVotes: number;
  activeElections: number;
  totalElections: number;
  totalCandidates: number;
};

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<Metrics | null>(null);

  const load = useCallback(async () => {
    if (!user || user.role === "VOTER") return;
    const res = await api.get("/api/monitoring/dashboard");
    setMetrics(res.data.metrics);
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
            <div className="text-sm text-slate-500">Updates stream live via Socket.io for Admin & Super Admin.</div>
          </div>
        </div>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#ea580c" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

