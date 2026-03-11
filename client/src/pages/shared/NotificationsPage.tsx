import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, RefreshCw } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { PageHeader } from "../../components/ui/PageHeader";
import { Skeleton } from "../../components/ui/Skeleton";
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
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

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
    showToast({ tone: "success", title: "Notification marked as read" });
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Official Communication"
        title="Election Lifecycle Alerts"
        description="Review high-priority system notifications, cryptographic ballot receipts, and operational status updates."
        actions={
          <Button variant="secondary" onClick={load} loading={loading} className="!rounded-lg h-10 shadow-sm border-neutral-200">
            <RefreshCw className="h-4 w-4" />
            <span>Sync Inbox</span>
          </Button>
        }
      />

      <Card className="border-neutral-200/60 shadow-shadow-soft overflow-hidden">
        <div className="bg-neutral-50/50 p-6 sm:p-8 border-b border-neutral-100 mb-8">
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone="brand" className="h-7 !px-4 !rounded-lg">{items.filter((item) => !item.isRead).length} Unread Messages</Badge>
            <Badge tone="neutral" className="h-7 !px-4 !rounded-lg !bg-neutral-100 !text-neutral-500">{items.length} Total Logs</Badge>
          </div>
        </div>

        <div className="px-6 sm:px-8 pb-8 space-y-4">
          {loading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <Card key={index} className="p-6 border-neutral-100 shadow-sm">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="mt-4 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-4/5" />
                <Skeleton className="mt-6 h-10 w-32 !rounded-lg" />
              </Card>
            ))
          ) : items.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={Bell}
                title="Inbox Clear"
                description="Election updates, turnout alerts, and operational messages will populate this timeline upon release."
              />
            </div>
          ) : (
            items.map((n) => (
              <Card key={n._id} className={`p-6 border-neutral-200/60 transition-all duration-300 ${n.isRead ? 'opacity-80' : 'bg-brand-50/10 border-brand-100 shadow-sm'}`}>
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3 mb-3">
                      <div className={`h-2.5 w-2.5 rounded-full ${n.isRead ? 'bg-neutral-200' : 'bg-brand-900 animate-pulse'}`} />
                      <h4 className="text-base font-bold text-neutral-900">{n.title}</h4>
                      {!n.isRead && <Badge tone="brand" className="!rounded-md !text-[10px] !py-0.5 !px-2">Action Required</Badge>}
                    </div>
                    <p className="text-sm font-medium leading-relaxed text-neutral-600">{n.message}</p>
                    <div className="mt-4 text-[10px] font-bold uppercase tracking-widest text-neutral-400 opacity-60 flex items-center gap-2">
                       <RefreshCw className="h-3 w-3" />
                       {formatDateTime(n.timestamp)}
                    </div>
                  </div>
                  {!n.isRead ? (
                    <Button 
                      size="sm" 
                      variant="secondary" 
                      onClick={() => markRead(n._id)}
                      className="!rounded-lg h-9 px-4 font-bold border-brand-200 text-brand-900 hover:bg-brand-900 hover:text-white transition-all shrink-0"
                    >
                      <CheckCheck className="h-4 w-4" />
                      <span>Archive Notification</span>
                    </Button>
                  ) : (
                    <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 self-center">Archived</div>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
