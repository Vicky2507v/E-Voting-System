import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, BarChart3, Bell, History, LogOut, Settings, ShieldCheck, Users } from "lucide-react";
import clsx from "clsx";
import { useAuth } from "../contexts/AuthContext";
import { ElectionCountdown } from "../components/ElectionCountdown";
import { ThemeToggle } from "../components/ThemeToggle";

const navBase = "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition-all duration-200 border border-transparent";

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = [
    { to: "/app", label: "Dashboard", icon: BarChart3, roles: ["ADMIN", "SUPER_ADMIN"] as const },
    { to: "/app/elections", label: "Elections", icon: ShieldCheck, roles: ["ADMIN", "SUPER_ADMIN"] as const },
    { to: "/app/candidates", label: "Candidates", icon: Users, roles: ["ADMIN", "SUPER_ADMIN"] as const },
    { to: "/app/results", label: "Results", icon: BarChart3, roles: ["ADMIN", "SUPER_ADMIN"] as const },
    { to: "/app/history", label: "History", icon: History, roles: ["ADMIN", "SUPER_ADMIN"] as const },
    { to: "/app/voter-tracker", label: "Voter Tracker", icon: Users, roles: ["ADMIN", "SUPER_ADMIN"] as const },
    { to: "/app/ballot", label: "Ballot", icon: ShieldCheck, roles: ["VOTER"] as const },
    { to: "/app/notifications", label: "Notifications", icon: Bell, roles: ["VOTER", "ADMIN", "SUPER_ADMIN"] as const },
    { to: "/app/admins", label: "Admins", icon: Users, roles: ["SUPER_ADMIN"] as const },
    { to: "/app/settings", label: "Settings", icon: Settings, roles: ["VOTER", "ADMIN", "SUPER_ADMIN"] as const },
  ];

  return (
    <div className="min-h-full bg-slate-50/50">
      <div className="mx-auto flex min-h-screen max-w-[1400px] gap-4 px-3 py-4 md:gap-8 md:px-4 md:py-8">
        <aside className="hidden w-72 shrink-0 flex-col rounded-[2.5rem] bg-white p-6 shadow-xl shadow-slate-200/50 md:flex border border-slate-100/50">
          <div className="flex items-center gap-4 px-2 py-4 border-b border-slate-100 mb-6">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-500/20">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">SecureVote</div>
              <div className="text-[0.65rem] uppercase tracking-widest font-bold text-slate-400 mt-1">
                {user?.role.replace("_", " ")} Portal
              </div>
            </div>
          </div>
          <nav className="flex-1 space-y-2 overflow-y-auto pr-2">
            {links
              .filter((l) => (user ? (l.roles as readonly string[]).includes(user.role) : false))
              .map((l) => {
                const Icon = l.icon;
                return (
                  <NavLink
                    key={l.to}
                    to={l.to}
                    end={l.to === "/app"}
                    className={({ isActive }) =>
                      clsx(
                        navBase,
                        isActive
                          ? "bg-brand-50 text-brand-600 border-brand-100/50 shadow-sm"
                          : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                      )
                    }
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {l.label}
                  </NavLink>
                );
              })}
          </nav>

          <div className="mt-8 rounded-3xl bg-slate-50 p-4 border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-bold">
                {user?.fullName.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-slate-900 truncate">{user?.fullName}</div>
                <div className="text-[0.65rem] uppercase font-bold text-slate-400">{user?.role}</div>
              </div>
            </div>
            <button
              onClick={logout}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-3 py-3 text-sm font-bold text-rose-600 shadow-sm border border-slate-100 transition-all hover:bg-rose-50 hover:border-rose-100 hover:text-rose-700 active:scale-[0.98]"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
          <header className="flex h-auto min-h-20 flex-wrap items-center justify-between gap-3 rounded-[2rem] bg-white px-4 py-4 shadow-xl shadow-slate-200/50 border border-slate-100/50 md:px-8">
            <div>
              <div className="text-sm font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Welcome back</div>
              <div className="text-xl font-extrabold text-slate-900 leading-none">
                {user ? user.fullName : "User"}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden items-center gap-2 md:flex">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:scale-[0.98]"
                  aria-label="Go back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(1)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:scale-[0.98]"
                  aria-label="Go forward"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <ThemeToggle />
              <NavLink
                to="/app/notifications"
                className="relative inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-600 transition-all hover:bg-slate-100 hover:text-slate-900 active:scale-90 border border-slate-100"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute top-3 right-3 h-2 w-2 rounded-full bg-brand-500 border-2 border-white" />
              </NavLink>
            </div>
            <nav className="w-full md:hidden">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {links
                  .filter((l) => (user ? (l.roles as readonly string[]).includes(user.role) : false))
                  .map((l) => (
                    <NavLink
                      key={l.to}
                      to={l.to}
                      end={l.to === "/app"}
                      className={({ isActive }) =>
                        clsx(
                          "whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-bold",
                          isActive ? "border-brand-200 bg-brand-50 text-brand-700" : "border-slate-200 bg-slate-50 text-slate-700"
                        )
                      }
                    >
                      {l.label}
                    </NavLink>
                  ))}
                <div className="ml-auto flex items-center gap-2 pl-1">
                  <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 active:scale-[0.98]"
                    aria-label="Go back"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(1)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 active:scale-[0.98]"
                    aria-label="Go forward"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                <button
                  onClick={logout}
                  className="whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
                >
                  Sign Out
                </button>
              </div>
            </nav>
          </header>
          <ElectionCountdown />

          <main className="mt-8 min-w-0 flex-1">
            <Outlet />
          </main>
          <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 px-2 py-2 backdrop-blur md:hidden">
            <div className="mx-auto grid max-w-xl grid-cols-4 gap-2">
              {links
                .filter((l) => (user ? (l.roles as readonly string[]).includes(user.role) : false))
                .slice(0, 4)
                .map((l) => {
                  const Icon = l.icon;
                  return (
                    <NavLink
                      key={`bottom-${l.to}`}
                      to={l.to}
                      end={l.to === "/app"}
                      className={({ isActive }) =>
                        clsx(
                          "inline-flex flex-col items-center justify-center rounded-xl px-2 py-2 text-[11px] font-bold",
                          isActive ? "bg-brand-100 text-brand-800" : "text-slate-600"
                        )
                      }
                    >
                      <Icon className="h-4 w-4" />
                      <span className="mt-1 truncate">{l.label}</span>
                    </NavLink>
                  );
                })}
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
}
