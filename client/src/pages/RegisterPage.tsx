import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { PasswordInput } from "../components/ui/PasswordInput";
import { StateSelect } from "../components/ui/StateSelect";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../services/api";
import { useToast } from "../contexts/ToastContext";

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
  const [otp, setOtp] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState(0);
  const { showToast } = useToast();

  const pwdMismatch = useMemo(() => Boolean(password && confirmPassword && password !== confirmPassword), [password, confirmPassword]);

  React.useEffect(() => {
    if (otpCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCountdown((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCountdown]);

  React.useEffect(() => {
    if (otpSent) setError(null);
  }, [otpSent]);

  async function requestOtp() {
    setError(null);
    if (!email) {
      setError("Enter email before requesting OTP");
      return;
    }
    setOtpSending(true);
    try {
      const res = await api.post("/api/auth/register/request-otp", { email });
      setOtpSent(true);
      setOtpCountdown(Number(res.data?.expiresInSeconds || 60));
      setError(null);
      showToast("OTP sent to your email.", "success");
    } catch (err: any) {
      const message = err?.response?.data?.message || "Failed to send OTP";
      setError(message);
      showToast(message, "error");
    } finally {
      setOtpSending(false);
    }
  }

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
      fd.set("otp", otp);
      await register(fd);
      showToast("Registration complete. Please login.", "success");
      nav("/login");
    } catch (err: any) {
      const message = err?.response?.data?.message || "Registration failed";
      setError(message);
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="text-3xl font-extrabold tracking-tight text-slate-900">Registration</div>
      <div className="mt-2 text-slate-500 font-medium">Register once, then continue with login for future access.</div>

      <form onSubmit={onSubmit} className="mt-10 grid gap-6">
        <div className="grid gap-6 md:grid-cols-2">
          <Input label="Full Legal Name" placeholder="As per official ID" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <Input label="Email Address" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <PasswordInput label="Password" value={password} onChange={(e) => setPassword(e.target.value)} hint="Minimum 8 characters" />
          <PasswordInput label="Confirm Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} error={pwdMismatch ? "Passwords do not match" : undefined} />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Input label="Voter ID Number" placeholder="EX: VT-998877" value={voterId} onChange={(e) => setVoterId(e.target.value)} />
          <StateSelect label="State / Region" value={state} onChange={setState} placeholder="Select your region" />
        </div>
        <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <Input
            label="5 Digit OTP"
            placeholder="Enter OTP"
            value={otp}
            maxLength={5}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            hint={otpSent ? `OTP expires in ${otpCountdown}s` : "Request OTP on your email"}
          />
          <Button
            type="button"
            variant="secondary"
            onClick={requestOtp}
            disabled={otpSending || (otpSent && otpCountdown > 0)}
          >
            {otpSending ? "Sending..." : otpSent && otpCountdown > 0 ? `Resend in ${otpCountdown}s` : "Send OTP"}
          </Button>
        </div>

        {error ? (
          <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 font-medium ring-1 ring-rose-200/50">
            {error}
          </div>
        ) : null}

        <div className="pt-4">
          <Button type="submit" disabled={loading || otp.length !== 5} className="w-full shadow-lg shadow-brand-500/20 py-6">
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
