import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { api } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { resolveAssetUrl } from "../../utils/assets";
import { createSimplePdfBlob } from "../../utils/pdf";
import { useToast } from "../../contexts/ToastContext";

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
  const [alreadyVotedMessage, setAlreadyVotedMessage] = useState<string | null>(null);
  const { showToast } = useToast();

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
      showToast("Vote recorded successfully.", "success");
    } catch (err: any) {
      const message = err?.response?.data?.message || "Vote failed";
      setError(message);
      showToast(message, "error");
      if (message.toLowerCase().includes("already voted")) {
        setAlreadyVotedMessage("You have already voted in this election.");
      }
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
                const blob = createSimplePdfBlob([
                  "SecureVote Official Receipt",
                  "",
                  `Receipt ID: ${receipt.receiptId}`,
                  `Election: ${receipt.electionName}`,
                  `Date: ${new Date(receipt.date).toLocaleString()}`,
                  `Status: ${receipt.status}`,
                ]);
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `${receipt.receiptId}.pdf`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Download PDF Receipt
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

        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {candidates.map((c) => (
            <div key={c._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
              <div className="grid grid-cols-[1fr_auto] gap-3 p-4">
                <div className="min-w-0">
                  <div className="text-base font-extrabold text-slate-900">{c.candidateName}</div>
                  <div className="text-sm text-slate-500">{c.partyName}</div>
                </div>
                <div className="flex gap-2">
                  <div className="h-14 w-14 overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
                    {c.candidateImagePath ? (
                      <img src={resolveAssetUrl(c.candidateImagePath)} alt={c.candidateName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-[10px] font-bold text-slate-400">NO IMG</div>
                    )}
                  </div>
                  <div className="h-14 w-14 overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
                    {c.partyLogoPath ? (
                      <img src={resolveAssetUrl(c.partyLogoPath)} alt={c.partyName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-[10px] font-bold text-slate-400">NO LOGO</div>
                    )}
                  </div>
                </div>
              </div>
              <div className="p-4 pt-0">
                <Button className="w-full" onClick={() => setSelected(c)} disabled={activeElection?.status !== "active"}>
                  Select Candidate
                </Button>
              </div>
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

      {alreadyVotedMessage ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-md p-6 text-center">
            <div className="text-xl font-extrabold text-slate-900">Vote Already Cast</div>
            <div className="mt-2 text-sm text-slate-600">{alreadyVotedMessage}</div>
            <div className="mt-5">
              <Button onClick={() => setAlreadyVotedMessage(null)}>OK</Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
