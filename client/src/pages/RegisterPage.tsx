import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuth } from "../contexts/AuthContext";

export function RegisterPage() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [voterId, setVoterId] = useState("");
  const [state, setState] = useState("");
  const [idProof, setIdProof] = useState<File | null>(null);

  const pwdMismatch = useMemo(() => Boolean(password && confirmPassword && password !== confirmPassword), [password, confirmPassword]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (pwdMismatch) return setError("Passwords do not match");
    setLoading(true);
    try {
      const fd = new FormData();
      fd.set("fullName", fullName);
      fd.set("email", email);
      fd.set("password", password);
      fd.set("confirmPassword", confirmPassword);
      fd.set("voterId", voterId);
      fd.set("state", state);
      if (idProof) fd.set("idProof", idProof);
      await register(fd);
      nav("/app/ballot");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Badge tone="brand" className="!rounded-md !px-2 font-bold">Node Enrollment</Badge>
        <Badge tone="neutral" className="!rounded-md !px-2 !bg-neutral-100 !text-neutral-500 !border-neutral-200">Identity-Verified Registration</Badge>
      </div>
      <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900">Voter Onboarding</h1>
      <p className="mt-2 text-sm font-medium leading-relaxed text-neutral-500">
        Initialize your cryptographically shielded voter node.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full Legal Name"
            placeholder="As per primary ID"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
            className="!rounded-xl h-10"
          />
          <Input
            label="Email Node"
            placeholder="operator@system.gov"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className="!rounded-xl h-10"
          />
          <Input
            label="National Voter ID"
            placeholder="VT-XXXX-XXXX"
            value={voterId}
            onChange={(e) => setVoterId(e.target.value)}
            className="!rounded-xl h-10"
          />
          <Input 
              label="Jurisdiction" 
              placeholder="State / Region" 
              value={state} 
              onChange={(e) => setState(e.target.value)} 
              className="!rounded-xl h-10"
          />
          <Input
            label="Access Secret"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="Min. 8 chars"
            autoComplete="new-password"
            className="!rounded-xl h-10"
          />
          <Input
            label="Confirm Secret"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={pwdMismatch ? "Mismatch" : undefined}
            autoComplete="new-password"
            className="!rounded-xl h-10"
          />
        </div>

        <div className="rounded-xl border border-neutral-100 bg-neutral-50/50 p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
               <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Supporting Attachment (Optional)</div>
               <div className="mt-1 text-xs font-bold text-neutral-950 truncate">
                  {idProof ? idProof.name : "Initialize identity verification scan"}
               </div>
            </div>
            <label className="shrink-0">
              <div className="flex px-3 py-1.5 rounded-lg bg-white border border-neutral-200 text-[10px] font-bold text-brand-900 cursor-pointer hover:bg-neutral-50 shadow-sm">
                {idProof ? "Replace" : "Upload File"}
              </div>
              <input
                type="file"
                className="hidden"
                accept="image/*,application/pdf"
                onChange={(e) => setIdProof(e.target.files?.[0] || null)}
              />
            </label>
          </div>
        </div>

        {error ? (
          <div className="rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-[11px] font-bold text-danger-800 uppercase tracking-wide" role="alert">
            {error}
          </div>
        ) : null}

        <div className="pt-2">
          <Button type="submit" loading={loading} fullWidth size="lg" className="h-12 !rounded-xl font-bold shadow-lg shadow-brand-950/20 bg-brand-950 hover:bg-neutral-900 transition-all">
            Initialize Enrollment
          </Button>
        </div>

        <div className="text-center pt-2">
          <p className="text-xs font-bold text-neutral-400">
            Registered?{" "}
            <Link to="/login" className="ml-1 text-brand-900 decoration-brand-200 underline underline-offset-4">
              Portal Access
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
