import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { formatDate } from '@/utils/format';

export function TaxNoticesPage() {
  const notices = useLiveQuery(() => db.taxNotices.filter((n) => !n.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.legalBusinessName])), [clients]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tax Notice Management"
        description="Track GST, Income Tax, TDS, and ROC notices, response deadlines, and hearing schedules."
      />
      <DataTable
        data={notices}
        exportTitle="Tax Notices Register"
        exportFilename="poeage-ca-tax-notices"
        columns={[
          { accessorKey: 'noticeRef', header: 'Ref' },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'authority', header: 'Authority' },
          { accessorKey: 'section', header: 'Section' },
          { accessorKey: 'receivedDate', header: 'Received', cell: ({ row }) => formatDate(row.original.receivedDate) },
          { accessorKey: 'responseDeadline', header: 'Deadline', cell: ({ row }) => formatDate(row.original.responseDeadline) },
          { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} /> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
        ]}
      />
    </div>
  );
}
