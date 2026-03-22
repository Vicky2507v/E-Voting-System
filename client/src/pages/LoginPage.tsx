import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuth } from "../contexts/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const st = location.state as { registered?: boolean; reset?: boolean } | null;
    if (st?.registered) {
      setInfo("Account created. Sign in with your email and password.");
      nav(location.pathname, { replace: true, state: {} });
    } else if (st?.reset) {
      setInfo("Password updated. Sign in with your new password.");
      nav(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, nav]);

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
    <div className="w-full max-w-md">
      <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Sign in</h1>
      <p className="mt-2 text-sm text-neutral-600">Use your email, username, or voter ID.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <Input label="Email, username, or voter ID" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required />
        <Input
          label="Password"
          type="password"
          passwordToggle
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <Link to="/forgot-password" className="font-medium text-brand-900 hover:underline underline-offset-4">
            Forgot password?
          </Link>
          <Link to="/register" className="text-neutral-500 hover:text-neutral-800">
            Create account
          </Link>
        </div>

        {info ? (
          <div className="rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-900" role="status">
            {info}
          </div>
        ) : null}
        {error ? (
          <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
            {error}
          </div>
        ) : null}

        <Button type="submit" loading={loading} fullWidth size="lg" className="h-11 rounded-lg">
          Sign in
        </Button>
      </form>
    </div>
  );
}
