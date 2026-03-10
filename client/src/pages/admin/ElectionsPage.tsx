import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { api } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useAdminSocket } from "../../hooks/useAdminSocket";
import { useToast } from "../../contexts/ToastContext";
import { StateSelect } from "../../components/ui/StateSelect";

type Election = {
  _id: string;
  title: string;
  state: string;
  startDate: string;
  endDate: string;
  status: "upcoming" | "active" | "paused" | "closed";
  locked: boolean;
  isReady?: boolean;
};

export function ElectionsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Election[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [stateName, setStateName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | Election["status"]>("all");
  const { showToast } = useToast();

  const canManage = useMemo(() => user?.role === "ADMIN" || user?.role === "SUPER_ADMIN", [user]);

  const load = useCallback(async () => {
    const res = await api.get("/api/elections");
    setItems(res.data.elections);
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
    try {
      const selectedState = user?.role === "ADMIN" ? user.state || stateName : stateName;
      const res = await api.post("/api/elections", { title, state: selectedState, startDate, endDate });
      setItems((s) => [res.data.election, ...s]);
      setTitle("");
      if (user?.role !== "ADMIN") setStateName("");
      setStartDate("");
      setEndDate("");
      showToast("Election created successfully.", "success");
    } catch (err: any) {
      const message = err?.response?.data?.message || "Failed to create election";
      setError(message);
      showToast(message, "error");
    }
  }

  async function action(id: string, act: "pause" | "resume" | "end-early") {
    setError(null);
    try {
      await api.post(`/api/elections/${id}/${act}`);
      await load();
      showToast(`Election ${act} action completed.`, "success");
    } catch (err: any) {
      const message = err?.response?.data?.message || "Action failed";
      setError(message);
      showToast(message, "error");
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await api.delete(`/api/elections/${id}`);
      await load();
      showToast("Election deleted. Moved to history.", "success");
    } catch (err: any) {
      const message = err?.response?.data?.message || "Delete failed";
      setError(message);
      showToast(message, "error");
    }
  }

  const filteredItems = items.filter((e) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || e.title.toLowerCase().includes(q) || e.state.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "all" || e.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="grid gap-6">
      {canManage ? (
        <Card className="p-4">
          <div className="text-lg font-extrabold text-slate-900">Create Election</div>
          <div className="mt-1 text-sm text-slate-500">Title, state restriction, and lifecycle dates.</div>
          <div className="mt-4 grid gap-4 md:grid-cols-4">
            <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="2026 General Election" />
            <StateSelect label="State" value={user?.role === "ADMIN" ? user.state || "" : stateName} onChange={setStateName} disabled={user?.role === "ADMIN"} />
            <Input label="Start" type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Input label="End" type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="mt-4 flex items-center justify-end">
            <Button onClick={create} disabled={!title || !(user?.role === "ADMIN" ? user.state : stateName) || !startDate || !endDate}>
              Save Election
            </Button>
          </div>
          {error ? <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{error}</div> : null}
        </Card>
      ) : null}

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-lg font-extrabold text-slate-900">Elections</div>
            <div className="text-sm text-slate-500">Pause, resume, or end elections early. Closed elections are locked.</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title or state" />
            <select
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            >
              <option value="all">All Status</option>
              <option value="upcoming">Upcoming</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="closed">Closed</option>
            </select>
            <Button variant="secondary" onClick={load}>
              Refresh
            </Button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs font-bold text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-3 pr-4">Title</th>
                <th className="py-3 pr-4">State</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Start</th>
                <th className="py-3 pr-4">End</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((e) => (
                <tr key={e._id} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-semibold text-slate-900">{e.title}</td>
                  <td className="py-3 pr-4 text-slate-700">{e.state}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={
                        "inline-flex rounded-full px-2.5 py-1 text-xs font-bold " +
                        (e.status === "active"
                          ? "bg-emerald-100 text-emerald-800"
                          : e.status === "paused"
                          ? "bg-amber-100 text-amber-800"
                          : e.status === "upcoming"
                          ? "bg-slate-100 text-slate-700"
                          : "bg-rose-100 text-rose-800")
                      }
                    >
                      {e.status}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{new Date(e.startDate).toLocaleString()}</td>
                  <td className="py-3 pr-4 text-slate-600">{new Date(e.endDate).toLocaleString()}</td>
                  <td className="py-3 text-right">
                    <div className="inline-flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => action(e._id, "pause")} disabled={e.locked || e.status !== "active"}>
                        Pause
                      </Button>
                      <Button size="sm" onClick={() => action(e._id, "resume")} disabled={e.locked || e.status !== "paused" || e.isReady === false}>
                        Resume
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => action(e._id, "end-early")} disabled={e.locked}>
                        End Early
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => remove(e._id)} disabled={e.locked || e.status === "active"}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                    No elections yet.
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
