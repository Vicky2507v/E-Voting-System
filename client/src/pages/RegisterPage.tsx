import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
    <div className="w-full max-w-2xl mx-auto">
      <div className="text-3xl font-extrabold tracking-tight text-slate-900">Voter Registration</div>
      <div className="mt-2 text-slate-500 font-medium">Create your secure digital identity to participate in the upcoming elections.</div>

      <form onSubmit={onSubmit} className="mt-10 grid gap-6">
        <div className="grid gap-6 md:grid-cols-2">
          <Input label="Full Legal Name" placeholder="As per official ID" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <Input label="Email Address" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} hint="Minimum 8 characters" />
          <Input label="Confirm Password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} error={pwdMismatch ? "Passwords do not match" : undefined} />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Input label="Voter ID Number" placeholder="EX: VT-998877" value={voterId} onChange={(e) => setVoterId(e.target.value)} />
          <Input label="State / Region" placeholder="Select your region" value={state} onChange={(e) => setState(e.target.value)} />
        </div>

        <div className="space-y-2">
          <div className="text-sm font-bold text-slate-700 ml-1">ID Proof (Optional)</div>
          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 transition hover:bg-slate-50 hover:border-brand-300 cursor-pointer group">
            <div className="text-center">
              {idProof ? (
                <div className="space-y-1">
                  <div className="font-bold text-brand-600">{idProof.name}</div>
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">{Math.round(idProof.size / 1024)} KB</div>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="font-bold text-slate-600 group-hover:text-brand-600 transition-colors">Click to upload or drag & drop</div>
                  <div className="text-xs font-medium text-slate-400">PNG, JPG, WEBP, or PDF up to 10MB</div>
                </div>
              )}
            </div>
            <input type="file" className="hidden" accept="image/*,application/pdf" onChange={(e) => setIdProof(e.target.files?.[0] || null)} />
          </label>
        </div>

        {error ? (
          <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 font-medium ring-1 ring-rose-200/50">
            {error}
          </div>
        ) : null}

        <div className="pt-4">
          <Button type="submit" disabled={loading} className="w-full shadow-lg shadow-brand-500/20 py-6">
            {loading ? "Creating account…" : "Complete Registration"}
          </Button>
        </div>

        <div className="text-center text-sm font-bold text-slate-500">
          Already registered?{" "}
          <Link to="/login" className="text-brand-600 hover:text-brand-700 ml-1 transition-colors">
            Sign in to your account
          </Link>
        </div>
      </form>
    </div>
  );
}

