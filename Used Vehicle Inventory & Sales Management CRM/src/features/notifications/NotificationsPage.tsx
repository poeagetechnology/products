import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bell, CheckCheck, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { Button, Card, PageHeader, StatusBadge } from '@/components/ui/Primitives';

export function NotificationsPage() {
  const navigate = useNavigate();
  const notifs = useLiveQuery(() => db.notifications.filter((n) => !n.dismissed).toArray(), []) || [];

  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    toast.success('All notifications marked read.');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications Centre"
        description="Operational alerts for approvals, ageing stock, test drives, workshop delays, and ownership transfers."
        actions={
          <Button size="sm" variant="outline" onClick={markAllRead}>
            <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
          </Button>
        }
      />

      <div className="space-y-2.5">
        {notifs.map((n) => (
          <Card
            key={n.id}
            className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${!n.read ? 'border-l-4 border-l-primary' : ''}`}
          >
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-md bg-surface-secondary flex items-center justify-center shrink-0">
                <Bell className="h-4 w-4 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-heading font-bold text-sm">{n.title}</span>
                  <StatusBadge status={n.priority} />
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{n.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button size="xs" variant="outline" onClick={() => navigate(n.route)}>
                Open <ArrowRight className="h-3 w-3" />
              </Button>
              {!n.read && (
                <Button size="xs" variant="ghost" onClick={() => db.notifications.update(n.id, { read: true })}>
                  Mark Read
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
