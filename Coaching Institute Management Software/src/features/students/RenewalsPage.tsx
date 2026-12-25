import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { RefreshCw, Award } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { formatDate, formatINR } from '@/utils/format';
import type { RenewalRequest } from '@/types/entities';

export function RenewalsPage() {
  const renewals = useLiveQuery(() => db.renewals.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];

  const columns = useMemo<ColumnDef<RenewalRequest, any>[]>(
    () => [
      { accessorKey: 'studentId', header: 'Student', cell: ({ getValue }) => students.find((s) => s.id === getValue())?.name ?? getValue() },
      { accessorKey: 'courseId', header: 'Course', cell: ({ getValue }) => courses.find((c) => c.id === getValue())?.name ?? '—' },
      { accessorKey: 'existingEndDate', header: 'Current Expiry', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'renewalFeePaise', header: 'Renewal Fee', cell: ({ getValue }) => <span className="font-num font-semibold">{formatINR(getValue())}</span> },
      { accessorKey: 'assignedCounsellor', header: 'Counsellor' },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex gap-1.5">
            {row.original.status !== 'Renewal Confirmed' && (
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await db.renewals.update(row.original.id, { status: 'Renewal Confirmed' });
                  toast.success('Course renewal confirmed.');
                }}
              >
                <RefreshCw className="h-3.5 w-3.5 text-emerald-600" /> Renew
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await db.students.update(row.original.studentId, { status: 'Alumni' });
                toast.success('Student moved to Alumni.');
              }}
            >
              <Award className="h-3.5 w-3.5" /> Alumni
            </Button>
          </div>
        ),
      },
    ],
    [students, courses]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Course Renewals & Alumni" description="Track expiring course access, renewal follow-ups, and alumni transitions." />
      <DataTable data={renewals} columns={columns} exportTitle="Course Renewals" exportFilename="poeage-renewals" />
    </div>
  );
}
