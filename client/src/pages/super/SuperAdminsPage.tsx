import { useCallback, useEffect, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { api } from "../../services/api";

type Admin = { _id?: string; id?: string; fullName: string; email: string; role: string };

export function SuperAdminsPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await api.get("/api/admins");
    setAdmins(res.data.admins);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function create() {
    setError(null);
    try {
      await api.post("/api/admins", { fullName, email, password });
      setFullName("");
      setEmail("");
      setPassword("");
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create admin");
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await api.delete(`/api/admins/${id}`);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete admin");
    }
  }

  return (
    <div className="grid gap-6">
      <Card className="p-4">
        <div className="text-lg font-extrabold text-slate-900">Admin Management</div>
        <div className="mt-1 text-sm text-slate-500">Create and manage platform admins (Super Admin only).</div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} hint="Minimum 8 characters" />
        </div>
        {error ? <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{error}</div> : null}
        <div className="mt-4 flex justify-end">
          <Button onClick={create} disabled={!fullName || !email || password.length < 8}>
            Create Admin
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-extrabold text-slate-900">Platform Admins</div>
            <div className="text-sm text-slate-500">All admin accounts (excluding Super Admin).</div>
          </div>
          <Button variant="secondary" onClick={load}>
            Refresh
          </Button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs font-bold text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {admins.map((a) => {
                const id = (a._id || a.id) as string;
                return (
                  <tr key={id} className="border-b border-slate-100">
                    <td className="py-3 pr-4 font-semibold text-slate-900">{a.fullName}</td>
                    <td className="py-3 pr-4 text-slate-700">{a.email}</td>
                    <td className="py-3 text-right">
                      <Button size="sm" variant="danger" onClick={() => remove(id)}>
                        Delete
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {admins.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-sm text-slate-500">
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

