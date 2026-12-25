import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { CheckCheck, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { runNotificationEngine } from '@/services/notification.service';
import { formatDateTime } from '@/utils/format';

export function NotificationsPage() {
  const navigate = useNavigate();
  const notifications =
    useLiveQuery(
      () => db.notifications.filter((n) => !n.isDismissed).reverse().sortBy('createdAt'),
      [],
    ) ?? [];

  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ isRead: true });
    toast.success('All notifications marked read');
  };

  const refreshRules = async () => {
    const added = await runNotificationEngine();
    toast.success(`Automation scan complete — ${added} new alert(s)`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications Centre"
        description="Generated locally by the frontend automation engine while the application is open. Deduplicated by stable event keys."
        actions={
          <div className="flex gap-2">
            <button type="button" onClick={refreshRules} className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted">
              <RefreshCw className="h-3.5 w-3.5" /> Run Rule Check
            </button>
            <button type="button" onClick={markAllRead} className="inline-flex items-center gap-1 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand">
              <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
            </button>
          </div>
        }
      />

      <div className="space-y-2">
        {notifications.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            You're all caught up! No active notifications.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col gap-2 rounded-lg border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${n.isRead ? 'border-border bg-card opacity-80' : 'border-tealbrand/40 bg-tealbrand/5'}`}
            >
              <button
                type="button"
                onClick={async () => {
                  await db.notifications.update(n.id, { isRead: true });
                  navigate(n.actionRoute);
                }}
                className="text-left min-w-0 flex-1"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-foreground">{n.title}</span>
                  <StatusBadge status={n.priority} />
                  <span className="text-[10px] text-muted-foreground">{n.category}</span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{n.description}</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">{formatDateTime(n.createdAt)}</p>
              </button>
              <button
                type="button"
                onClick={() => db.notifications.update(n.id, { isDismissed: true })}
                className="self-end rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive sm:self-center"
                title="Dismiss"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
