import { LockKeyhole, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/PageHeader";
import { useAuth } from "../../contexts/AuthContext";
import { formatRole } from "../../utils/format";

export function SettingsPage() {
  const { user, logout } = useAuth();

  return (
    <div className="grid gap-6">
      <PageHeader title="Settings" description="Your profile and session." />

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <Card className="border-neutral-200/80 shadow-sm">
          <div className="border-b border-neutral-100 bg-neutral-50/50 p-6 sm:p-8">
            <div className="flex items-center gap-4">
              <div className="grid h-14 w-14 place-items-center rounded-xl bg-brand-950 text-white">
                <UserRound className="h-7 w-7" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-neutral-900">{user?.fullName}</h3>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge tone="brand">{formatRole(user?.role)}</Badge>
                  {user?.state ? <span className="text-sm text-neutral-500">{user.state}</span> : null}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
            <div className="rounded-lg border border-neutral-100 p-4">
              <div className="text-xs font-medium text-neutral-500">Name</div>
              <div className="mt-1 font-medium text-neutral-900">{user?.fullName || "—"}</div>
            </div>
            <div className="rounded-lg border border-neutral-100 p-4">
              <div className="text-xs font-medium text-neutral-500">Role</div>
              <div className="mt-1 font-medium text-neutral-900">{formatRole(user?.role)}</div>
            </div>
            {user?.email ? (
              <div className="rounded-lg border border-neutral-100 p-4 sm:col-span-2">
                <div className="text-xs font-medium text-neutral-500">Email</div>
                <div className="mt-1 truncate font-medium text-neutral-900">{user.email}</div>
              </div>
            ) : null}
            {user?.voterId ? (
              <div className="rounded-lg border border-neutral-100 p-4 sm:col-span-2">
                <div className="text-xs font-medium text-neutral-500">Voter ID</div>
                <div className="mt-1 font-medium text-neutral-900">{user.voterId}</div>
              </div>
            ) : null}
          </div>
        </Card>

        <div className="grid gap-4">
          <Card className="border-neutral-200/80 p-6 shadow-sm">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-50 text-emerald-800">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <p className="mt-4 text-sm text-neutral-600">You are signed in. Sign out when finished on a shared device.</p>
          </Card>

          <Card className="border-neutral-200/80 p-6 shadow-sm">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-red-50 text-red-800">
              <LockKeyhole className="h-5 w-5" />
            </div>
            <Button variant="danger" fullWidth className="mt-6 h-11 rounded-lg" onClick={logout}>
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
