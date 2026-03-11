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
          eyebrow="Voter Portal"
          title="Citizen Dashboard"
          description="Access the secure ballot terminal and track your participation status for the current election cycle."
          actions={
            <Link to="/app/ballot">
              <Button className="!rounded-lg shadow-lg shadow-brand-900/10 font-bold">
                <span>Access Ballot Terminal</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          }
        />

        <div className="grid gap-6 xl:grid-cols-2">
          <Card className="p-8 border-neutral-200/60 shadow-shadow-soft">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-900 shadow-sm">
              <Vote className="h-6 w-6" />
            </div>
            <h3 className="mt-6 text-xl font-bold text-neutral-900">Deliberate Democracy</h3>
            <p className="mt-2 text-sm font-medium leading-relaxed text-neutral-500">
              Our system ensures every voter has a clear view of certified candidates. Multi-step confirmation prevents accidental submissions.
            </p>
          </Card>

          <Card className="p-8 border-neutral-200/60 shadow-shadow-soft">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-success-50 text-success-700 shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="mt-6 text-xl font-bold text-neutral-900">Cryptographic Integrity</h3>
            <p className="mt-2 text-sm font-medium leading-relaxed text-neutral-500">
              Every vote is cryptographically signed and stored on a secure ledger. Your digital receipt serves as your official proof of participation.
            </p>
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
      <PageHeader
        eyebrow="Operations Management"
        title="Admin Command Center"
        description="Global monitoring of turnout metrics, election availability, and candidate coverage across all jurisdictions."
      />

      {error ? (
        <div className="rounded-xl border border-danger-200 bg-danger-50/50 px-5 py-4 text-sm font-bold text-danger-800">
          SYSTEM ERROR: {error}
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
            <StatCard
              label="Turnout Metrics"
              value={metrics?.totalVotes ?? 0}
              detail="Verified ballots recorded."
              icon={Vote}
              accent="brand"
            />
            <StatCard
              label="Active Cycles"
              value={metrics?.activeElections ?? 0}
              detail="Elections currently live."
              icon={Activity}
              accent="success"
            />
            <StatCard
              label="Fleet Integrity"
              value={metrics?.totalElections ?? 0}
              detail="Total configured cycles."
              icon={ShieldCheck}
              accent="secondary"
            />
            <StatCard
              label="Certified Roster"
              value={metrics?.totalCandidates ?? 0}
              detail="Total vetted candidates."
              icon={Users}
              accent="warning"
            />
          </div>

          <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
            <div className="bg-white p-6 sm:p-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-neutral-100 pb-6 mb-8">
                <div>
                  <h3 className="text-xl font-bold text-neutral-900">Election Node Analytics</h3>
                  <p className="mt-1 text-sm font-medium text-neutral-500">
                    Live telemetry stream synchronized via encrypted WebSockets.
                  </p>
                </div>
                <Badge tone="brand" className="h-7 !px-4 !rounded-lg">Real-time Stream</Badge>
              </div>

              <div className="h-80 w-full">
                {chartData.length === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="Awaiting System Activity"
                    description="Turnout telemetry and registry metrics will populate as elections commence."
                  />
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
