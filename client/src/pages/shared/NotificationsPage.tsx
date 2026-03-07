import { useCallback, useEffect, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { api } from "../../services/api";

type Notification = {
  _id: string;
  title: string;
  message: string;
  isRead: boolean;
  timestamp: string;
};

export function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);

  const load = useCallback(async () => {
    const res = await api.get("/api/notifications");
    setItems(res.data.notifications);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function markRead(id: string) {
    await api.post(`/api/notifications/${id}/read`);
    setItems((s) => s.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
  }

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-lg font-extrabold text-slate-900">Notifications</div>
          <div className="text-sm text-slate-500">Election lifecycle events and vote receipts.</div>
        </div>
        <Button variant="secondary" onClick={load}>
          Refresh
        </Button>
      </div>

      <div className="mt-4 space-y-3">
        {items.map((n) => (
          <div key={n._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <div className="truncate text-sm font-extrabold text-slate-900">{n.title}</div>
                  {!n.isRead ? <span className="inline-flex rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700 ring-1 ring-brand-100">NEW</span> : null}
                </div>
                <div className="mt-1 text-sm text-slate-600">{n.message}</div>
                <div className="mt-2 text-xs text-slate-500">{new Date(n.timestamp).toLocaleString()}</div>
              </div>
              {!n.isRead ? (
                <Button size="sm" variant="secondary" onClick={() => markRead(n._id)}>
                  Mark read
                </Button>
              ) : null}
            </div>
          </div>
        ))}
        {items.length === 0 ? <div className="py-10 text-center text-sm text-slate-500">No notifications.</div> : null}
      </div>
    </Card>
  );
}

