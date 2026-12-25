import { useLiveQuery } from 'dexie-react-hooks';
import { History } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { db } from '../../database/db';
import { formatDateTime } from '../../utils/format';

export function ActivityPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('createdAt').reverse().toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Activity Centre"
        description="Chronological record of operational actions performed in this browser session."
        badge={`${logs.length} events`}
      />
      <div className="rounded-lg border border-border bg-surface divide-y divide-border/70">
        {logs.length === 0 ? (
          <p className="py-10 text-center text-sm text-text-secondary">No activity recorded yet.</p>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="flex items-start gap-3 p-3.5 text-xs hover:bg-surface-muted/40">
              <div className="rounded-md bg-primary/10 p-1.5 text-primary shrink-0 mt-0.5">
                <History className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-text">{log.action}</span>
                  {log.referenceNumber && (
                    <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono-tech text-[10px] text-text-secondary">
                      {log.referenceNumber}
                    </span>
                  )}
                  <span className="text-[11px] text-text-secondary ml-auto">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
                <p className="text-text-secondary mt-0.5">{log.description}</p>
                <p className="text-[10px] text-text-secondary mt-1">
                  By <strong className="text-text">{log.userName}</strong> ({log.userRole})
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
