import { useCallback, useEffect, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { PasswordInput } from "../../components/ui/PasswordInput";
import { StateSelect } from "../../components/ui/StateSelect";
import { api } from "../../services/api";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Admin = {
  _id?: string;
  id?: string;
  fullName: string;
  email: string;
  role: string;
  state: string;
  managedVoterCount?: number;
};

type Election = {
  _id: string;
  title: string;
  state: string;
  status: "upcoming" | "active" | "paused" | "closed";
  startDate: string;
  endDate: string;
};

type StateSummary = {
  state: string;
  totalVotes: number;
  activeElections: number;
  totalElections: number;
  totalCandidates: number;
};

function formatRemaining(ms: number) {
  const safe = Math.max(0, ms);
  const seconds = Math.floor(safe / 1000);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}h ${m}m ${s}s`;
}

export function SuperAdminsPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [elections, setElections] = useState<Election[]>([]);
  const [now, setNow] = useState(Date.now());
  const [stateSummary, setStateSummary] = useState<StateSummary[]>([]);

  const [mode, setMode] = useState<"role" | "user">("role");
  const [targetRole, setTargetRole] = useState<"ADMIN" | "VOTER">("ADMIN");
  const [targetUserId, setTargetUserId] = useState("");
  const [channel, setChannel] = useState<"notification" | "email" | "both">("notification");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const [adminRes, electionRes, stateRes] = await Promise.all([
      api.get("/api/admins"),
      api.get("/api/elections"),
      api.get("/api/monitoring/state-summary"),
    ]);
    setAdmins(adminRes.data.admins);
    setElections(electionRes.data.elections || []);
    setStateSummary(stateRes.data.byState || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function create() {
    setError(null);
    setNotice(null);
    try {
      await api.post("/api/admins", { fullName, email, password, state });
      setFullName("");
      setEmail("");
      setState("");
      setPassword("");
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create admin");
    }
  }

  async function remove(id: string) {
    setError(null);
    setNotice(null);
    try {
      await api.delete(`/api/admins/${id}`);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete admin");
    }
  }

  async function sendBroadcast() {
    setError(null);
    setNotice(null);
    try {
      const payload: any = { mode, channel, title, message };
      if (mode === "role") payload.role = targetRole;
      else payload.userId = targetUserId;
      const res = await api.post("/api/notifications/broadcast", payload);
      setNotice(res.data.message || "Message sent");
      setTitle("");
      setMessage("");
      setTargetUserId("");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to send message");
    }
  }

  const states = Array.from(new Set(admins.map((a) => a.state).filter(Boolean)));
  const filteredAdmins = admins.filter((a) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || a.fullName.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || a.state.toLowerCase().includes(q);
    const matchesState = stateFilter === "all" || a.state === stateFilter;
    return matchesSearch && matchesState;
  });

  const perStateCountdown = Array.from(
    elections.reduce((acc, election) => {
      if (!["active", "upcoming"].includes(election.status)) return acc;
      const current = acc.get(election.state);
      const currentTarget = current
        ? current.status === "active"
          ? +new Date(current.endDate)
          : +new Date(current.startDate)
        : Number.POSITIVE_INFINITY;
      const candidateTarget = election.status === "active" ? +new Date(election.endDate) : +new Date(election.startDate);
      if (candidateTarget < currentTarget) acc.set(election.state, election);
      return acc;
    }, new Map<string, Election>())
  ).map(([stateName, election]) => {
    const targetMs = election.status === "active" ? +new Date(election.endDate) : +new Date(election.startDate);
    return {
      state: stateName,
      title: election.title,
      label: election.status === "active" ? "Ends in" : "Starts in",
      remaining: formatRemaining(targetMs - now),
    };
  });

  return (
    <div className="grid gap-6">
      <Card className="p-4">
        <div className="text-lg font-extrabold text-slate-900">Admin Management</div>
        <div className="mt-1 text-sm text-slate-500">Create state-wise admins and assign regional authority.</div>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <StateSelect label="State / Region" value={state} onChange={setState} />
          <PasswordInput label="Password" value={password} onChange={(e) => setPassword(e.target.value)} hint="Minimum 8 characters" />
        </div>
        {error ? <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{error}</div> : null}
        {notice ? <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-emerald-100">{notice}</div> : null}
        <div className="mt-4 flex justify-end">
          <Button onClick={create} disabled={!fullName || !email || !state || password.length < 8}>
            Create Admin
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <div className="text-lg font-extrabold text-slate-900">State-wise Remaining Time</div>
        <div className="mt-1 text-sm text-slate-500">Live election countdown by state (active/upcoming).</div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {perStateCountdown.map((row) => (
            <div key={row.state} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-xs font-bold uppercase tracking-widest text-slate-500">{row.state}</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{row.title}</div>
              <div className="mt-1 text-xs font-semibold text-brand-700">{row.label}</div>
              <div className="text-lg font-extrabold text-brand-700">{row.remaining}</div>
            </div>
          ))}
          {perStateCountdown.length === 0 ? <div className="text-sm text-slate-500">No active/upcoming elections available.</div> : null}
        </div>
      </Card>

      <Card className="p-4">
        <div className="text-lg font-extrabold text-slate-900">State-wise Performance</div>
        <div className="mt-1 text-sm text-slate-500">Votes and candidates by state.</div>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stateSummary}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="state" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="totalVotes" fill="#ea580c" radius={[8, 8, 0, 0]} />
              <Bar dataKey="totalCandidates" fill="#111827" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-4">
        <div className="text-lg font-extrabold text-slate-900">Election Status Overview</div>
        <div className="mt-1 text-sm text-slate-500">Quick view of election status by state.</div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {elections.slice(0, 12).map((e) => (
            <div key={e._id} className="rounded-2xl border border-slate-200 bg-white p-3">
              <div className="text-xs font-bold uppercase tracking-widest text-slate-500">{e.state}</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{e.title}</div>
              <span
                className={
                  "mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-bold " +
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
            </div>
          ))}
          {elections.length === 0 ? <div className="text-sm text-slate-500">No elections available.</div> : null}
        </div>
      </Card>

      <Card className="p-4">
        <div className="text-lg font-extrabold text-slate-900">Send Email/Notification</div>
        <div className="mt-1 text-sm text-slate-500">Choose recipient type, delivery channel, and message content.</div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block">
            <div className="mb-1 text-sm font-semibold text-slate-700">Target Mode</div>
            <select className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700" value={mode} onChange={(e) => setMode(e.target.value as "role" | "user")}>
              <option value="role">By Role</option>
              <option value="user">By User ID</option>
            </select>
          </label>
          <label className="block">
            <div className="mb-1 text-sm font-semibold text-slate-700">Channel</div>
            <select className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700" value={channel} onChange={(e) => setChannel(e.target.value as "notification" | "email" | "both")}>
              <option value="notification">Notification</option>
              <option value="email">Email</option>
              <option value="both">Both</option>
            </select>
          </label>

          {mode === "role" ? (
            <label className="block">
              <div className="mb-1 text-sm font-semibold text-slate-700">Role</div>
              <select className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700" value={targetRole} onChange={(e) => setTargetRole(e.target.value as "ADMIN" | "VOTER")}>
                <option value="ADMIN">Admin</option>
                <option value="VOTER">Voter</option>
              </select>
            </label>
          ) : (
            <Input label="Target User ID" value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)} />
          )}

          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input label="Message" value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={sendBroadcast} disabled={!title || !message || (mode === "user" && !targetUserId)}>
            Send
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-lg font-extrabold text-slate-900">Platform Admins</div>
            <div className="text-sm text-slate-500">All state admins.</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, state" />
            <select
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
            >
              <option value="all">All States</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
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
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">State</th>
                <th className="py-3 pr-4">Managed Voters</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAdmins.map((a) => {
                const id = (a._id || a.id) as string;
                return (
                  <tr key={id} className="border-b border-slate-100">
                    <td className="py-3 pr-4 font-semibold text-slate-900">{a.fullName}</td>
                    <td className="py-3 pr-4 text-slate-700">{a.email}</td>
                    <td className="py-3 pr-4 text-slate-700">{a.state || "-"}</td>
                    <td className="py-3 pr-4 text-slate-700">{a.managedVoterCount ?? 0}</td>
                    <td className="py-3 text-right">
                      <Button size="sm" variant="danger" onClick={() => remove(id)}>
                        Delete
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {filteredAdmins.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                    No admins.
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
