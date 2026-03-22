import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, Users } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { PageHeader } from "../../components/ui/PageHeader";
import { Select } from "../../components/ui/Select";
import { Skeleton } from "../../components/ui/Skeleton";
import { useToast } from "../../contexts/ToastContext";
import { useAuth } from "../../contexts/AuthContext";
import { api } from "../../services/api";
import { formatDateTime } from "../../utils/format";

type Voter = { _id: string; fullName: string; email: string; voterId: string; state: string; createdAt: string };
type Pagination = { page: number; limit: number; total: number; pages: number };

export function VotersPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isSuper = user?.role === "SUPER_ADMIN";
  const [voters, setVoters] = useState<Voter[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: page.toString() });
      if (search) params.set("search", search);
      if (isSuper && stateFilter) params.set("state", stateFilter);
      const res = await api.get("/api/admins/voters?" + params);
      setVoters(res.data.voters);
      setPagination(res.data.pagination);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Unable to load voters");
      showToast({ tone: "error", title: "Load failed", description: error });
    } finally {
      setLoading(false);
    }
  }, [page, search, stateFilter, isSuper]);

  useEffect(() => {
    load();
  }, [load]);

  const states = ["California", "Texas", "Florida", "New York"]; // Example, from elections or static

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Voters"
        description="Filter voters by state and search by name/email. Paginated for large datasets."
        actions={
          <Button variant="secondary" onClick={load} loading={loading} className="!rounded-lg h-10 shadow-sm">
            <RefreshCw className="h-4 w-4" />
            <span>Refresh</span>
          </Button>
        }
      />

      <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
        <div className="bg-neutral-50/50 p-6 sm:p-8 border-b border-neutral-100">
          <div className="grid gap-4 lg:grid-cols-4">
            <Input label="Search name, email, voter ID" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Type to search..." className="!rounded-lg" />
            {isSuper ? (
              <Select label="State" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
                <option value="">All states</option>
                {states.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            ) : null}
            <div className="lg:col-span-2" />
          </div>
        </div>
      </Card>

      {error ? (
        <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
          {error}
        </div>
      ) : null}

      <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold text-neutral-900">Voter Directory</h3>
              <p className="mt-1 text-sm font-medium text-neutral-500">Registered voters {isSuper ? "across all states" : `in ${user?.state}`}</p>
            </div>
            <Badge tone="brand" className="h-7 !px-4 !rounded-lg">
              {pagination ? pagination.total : 0} Total voters
            </Badge>
          </div>

          {loading ? (
            <div className="grid gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4 border rounded-lg border-neutral-100">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
              ))}
            </div>
          ) : voters.length === 0 ? (
            <EmptyState icon={Users} title="No voters" description="No voters match the current filters." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-neutral-100">
                <thead>
                  <tr>
                    <th className="py-3 text-left text-xs font-bold uppercase tracking-wider text-neutral-400">Name</th>
                    <th className="py-3 text-left text-xs font-bold uppercase tracking-wider text-neutral-400">Email</th>
                    <th className="py-3 text-left text-xs font-bold uppercase tracking-wider text-neutral-400">Voter ID</th>
                    <th className="py-3 text-left text-xs font-bold uppercase tracking-wider text-neutral-400">State</th>
                    <th className="py-3 text-left text-xs font-bold uppercase tracking-wider text-neutral-400">Status</th>
                    <th className="py-3 text-left text-xs font-bold uppercase tracking-wider text-neutral-400">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-50">
                  {voters.map((v) => (
                    <tr key={v._id} className="hover:bg-neutral-50">
                      <td className="py-4">
                        <div className="font-medium text-neutral-900">{v.fullName}</div>
                      </td>
                      <td className="py-4 text-sm text-neutral-600">{v.email || "—"}</td>
                      <td className="py-4 text-sm font-mono text-neutral-900">{v.voterId}</td>
                      <td className="py-4">
                        <Badge className="text-xs">{v.state}</Badge>
                      </td>
                      <td className="py-4">
                        <Badge tone="success" className="text-xs">Active</Badge>
                      </td>
                      <td className="py-4 text-sm text-neutral-600">{formatDateTime(v.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pagination && (
            <div className="mt-8 flex items-center justify-between">
              <div className="text-sm text-neutral-600">
                Page {pagination.page} of {pagination.pages} ({pagination.total} voters)
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>
                  Previous
                </Button>
                <Button variant="secondary" size="sm" disabled={page === pagination.pages} onClick={() => setPage(page + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

