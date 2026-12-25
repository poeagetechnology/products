import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { Button, Card, EmptyState, PageHeader, StatusBadge } from '@/components/ui/primitives';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const items = useLiveQuery(() => db.notifications.filter((n) => n.status === 'Active').toArray(), []) ?? [];

  const markAllRead = async () => {
    await db.transaction('rw', db.notifications, async () => {
      const all = await db.notifications.toArray();
      await Promise.all(all.map((n) => db.notifications.update(n.id, { read: true })));
    });
    toast.success('All notifications marked as read');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications & Reminders"
        description="Operational alerts derived from bookings, holds, invoices, deposits and maintenance."
        actions={
          <Button variant="outline" onClick={markAllRead} disabled={items.length === 0}>
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </Button>
        }
      />
      <Card className="divide-y divide-border overflow-hidden">
        {items.length === 0 ? (
          <EmptyState icon={Bell} title="You're all caught up" description="No active operational alerts right now." />
        ) : (
          items.map((n) => (
            <div key={n.id} className={`p-4 flex items-start justify-between gap-4 ${!n.read ? 'bg-gold-bg/30' : ''}`}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-[11px] text-muted">{n.refNo}</span>
                  <StatusBadge status={n.priority} />
                  <span className="text-[11px] text-muted">{n.category}</span>
                </div>
                <h4 className="text-sm font-bold text-foreground mt-1">{n.title}</h4>
                <p className="text-xs text-foreground-secondary mt-0.5">{n.message}</p>
                {n.linkPath && (
                  <button type="button" onClick={() => { db.notifications.update(n.id, { read: true }); navigate(n.linkPath!); }} className="text-xs font-semibold text-primary hover:underline mt-1.5">
                    Open related page →
                  </button>
                )}
              </div>
              <Button variant="ghost" size="icon" onClick={() => db.notifications.delete(n.id)} aria-label="Delete notification">
                <Trash2 className="w-4 h-4 text-muted" />
              </Button>
            </div>
          ))
        )}
      </Card>
    </div>
  );
};
