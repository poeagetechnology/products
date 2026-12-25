import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import type { Workpaper } from '@/types/models';
import { formatDate } from '@/utils/format';

export function WorkpapersPage() {
  const workpapers = useLiveQuery(() => db.workpapers.filter((w) => !w.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.tradeName])), [clients]);

  const updateStatus = async (wp: Workpaper, status: Workpaper['status']) => {
    const versionBump = wp.status === 'Approved Internally' && status !== 'Approved Internally';
    await db.workpapers.update(wp.id, {
      status,
      versionNumber: versionBump ? wp.versionNumber + 1 : wp.versionNumber,
      reviewDate: status === 'Approved Internally' ? new Date().toISOString().slice(0, 10) : wp.reviewDate,
      previousVersions: versionBump
        ? [...(wp.previousVersions || []), { versionNumber: wp.versionNumber, updatedAt: wp.updatedAt, summary: `Reopened from Approved (${wp.status})` }]
        : wp.previousVersions,
      updatedAt: new Date().toISOString(),
    });
    toast.success(versionBump ? `Workpaper reopened as v${wp.versionNumber + 1}` : `Workpaper marked ${status}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audit Workpapers"
        description="Structured working papers with version retention when approved workpapers are reopened for corrections."
      />
      <DataTable
        data={workpapers}
        exportTitle="Audit Workpapers"
        exportFilename="poeage-ca-workpapers"
        columns={[
          { accessorKey: 'workpaperRef', header: 'Ref' },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'title', header: 'Title' },
          { accessorKey: 'versionNumber', header: 'Ver', cell: ({ row }) => <span className="font-mono text-xs">v{row.original.versionNumber}</span> },
          { accessorKey: 'preparationDate', header: 'Prepared', cell: ({ row }) => formatDate(row.original.preparationDate) },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          {
            id: 'actions',
            header: 'Review',
            cell: ({ row }) => (
              <select
                value={row.original.status}
                onChange={(e) => updateStatus(row.original, e.target.value as Workpaper['status'])}
                className="h-7 rounded border border-input bg-background px-1.5 text-[11px]"
              >
                {['Draft', 'Prepared', 'Under Review', 'Corrections Required', 'Approved Internally'].map((s) => <option key={s}>{s}</option>)}
              </select>
            ),
          },
        ]}
      />
    </div>
  );
}
