import { useCallback, useEffect, useState } from "react";
import { Mail, Send, Users } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { PageHeader } from "../../components/ui/PageHeader";
import { Select } from "../../components/ui/Select";
import { Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { api } from "../../services/api";
import { formatDateTime } from "../../utils/format";

type Audience = "SINGLE_USER" | "ALL_VOTERS" | "ALL_ADMINS" | "ALL_ADMINS_AND_VOTERS";

type SearchUser = { _id: string; fullName: string; email?: string; role: string; voterId?: string };

type MessageLog = {
  _id: string;
  audience: Audience;
  title: string;
  body: string;
  sendInApp: boolean;
  sendEmail: boolean;
  inAppCount: number;
  emailAttempted: number;
  emailSent: number;
  emailFailed: number;
  targetLabel?: string;
  createdAt: string;
  errors?: { email?: string; message?: string }[];
};

const audienceLabels: Record<Audience, string> = {
  SINGLE_USER: "One person",
  ALL_VOTERS: "All voters (in-app + optional email)",
  ALL_ADMINS: "All admins (in-app + optional email)",
  ALL_ADMINS_AND_VOTERS: "All admins & voters (in-app + optional email)",
};

export function CommunicationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isSuper = user?.role === "SUPER_ADMIN";

  const [audience, setAudience] = useState<Audience>("ALL_VOTERS");
  const [targetUserId, setTargetUserId] = useState("");
  const [searchQ, setSearchQ] = useState("");
  const [searchRole, setSearchRole] = useState<"ADMIN" | "VOTER">("VOTER");
  const [searchHits, setSearchHits] = useState<SearchUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [inApp, setInApp] = useState(true);
  const [emailChannel, setEmailChannel] = useState(false);
  const [sending, setSending] = useState(false);
  const [logs, setLogs] = useState<MessageLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const res = await api.get("/api/communications/history");
      setLogs(res.data.logs);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    if (audience !== "SINGLE_USER") {
      setSearchHits([]);
      return;
    }
    if (searchQ.trim().length < 2) {
      setSearchHits([]);
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.get("/api/communications/users/search", {
          params: { q: searchQ.trim(), ...(isSuper ? { roleFilter: searchRole } : {}) },
        });
        setSearchHits(res.data.users);
      } catch {
        setSearchHits([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [audience, searchQ, searchRole, isSuper]);

  async function send() {
    setSending(true);
    try {
      await api.post("/api/communications/send", {
        audience,
        targetUserId: audience === "SINGLE_USER" ? targetUserId : undefined,
        title,
        message,
        channels: { inApp, email: emailChannel },
      });
      showToast({ tone: "success", title: "Message sent", description: "Delivery status is recorded below." });
      setTitle("");
      setMessage("");
      setTargetUserId("");
      setSearchQ("");
      await loadLogs();
    } catch (err: any) {
      showToast({ tone: "error", title: "Send failed", description: err?.response?.data?.message || "Unable to send" });
    } finally {
      setSending(false);
    }
  }

  const audienceOptions: { value: Audience; label: string }[] = isSuper
    ? [
        { value: "SINGLE_USER", label: audienceLabels.SINGLE_USER },
        { value: "ALL_VOTERS", label: audienceLabels.ALL_VOTERS },
        { value: "ALL_ADMINS", label: audienceLabels.ALL_ADMINS },
        { value: "ALL_ADMINS_AND_VOTERS", label: audienceLabels.ALL_ADMINS_AND_VOTERS },
      ]
    : [
        { value: "SINGLE_USER", label: audienceLabels.SINGLE_USER },
        { value: "ALL_VOTERS", label: audienceLabels.ALL_VOTERS },
      ];

  return (
    <div className="grid gap-8">
      <PageHeader title="Communications" description="Send notifications and review delivery history." />

      <Card className="border-neutral-200/80 p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-neutral-900">
          <Send className="h-5 w-5 text-brand-800" />
          <h2 className="text-lg font-semibold">Compose</h2>
        </div>
        <div className="mt-6 grid gap-4">
          <Select label="Audience" value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
            {audienceOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>

          {audience === "SINGLE_USER" ? (
            <div className="grid gap-3 rounded-lg border border-neutral-100 bg-neutral-50/50 p-4">
              {isSuper ? (
                <Select label="Recipient type" value={searchRole} onChange={(e) => setSearchRole(e.target.value as "ADMIN" | "VOTER")}>
                  <option value="VOTER">Voter</option>
                  <option value="ADMIN">Admin</option>
                </Select>
              ) : null}
              <Input label="Search by name, email, or voter ID" value={searchQ} onChange={(e) => setSearchQ(e.target.value)} autoComplete="off" />
              {searching ? (
                <div className="text-sm text-neutral-500">Searching…</div>
              ) : searchHits.length > 0 ? (
                <div className="max-h-44 space-y-1 overflow-y-auto rounded-md border border-neutral-200 bg-white p-2">
                  {searchHits.map((u) => (
                    <button
                      key={u._id}
                      type="button"
                      className={`flex w-full flex-col rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-brand-50 ${
                        targetUserId === u._id ? "bg-brand-50 ring-1 ring-brand-200" : ""
                      }`}
                      onClick={() => setTargetUserId(u._id)}
                    >
                      <span className="font-medium text-neutral-900">{u.fullName}</span>
                      <span className="text-xs text-neutral-500">{u.email || u.voterId || u.role}</span>
                    </button>
                  ))}
                </div>
              ) : searchQ.trim().length >= 2 ? (
                <div className="text-sm text-neutral-500">No matches.</div>
              ) : (
                <div className="text-sm text-neutral-500">Type at least 2 characters to search.</div>
              )}
            </div>
          ) : null}

          <Input label="Subject" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
          <label className="block space-y-1.5">
            <span className="ml-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-neutral-500">Message</span>
            <textarea
              className="min-h-[120px] w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 shadow-sm outline-none focus:border-brand-700/60 focus:ring-2 focus:ring-brand-700/5"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={2000}
              required
            />
          </label>

          <fieldset className="flex flex-wrap gap-6 text-sm">
            <legend className="sr-only">Channels</legend>
            <label className="flex items-center gap-2 font-medium text-neutral-700">
              <input type="checkbox" checked={inApp} onChange={(e) => setInApp(e.target.checked)} className="rounded border-neutral-300" />
              In-app notification
            </label>
            <label className="flex items-center gap-2 font-medium text-neutral-700">
              <input type="checkbox" checked={emailChannel} onChange={(e) => setEmailChannel(e.target.checked)} className="rounded border-neutral-300" />
              Email
            </label>
          </fieldset>

          <Button
            className="h-11 max-w-xs rounded-lg"
            onClick={send}
            loading={sending}
            disabled={!title.trim() || !message.trim() || !inApp && !emailChannel || (audience === "SINGLE_USER" && !targetUserId)}
          >
            <Mail className="h-4 w-4" />
            Send
          </Button>
        </div>
      </Card>

      <Card className="border-neutral-200/80 p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-neutral-900">
          <Users className="h-5 w-5 text-brand-800" />
          <h2 className="text-lg font-semibold">History & delivery</h2>
        </div>
        <p className="mt-1 text-sm text-neutral-500">{isSuper ? "All outbound messages." : "Your sent messages."}</p>

        <div className="mt-6 overflow-x-auto">
          {loadingLogs ? (
            <Skeleton className="h-40 w-full rounded-lg" />
          ) : logs.length === 0 ? (
            <p className="text-sm text-neutral-500">No messages yet.</p>
          ) : (
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  <th className="py-3 pr-4">When</th>
                  <th className="py-3 pr-4">Audience</th>
                  <th className="py-3 pr-4">Subject</th>
                  <th className="py-3 pr-4">In-app</th>
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3">Issues</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {logs.map((row) => (
                  <tr key={row._id} className="align-top">
                    <td className="py-3 pr-4 whitespace-nowrap text-neutral-600">{formatDateTime(row.createdAt)}</td>
                    <td className="py-3 pr-4 text-neutral-800">
                      {audienceLabels[row.audience] || row.audience}
                      {row.targetLabel ? <div className="text-xs text-neutral-500">{row.targetLabel}</div> : null}
                    </td>
                    <td className="py-3 pr-4 font-medium text-neutral-900">{row.title}</td>
                    <td className="py-3 pr-4 text-neutral-600">{row.sendInApp ? `${row.inAppCount} posted` : "—"}</td>
                    <td className="py-3 pr-4 text-neutral-600">
                      {row.sendEmail ? `${row.emailSent}/${row.emailAttempted} sent` : "—"}
                      {row.emailFailed > 0 ? <span className="ml-1 text-danger-600">({row.emailFailed} failed)</span> : null}
                    </td>
                    <td className="py-3 text-xs text-danger-700">
                      {row.errors?.slice(0, 2).map((e, i) => (
                        <div key={i}>{e.email}: {e.message}</div>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
