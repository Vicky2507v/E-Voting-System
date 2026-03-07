import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { api } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useAdminSocket } from "../../hooks/useAdminSocket";

type Election = {
  _id: string;
  title: string;
  state: string;
  startDate: string;
  endDate: string;
  status: "upcoming" | "active" | "paused" | "closed";
  locked: boolean;
};

export function ElectionsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Election[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [stateName, setStateName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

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
      const res = await api.post("/api/elections", { title, state: stateName, startDate, endDate });
      setItems((s) => [res.data.election, ...s]);
      setTitle("");
      setStateName("");
      setStartDate("");
      setEndDate("");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create election");
    }
  }

  async function action(id: string, act: "pause" | "resume" | "end-early") {
    setError(null);
    try {
      await api.post(`/api/elections/${id}/${act}`);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Action failed");
    }
  }

  return (
    <div className="grid gap-6">
      {canManage ? (
        <Card className="p-4">
          <div className="text-lg font-extrabold text-slate-900">Create Election</div>
          <div className="mt-1 text-sm text-slate-500">Title, state restriction, and lifecycle dates.</div>
          <div className="mt-4 grid gap-4 md:grid-cols-4">
            <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="2026 General Election" />
            <Input label="State" value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="California" />
            <Input label="Start" type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Input label="End" type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="mt-4 flex items-center justify-end">
            <Button onClick={create} disabled={!title || !stateName || !startDate || !endDate}>
              Save Election
            </Button>
          </div>
          {error ? <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{error}</div> : null}
        </Card>
      ) : null}

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-extrabold text-slate-900">Elections</div>
            <div className="text-sm text-slate-500">Pause, resume, or end elections early. Closed elections are locked.</div>
          </div>
          <Button variant="secondary" onClick={load}>
            Refresh
          </Button>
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
              {items.map((e) => (
                <tr key={e._id} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-semibold text-slate-900">{e.title}</td>
                  <td className="py-3 pr-4 text-slate-700">{e.state}</td>
                  <td className="py-3 pr-4">
                    <span className="inline-flex rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700">{e.status}</span>
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{new Date(e.startDate).toLocaleString()}</td>
                  <td className="py-3 pr-4 text-slate-600">{new Date(e.endDate).toLocaleString()}</td>
                  <td className="py-3 text-right">
                    <div className="inline-flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => action(e._id, "pause")} disabled={e.locked || e.status !== "active"}>
                        Pause
                      </Button>
                      <Button size="sm" onClick={() => action(e._id, "resume")} disabled={e.locked || e.status !== "paused"}>
                        Resume
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => action(e._id, "end-early")} disabled={e.locked}>
                        End Early
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 ? (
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

