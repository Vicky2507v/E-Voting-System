import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
    <div className="w-full max-w-sm mx-auto">
      <div className="text-3xl font-extrabold tracking-tight text-slate-900">Welcome Back</div>
      <div className="mt-2 text-slate-500 font-medium">Please enter your credentials to access your secure voting portal.</div>

      <form onSubmit={onSubmit} className="mt-10 space-y-6">
        <div className="space-y-4">
          <Input
            label="Email or Voter ID"
            placeholder="e.g. voter_john_doe"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-between">
          <button type="button" className="text-sm font-bold text-brand-600 hover:text-brand-700 transition-colors">
            Forgot Password?
          </button>
          <Link to="/register" className="text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors">
            Register to Vote
          </Link>
        </div>

        {error ? (
          <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 font-medium ring-1 ring-rose-200/50 animate-in fade-in slide-in-from-top-1 duration-300">
            {error}
          </div>
        ) : null}

        <Button type="submit" disabled={loading} className="w-full shadow-lg shadow-brand-500/20 py-6">
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Checking...
            </span>
          ) : "Sign In to Portal"}
        </Button>

        <div className="pt-6 border-t border-slate-100">
          <div className="text-center">
            <p className="text-[0.7rem] uppercase tracking-wider font-bold text-slate-400 mb-3">Testing Credentials</p>
            <div className="inline-flex flex-col gap-1 text-[0.75rem] text-slate-500 font-medium bg-slate-50 p-3 rounded-xl border border-slate-100">
              <span className="flex justify-between gap-4"><span>Admin:</span> <code className="text-brand-700">admin@gmail.com / admin123</code></span>
              <span className="flex justify-between gap-4"><span>Super:</span> <code className="text-brand-700">superadmin@gmail.com / sadmin123</code></span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

