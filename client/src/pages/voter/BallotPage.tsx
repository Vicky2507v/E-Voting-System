import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, MapPin, ShieldCheck, Vote, Users } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Modal } from "../../components/ui/Modal";
import { PageHeader } from "../../components/ui/PageHeader";
import { Select } from "../../components/ui/Select";
import { Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { api } from "../../services/api";
import { formatDateTime, formatStatusLabel } from "../../utils/format";

type Election = { _id: string; title: string; state: string; status: string; startDate: string; endDate: string };
type Candidate = { _id: string; candidateName: string; partyName: string; candidateImagePath?: string; partyLogoPath?: string };

const assetBaseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";

function getStatusTone(status: string) {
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

export function BallotPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [elections, setElections] = useState<Election[]>([]);
  const [electionId, setElectionId] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<any | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [loadingElections, setLoadingElections] = useState(true);
  const [loadingCandidates, setLoadingCandidates] = useState(true);

  const activeElection = useMemo(() => elections.find((e) => e._id === electionId) || null, [elections, electionId]);

  const load = useCallback(async () => {
    setLoadingElections(true);
    try {
      const eRes = await api.get("/api/elections");
      setElections(eRes.data.elections);
      const defaultId = electionId || eRes.data.elections?.find((e: Election) => e.status === "active")?._id || eRes.data.elections?.[0]?._id;
      if (defaultId) setElectionId(defaultId);
    } finally {
      setLoadingElections(false);
    }
  }, [electionId]);

  const loadCandidates = useCallback(async () => {
    if (!electionId) {
      setLoadingCandidates(false);
      setCandidates([]);
      return;
    }

    setLoadingCandidates(true);
    try {
      const cRes = await api.get("/api/candidates", { params: { electionId } });
      setCandidates(cRes.data.candidates);
    } finally {
      setLoadingCandidates(false);
    }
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
      showToast({ tone: "success", title: "Vote recorded", description: "Your receipt is ready to review and download." });
    } catch (err: any) {
      const message = err?.response?.data?.message || "Vote failed";
      setError(message);
      showToast({ tone: "error", title: "Unable to confirm vote", description: message });
    } finally {
      setConfirming(false);
    }
  }

  if (!user) return null;

  if (receipt) {
    return (
      <div className="grid gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <PageHeader
          eyebrow="Submission Successful"
          title="Digital Ballot Confirmed"
          description="Your vote has been securely transmitted and recorded. Retain the cryptographically signed receipt below for your records."
        />

        <Card className="mx-auto w-full max-w-2xl border-neutral-200/60 shadow-shadow-hard overflow-hidden">
          <div className="bg-brand-950 p-8 text-center text-white">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white/10 text-white ring-8 ring-white/5">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="mt-6 text-2xl font-bold tracking-tight">Official Confirmation</h2>
            <p className="mt-2 text-sm text-brand-200/80 font-medium">Valid for Election: {receipt.electionName}</p>
          </div>

          <div className="p-8">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Receipt Identifier</div>
                <div className="text-sm font-bold text-neutral-900 border-b border-neutral-100 pb-2">{receipt.receiptId}</div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Timestamp</div>
                <div className="text-sm font-bold text-neutral-900 border-b border-neutral-100 pb-2">{formatDateTime(receipt.date)}</div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Integrity Status</div>
                <div className="pt-1">
                  <Badge tone="success" className="!rounded-md">Cryptographically Signed</Badge>
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Node Origin</div>
                <div className="text-sm font-bold text-neutral-900 border-b border-neutral-100 pb-2">SECURE-VOTE-US-01</div>
              </div>
            </div>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:justify-center">
              <Button variant="secondary" onClick={() => setReceipt(null)} className="flex-1 max-w-[200px] !rounded-lg font-bold">
                Return to Portal
              </Button>
              <Button
                className="flex-1 max-w-[240px] !rounded-lg font-bold shadow-lg shadow-brand-900/10"
                onClick={() => {
                  const blob = new Blob([JSON.stringify(receipt, null, 2)], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `receipt-${receipt.receiptId}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="h-4 w-4" />
                <span>Download Receipt</span>
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Voter Registry"
        title={activeElection?.title || "Secure Ballot Terminal"}
        description="Verify candidate credentials and cast your encrypted vote. This action is final and monitored for security."
        actions={activeElection ? <Badge tone={getStatusTone(activeElection.status)} className="h-7 !px-4 !rounded-lg">{formatStatusLabel(activeElection.status)}</Badge> : null}
      />

      <Card className="border-neutral-200/60 shadow-shadow-soft">
        <div className="p-6 lg:p-8">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {user.state ? <Badge tone="secondary" className="!bg-neutral-100 !text-neutral-600 border-neutral-200">{user.state} JURISDICTION</Badge> : null}
                <Badge tone="brand">VERIFIED VOTER</Badge>
              </div>
              <h2 className="mt-5 text-2xl font-bold tracking-tight text-neutral-900">{activeElection?.title || "Selection Pending"}</h2>
              <p className="mt-2 text-sm font-medium leading-relaxed text-neutral-500 max-w-xl">
                Only one submission is permitted per registered citizen. All transaction data is hashed and recorded on the immutable election ledger.
              </p>
              
              {activeElection ? (
                <div className="mt-8 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-neutral-100 bg-neutral-50/50 p-4 shadow-sm">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 leading-none mb-2">Polling State</div>
                    <div className="flex items-center gap-2 text-sm font-bold text-neutral-900">
                      <MapPin className="h-4 w-4 text-brand-800" />
                      <span>{activeElection.state}</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-neutral-100 bg-neutral-50/50 p-4 shadow-sm">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 leading-none mb-2">Commencement</div>
                    <div className="text-sm font-bold text-neutral-900">{formatDateTime(activeElection.startDate)}</div>
                  </div>
                  <div className="rounded-xl border border-neutral-100 bg-neutral-50/50 p-4 shadow-sm">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 leading-none mb-2">Conclusion</div>
                    <div className="text-sm font-bold text-neutral-900">{formatDateTime(activeElection.endDate)}</div>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="lg:pl-8 lg:border-l border-neutral-100">
              <Select 
                label="Available Elections" 
                value={electionId} 
                onChange={(e) => setElectionId(e.target.value)} 
                disabled={loadingElections}
              >
                {elections.map((e) => (
                  <option key={e._id} value={e._id}>
                    {e.title} ({formatStatusLabel(e.status)})
                  </option>
                ))}
              </Select>
              <div className="mt-4 p-4 rounded-lg bg-brand-50/50 border border-brand-100">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="h-5 w-5 text-brand-700 shrink-0 mt-0.5" />
                  <p className="text-xs font-semibold text-brand-900 leading-relaxed">
                    This terminal is connected to a secure node. Your identity is verified against the state voter registry.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {error ? (
        <div className="rounded-xl border border-danger-200 bg-danger-50/50 px-5 py-4 text-sm font-bold text-danger-800 animate-in fade-in slide-in-from-top-4">
          SECURITY ALERT: {error}
        </div>
      ) : null}

      <div className="mt-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
          <div>
            <h3 className="text-xl font-bold text-neutral-900 tracking-tight">Active Candidates</h3>
            <p className="mt-1 text-sm font-medium text-neutral-500">Official candidates certified for the selected election.</p>
          </div>
          <div className="flex items-center gap-3">
             <div className="text-xs font-bold text-neutral-400 uppercase tracking-widest">{candidates.length} Certified</div>
          </div>
        </div>

        {loadingCandidates ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Card key={index} className="p-6 border-neutral-100 shadow-sm">
                <Skeleton className="h-40 w-full !rounded-lg" />
                <Skeleton className="mt-6 h-5 w-40" />
                <Skeleton className="mt-2 h-4 w-24" />
                <Skeleton className="mt-8 h-12 w-full !rounded-lg" />
              </Card>
            ))}
          </div>
        ) : candidates.length === 0 ? (
          <div className="mt-2">
            <EmptyState
              icon={Vote}
              title="No Candidates Found"
              description="No certified candidates are currently available for this election cycle in your jurisdiction."
            />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {candidates.map((candidate) => (
              <Card key={candidate._id} className="group border-neutral-200/60 shadow-sm hover:shadow-shadow-soft hover:border-brand-200 transition-all duration-300">
                <div className="p-6 flex flex-col h-full">
                  <div className="flex items-start justify-between gap-4 mb-6">
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-neutral-100 ring-4 ring-neutral-50 group-hover:ring-brand-50 transition-all">
                      {candidate.candidateImagePath ? (
                        <img src={`${assetBaseUrl}${candidate.candidateImagePath}`} alt={candidate.candidateName} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-neutral-300">
                          <Users className="h-10 w-10" />
                        </div>
                      )}
                    </div>
                    {candidate.partyLogoPath ? (
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white border border-neutral-100 p-1 shadow-sm">
                        <img src={`${assetBaseUrl}${candidate.partyLogoPath}`} alt={candidate.partyName} className="h-full w-full object-contain" />
                      </div>
                    ) : null}
                  </div>
                  
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-neutral-900 group-hover:text-brand-900 transition-colors truncate">{candidate.candidateName}</h4>
                    <p className="mt-1 text-sm font-bold text-neutral-400 uppercase tracking-widest">{candidate.partyName}</p>
                    <div className="mt-5 p-4 rounded-lg bg-neutral-50/50 border border-neutral-100 group-hover:bg-brand-50/30 group-hover:border-brand-100 transition-all">
                      <p className="text-xs font-medium text-neutral-500 leading-relaxed italic">
                        "Certified candidate for the {activeElection?.title || "current election"} cycle."
                      </p>
                    </div>
                  </div>

                  <Button 
                    className="mt-8 w-full justify-center !rounded-lg font-bold h-12 shadow-sm" 
                    onClick={() => setSelected(candidate)} 
                    disabled={activeElection?.status !== "active"}
                    variant={activeElection?.status === "active" ? "primary" : "secondary"}
                  >
                    <Vote className="h-4 w-4" />
                    <span>{activeElection?.status === "active" ? "Review Selection" : "Voting Unavailable"}</span>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => {
          if (!confirming) setSelected(null);
        }}
        title="Final Ballot Verification"
        description="Verify candidate credentials before final transmission. This action cannot be revoked."
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)} disabled={confirming} className="!rounded-lg font-bold">
              Cancel Review
            </Button>
            <Button onClick={submitVote} loading={confirming} className="!rounded-lg font-bold shadow-lg shadow-brand-900/10 min-w-[160px]">
              Confirm Vote Casting
            </Button>
          </>
        }
      >
        {selected ? (
          <div className="grid gap-6">
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/50 p-6">
              <div className="flex items-center gap-5">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white ring-4 ring-white shadow-sm">
                  {selected.candidateImagePath ? (
                    <img src={`${assetBaseUrl}${selected.candidateImagePath}`} alt={selected.candidateName} className="h-full w-full object-cover" />
                  ) : <Users className="h-full w-full p-4 text-neutral-200" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 leading-none mb-1.5">Official Choice</div>
                  <div className="text-xl font-bold text-neutral-900 truncate">{selected.candidateName}</div>
                  <div className="mt-1 text-sm font-bold text-brand-800 uppercase tracking-widest">{selected.partyName}</div>
                </div>
              </div>
            </div>

            <div className="grid gap-4">
              <div className="flex items-start gap-4 rounded-xl border border-warning-200 bg-warning-50/50 p-5">
                <AlertTriangle className="h-5 w-5 text-warning-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-warning-900 uppercase tracking-tight">Irreversibility Warning</div>
                  <p className="mt-1 text-xs font-semibold leading-relaxed text-warning-800">
                    Once confirmed, the ballot is cryptographically sealed and recorded on the server. You cannot change your choice or vote again.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 rounded-xl border border-brand-200 bg-brand-50/50 p-5">
                <ShieldCheck className="h-5 w-5 text-brand-800 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-brand-900 uppercase tracking-tight">Secure Transmission</div>
                  <p className="mt-1 text-xs font-semibold leading-relaxed text-brand-800">
                    Your choice will be encrypted using end-to-end security protocols before being submitted to the central election bureau.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
