import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCheck, RefreshCw } from 'lucide-react';
import { db } from '@/database/db';
import { refreshNotifications } from '@/services/activity';
import { Badge, Button, Card, PageHeader } from '@/components/ui/primitives';
import { formatDate } from '@/utils/format';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const items = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), []) ?? [];

  async function markAllRead() {
    await db.notifications.toCollection().modify({ isRead: true });
  }

  async function markReadAndGo(id: string, path: string) {
    await db.notifications.update(id, { isRead: true });
    navigate(path);
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notification Centre"
        subtitle="Dynamic alerts derived from overdue invoices, open RFIs, pending approvals, and resource over-allocation."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => refreshNotifications()}>
              <RefreshCw className="h-3.5 w-3.5" /> Recalculate
            </Button>
            <Button variant="primary" size="sm" onClick={markAllRead}>
              <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
            </Button>
          </>
        }
      />
      <Card className="divide-y divide-[var(--border)]">
        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--text-secondary)]">No notifications.</div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              onClick={() => markReadAndGo(n.id, n.linkPath)}
              className={`p-3.5 flex items-start justify-between gap-3 cursor-pointer hover:bg-[var(--surface-alt)]/60 ${!n.isRead ? 'bg-[#b85c38]/5' : ''}`}
            >
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-[#b85c38]" />}
                  <span className="text-xs font-semibold">{n.title}</span>
                  <Badge variant="status">{n.priority}</Badge>
                  <Badge>{n.category}</Badge>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-1">{n.description}</p>
              </div>
              <span className="text-[11px] font-mono-tech text-[var(--text-secondary)] shrink-0">
                {formatDate(n.createdAt, 'dd MMM')}
              </span>
            </div>
          ))
        )}
      </Card>
    </div>
  );
};
