import { useCallback, useEffect, useMemo, useState } from "react";
import { MapPin, Pause, Play, RefreshCw, ShieldCheck, SquareSlash } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { PageHeader } from "../../components/ui/PageHeader";
import { Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { useAdminSocket } from "../../hooks/useAdminSocket";
import { api } from "../../services/api";
import { formatDateTime, formatStatusLabel } from "../../utils/format";

type Election = {
  _id: string;
  title: string;
  state: string;
  startDate: string;
  endDate: string;
  status: "upcoming" | "active" | "paused" | "closed";
  locked: boolean;
};

function getStatusTone(status: Election["status"]) {
  switch (status) {
    case "active":
      return "success";
    case "paused":
      return "warning";
    case "closed":
      return "danger";
    default:
      return "secondary";
  }
}

export function ElectionsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<Election[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [stateName, setStateName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const canManage = useMemo(() => user?.role === "ADMIN" || user?.role === "SUPER_ADMIN", [user]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/api/elections");
      setItems(res.data.elections);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Unable to load elections");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useAdminSocket(
    useCallback(() => {
      load();
    }, [load])
  );

  async function create() {
    setError(null);
    setSaving(true);
    try {
      const res = await api.post("/api/elections", { title, state: stateName, startDate, endDate });
      setItems((s) => [res.data.election, ...s]);
      setTitle("");
      setStateName("");
      setStartDate("");
      setEndDate("");
      showToast({ tone: "success", title: "Election created", description: "The new election is now available in the lifecycle list." });
    } catch (err: any) {
      const message = err?.response?.data?.message || "Failed to create election";
      setError(message);
      showToast({ tone: "error", title: "Unable to create election", description: message });
    } finally {
      setSaving(false);
    }
  }

  async function action(id: string, act: "pause" | "resume" | "end-early") {
    setError(null);
    setActionId(`${id}-${act}`);
    try {
      await api.post(`/api/elections/${id}/${act}`);
      await load();
      showToast({ tone: "success", title: "Election updated", description: `Election action "${act}" completed successfully.` });
    } catch (err: any) {
      const message = err?.response?.data?.message || "Action failed";
      setError(message);
      showToast({ tone: "error", title: "Unable to update election", description: message });
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Lifecycle Operations"
        title="Election Registry & Schedule"
        description="Configure new election cycles, monitor active polls, and manage the system lifecycle across all valid jurisdictions."
        actions={
          <Button variant="secondary" onClick={load} loading={loading} className="!rounded-lg h-10 shadow-sm">
            <RefreshCw className="h-4 w-4" />
            <span>Sync Registry</span>
          </Button>
        }
      />

      {canManage ? (
        <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
          <div className="bg-neutral-50/50 p-6 sm:p-8 border-b border-neutral-100">
            <div className="flex items-center gap-4">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-950 text-white shadow-lg shadow-brand-950/20">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-neutral-900">Provision New Election</h2>
                <p className="mt-1 text-sm font-medium text-neutral-500">Authorized personnel can initialize cryptographic election cycles.</p>
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2 xl:grid-cols-4">
              <Input label="Registry Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. 2026 Federal Primary" className="!rounded-lg" />
              <Input label="Target Jurisdiction" value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="e.g. California" className="!rounded-lg" />
              <Input label="Poll Opening" type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="!rounded-lg" />
              <Input label="Poll Closure" type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="!rounded-lg" />
            </div>

            <div className="mt-8 flex justify-end">
              <Button onClick={create} loading={saving} disabled={!title || !stateName || !startDate || !endDate} className="min-w-[180px] !rounded-lg font-bold shadow-lg shadow-brand-900/10">
                Register Election
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-danger-200 bg-danger-50/50 px-5 py-4 text-sm font-bold text-danger-800">
          OPERATIONAL ERROR: {error}
        </div>
      ) : null}

      <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold text-neutral-900">Active Registry</h3>
              <p className="mt-1 text-sm font-medium text-neutral-500">Official list of all recognized election cycles and their statuses.</p>
            </div>
            <Badge tone="brand" className="h-7 !px-4 !rounded-lg">{items.length} Registered Cycles</Badge>
          </div>

          {loading ? (
            <div className="grid gap-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Card key={index} className="p-6 border-neutral-100 shadow-sm">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="mt-3 h-4 w-32" />
                  <Skeleton className="mt-6 h-12 w-full !rounded-lg" />
                </Card>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={ShieldCheck}
                title="Registry Empty"
                description="No election cycles found in the system. Use the provisioner above to start a new cycle."
              />
            </div>
          ) : (
            <div className="overflow-x-auto -mx-6 sm:-mx-8">
              <div className="inline-block min-w-full align-middle px-6 sm:px-8">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-neutral-100">
                      <th className="py-4 pr-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-left">Election Details</th>
                      <th className="py-4 pr-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-left">Jurisdiction</th>
                      <th className="py-4 pr-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-left">Integrity Status</th>
                      <th className="py-4 pr-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-left">Time Window</th>
                      <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-right">Procedures</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-50">
                    {items.map((e) => (
                      <tr key={e._id} className="group hover:bg-neutral-50/50 transition-colors">
                        <td className="py-5 pr-4">
                          <div className="text-sm font-bold text-neutral-900">{e.title}</div>
                          <div className="mt-1 text-[10px] font-bold text-neutral-400 uppercase tracking-tight">ID: {e._id.slice(-8).toUpperCase()}</div>
                        </td>
                        <td className="py-5 pr-4">
                          <div className="flex items-center gap-2 text-sm font-semibold text-neutral-600">
                            <MapPin className="h-3.5 w-3.5" />
                            {e.state}
                          </div>
                        </td>
                        <td className="py-5 pr-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone={getStatusTone(e.status)} className="!rounded-md">{formatStatusLabel(e.status)}</Badge>
                            {e.locked ? <Badge tone="danger" className="!rounded-md">Locked</Badge> : null}
                          </div>
                        </td>
                        <td className="py-5 pr-4">
                          <div className="text-[11px] font-semibold text-neutral-500 space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="w-8 uppercase text-[9px] font-bold text-neutral-400">From</span>
                              {formatDateTime(e.startDate)}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="w-8 uppercase text-[9px] font-bold text-neutral-400">To</span>
                              {formatDateTime(e.endDate)}
                            </div>
                          </div>
                        </td>
                        <td className="py-5 text-right">
                          <div className="flex justify-end gap-2">
                            {e.status === "active" ? (
                              <Button
                                size="icon"
                                variant="secondary"
                                className="!h-9 !w-9 !rounded-lg border-neutral-200"
                                loading={actionId === `${e._id}-pause`}
                                onClick={() => action(e._id, "pause")}
                                disabled={e.locked}
                              >
                                <Pause className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button
                                size="icon"
                                variant="secondary"
                                className="!h-9 !w-9 !rounded-lg border-neutral-200"
                                loading={actionId === `${e._id}-resume`}
                                onClick={() => action(e._id, "resume")}
                                disabled={e.locked || e.status === "closed"}
                              >
                                <Play className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              size="icon"
                              variant="danger"
                              className="!h-9 !w-9 !rounded-lg"
                              loading={actionId === `${e._id}-end-early`}
                              onClick={() => action(e._id, "end-early")}
                              disabled={e.locked || e.status === "closed"}
                            >
                              <SquareSlash className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
