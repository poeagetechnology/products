import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { calculateAttendancePercentage } from '@/services/business.service';
import { formatPercent } from '@/utils/format';

interface AttSummaryRow {
  id: string;
  studentNo: string;
  name: string;
  batchCode: string;
  present: number;
  absent: number;
  late: number;
  total: number;
  percent: number | null;
  alert: string;
}

export function AttendanceRegisterPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const enrolments = useLiveQuery(() => db.enrolments.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];

  const rows = useMemo<AttSummaryRow[]>(() => {
    return students
      .filter((s) => branchId === 'all' || s.branchId === branchId)
      .map((s) => {
        const recs = attendance.filter((a) => a.studentId === s.id);
        const pct = calculateAttendancePercentage(recs);
        const enr = enrolments.find((e) => e.studentId === s.id);
        const bat = batches.find((b) => b.id === enr?.batchId);
        return {
          id: s.id,
          studentNo: s.studentNo,
          name: s.name,
          batchCode: bat?.code ?? '—',
          present: recs.filter((r) => r.status === 'Present').length,
          absent: recs.filter((r) => r.status === 'Absent').length,
          late: recs.filter((r) => r.status === 'Late').length,
          total: recs.length,
          percent: pct,
          alert: pct !== null && pct < 75 ? 'Low Attendance' : 'Regular',
        };
      });
  }, [students, attendance, enrolments, batches, branchId]);

  const columns = useMemo<ColumnDef<AttSummaryRow, any>[]>(
    () => [
      { accessorKey: 'studentNo', header: 'Student ID', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'name', header: 'Student' },
      { accessorKey: 'batchCode', header: 'Batch' },
      { accessorKey: 'present', header: 'Present' },
      { accessorKey: 'absent', header: 'Absent' },
      { accessorKey: 'late', header: 'Late' },
      { accessorKey: 'percent', header: 'Attendance %', cell: ({ getValue }) => <span className="font-num font-semibold">{formatPercent(getValue())}</span> },
      { accessorKey: 'alert', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue() === 'Low Attendance' ? 'Overdue' : 'Active'} /> },
    ],
    []
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Attendance Register & Alerts" description="Student-wise cumulative attendance summary with automatic low-attendance flags (<75%)." />
      <DataTable data={rows} columns={columns} exportTitle="Attendance Register" exportFilename="poeage-attendance-register" />
    </div>
  );
}
