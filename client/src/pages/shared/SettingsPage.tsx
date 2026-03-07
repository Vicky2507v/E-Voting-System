import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { useAuth } from "../../contexts/AuthContext";

export function SettingsPage() {
  const { user, logout } = useAuth();

  return (
    <div className="grid gap-6">
      <Card className="p-4">
        <div className="text-lg font-extrabold text-slate-900">Profile</div>
        <div className="mt-3 grid gap-2 text-sm">
          <div className="flex justify-between">
            <div className="text-slate-500">Name</div>
            <div className="font-semibold text-slate-900">{user?.fullName}</div>
          </div>
          <div className="flex justify-between">
            <div className="text-slate-500">Role</div>
            <div className="font-semibold text-slate-900">{user?.role}</div>
          </div>
          {user?.state ? (
            <div className="flex justify-between">
              <div className="text-slate-500">State</div>
              <div className="font-semibold text-slate-900">{user?.state}</div>
            </div>
          ) : null}
        </div>
        <div className="mt-6 flex justify-end">
          <Button variant="danger" onClick={logout}>
            Log out
          </Button>
        </div>
      </Card>
    </div>
  );
}

