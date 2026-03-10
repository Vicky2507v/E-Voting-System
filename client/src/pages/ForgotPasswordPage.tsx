import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { PasswordInput } from "../components/ui/PasswordInput";
import { api } from "../services/api";
import { useToast } from "../contexts/ToastContext";

export function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();

  async function requestReset() {
    setError(null);
    setMessage(null);
    try {
      const res = await api.post("/api/auth/forgot-password", { identifier });
      setMessage(res.data.message || "Reset request submitted");
      showToast("If account exists, reset token has been sent to email.", "success");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to request reset");
      showToast(err?.response?.data?.message || "Failed to request reset", "error");
    }
  }

  async function submitReset() {
    setError(null);
    setMessage(null);
    try {
      const res = await api.post("/api/auth/reset-password", { token, password, confirmPassword });
      setMessage(res.data.message || "Password changed successfully");
      showToast(res.data.message || "Password changed successfully", "success");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to reset password");
      showToast(err?.response?.data?.message || "Failed to reset password", "error");
    }
  }

  return (
    <div className="w-full max-w-xl mx-auto">
      <div className="text-3xl font-extrabold tracking-tight text-slate-900">Forgot Password</div>
      <div className="mt-2 text-slate-500 font-medium">Request a reset token, then set a new password.</div>

      <div className="mt-8 grid gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-sm font-extrabold text-slate-900">1) Request Reset Token</div>
          <div className="mt-1 text-xs text-slate-500">We will send a 15-minute reset token to your registered email.</div>
          <div className="mt-3 grid gap-3">
            <Input label="Email, Username, or Voter ID" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
            <Button onClick={requestReset} disabled={!identifier}>
              Send Email Token
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-sm font-extrabold text-slate-900">2) Reset Password</div>
          <div className="mt-1 text-xs text-slate-500">Paste the token from your email and choose a new password.</div>
          <div className="mt-3 grid gap-3">
            <Input label="Reset Token" value={token} onChange={(e) => setToken(e.target.value)} />
            <PasswordInput label="New Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <PasswordInput label="Confirm New Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            <Button onClick={submitReset} disabled={!token || password.length < 8 || confirmPassword.length < 8}>
              Reset Password
            </Button>
          </div>
        </div>

        {error ? <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{error}</div> : null}
        {message ? <div className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-emerald-100">{message}</div> : null}

        <div className="text-sm font-bold text-slate-500">
          Back to{" "}
          <Link to="/login" className="text-brand-600 hover:text-brand-700">
            Login
          </Link>
        </div>
      </div>
    </div>
  );
}
