import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { api } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";

type Election = { _id: string; title: string; state: string; status: string; startDate: string; endDate: string };
type Candidate = { _id: string; candidateName: string; partyName: string; candidateImagePath?: string; partyLogoPath?: string };

export function BallotPage() {
  const { user } = useAuth();
  const [elections, setElections] = useState<Election[]>([]);
  const [electionId, setElectionId] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<any | null>(null);
  const [confirming, setConfirming] = useState(false);

  const activeElection = useMemo(() => elections.find((e) => e._id === electionId) || null, [elections, electionId]);

  const load = useCallback(async () => {
    const eRes = await api.get("/api/elections");
    setElections(eRes.data.elections);
    const defaultId = electionId || eRes.data.elections?.find((e: Election) => e.status === "active")?._id || eRes.data.elections?.[0]?._id;
    if (defaultId) setElectionId(defaultId);
  }, [electionId]);

  const loadCandidates = useCallback(async () => {
    if (!electionId) return;
    const cRes = await api.get("/api/candidates", { params: { electionId } });
    setCandidates(cRes.data.candidates);
  }, [electionId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadCandidates();
  }, [loadCandidates]);

  async function submitVote() {
    if (!selected || !electionId) return;
    setError(null);
    setConfirming(true);
    try {
      const res = await api.post("/api/votes/confirm", { electionId, candidateId: selected._id, confirm: true });
      setReceipt(res.data.receipt);
      setSelected(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Vote failed");
    } finally {
      setConfirming(false);
    }
  }

  if (!user) return null;

  if (receipt) {
    return (
      <div className="grid place-items-center">
        <Card className="w-full max-w-xl p-6">
          <div className="grid place-items-center">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200">
              ✓
            </div>
            <div className="mt-3 text-2xl font-extrabold text-slate-900">Success!</div>
            <div className="mt-1 text-sm text-slate-600">Your vote has been recorded successfully.</div>
          </div>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-bold text-slate-500">OFFICIAL VOTE RECEIPT</div>
            <div className="mt-3 grid gap-2 text-sm">
              <div className="flex justify-between">
                <div className="text-slate-500">Receipt ID</div>
                <div className="font-bold text-slate-900">{receipt.receiptId}</div>
              </div>
              <div className="flex justify-between">
                <div className="text-slate-500">Election</div>
                <div className="font-semibold text-slate-900">{receipt.electionName}</div>
              </div>
              <div className="flex justify-between">
                <div className="text-slate-500">Date</div>
                <div className="text-slate-900">{new Date(receipt.date).toLocaleString()}</div>
              </div>
              <div className="flex justify-between">
                <div className="text-slate-500">Status</div>
                <div className="font-semibold text-emerald-700">{receipt.status}</div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <Button className="flex-1" onClick={() => setReceipt(null)}>
              Go to Ballot
            </Button>
            <Button
              className="flex-1"
              variant="secondary"
              onClick={() => {
                const blob = new Blob([JSON.stringify(receipt, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `${receipt.receiptId}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Download Receipt
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-brand-700">{(user.state || "").toUpperCase()} STATE</div>
            <div className="text-2xl font-extrabold text-slate-900">{activeElection?.title || "Ballot"}</div>
            <div className="mt-1 text-sm text-slate-500">State-based restriction is enforced (no cross-state voting).</div>
          </div>
          <div className="min-w-[240px]">
            <div className="text-xs font-semibold text-slate-500">Select Election</div>
            <select
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
              value={electionId}
              onChange={(e) => setElectionId(e.target.value)}
            >
              {elections.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.title} — {e.status}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-extrabold text-slate-900">Candidates</div>
            <div className="text-sm text-slate-500">You can vote only once per election.</div>
          </div>
        </div>

        {error ? <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{error}</div> : null}

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {candidates.map((c) => (
            <div key={c._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
                  {c.candidateImagePath ? <img src={(import.meta.env.VITE_API_URL || "http://localhost:5000") + c.candidateImagePath} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-extrabold text-slate-900">{c.candidateName}</div>
                  <div className="text-xs text-slate-500">{c.partyName}</div>
                </div>
              </div>
              <Button className="mt-4 w-full" onClick={() => setSelected(c)} disabled={activeElection?.status !== "active"}>
                Select Candidate
              </Button>
            </div>
          ))}
          {candidates.length === 0 ? (
            <div className="text-sm text-slate-500">No candidates available for your state in this election.</div>
          ) : null}
        </div>
      </Card>

      {selected ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-lg p-6">
            <div className="text-xl font-extrabold text-slate-900">Confirm Your Selection</div>
            <div className="mt-1 text-sm text-slate-500">Please review carefully before submitting.</div>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-bold text-brand-700">YOUR SELECTION</div>
              <div className="mt-2 text-sm">
                <div className="font-extrabold text-slate-900">{selected.candidateName}</div>
                <div className="text-slate-600">{selected.partyName}</div>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-sm font-bold text-slate-900">Immutable Security Notice</div>
              <div className="mt-1 text-sm text-slate-600">
                Your vote is encrypted and recorded. Once confirmed, your selection is final and cannot be edited, retracted, or viewed by anyone else.
              </div>
            </div>

            <div className="mt-6 grid gap-3">
              <Button onClick={submitVote} disabled={confirming}>
                {confirming ? "Confirming…" : "Confirm Vote"}
              </Button>
              <Button variant="secondary" onClick={() => setSelected(null)} disabled={confirming}>
                Cancel & Go Back
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

