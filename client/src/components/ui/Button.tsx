import React from "react";
import clsx from "clsx";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md";
};

export function Button({ className, variant = "primary", size = "md", ...props }: Props) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-[1.25rem] font-bold transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-brand-500/10 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed disabled:scale-100";
  const sizes = size === "sm" ? "h-10 px-4 text-sm" : "h-14 px-8 text-base";
  const variants: Record<string, string> = {
    primary: "bg-brand-600 text-white hover:bg-brand-700 hover:shadow-xl hover:shadow-brand-500/20 active:bg-brand-800",
    secondary: "bg-white text-slate-900 hover:bg-slate-50 border-2 border-slate-100 active:bg-slate-100",
    danger: "bg-rose-600 text-white hover:bg-rose-700 hover:shadow-xl hover:shadow-rose-500/20 active:bg-rose-800",
    ghost: "bg-transparent text-slate-700 hover:bg-slate-50 active:bg-slate-100",
  };
  return <button className={clsx(base, sizes, variants[variant], className)} {...props} />;
}

