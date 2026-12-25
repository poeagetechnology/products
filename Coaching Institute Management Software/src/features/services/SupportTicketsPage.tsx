import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2 } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import type { SupportTicket } from '@/types/entities';

export function SupportTicketsPage() {
  const tickets = useLiveQuery(() => db.supportTickets.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];

  const columns = useMemo<ColumnDef<SupportTicket, any>[]>(
    () => [
      { accessorKey: 'ticketNo', header: 'Ticket ID', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'studentId', header: 'Student', cell: ({ getValue }) => students.find((s) => s.id === getValue())?.name ?? '—' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'subject', header: 'Subject' },
      { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) =>
          row.original.status !== 'Resolved' ? (
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await db.supportTickets.update(row.original.id, { status: 'Resolved', resolution: 'Resolved by support desk.' });
                toast.success('Ticket resolved.');
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Resolve
            </Button>
          ) : null,
      },
    ],
    [students]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Student Support Tickets" description="Track academic, fee, course access, and batch transfer support requests." />
      <DataTable data={tickets} columns={columns} exportTitle="Support Tickets" exportFilename="poeage-support-tickets" />
    </div>
  );
}
