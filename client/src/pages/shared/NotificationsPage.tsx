import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck, RefreshCw } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { PageHeader } from "../../components/ui/PageHeader";
import { Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { api } from "../../services/api";
import { formatDateTime } from "../../utils/format";

type Notification = {
  _id: string;
  title: string;
  message: string;
  isRead: boolean;
  timestamp: string;
};

export function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const canCompose = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/notifications");
      setItems(res.data.notifications);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function markRead(id: string) {
    await api.post(`/api/notifications/${id}/read`);
    setItems((s) => s.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    showToast({ tone: "success", title: "Marked as read" });
  }

  const unread = items.filter((n) => !n.isRead).length;

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Notifications"
        description="Messages sent to you or your role."
        actions={
          <div className="flex flex-wrap gap-2">
            {canCompose ? (
              <Link to="/app/communications">
                <Button variant="secondary" className="h-10 rounded-lg">
                  Send messages
                </Button>
              </Link>
            ) : null}
            <Button variant="secondary" onClick={load} loading={loading} className="h-10 rounded-lg">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2 text-sm text-neutral-600">
        <Badge tone="neutral" className="bg-neutral-100 text-neutral-600">
          {unread} unread
        </Badge>
        <span>{items.length} total</span>
      </div>

      <Card className="border-neutral-200/80 shadow-sm">
        <div className="divide-y divide-neutral-100 p-4 sm:p-6">
          {loading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="py-4">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="mt-3 h-4 w-full" />
              </div>
            ))
          ) : items.length === 0 ? (
            <div className="py-10">
              <EmptyState icon={Bell} title="No notifications" description="You are all caught up." />
            </div>
          ) : (
            items.map((n) => (
              <div
                key={n._id}
                className={`flex flex-col gap-3 py-5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between ${n.isRead ? "opacity-80" : ""}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-semibold text-neutral-900">{n.title}</h4>
                    {!n.isRead ? (
                      <Badge tone="brand" className="text-[10px]">
                        New
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-neutral-600">{n.message}</p>
                  <p className="mt-2 text-xs text-neutral-400">{formatDateTime(n.timestamp)}</p>
                </div>
                {!n.isRead ? (
                  <Button size="sm" variant="secondary" onClick={() => markRead(n._id)} className="h-9 shrink-0 rounded-lg">
                    <CheckCheck className="h-4 w-4" />
                    Mark read
                  </Button>
                ) : null}
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
