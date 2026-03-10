import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "securevote_theme_bw";

export function ThemeToggle() {
  const [bw, setBw] = useState(() => localStorage.getItem(STORAGE_KEY) === "1");

  useEffect(() => {
    const root = document.documentElement;
    if (bw) root.classList.add("theme-bw");
    else root.classList.remove("theme-bw");
    localStorage.setItem(STORAGE_KEY, bw ? "1" : "0");
  }, [bw]);

  return (
    <button
      type="button"
      onClick={() => setBw((s) => !s)}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
      aria-label="Toggle black and white mode"
    >
      {bw ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      {bw ? "Color" : "B/W"}
    </button>
  );
}
