import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader, EmptyState } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { btnSecondary } from '@/components/ui/Modal';
import { formatDateTime } from '@/utils/format';

export function NotificationsPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  const items = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const filtered = items.filter((n) => {
    if (filter === 'UNREAD' && n.isRead) return false;
    if (priorityFilter !== 'ALL' && n.priority !== priorityFilter) return false;
    return true;
  });

  const markRead = async (id: string) => {
    await db.notifications.update(id, { isRead: true });
  };

  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ isRead: true });
    toast.success('All notifications marked as read');
  };

  const remove = async (id: string) => {
    await db.notifications.delete(id);
    toast.success('Notification removed');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications & Alerts"
        description="In-app operational alerts generated from event schedules, resource conflicts, tasks and finance."
        actions={
          <button type="button" onClick={markAllRead} className={btnSecondary}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-btn border border-border bg-card p-0.5">
          {(['ALL', 'UNREAD'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded px-3 py-1 text-xs font-medium ${filter === f ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
            >
              {f === 'ALL' ? `All (${items.length})` : `Unread (${items.filter((n) => !n.isRead).length})`}
            </button>
          ))}
        </div>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-8 rounded-btn border border-border bg-card px-2.5 text-xs text-foreground"
        >
          <option value="ALL">All Priorities</option>
          <option value="Urgent">Urgent</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="You are all caught up with operational alerts." />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col gap-3 rounded-card border p-4 sm:flex-row sm:items-start sm:justify-between ${
                n.isRead ? 'border-border bg-card' : 'border-primary/40 bg-indigo-50/40 dark:bg-indigo-950/20'
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-primary" />}
                  <span className="text-sm font-semibold text-foreground">{n.title}</span>
                  <StatusBadge status={n.priority} showIcon={false} />
                  <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{n.category}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{n.message}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(n.createdAt)}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {n.linkPath && (
                  <button
                    type="button"
                    onClick={() => {
                      markRead(n.id);
                      navigate(n.linkPath!);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-border bg-card px-2.5 py-1 text-xs font-medium hover:bg-secondary"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </button>
                )}
                {!n.isRead && (
                  <button type="button" onClick={() => markRead(n.id)} className="rounded border border-border px-2.5 py-1 text-xs hover:bg-secondary">
                    Mark Read
                  </button>
                )}
                <button type="button" onClick={() => remove(n.id)} aria-label="Delete notification" className="rounded p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
