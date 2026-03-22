import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowRight, BarChart3, ShieldCheck, Users, Vote } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { PageHeader } from "../../components/ui/PageHeader";
import { Skeleton } from "../../components/ui/Skeleton";
import { StatCard } from "../../components/ui/StatCard";
import { useAuth } from "../../contexts/AuthContext";
import { useAdminSocket } from "../../hooks/useAdminSocket";
import { api } from "../../services/api";

type Metrics = {
  totalVotes: number;
  activeElections: number;
  totalElections: number;
  totalCandidates: number;
};

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user || user.role === "VOTER") {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/api/monitoring/dashboard");
      setMetrics(res.data.metrics);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Unable to load dashboard metrics");
    } finally {
      setLoading(false);
    }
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
      <div className="grid gap-6">
        <PageHeader
          title="Home"
          description="Cast your vote from the ballot page when an election is open in your state."
          actions={
            <Link to="/app/ballot">
              <Button className="h-10 rounded-lg">
                <span>Go to ballot</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          }
        />

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="border-neutral-200/80 p-6 shadow-sm">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand-50 text-brand-900">
              <Vote className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-neutral-900">Voting</h3>
            <p className="mt-2 text-sm text-neutral-600">Review candidates, then confirm your choice once.</p>
          </Card>

          <Card className="border-neutral-200/80 p-6 shadow-sm">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-50 text-emerald-800">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-neutral-900">Receipt</h3>
            <p className="mt-2 text-sm text-neutral-600">After voting, download your PDF receipt from the ballot screen.</p>
          </Card>
        </div>
      </div>
    );
  }

  const chartData = metrics
    ? [
        { name: "Turnout", value: metrics.totalVotes },
        { name: "Registry", value: metrics.totalCandidates },
        { name: "Active", value: metrics.activeElections },
        { name: "Total", value: metrics.totalElections },
      ]
    : [];

  return (
    <div className="grid gap-6">
      <PageHeader title="Dashboard" description="Election activity at a glance." />

      {error ? (
        <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
          {error}
        </div>
      ) : null}

      {loading && !metrics ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Card key={index} className="p-6 border-neutral-100 shadow-sm">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-5 h-10 w-24" />
                <Skeleton className="mt-4 h-12 w-12 !rounded-lg" />
              </Card>
            ))}
          </div>
          <Card className="p-6 border-neutral-100 shadow-sm">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="mt-3 h-4 w-72" />
            <Skeleton className="mt-8 h-80 w-full !rounded-lg" />
          </Card>
        </>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Votes cast" value={metrics?.totalVotes ?? 0} detail="All elections" icon={Vote} accent="brand" />
            <StatCard label="Active elections" value={metrics?.activeElections ?? 0} detail="Live or paused" icon={Activity} accent="success" />
            <StatCard label="Total elections" value={metrics?.totalElections ?? 0} detail="Configured" icon={ShieldCheck} accent="secondary" />
            <StatCard label="Candidates" value={metrics?.totalCandidates ?? 0} detail="Across elections" icon={Users} accent="warning" />
          </div>

          <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
            <div className="bg-white p-6 sm:p-8">
              <div className="mb-6 flex flex-col gap-2 border-b border-neutral-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-lg font-semibold text-neutral-900">Overview chart</h3>
                <Badge tone="brand">Live updates</Badge>
              </div>

              <div className="h-80 w-full">
                {chartData.length === 0 ? (
                  <EmptyState icon={BarChart3} title="No data yet" description="Metrics appear when elections and votes exist." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis 
                        dataKey="name" 
                        tickLine={false} 
                        axisLine={false} 
                        tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }}
                        dy={10}
                      />
                      <YAxis 
                        tickLine={false} 
                        axisLine={false} 
                        tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }}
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
                        dataKey="value" 
                        fill="#0f172a" 
                        radius={[6, 6, 0, 0]} 
                        barSize={60}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
