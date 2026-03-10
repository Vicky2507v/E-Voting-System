import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { api } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";

type Election = { _id: string; title: string; state: string; status: string };
type Candidate = {
  _id: string;
  candidateName: string;
  partyName: string;
  state: string;
  electionId: string;
  voteCount: number;
  candidateImagePath?: string;
  partyLogoPath?: string;
};

export function CandidatesPage() {
  const { user } = useAuth();
  const canManage = useMemo(() => user?.role === "ADMIN" || user?.role === "SUPER_ADMIN", [user]);

  const [elections, setElections] = useState<Election[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [filterElectionId, setFilterElectionId] = useState<string>("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [candidateName, setCandidateName] = useState("");
  const [partyName, setPartyName] = useState("");
  const [electionId, setElectionId] = useState("");
  const [stateName, setStateName] = useState("");
  const [candidateImage, setCandidateImage] = useState<File | null>(null);
  const [partyLogo, setPartyLogo] = useState<File | null>(null);

  const load = useCallback(async () => {
    const [eRes, cRes] = await Promise.all([
      api.get("/api/elections"),
      api.get("/api/candidates", { params: filterElectionId ? { electionId: filterElectionId } : {} }),
    ]);
    setElections(eRes.data.elections);
    setCandidates(cRes.data.candidates);
  }, [filterElectionId]);

  useEffect(() => {
    load();
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setCandidateName("");
    setPartyName("");
    setElectionId("");
    setStateName("");
    setCandidateImage(null);
    setPartyLogo(null);
  }

  async function save() {
    setError(null);
    try {
      const fd = new FormData();
      fd.set("candidateName", candidateName);
      fd.set("partyName", partyName);
      if (!editingId) fd.set("electionId", electionId);
      if (!editingId) fd.set("state", user?.role === "ADMIN" ? user.state || stateName : stateName);
      if (candidateImage) fd.set("candidateImage", candidateImage);
      if (partyLogo) fd.set("partyLogo", partyLogo);
      if (editingId) {
        await api.put(`/api/candidates/${editingId}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      } else {
        await api.post("/api/candidates", fd, { headers: { "Content-Type": "multipart/form-data" } });
      }
      resetForm();
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create candidate");
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await api.delete(`/api/candidates/${id}`);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete candidate");
    }
  }

  const filteredCandidates = candidates.filter((c) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || c.candidateName.toLowerCase().includes(q) || c.partyName.toLowerCase().includes(q);
    return matchesSearch;
  });

  return (
    <div className="grid gap-6">
      {canManage ? (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-extrabold text-slate-900">{editingId ? "Edit Candidate" : "Add New Candidate"}</div>
              <div className="text-sm text-slate-500">Max 5 candidates per election. Upload candidate portrait and party logo.</div>
            </div>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Input label="Candidate Name" value={candidateName} onChange={(e) => setCandidateName(e.target.value)} placeholder="e.g. Dr. Robert Stevenson" />
            <Input label="Party Name" value={partyName} onChange={(e) => setPartyName(e.target.value)} placeholder="e.g. National Progressive Party" />
            <label className="block">
              <div className="mb-1 text-sm font-semibold text-slate-700">Assign to Election</div>
              <select
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-brand-200"
                value={electionId}
                onChange={(e) => {
                  const id = e.target.value;
                  setElectionId(id);
                  const el = elections.find((x) => x._id === id);
                  if (el) setStateName(el.state);
                }}
                disabled={Boolean(editingId)}
              >
                <option value="">Select Election</option>
                {elections.map((e) => (
                  <option key={e._id} value={e._id}>
                    {e.title} — {e.state}
                  </option>
                ))}
              </select>
            </label>
            <Input
              label="Representing State"
              value={user?.role === "ADMIN" ? user.state || stateName : stateName}
              onChange={(e) => setStateName(e.target.value)}
              placeholder="Auto-filled from election"
              disabled={user?.role === "ADMIN"}
            />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="block">
              <div className="mb-1 text-sm font-semibold text-slate-700">Candidate Portrait</div>
              <input type="file" accept="image/*" onChange={(e) => setCandidateImage(e.target.files?.[0] || null)} />
            </label>
            <label className="block">
              <div className="mb-1 text-sm font-semibold text-slate-700">Party Logo</div>
              <input type="file" accept="image/*" onChange={(e) => setPartyLogo(e.target.files?.[0] || null)} />
            </label>
          </div>

          {error ? <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{error}</div> : null}

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            {editingId ? (
              <Button variant="secondary" onClick={resetForm}>
                Cancel
              </Button>
            ) : null}
            <Button
              onClick={save}
              disabled={
                !candidateName ||
                !partyName ||
                (editingId ? false : !electionId || !(user?.role === "ADMIN" ? user.state : stateName))
              }
            >
              {editingId ? "Save Candidate" : "Add Candidate"}
            </Button>
          </div>
        </Card>
      ) : null}

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-lg font-extrabold text-slate-900">Manage Candidates</div>
            <div className="text-sm text-slate-500">Review, add, and manage election contestants.</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search candidate or party" />
            <select
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
              value={filterElectionId}
              onChange={(e) => setFilterElectionId(e.target.value)}
            >
              <option value="">All Elections</option>
              {elections.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.title} — {e.state}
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
                <th className="py-3 pr-4">Candidate</th>
                <th className="py-3 pr-4">Party</th>
                <th className="py-3 pr-4">State</th>
                <th className="py-3 pr-4">Votes</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCandidates.map((c) => (
                <tr key={c._id} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-semibold text-slate-900">{c.candidateName}</td>
                  <td className="py-3 pr-4 text-slate-700">{c.partyName}</td>
                  <td className="py-3 pr-4 text-slate-600">{c.state}</td>
                  <td className="py-3 pr-4 font-bold text-brand-700">{c.voteCount}</td>
                  <td className="py-3 text-right">
                    <div className="inline-flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setError(null);
                          setEditingId(c._id);
                          setCandidateName(c.candidateName);
                          setPartyName(c.partyName);
                          setElectionId(c.electionId);
                          setStateName(c.state);
                          setCandidateImage(null);
                          setPartyLogo(null);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        disabled={!canManage}
                      >
                        Edit
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => remove(c._id)} disabled={!canManage}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredCandidates.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                    No candidates yet.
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
