import { useMemo } from 'react';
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
import type { ClassSession } from '@/types/entities';

export function ClassSessionsPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const sessions = useLiveQuery(() => db.classSessions.reverse().toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];

  const filtered = useMemo(() => sessions.filter((s) => branchId === 'all' || s.branchId === branchId), [sessions, branchId]);

  const columns = useMemo<ColumnDef<ClassSession, any>[]>(
    () => [
      { accessorKey: 'sessionCode', header: 'Code', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'date', header: 'Date', cell: ({ row }) => `${formatDate(row.original.date)} • ${row.original.startTime}` },
      { accessorKey: 'batchId', header: 'Batch', cell: ({ getValue }) => batches.find((b) => b.id === getValue())?.code ?? '—' },
      { accessorKey: 'subjectId', header: 'Subject', cell: ({ getValue }) => subjects.find((s) => s.id === getValue())?.name ?? '—' },
      { accessorKey: 'facultyId', header: 'Faculty', cell: ({ getValue }) => staff.find((s) => s.id === getValue())?.name ?? '—' },
      { accessorKey: 'topicName', header: 'Topic' },
      { accessorKey: 'actualDurationMinutes', header: 'Mins' },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) =>
          row.original.status === 'Scheduled' ? (
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await db.classSessions.update(row.original.id, { status: 'Completed', actualDurationMinutes: 120 });
                toast.success('Class session completed; teaching hours updated.');
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Complete
            </Button>
          ) : null,
      },
    ],
    [batches, subjects, staff]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Class Sessions & Delivery" description="Track scheduled and delivered classes. Cancelled sessions are excluded from faculty teaching hours." />
      <DataTable data={filtered} columns={columns} exportTitle="Class Sessions Log" exportFilename="poeage-class-sessions" />
    </div>
  );
}
