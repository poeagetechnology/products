import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bell, CheckCheck, ArrowRight, Trash2 } from 'lucide-react';
import { db } from '@/database/db';
import { formatDateTime } from '@/utils/format';
import { PageHeader, Card, Button, Badge, EmptyState } from '@/components/ui/primitives';
import { toast } from 'sonner';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const notifications = useLiveQuery(
    () => db.notifications.filter((n) => !n.dismissed).toArray(),
    [],
    []
  );
  const sorted = [...notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unread = sorted.filter((n) => !n.read).length;

  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    toast.success('All notifications marked as read.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications Centre"
        subtitle={`${unread} unread local operational alerts`}
        actions={
          <Button variant="outline" size="sm" onClick={markAllRead} disabled={unread === 0}>
            <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
          </Button>
        }
      />

      <Card className="divide-y divide-border/70">
        {sorted.length === 0 ? (
          <EmptyState icon={<Bell className="h-5 w-5" />} title="All caught up" description="No active operational notifications." />
        ) : (
          sorted.map((n) => (
            <div
              key={n.id}
              className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${!n.read ? 'bg-champagne/50' : ''}`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge tone={n.priority === 'HIGH' ? 'danger' : n.priority === 'MEDIUM' ? 'warning' : 'info'}>
                    {n.priority}
                  </Badge>
                  <span className="font-semibold text-[13px] text-foreground">{n.title}</span>
                  {!n.read && <span className="h-2 w-2 rounded-full bg-primary" />}
                </div>
                <p className="text-xs text-muted-foreground">{n.message}</p>
                <div className="text-[11px] text-muted-foreground/80">{formatDateTime(n.createdAt)}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await db.notifications.update(n.id, { read: true });
                    navigate(n.linkTo);
                  }}
                >
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => db.notifications.update(n.id, { dismissed: true })}
                  title="Dismiss"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
};
