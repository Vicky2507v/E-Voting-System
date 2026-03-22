import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { api } from "../services/api";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await api.post("/api/auth/forgot-password", { email });
      setMessage(res.data?.message || "If an account exists for that email, reset instructions were sent.");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Reset password</h1>
      <p className="mt-2 text-sm text-neutral-600">We will email you a secure link if an account matches this address.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        {message ? (
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-800" role="status">
            {message}
          </div>
        ) : null}
        {error ? (
          <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
            {error}
          </div>
        ) : null}
        <Button type="submit" loading={loading} fullWidth className="h-11 rounded-lg">
          Send reset link
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-neutral-500">
        <Link to="/login" className="font-medium text-brand-900 hover:underline underline-offset-4">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
