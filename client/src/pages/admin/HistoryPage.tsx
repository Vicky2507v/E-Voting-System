import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { api } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";

type ElectionHistoryItem = {
  _id: string;
  title: string;
  state: string;
  startDate: string;
  endDate: string;
  deletedAt?: string;
};

export function HistoryPage() {
  const { user } = useAuth();
  const canView = useMemo(() => user?.role === "ADMIN" || user?.role === "SUPER_ADMIN", [user]);
  const [items, setItems] = useState<ElectionHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.get("/api/elections/history");
      setItems(res.data.elections || []);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load history");
    }
  }, []);

  useEffect(() => {
    if (canView) load();
  }, [canView, load]);

  const filtered = items.filter((e) => {
    const q = search.trim().toLowerCase();
    return !q || e.title.toLowerCase().includes(q) || e.state.toLowerCase().includes(q);
  });

  if (!canView) return null;

  return (
    <div className="grid gap-6">
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-lg font-extrabold text-slate-900">History</div>
            <div className="text-sm text-slate-500">Deleted elections are stored here for audit and reference.</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title or state" />
            <Button variant="secondary" onClick={load}>
              Refresh
            </Button>
          </div>
        </div>

        {error ? <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{error}</div> : null}

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs font-bold text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-3 pr-4">Title</th>
                <th className="py-3 pr-4">State</th>
                <th className="py-3 pr-4">Start</th>
                <th className="py-3 pr-4">End</th>
                <th className="py-3 pr-4">Deleted</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e._id} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-semibold text-slate-900">{e.title}</td>
                  <td className="py-3 pr-4 text-slate-700">{e.state}</td>
                  <td className="py-3 pr-4 text-slate-600">{new Date(e.startDate).toLocaleString()}</td>
                  <td className="py-3 pr-4 text-slate-600">{new Date(e.endDate).toLocaleString()}</td>
                  <td className="py-3 pr-4 text-slate-600">{e.deletedAt ? new Date(e.deletedAt).toLocaleString() : "-"}</td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                    No history yet.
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

