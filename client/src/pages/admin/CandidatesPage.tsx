import { useCallback, useEffect, useMemo, useState } from "react";
import { ImagePlus, RefreshCw, Trash2, UserSquare2, Users } from "lucide-react";
import { SafeImage } from "../../components/ui/SafeImage";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { PageHeader } from "../../components/ui/PageHeader";
import { Select } from "../../components/ui/Select";
import { Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { api, apiBaseURL } from "../../services/api";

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
  const { showToast } = useToast();
  const canManage = useMemo(() => user?.role === "ADMIN" || user?.role === "SUPER_ADMIN", [user]);

  const [elections, setElections] = useState<Election[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [filterElectionId, setFilterElectionId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [candidateName, setCandidateName] = useState("");
  const [partyName, setPartyName] = useState("");
  const [electionId, setElectionId] = useState("");
  const [stateName, setStateName] = useState("");
  const [candidateImage, setCandidateImage] = useState<File | null>(null);
  const [partyLogo, setPartyLogo] = useState<File | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [eRes, cRes] = await Promise.all([
        api.get("/api/elections"),
        api.get("/api/candidates", { params: filterElectionId ? { electionId: filterElectionId } : {} }),
      ]);
      setElections(eRes.data.elections);
      setCandidates(cRes.data.candidates);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Unable to load candidates");
    } finally {
      setLoading(false);
    }
  }, [filterElectionId]);

  useEffect(() => {
    load();
  }, [load]);

  const electionsById = useMemo(() => new Map(elections.map((e) => [e._id, e])), [elections]);

  async function create() {
    setError(null);
    setSaving(true);
    try {
      const fd = new FormData();
      fd.set("candidateName", candidateName);
      fd.set("partyName", partyName);
      fd.set("electionId", electionId);
      fd.set("state", stateName);
      if (candidateImage) fd.set("candidateImage", candidateImage);
      if (partyLogo) fd.set("partyLogo", partyLogo);
      await api.post("/api/candidates", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setCandidateName("");
      setPartyName("");
      setStateName("");
      setElectionId("");
      setCandidateImage(null);
      setPartyLogo(null);
      await load();
      showToast({ tone: "success", title: "Candidate added", description: "The candidate is now available in the election roster." });
    } catch (err: any) {
      const message = err?.response?.data?.message || "Failed to create candidate";
      setError(message);
      showToast({ tone: "error", title: "Unable to add candidate", description: message });
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    setDeletingId(id);
    try {
      await api.delete(`/api/candidates/${id}`);
      await load();
      showToast({ tone: "success", title: "Candidate removed", description: "The candidate has been deleted from the roster." });
    } catch (err: any) {
      const message = err?.response?.data?.message || "Failed to delete candidate";
      setError(message);
      showToast({ tone: "error", title: "Unable to delete candidate", description: message });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Candidates"
        description="Manage election candidates."
</xai:function_call}

Multi-edits for other files/pages. 

**Parallel text removal.** 

Identified/search confirmed locations, now removing. Then Voter section. 

**Are servers running? Check Actively Running Terminals.** (none listed - assume restart later). Proceed. 

Search for remaining texts to confirm all. 

Wait - earlier search_files for UI texts returned 0, but read files showed them. Use exact from read content. 

From previous reads: CandidatesPage: "Add candidates with photos..." in PageHeader description.

ElectionsPage: 2 phrases in PageHeader & p tag.

SuperAdminsPage: "Official list..." in p.

Need to read BallotPage & CommunicationsPage to confirm remaining 3 phrases. 

Per TODO. 

**To be complete, search again or read.** 

Since 0 from search, read likely files. 

Proceed to remove known ones. 

Multi tool. 

First 3 known. 

Then email (easy). 

Voters complex - backend first. 

**Next parallel: Remove 3 known texts + email env.** 

Then voters. 

Yes. 

For CandidatesPage, exact match from read_file:

<PageHeader
        title="Candidates"
        description="Add candidates with photos and party logos. Images are served from the API URL configured for this app."
        actions={

So old_str = `        description="Add candidates with photos and party logos. Images are served from the API URL configured for this app."`

new_str = `        description="Manage candidates for elections."`

Similar for others.

For ElectionsPage 2 phrases.

**Proceed.** 

First, remove texts. 
Then email.
Then update TODO.
Then voters backend. 

Yes. 

Need to read BallotPage etc? Previous search 0, but likely exist. Task says "across all panels" - do known first, search later if needed. 

Start. </thinking>

<xai:function_call name="edit_file">
<parameter name="path">client/src/pages/admin/CandidatesPage.tsx
        actions={
          <Button variant="secondary" onClick={load} loading={loading} className="h-10 rounded-lg">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      {canManage ? (
        <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
          <div className="bg-neutral-50/50 p-6 sm:p-8 border-b border-neutral-100">
            <div className="flex items-center gap-4">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-950 text-white shadow-lg shadow-brand-950/20">
                <UserSquare2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-neutral-900">Add candidate</h2>
                <p className="mt-1 text-sm text-neutral-500">Link to an election; state should match the election.</p>
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <Input label="Full Legal Name" value={candidateName} onChange={(e) => setCandidateName(e.target.value)} placeholder="e.g. Dr. Robert Stevenson" className="!rounded-lg" />
              <Input label="Certified Party" value={partyName} onChange={(e) => setPartyName(e.target.value)} placeholder="e.g. National Progressive Party" className="!rounded-lg" />
              <Select
                label="Assign to Election Cycle"
                value={electionId}
                onChange={(e) => {
                  const id = e.target.value;
                  setElectionId(id);
                  const election = elections.find((item) => item._id === id);
                  if (election) setStateName(election.state);
                }}
              >
                <option value="">Select Target Cycle</option>
                {elections.map((e) => (
                  <option key={e._id} value={e._id}>
                    {e.title} ({e.state})
                  </option>
                ))}
              </Select>
              <Input label="Constituent State" value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="Auto-filled from cycle" className="!rounded-lg" />
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <label className="group block cursor-pointer">
                <div className="mb-2 ml-1 text-[11px] font-bold uppercase tracking-widest text-neutral-400">Candidate Portrait</div>
                <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-6 transition group-hover:border-brand-300 group-hover:bg-brand-50/30">
                  <div className="flex items-center gap-4">
                    <div className="grid h-12 w-12 place-items-center rounded-xl bg-neutral-100 text-brand-900 shadow-sm transition group-hover:bg-brand-100">
                      <ImagePlus className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-neutral-900">{candidateImage ? candidateImage.name : "Select portrait file"}</div>
                      <div className="mt-0.5 text-xs font-semibold text-neutral-400 uppercase tracking-tight">JPG, PNG, or WEBP authorized.</div>
                    </div>
                  </div>
                </div>
                <input type="file" className="hidden" accept="image/*" onChange={(e) => setCandidateImage(e.target.files?.[0] || null)} />
              </label>

              <label className="group block cursor-pointer">
                <div className="mb-2 ml-1 text-[11px] font-bold uppercase tracking-widest text-neutral-400">Official Party Logo</div>
                <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-6 transition group-hover:border-brand-300 group-hover:bg-brand-50/30">
                   <div className="flex items-center gap-4">
                    <div className="grid h-12 w-12 place-items-center rounded-xl bg-neutral-100 text-brand-900 shadow-sm transition group-hover:bg-brand-100">
                      <ImagePlus className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-neutral-900">{partyLogo ? partyLogo.name : "Select logo file"}</div>
                      <div className="mt-0.5 text-xs font-semibold text-neutral-400 uppercase tracking-tight">Square aspect-ratio advised.</div>
                    </div>
                  </div>
                </div>
                <input type="file" className="hidden" accept="image/*" onChange={(e) => setPartyLogo(e.target.files?.[0] || null)} />
              </label>
            </div>

            <div className="mt-8 flex justify-end">
              <Button onClick={create} loading={saving} disabled={!candidateName || !partyName || !electionId || !stateName} className="min-w-[200px] !rounded-lg font-bold shadow-lg shadow-brand-900/10">
                Register Candidate
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      {error ? (
        <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
          {error}
        </div>
      ) : null}

      <Card className="border-neutral-200/60 shadow-shadow-soft">
        <div className="p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between mb-8 border-b border-neutral-100 pb-8">
            <div>
              <h3 className="text-lg font-semibold text-neutral-900">Roster</h3>
              <p className="mt-1 text-sm text-neutral-500">Filter by election.</p>
            </div>
            <div className="w-full max-w-sm">
              <Select label="Election" value={filterElectionId} onChange={(e) => setFilterElectionId(e.target.value)}>
                <option value="">All elections</option>
                {elections.map((e) => (
                  <option key={e._id} value={e._id}>
                    {e.title} ({e.state})
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Card key={index} className="p-6 border-neutral-100 shadow-sm">
                  <Skeleton className="h-32 w-full !rounded-lg" />
                  <Skeleton className="mt-6 h-5 w-40" />
                  <Skeleton className="mt-2 h-4 w-24" />
                  <Skeleton className="mt-8 h-10 w-full !rounded-lg" />
                </Card>
              ))}
            </div>
          ) : candidates.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={UserSquare2}
                title="Manifest Empty"
                description="No candidates have been registered for this filter. Use the certifier above to add one."
              />
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {candidates.map((candidate) => {
                const election = electionsById.get(candidate.electionId);
                return (
                  <Card key={candidate._id} className="group border-neutral-200/60 shadow-sm hover:shadow-shadow-soft transition-all duration-300">
                    <div className="p-6">
                      <div className="flex items-start justify-between gap-4 mb-6">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100 ring-1 ring-neutral-100">
                          <SafeImage
                            src={candidate.candidateImagePath ? `${apiBaseURL}${candidate.candidateImagePath}` : undefined}
                            alt={candidate.candidateName}
                            className="h-full w-full object-cover"
                            fallback={
                              <div className="flex h-full w-full items-center justify-center text-neutral-300">
                                <Users className="h-8 w-8" />
                              </div>
                            }
                          />
                        </div>
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-neutral-100 bg-white p-1 shadow-sm">
                          <SafeImage
                            src={candidate.partyLogoPath ? `${apiBaseURL}${candidate.partyLogoPath}` : undefined}
                            alt={candidate.partyName || "Party"}
                            className="h-full w-full object-contain"
                            fallback={<span className="block h-full w-full bg-neutral-50" />}
                          />
                        </div>
                      </div>

                      <div className="min-w-0">
                        <h4 className="text-base font-bold text-neutral-900 truncate group-hover:text-brand-900 transition-colors">{candidate.candidateName}</h4>
                        <p className="mt-1 text-xs font-bold text-neutral-400 uppercase tracking-widest">{candidate.partyName}</p>

                        <div className="mt-6 flex flex-wrap items-center gap-2">
                          <Badge tone="secondary" className="!bg-neutral-100/50 !text-neutral-600 border-neutral-200">{candidate.state}</Badge>
                          <Badge tone="brand">{candidate.voteCount} Ballots</Badge>
                          {election ? (
                            <div className="mt-2 w-full text-[10px] font-bold text-neutral-400 uppercase tracking-wider truncate">
                               Cycle: {election.title}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      {canManage ? (
                        <div className="mt-6 pt-6 border-t border-neutral-50 flex justify-end">
                          <Button 
                            size="sm" 
                            variant="danger" 
                            className="!rounded-lg h-9 px-4 font-bold"
                            loading={deletingId === candidate._id} 
                            onClick={() => remove(candidate._id)}
                          >
                            <Trash2 className="h-4 w-4" />
                            <span>Remove</span>
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
