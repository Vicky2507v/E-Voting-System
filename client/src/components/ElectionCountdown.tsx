import { useEffect, useMemo, useState } from "react";
import { api } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

type Election = {
  _id: string;
  title: string;
  state: string;
  status: "upcoming" | "active" | "paused" | "closed";
  startDate: string;
  endDate: string;
};

function formatRemaining(ms: number) {
  const safe = Math.max(0, ms);
  const seconds = Math.floor(safe / 1000);
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${d}d ${h}h ${m}m ${s}s`;
}

export function ElectionCountdown() {
  const { user } = useAuth();
  const [elections, setElections] = useState<Election[]>([]);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await api.get("/api/elections");
        if (active) setElections(res.data.elections || []);
      } catch {
        if (active) setElections([]);
      }
    }
    load();
    const pollId = window.setInterval(load, 30000);
    return () => {
      active = false;
      window.clearInterval(pollId);
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const stateScoped = useMemo(() => {
    if (!user) return [];
    if (user.role === "SUPER_ADMIN") return elections;
    return elections.filter((e) => e.state === user.state);
  }, [elections, user]);

  const target = useMemo(() => {
    const active = stateScoped
      .filter((e) => e.status === "active")
      .sort((a, b) => +new Date(a.endDate) - +new Date(b.endDate))[0];
    if (active) {
      return {
        label: "Active election ends in",
        name: `${active.title} (${active.state})`,
        remainingMs: +new Date(active.endDate) - now,
      };
    }

    const upcoming = stateScoped
      .filter((e) => e.status === "upcoming")
      .sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate))[0];
    if (upcoming) {
      return {
        label: "Next election starts in",
        name: `${upcoming.title} (${upcoming.state})`,
        remainingMs: +new Date(upcoming.startDate) - now,
      };
    }
    return null;
  }, [stateScoped, now]);

  if (!user) return null;
  if (!target) {
    return (
      <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
        No active or upcoming elections in scope.
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-2xl border border-brand-100 bg-brand-50 px-4 py-3">
      <div className="text-xs font-bold uppercase tracking-widest text-brand-700">{target.label}</div>
      <div className="mt-1 text-sm font-semibold text-slate-800">{target.name}</div>
      <div className="mt-1 text-lg font-extrabold text-brand-700">{formatRemaining(target.remainingMs)}</div>
    </div>
  );
}
