import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, MapPin, Vote, Users } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Modal } from "../../components/ui/Modal";
import { PageHeader } from "../../components/ui/PageHeader";
import { Select } from "../../components/ui/Select";
import { Skeleton } from "../../components/ui/Skeleton";
import { SafeImage } from "../../components/ui/SafeImage";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { api, apiBaseURL, downloadAuthenticatedPdf } from "../../services/api";
import { formatDateTime, formatStatusLabel } from "../../utils/format";

type Election = { _id: string; title: string; state: string; status: string; startDate: string; endDate: string };
type Candidate = { _id: string; candidateName: string; partyName: string; candidateImagePath?: string; partyLogoPath?: string };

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
      <div className="grid gap-6">
        <PageHeader title="Vote recorded" description="Save your receipt for your records." />

        <Card className="mx-auto w-full max-w-xl border-neutral-200/80 shadow-sm">
          <div className="border-b border-neutral-100 bg-brand-950 p-6 text-center text-white sm:p-8">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/10">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-semibold">Receipt</h2>
            <p className="mt-1 text-sm text-brand-100/90">{receipt.electionName}</p>
          </div>

          <div className="space-y-4 p-6 sm:p-8">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-neutral-500">Receipt ID</dt>
                <dd className="mt-0.5 font-medium text-neutral-900">{receipt.receiptId}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-neutral-500">Time</dt>
                <dd className="mt-0.5 font-medium text-neutral-900">{formatDateTime(receipt.date)}</dd>
              </div>
              {receipt.candidateName ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-neutral-500">Choice</dt>
                  <dd className="mt-0.5 font-medium text-neutral-900">
                    {receipt.candidateName}
                    {receipt.partyName ? <span className="text-neutral-500"> — {receipt.partyName}</span> : null}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button variant="secondary" onClick={() => setReceipt(null)} className="h-10 flex-1 rounded-lg">
                Back to ballot
              </Button>
              <Button
                className="h-10 flex-1 rounded-lg"
                onClick={async () => {
                  try {
                    await downloadAuthenticatedPdf(`/api/votes/receipt/${receipt.receiptId}/pdf`, `receipt-${receipt.receiptId}.pdf`);
                    showToast({ tone: "success", title: "PDF downloaded" });
                  } catch (err: any) {
                    showToast({ tone: "error", title: "Download failed", description: err?.message || "Try again" });
                  }
                }}
              >
                <Download className="h-4 w-4" />
                Download PDF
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
        title={activeElection?.title || "Ballot"}
        description="Choose your candidate and confirm your vote."
        actions={activeElection ? <Badge tone={getStatusTone(activeElection.status)}>{formatStatusLabel(activeElection.status)}</Badge> : null}
      />

      <Card className="border-neutral-200/80 shadow-sm">
        <div className="grid gap-6 p-6 lg:grid-cols-[1fr_280px] lg:p-8">
          <div>
            {user.state ? (
              <Badge tone="secondary" className="bg-neutral-100 text-neutral-600 border-neutral-200">
                {user.state}
              </Badge>
            ) : null}
            <h2 className="mt-3 text-lg font-semibold text-neutral-900">{activeElection?.title || "Select an election"}</h2>
            {activeElection ? (
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                <div className="flex items-center gap-2 rounded-lg border border-neutral-100 bg-neutral-50/80 px-3 py-2">
                  <MapPin className="h-4 w-4 shrink-0 text-brand-800" />
                  <span>{activeElection.state}</span>
                </div>
                <div className="rounded-lg border border-neutral-100 bg-neutral-50/80 px-3 py-2">
                  <div className="text-xs text-neutral-500">Opens</div>
                  <div className="font-medium">{formatDateTime(activeElection.startDate)}</div>
                </div>
                <div className="rounded-lg border border-neutral-100 bg-neutral-50/80 px-3 py-2">
                  <div className="text-xs text-neutral-500">Closes</div>
                  <div className="font-medium">{formatDateTime(activeElection.endDate)}</div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="lg:border-l lg:border-neutral-100 lg:pl-6">
            <Select label="Election" value={electionId} onChange={(e) => setElectionId(e.target.value)} disabled={loadingElections}>
              {elections.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.title} ({formatStatusLabel(e.status)})
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {error ? (
        <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
          {error}
        </div>
      ) : null}

      <div>
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-semibold text-neutral-900">Candidates</h3>
          <span className="text-sm text-neutral-500">{candidates.length} listed</span>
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
            <EmptyState icon={Vote} title="No candidates" description="None are available for this election yet." />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {candidates.map((candidate) => (
              <Card key={candidate._id} className="group border-neutral-200/60 shadow-sm hover:shadow-shadow-soft hover:border-brand-200 transition-all duration-300">
                <div className="p-6 flex flex-col h-full">
                  <div className="flex items-start justify-between gap-4 mb-6">
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-neutral-100 ring-1 ring-neutral-100">
                      <SafeImage
                        src={candidate.candidateImagePath ? `${apiBaseURL}${candidate.candidateImagePath}` : undefined}
                        alt={candidate.candidateName}
                        className="h-full w-full object-cover"
                        fallback={
                          <div className="flex h-full w-full items-center justify-center text-neutral-300">
                            <Users className="h-10 w-10" />
                          </div>
                        }
                      />
                    </div>
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-neutral-100 bg-white p-1 shadow-sm">
                      <SafeImage
                        src={candidate.partyLogoPath ? `${apiBaseURL}${candidate.partyLogoPath}` : undefined}
                        alt={candidate.partyName || "Party"}
                        className="h-full w-full object-contain"
                        fallback={<span className="block h-full w-full bg-neutral-50" />}
                      />
                    </div>
                  </div>
                  
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-neutral-900 group-hover:text-brand-900 transition-colors truncate">{candidate.candidateName}</h4>
                    <p className="mt-1 text-sm font-bold text-neutral-400 uppercase tracking-widest">{candidate.partyName}</p>
                  </div>

                  <Button
                    className="mt-6 h-11 w-full justify-center rounded-lg"
                    onClick={() => setSelected(candidate)}
                    disabled={activeElection?.status !== "active"}
                    variant={activeElection?.status === "active" ? "primary" : "secondary"}
                  >
                    <Vote className="h-4 w-4" />
                    {activeElection?.status === "active" ? "Review & vote" : "Not open"}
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
        title="Confirm your vote"
        description="You cannot change this after submitting."
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)} disabled={confirming} className="rounded-lg">
              Cancel
            </Button>
            <Button onClick={submitVote} loading={confirming} className="min-w-[140px] rounded-lg">
              Submit vote
            </Button>
          </>
        }
      >
        {selected ? (
          <div className="grid gap-4">
            <div className="flex items-center gap-4 rounded-lg border border-neutral-200 bg-neutral-50/80 p-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-white">
                <SafeImage
                  src={selected.candidateImagePath ? `${apiBaseURL}${selected.candidateImagePath}` : undefined}
                  alt={selected.candidateName}
                  className="h-full w-full object-cover"
                  fallback={<Users className="h-full w-full p-3 text-neutral-200" />}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-neutral-900">{selected.candidateName}</div>
                <div className="text-sm text-neutral-600">{selected.partyName}</div>
              </div>
            </div>

            <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-950">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700" />
              <p>After you submit, you will not be able to vote again in this election.</p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
