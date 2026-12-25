import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge, PriorityBadge } from '@/components/common/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/utils/format';

export function NotificationsPage() {
  const notifications = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const active = notifications.filter((n) => !n.isDismissed);

  const markAllRead = async () => {
    await db.transaction('rw', db.notifications, async () => {
      for (const n of active) {
        if (!n.isRead) await db.notifications.update(n.id, { isRead: true });
      }
    });
    toast.success('All notifications marked as read.');
  };

  const toggleRead = async (id: string, current: boolean) => {
    await db.notifications.update(id, { isRead: !current });
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Local application alerts generated from stock, AMC, warranty, follow-up, and invoice records."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Notifications' }]}
        actions={<Button variant="outline" size="sm" onClick={markAllRead}><CheckCheck className="h-4 w-4" /> Mark All Read</Button>}
      />
      <div className="space-y-2.5">
        {active.map((n) => (
          <Card key={n.id} className={n.isRead ? 'opacity-75' : 'border-primary/40'}>
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">{n.category}</span>
                  <PriorityBadge priority={n.priority} />
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-[#E9A82D]" />}
                </div>
                <div className="text-sm font-semibold text-foreground">{n.title}</div>
                <p className="text-xs text-muted-foreground">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.linkPath && <Link to={n.linkPath} className="text-xs font-medium text-primary hover:underline">Open</Link>}
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toggleRead(n.id, n.isRead)}>
                  {n.isRead ? 'Mark Unread' : 'Mark Read'}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function DocumentsPage() {
  const docs = useLiveQuery(() => db.documents.toArray(), []) ?? [];
  const cols: ColumnDef<(typeof docs)[number], unknown>[] = [
    { accessorKey: 'referenceNumber', header: 'Ref #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.referenceNumber}</span> },
    { accessorKey: 'title', header: 'Document Title', cell: ({ row }) => <span className="font-medium">{row.original.title}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'fileName', header: 'File', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.fileName}</span> },
    { accessorKey: 'fileSizeBytes', header: 'Size', cell: ({ row }) => `${Math.round(row.original.fileSizeBytes / 1024)} KB` },
    { accessorKey: 'createdAt', header: 'Created', cell: ({ row }) => formatDateTime(row.original.createdAt) },
  ];
  return (
    <div>
      <PageHeader title="Documents" description="Centralized local document metadata registry. No files are uploaded externally." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Documents' }]} />
      <DataTable data={docs} columns={cols} searchPlaceholder="Search documents..." />
    </div>
  );
}

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const cols: ColumnDef<(typeof logs)[number], unknown>[] = [
    { accessorKey: 'createdAt', header: 'Timestamp', cell: ({ row }) => <span className="text-xs font-mono-tech">{formatDateTime(row.original.createdAt)}</span> },
    { accessorKey: 'userName', header: 'Simulated User', cell: ({ row }) => <div><div className="font-medium text-xs">{row.original.userName}</div><div className="text-[10px] text-muted-foreground">{row.original.userRole}</div></div> },
    { accessorKey: 'module', header: 'Module' },
    { accessorKey: 'action', header: 'Action', cell: ({ row }) => <StatusBadge status={row.original.action} tone="progress" /> },
    { accessorKey: 'recordRef', header: 'Record', cell: ({ row }) => <span className="font-mono-tech text-xs text-primary">{row.original.recordRef}</span> },
    { accessorKey: 'description', header: 'Description' },
  ];
  return (
    <div>
      <PageHeader title="Activity History" description="Local chronological log of simulated user actions across modules (not tamper-proof audit storage)." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Activity History' }]} />
      <DataTable data={logs} columns={cols} searchPlaceholder="Search activity logs..." />
    </div>
  );
}
