import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuth } from "../contexts/AuthContext";

export function RegisterPage() {
  const { requestRegistrationOtp, completeRegistration } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState<"details" | "code">("details");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [voterId, setVoterId] = useState("");
  const [state, setState] = useState("");
  const [code, setCode] = useState("");

  const pwdMismatch = useMemo(() => Boolean(password && confirmPassword && password !== confirmPassword), [password, confirmPassword]);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (pwdMismatch) return setError("Passwords do not match");
    setLoading(true);
    try {
      await requestRegistrationOtp(email);
      setStep("code");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Could not send verification code");
    } finally {
      setLoading(false);
    }
  }

  async function finish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (pwdMismatch) return setError("Passwords do not match");
    if (!/^\d{6}$/.test(code.trim())) return setError("Enter the 6-digit code from your email");
    setLoading(true);
    try {
      await completeRegistration({
        fullName,
        email,
        password,
        confirmPassword,
        voterId,
        state,
        code: code.trim(),
      });
      nav("/login", { replace: true, state: { registered: true } });
    } catch (err: any) {
      setError(err?.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-xl">
      <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Create voter account</h1>
      <p className="mt-2 text-sm text-neutral-600">We will email a one-time code to verify your address.</p>

      {step === "details" ? (
        <form onSubmit={sendCode} className="mt-8 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            <Input label="Voter ID" value={voterId} onChange={(e) => setVoterId(e.target.value)} required />
            <Input label="State / region" value={state} onChange={(e) => setState(e.target.value)} required />
            <Input
              label="Password"
              type="password"
              passwordToggle
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              hint="At least 8 characters"
              autoComplete="new-password"
              required
            />
            <Input
              label="Confirm password"
              type="password"
              passwordToggle
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={pwdMismatch ? "Does not match" : undefined}
              autoComplete="new-password"
              required
            />
          </div>
          {error ? (
            <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
              {error}
            </div>
          ) : null}
          <Button type="submit" loading={loading} fullWidth size="lg" className="h-11 rounded-lg">
            Send verification code
          </Button>
        </form>
      ) : (
        <form onSubmit={finish} className="mt-8 space-y-4">
          <p className="text-sm text-neutral-600">
            Enter the 6-digit code sent to <span className="font-medium text-neutral-900">{email}</span>.
          </p>
          <Input
            label="Verification code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            required
          />
          {error ? (
            <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
              {error}
            </div>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="button" variant="secondary" className="h-11 flex-1 rounded-lg" onClick={() => setStep("details")} disabled={loading}>
              Back
            </Button>
            <Button type="submit" loading={loading} className="h-11 flex-1 rounded-lg">
              Complete registration
            </Button>
          </div>
        </form>
      )}

      <p className="mt-8 text-center text-sm text-neutral-500">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-brand-900 underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
