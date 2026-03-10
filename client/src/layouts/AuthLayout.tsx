import React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ThemeToggle } from "../components/ThemeToggle";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="min-h-full bg-slate-50 flex items-center justify-center p-4">
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-[2rem] bg-white shadow-2xl md:grid-cols-2">
        <div className="absolute left-0 right-0 top-4 z-10 mx-auto flex w-full max-w-5xl items-center justify-end gap-2 px-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            aria-label="Go back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate(1)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            aria-label="Go forward"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <ThemeToggle />
        </div>
        <div className="relative hidden flex-col justify-between bg-slate-950 p-12 text-white md:flex overflow-hidden">
          {/* Decorative background elements */}
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-orange-900/30 blur-3xl" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white shadow-lg shadow-brand-900/20">
                <div className="h-5 w-5 rounded-full bg-brand-600" />
              </div>
              <div className="text-xl font-bold tracking-tight text-brand-300">SecureVote</div>
            </div>

            <div className="mt-20">
              <h1 className="text-5xl font-extrabold tracking-tight leading-[1.1]">
                Your Vote,
                <br />
                <span className="text-brand-400">Your Voice,</span>
                <br />
                Secured.
              </h1>
              <p className="mt-8 max-w-sm text-lg text-brand-50/90 leading-relaxed font-medium">
                The next generation of digital democracy. Built with military-grade encryption to ensure every vote counts.
              </p>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-4 py-2 px-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 w-fit">
            <div className="flex -space-x-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 w-8 rounded-full border-2 border-brand-600 bg-slate-200" />
              ))}
            </div>
            <div className="text-xs font-semibold text-brand-50">
              Joined by <span className="text-white">2M+</span> verified voters
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center p-8 lg:p-16">
          {children}
        </div>
      </div>
    </div>
  );
}
