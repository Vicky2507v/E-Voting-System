import React, { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { api } from "../services/api";

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const token = useMemo(() => params.get("token") || "", [params]);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mismatch = Boolean(password && confirmPassword && password !== confirmPassword);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!token) return setError("Invalid reset link.");
    if (mismatch) return setError("Passwords do not match");
    setLoading(true);
    try {
      await api.post("/api/auth/reset-password", { token, password, confirmPassword });
      nav("/login", { replace: true, state: { reset: true } });
    } catch (err: any) {
      setError(err?.response?.data?.message || "Could not reset password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Choose a new password</h1>
      <p className="mt-2 text-sm text-neutral-600">Use at least 8 characters.</p>

      {!token ? (
        <div className="mt-6 rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
          This link is missing a token. Open the link from your email or request a new reset.
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <Input
            label="New password"
            type="password"
            passwordToggle
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
          <Input
            label="Confirm password"
            type="password"
            passwordToggle
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={mismatch ? "Does not match" : undefined}
            autoComplete="new-password"
            required
          />
          {error ? (
            <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
              {error}
            </div>
          ) : null}
          <Button type="submit" loading={loading} fullWidth className="h-11 rounded-lg">
            Update password
          </Button>
        </form>
      )}

      <p className="mt-8 text-center text-sm text-neutral-500">
        <Link to="/login" className="font-medium text-brand-900 hover:underline underline-offset-4">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
