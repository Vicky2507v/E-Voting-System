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
      <PageHeader
        eyebrow="Security Terminal"
        title="Authenticated Identity Management"
        description="Review the cryptographic identity tied to this session, monitor authorization levels, and manage official operator credentials."
      />

      <div className="grid gap-8 xl:grid-cols-[1.3fr_0.7fr]">
        <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
          <div className="bg-neutral-50/50 p-6 sm:p-8 border-b border-neutral-100">
            <div className="flex items-center gap-6">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-950 text-white shadow-xl shadow-brand-950/20">
                <UserRound className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-neutral-900">{user?.fullName}</h3>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <Badge tone="brand" className="!rounded-md !px-3">{formatRole(user?.role)}</Badge>
                  {user?.state ? (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-neutral-100/50 border border-neutral-200 text-[11px] font-bold text-neutral-500 uppercase tracking-widest">
                      Jurisdiction: {user.state}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="group rounded-xl border border-neutral-100 bg-white p-5 transition-all hover:border-brand-100 hover:shadow-shadow-soft">
                <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Legal Identifier</div>
                <div className="mt-3 text-base font-bold text-neutral-900">{user?.fullName || "--"}</div>
              </div>
              <div className="group rounded-xl border border-neutral-100 bg-white p-5 transition-all hover:border-brand-100 hover:shadow-shadow-soft">
                <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Authorization Rank</div>
                <div className="mt-3 text-base font-bold text-neutral-900">{formatRole(user?.role)}</div>
              </div>
              {user?.email ? (
                <div className="group rounded-xl border border-neutral-100 bg-white p-5 transition-all hover:border-brand-100 hover:shadow-shadow-soft">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Communication Node</div>
                  <div className="mt-3 text-base font-bold text-neutral-900 truncate">{user.email}</div>
                </div>
              ) : null}
              {user?.voterId ? (
                <div className="group rounded-xl border border-neutral-100 bg-white p-5 transition-all hover:border-brand-100 hover:shadow-shadow-soft">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Registry Serial ID</div>
                  <div className="mt-3 text-base font-bold text-neutral-900 tracking-tight">{user.voterId}</div>
                </div>
              ) : null}
              {user?.state ? (
                <div className="group rounded-xl border border-neutral-100 bg-white p-5 transition-all hover:border-brand-100 hover:shadow-shadow-soft">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Operational Territory</div>
                  <div className="mt-3 text-base font-bold text-neutral-900">{user.state}</div>
                </div>
              ) : null}
            </div>
          </div>
        </Card>

        <div className="grid gap-6">
          <Card className="border-neutral-200/60 shadow-shadow-soft p-6 sm:p-8 flex flex-col items-center text-center">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-success-50 text-success-700 shadow-sm shadow-success-200/50 mb-6">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <h4 className="text-lg font-bold text-neutral-900">Secure Protocol Active</h4>
            <p className="mt-2 text-sm font-medium leading-relaxed text-neutral-500">
              This session is shielded by multi-layered cryptographic protocols. Access is restricted to the authorized node permissions.
            </p>
          </Card>

          <Card className="border-neutral-200/60 shadow-shadow-soft p-6 sm:p-8 flex flex-col items-center text-center">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-danger-50 text-danger-700 shadow-sm shadow-danger-200/50 mb-6 font-bold">
              <LockKeyhole className="h-7 w-7" />
            </div>
            <h4 className="text-lg font-bold text-neutral-900">Session Security</h4>
            <p className="mt-2 text-sm font-medium leading-relaxed text-neutral-500">
              Terminate the current active session after monitoring completes to ensure node integrity.
            </p>
            <Button 
                variant="danger" 
                fullWidth 
                className="mt-8 justify-center h-12 !rounded-xl font-bold shadow-lg shadow-danger-900/10" 
                onClick={logout}
            >
              <LogOut className="h-4 w-4" />
              <span>Terminate Session</span>
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
