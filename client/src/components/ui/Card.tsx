import React from "react";
import clsx from "clsx";

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={clsx("rounded-2xl border border-slate-200 bg-white shadow-soft", className)}>{children}</div>;
}

