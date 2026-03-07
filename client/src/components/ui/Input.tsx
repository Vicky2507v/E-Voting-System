import React from "react";
import clsx from "clsx";

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string;
};

export function Input({ label, hint, error, className, ...props }: Props) {
  return (
    <label className="block space-y-2">
      {label ? <div className="text-sm font-bold text-slate-700 ml-1">{label}</div> : null}
      <div className="relative group">
        <input
          className={clsx(
            "h-12 w-full rounded-2xl border-2 bg-slate-50/50 px-4 text-sm font-medium outline-none transition-all duration-200",
            error
              ? "border-rose-100 bg-rose-50/30 text-rose-900 focus:border-rose-300 focus:bg-white"
              : "border-slate-100 text-slate-900 group-hover:border-slate-200 focus:border-brand-300 focus:bg-white focus:ring-4 focus:ring-brand-500/5",
            className
          )}
          {...props}
        />
      </div>
      {error ? (
        <div className="ml-1 text-xs font-semibold text-rose-600 flex items-center gap-1">
          <span className="inline-block h-1 w-1 rounded-full bg-rose-600" />
          {error}
        </div>
      ) : hint ? (
        <div className="ml-1 text-xs font-medium text-slate-400">{hint}</div>
      ) : null}
    </label>
  );
}

