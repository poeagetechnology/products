import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCheck, Trash2 } from 'lucide-react';
import { db } from '@/database/db';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState, LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const notifications = useLiveQuery(
    () => db.notifications.filter((n) => !n.dismissed).reverse().toArray(),
    [],
    []
  );

  if (!notifications) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-4 max-w-4xl">
      <PageHeader
        title="Notification Centre"
        description="In-app demonstration alerts generated from local domain events and stock/operational thresholds. No external SMS/email sent."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              Promise.all(notifications.filter((n) => !n.read).map((n) => db.notifications.update(n.id, { read: true })))
            }
          >
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        }
      />

      {notifications.length === 0 ? (
        <EmptyState title="No active notifications" description="All operational alerts have been dismissed." />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <Card key={n.id} className={n.read ? 'opacity-80' : 'border-primary/40'}>
              <CardContent className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={n.category} tone={n.severity} />
                    <span className="font-semibold text-sm text-foreground">{n.title}</span>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-primary" />}
                  </div>
                  <p className="text-muted-foreground">{n.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await db.notifications.update(n.id, { read: true });
                      navigate(n.route);
                    }}
                  >
                    Open Record
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => db.notifications.update(n.id, { dismissed: true })}
                    aria-label="Dismiss notification"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
