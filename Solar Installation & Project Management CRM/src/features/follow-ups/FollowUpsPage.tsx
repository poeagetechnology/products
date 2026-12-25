import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/format';

export function FollowUpsPage() {
  const followUps = useLiveQuery(() => db.leadFollowUps.toArray(), []) ?? [];
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const leadMap = new Map(leads.map((l) => [l.id, l.customerName]));
  const empMap = new Map(employees.map((e) => [e.id, e.name]));

  const rows = followUps.map((f) => ({
    ...f,
    leadName: f.leadId ? leadMap.get(f.leadId) || '—' : '—',
    execName: empMap.get(f.assignedExecutiveId) || '—',
  }));
  type Row = (typeof rows)[number];

  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: 'leadName', header: 'Lead / Customer', cell: ({ row }) => <span className="font-medium">{row.original.leadName}</span> },
    { accessorKey: 'purpose', header: 'Purpose' },
    { accessorKey: 'contactMethod', header: 'Method' },
    { accessorKey: 'execName', header: 'Assigned To' },
    { accessorKey: 'followUpDate', header: 'Date', cell: ({ row }) => formatDate(row.original.followUpDate) },
    { accessorKey: 'nextAction', header: 'Next Action' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Sales Follow-ups"
        description="Scheduled sales follow-ups and discussion outcomes. No external calls or messages are initiated."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Sales Follow-ups' }]}
      />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search follow-ups..." />
    </div>
  );
}
