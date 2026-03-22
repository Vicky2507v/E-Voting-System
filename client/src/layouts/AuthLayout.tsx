import React from "react";
import { Card } from "../components/ui/Card";
import { ShieldCheck } from "lucide-react";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-8 sm:px-6">
      <div className="grid w-full max-w-5xl gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch">
        <Card className="relative hidden overflow-hidden bg-brand-950 p-8 text-white lg:flex lg:flex-col lg:justify-between" variant="solid">
          <div className="relative z-10 space-y-6">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="text-lg font-semibold tracking-tight">SecureVote</div>
                <div className="text-xs text-brand-200/90">E-voting portal</div>
              </div>
            </div>
            <div>
              <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Secure, role-based voting</h1>
              <p className="mt-4 text-sm leading-relaxed text-brand-100/85">
                Voters, election admins, and super admins each access tools appropriate to their role.
              </p>
            </div>
          </div>
          <ul className="relative z-10 space-y-2 text-sm text-brand-100/90">
            <li className="flex gap-2">
              <span className="text-brand-300">•</span>
              Email verification for new voter accounts
            </li>
            <li className="flex gap-2">
              <span className="text-brand-300">•</span>
              Password reset via secure link
            </li>
            <li className="flex gap-2">
              <span className="text-brand-300">•</span>
              PDF results and voter receipts
            </li>
          </ul>
        </Card>

        <Card className="flex flex-col overflow-y-auto border-neutral-200/80 p-6 shadow-sm sm:p-10">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand-950 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="text-base font-semibold text-neutral-900">SecureVote</div>
          </div>
          <div className="flex flex-1 flex-col justify-center">{children}</div>
        </Card>
      </div>
    </div>
  );
}
