import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { formatINR } from '@/utils/format';
import type { StaffMember } from '@/types/entities';

export function FacultyPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const [kind, setKind] = useState<'all' | 'Faculty' | 'Staff'>('all');
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.classSessions.toArray(), []) ?? [];

  const filtered = useMemo(
    () =>
      staff.filter((s) => {
        if (branchId !== 'all' && s.branchId !== branchId) return false;
        if (kind !== 'all' && s.kind !== kind) return false;
        return true;
      }),
    [staff, branchId, kind]
  );

  const columns = useMemo<ColumnDef<StaffMember, any>[]>(
    () => [
      { accessorKey: 'employeeNo', header: 'ID', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'name', header: 'Name', cell: ({ row }) => <div><div className="font-semibold">{row.original.name}</div><div className="text-[11px] text-[var(--text-secondary)]">{row.original.designation}</div></div> },
      { accessorKey: 'kind', header: 'Type' },
      { accessorKey: 'branchId', header: 'Branch', cell: ({ getValue }) => branches.find((b) => b.id === getValue())?.city ?? '—' },
      { accessorKey: 'subjectExpertise', header: 'Expertise', cell: ({ getValue }) => (getValue() as string[]).join(', ') },
      {
        id: 'hours',
        header: 'Delivered Hrs',
        cell: ({ row }) => {
          const mins = sessions.filter((x) => x.facultyId === row.original.id && x.status === 'Completed').reduce((s, x) => s + x.actualDurationMinutes, 0);
          return <span className="font-num">{(mins / 60).toFixed(1)} h</span>;
        },
      },
      { accessorKey: 'salaryType', header: 'Pay Mode', cell: ({ row }) => row.original.salaryType === 'Hourly' ? `${formatINR(row.original.hourlyRatePaise)}/hr` : `${formatINR(row.original.baseSalaryPaise)}/mo` },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    [branches, sessions]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Faculty & Staff Directory"
        description="Manage teaching faculty, administrative staff, subject expertise, and delivered teaching hours."
        actions={
          <div className="flex gap-1.5">
            {(['all', 'Faculty', 'Staff'] as const).map((k) => (
              <Button key={k} size="sm" variant={kind === k ? 'primary' : 'outline'} onClick={() => setKind(k)}>
                {k === 'all' ? 'All' : k}
              </Button>
            ))}
          </div>
        }
      />
      <DataTable data={filtered} columns={columns} exportTitle="Faculty & Staff" exportFilename="poeage-staff" />
    </div>
  );
}
