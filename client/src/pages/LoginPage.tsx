import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuth } from "../contexts/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(identifier, password);
      nav("/app");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="brand" className="!rounded-md !px-2 font-bold">Node Access Restricted</Badge>
        <Badge tone="secondary" className="!rounded-md !px-2 !bg-neutral-100 !text-neutral-500 !border-neutral-200">TLS Protected</Badge>
      </div>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-neutral-900">Secure Portal Login</h1>
      <p className="mt-2 text-sm font-medium leading-relaxed text-neutral-500">
        Enter authorized credentials to access the electronic voting system.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-6">
        <div className="space-y-4">
          <Input
            label="Authorized Identifier"
            placeholder="Email or Voter ID"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoComplete="username"
            className="!rounded-xl h-11"
          />
          <Input
            label="Security Password"
            type="password"
            placeholder="Enter your secret key"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="!rounded-xl h-11"
          />
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between px-1">
          <button type="button" className="text-xs font-bold text-brand-900 transition-colors hover:text-brand-700">
            Forgot access?
          </button>
          <Link to="/register" className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-400 transition-colors hover:text-neutral-900">
            Account registration
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {error ? (
          <div className="rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-[11px] font-bold text-danger-800 uppercase tracking-wide" role="alert">
            {error}
          </div>
        ) : null}

        <Button type="submit" loading={loading} fullWidth size="lg" className="h-12 !rounded-xl font-bold shadow-lg shadow-brand-950/20 bg-brand-950 hover:bg-neutral-900 transition-all">
          Authorize Session
        </Button>

        <div className="pt-4 border-t border-neutral-100">
          <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-3">INTERNAL NODES (DEBUG ONLY)</div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-neutral-50 border border-neutral-100 p-2.5 text-[10px] hover:bg-white transition-colors cursor-pointer" onClick={() => { setIdentifier("admin@gmail.com"); setPassword("admin123"); }}>
                <div className="font-bold text-brand-900 uppercase">Admin</div>
                <div className="mt-0.5 text-neutral-400 truncate">admin@gmail.com</div>
            </div>
            <div className="rounded-xl bg-neutral-50 border border-neutral-100 p-2.5 text-[10px] hover:bg-white transition-colors cursor-pointer" onClick={() => { setIdentifier("superadmin@gmail.com"); setPassword("sadmin123"); }}>
                <div className="font-bold text-neutral-900 uppercase">Super</div>
                <div className="mt-0.5 text-neutral-400 truncate">superadmin@gmail.com</div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
