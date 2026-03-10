import { useEffect, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { PasswordInput } from "../../components/ui/PasswordInput";
import { StateSelect } from "../../components/ui/StateSelect";
import { useAuth } from "../../contexts/AuthContext";
import { api } from "../../services/api";

export function SettingsPage() {
  const { user, logout, refreshMe } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [username, setUsername] = useState(user?.username || "");
  const [state, setState] = useState(user?.state || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setFullName(user?.fullName || "");
    setEmail(user?.email || "");
    setUsername(user?.username || "");
    setState(user?.state || "");
  }, [user]);

  async function saveProfile() {
    setError(null);
    setMessage(null);
    try {
      await api.patch("/api/auth/profile", {
        fullName,
        email,
        username,
        ...(user?.role !== "VOTER" ? { state } : {}),
      });
      await refreshMe();
      setMessage("Profile updated");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update profile");
    }
  }

  async function changePassword() {
    setError(null);
    setMessage(null);
    try {
      await api.post("/api/auth/change-password", { currentPassword, newPassword, confirmPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage("Password updated");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to change password");
    }
  }

  return (
    <div className="grid gap-6">
      <Card className="p-4">
        <div className="text-lg font-extrabold text-slate-900">Profile</div>
        <div className="mt-1 text-sm text-slate-500">Manage your profile details and password.</div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
          <StateSelect label="State / Region" value={state} onChange={setState} disabled={user?.role === "VOTER"} />
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
          <span className="text-slate-500">Role</span>
          <span className="font-semibold text-slate-900">{user?.role}</span>
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={saveProfile}>Save Profile</Button>
        </div>
      </Card>

      <Card className="p-4">
        <div className="text-lg font-extrabold text-slate-900">Change Password</div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <PasswordInput label="Current Password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          <PasswordInput label="New Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <PasswordInput label="Confirm Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={changePassword} disabled={!currentPassword || newPassword.length < 8 || confirmPassword.length < 8}>
            Change Password
          </Button>
        </div>
        {error ? <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{error}</div> : null}
        {message ? <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-emerald-100">{message}</div> : null}
      </Card>

      <Card className="p-4">
        <div className="text-lg font-extrabold text-slate-900">Session</div>
        <div className="mt-6 flex justify-end">
          <Button variant="danger" onClick={logout}>
            Log out
          </Button>
        </div>
      </Card>
    </div>
  );
}
