import { useCallback, useEffect, useState } from "react";
import { Crown, RefreshCw, ShieldPlus, Trash2 } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { PageHeader } from "../../components/ui/PageHeader";
import { Skeleton } from "../../components/ui/Skeleton";
import { useToast } from "../../contexts/ToastContext";
import { api } from "../../services/api";

type Admin = { _id?: string; id?: string; fullName: string; email: string; role: string };

export function SuperAdminsPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/admins");
      setAdmins(res.data.admins);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function create() {
    setError(null);
    setSaving(true);
    try {
      await api.post("/api/admins", { fullName, email, password });
      setFullName("");
      setEmail("");
      setPassword("");
      await load();
      showToast({ tone: "success", title: "Admin account created", description: `${fullName} can now access the admin workspace.` });
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create admin");
      showToast({ tone: "error", title: "Unable to create admin", description: err?.response?.data?.message || "Failed to create admin" });
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    setDeletingId(id);
    try {
      await api.delete(`/api/admins/${id}`);
      await load();
      showToast({ tone: "success", title: "Admin removed", description: "The selected admin account has been deleted." });
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete admin");
      showToast({ tone: "error", title: "Unable to delete admin", description: err?.response?.data?.message || "Failed to delete admin" });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="System Security"
        title="Administrative Access Control"
        description="Provision platform administrators, manage security credentials, and maintain the hierarchy of authorized system operators."
        actions={
          <Button variant="secondary" onClick={load} loading={loading} className="!rounded-lg h-10 shadow-sm">
            <RefreshCw className="h-4 w-4" />
            <span>Sync Accounts</span>
          </Button>
        }
      />

      <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
        <div className="bg-neutral-50/50 p-6 sm:p-8 border-b border-neutral-100">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-950 text-white shadow-lg shadow-brand-950/20">
              <ShieldPlus className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-neutral-900">Provision Administrator Account</h2>
              <p className="mt-1 text-sm font-medium text-neutral-500">Initialize official operator credentials with restricted jurisdictional access.</p>
            </div>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <Input label="Full Legal Name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Sarah Jenkins" className="!rounded-lg" />
            <Input label="Official Email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. s.jenkins@election.gov" className="!rounded-lg" />
            <Input label="Security Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} hint="Encryption grade: 8+ chars" className="!rounded-lg" />
          </div>
          {error ? (
            <div className="mt-6 rounded-xl border border-danger-200 bg-danger-50/50 px-5 py-4 text-sm font-bold text-danger-800">
              SECURITY ERROR: {error}
            </div>
          ) : null}
          <div className="mt-8 flex justify-end">
            <Button onClick={create} loading={saving} disabled={!fullName || !email || password.length < 8} className="min-w-[200px] !rounded-lg font-bold shadow-lg shadow-brand-900/10">
              Register Administrator
            </Button>
          </div>
        </div>
      </Card>

      <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold text-neutral-900">Active Operator Directory</h3>
              <p className="mt-1 text-sm font-medium text-neutral-500">Official list of all recognized system administrators across the platform.</p>
            </div>
            <Badge tone="brand" className="h-7 !px-4 !rounded-lg">{admins.length} Total Operators</Badge>
          </div>

          {loading ? (
            <div className="grid gap-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <Card key={index} className="p-6 border-neutral-100 shadow-sm">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="mt-3 h-4 w-64" />
                  <Skeleton className="mt-6 h-10 w-24 !rounded-lg" />
                </Card>
              ))}
            </div>
          ) : admins.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={Crown}
                title="Operator Directory Empty"
                description="No additional administrators have been provisioned. Use the security terminal above to add an operator."
              />
            </div>
          ) : (
            <div className="overflow-x-auto -mx-6 sm:-mx-8">
              <div className="inline-block min-w-full align-middle px-6 sm:px-8">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-neutral-100">
                      <th className="py-4 pr-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-left">Operator Details</th>
                      <th className="py-4 pr-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-left">Security Rank</th>
                      <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 text-right">Procedures</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-50">
                    {admins.map((a) => {
                      const id = (a._id || a.id) as string;
                      return (
                        <tr key={id} className="group hover:bg-neutral-50/50 transition-colors">
                          <td className="py-5 pr-4">
                            <div className="text-sm font-bold text-neutral-900 group-hover:text-brand-900 transition-colors">{a.fullName}</div>
                            <div className="mt-1 text-xs font-semibold text-neutral-500">{a.email}</div>
                          </td>
                          <td className="py-5 pr-4">
                            <Badge tone="brand" className="!rounded-md !px-3">{a.role.replace('_', ' ')}</Badge>
                          </td>
                          <td className="py-5 text-right">
                            <Button size="icon" variant="danger" className="!h-9 !w-9 !rounded-lg" loading={deletingId === id} onClick={() => remove(id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
