import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2 } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { formatDate } from '@/utils/format';
import type { FollowUp } from '@/types/entities';

export function FollowUpsPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const [filter, setFilter] = useState<'all' | 'Overdue' | 'Scheduled' | 'Completed'>('all');
  const rows = useLiveQuery(() => db.followUps.toArray(), []) ?? [];

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (branchId !== 'all' && r.branchId !== branchId) return false;
        if (filter !== 'all' && r.status !== filter) return false;
        return true;
      }),
    [rows, branchId, filter]
  );

  const columns = useMemo<ColumnDef<FollowUp, any>[]>(
    () => [
      { accessorKey: 'studentName', header: 'Lead / Student' },
      { accessorKey: 'assignedCounsellor', header: 'Counsellor' },
      { accessorKey: 'followUpDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'followUpTime', header: 'Time' },
      { accessorKey: 'method', header: 'Method' },
      { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) =>
          row.original.status !== 'Completed' ? (
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await db.followUps.update(row.original.id, { status: 'Completed', outcome: 'Follow-up recorded locally (demo).' });
                toast.success('Follow-up marked complete.');
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Complete
            </Button>
          ) : null,
      },
    ],
    []
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Follow-ups & Reminders"
        description="Track daily, overdue, and upcoming counsellor follow-ups. Note: calls and messages are tracked locally for demo purposes."
        actions={
          <div className="flex gap-1.5">
            {(['all', 'Overdue', 'Scheduled', 'Completed'] as const).map((s) => (
              <Button key={s} size="sm" variant={filter === s ? 'primary' : 'outline'} onClick={() => setFilter(s)}>
                {s === 'all' ? 'All' : s}
              </Button>
            ))}
          </div>
        }
      />
      <DataTable data={filtered} columns={columns} exportTitle="Follow-up Queue" exportFilename="poeage-followups" />
    </div>
  );
}
