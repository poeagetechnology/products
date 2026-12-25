import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate, formatINR } from '@/utils/format';
import type { Employee, Freelancer, CrewAssignment, AttendanceRecord, TimesheetRecord, StaffPayment } from '@/types/erp';

export function WorkforcePage({
  mode,
}: {
  mode: 'employees' | 'freelancers' | 'schedule' | 'attendance' | 'timesheets' | 'payments';
}) {
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const freelancers = useLiveQuery(() => db.freelancers.toArray(), []) ?? [];
  const assignments = useLiveQuery(() => db.crewAssignments.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const timesheets = useLiveQuery(() => db.timesheets.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.staffPayments.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];

  const empCols = useMemo<ColumnDef<Employee, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'name', header: 'Employee', cell: ({ row }) => <span className="font-medium text-foreground">{row.original.name}</span> },
      { accessorKey: 'department', header: 'Department' },
      { accessorKey: 'designation', header: 'Designation' },
      { accessorKey: 'dailyCostRatePaise', header: 'Daily Rate', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.dailyCostRatePaise)}</span> },
      { accessorKey: 'availability', header: 'Availability', cell: ({ row }) => <StatusBadge status={row.original.availability} showIcon={false} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [],
  );

  const flrCols = useMemo<ColumnDef<Freelancer, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'name', header: 'Name', cell: ({ row }) => <span className="font-medium text-foreground">{row.original.name}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'dailyRatePaise', header: 'Daily Rate', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.dailyRatePaise)}</span> },
      { accessorKey: 'internalRating', header: 'Rating', cell: ({ row }) => `★ ${row.original.internalRating}` },
      { accessorKey: 'availability', header: 'Availability', cell: ({ row }) => <StatusBadge status={row.original.availability} showIcon={false} /> },
    ],
    [],
  );

  const schCols = useMemo<ColumnDef<CrewAssignment, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'personName', header: 'Crew Member', cell: ({ row }) => <div><div className="font-medium">{row.original.personName}</div><div className="text-[11px] text-muted-foreground">{row.original.personType} · {row.original.roleTitle}</div></div> },
      { accessorKey: 'eventId', header: 'Event', cell: ({ row }) => <span className="max-w-[160px] truncate block">{events.find((e) => e.id === row.original.eventId)?.name || '—'}</span> },
      { accessorKey: 'shiftStart', header: 'Shift Start', cell: ({ row }) => formatDate(row.original.shiftStart) },
      { accessorKey: 'rateSnapshotPaise', header: 'Rate', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.rateSnapshotPaise)}</span> },
      { accessorKey: 'hasConflict', header: 'Conflict', cell: ({ row }) => row.original.hasConflict ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-status-error"><AlertTriangle className="h-3.5 w-3.5" /> Overlap</span> : <span className="text-xs text-status-success">Clear</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [events],
  );

  const attCols = useMemo<ColumnDef<AttendanceRecord, any>[]>(
    () => [
      { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
      { accessorKey: 'personName', header: 'Staff Member', cell: ({ row }) => <span className="font-medium">{row.original.personName}</span> },
      { accessorKey: 'eventId', header: 'Event', cell: ({ row }) => <span className="max-w-[160px] truncate block">{events.find((e) => e.id === row.original.eventId)?.name || '—'}</span> },
      { accessorKey: 'scheduledCheckIn', header: 'Scheduled' },
      { accessorKey: 'actualCheckIn', header: 'Actual In' },
      { accessorKey: 'actualCheckOut', header: 'Actual Out' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [events],
  );

  const tsCols = useMemo<ColumnDef<TimesheetRecord, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'TS #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'personName', header: 'Staff Member' },
      { accessorKey: 'workDate', header: 'Date', cell: ({ row }) => formatDate(row.original.workDate) },
      { accessorKey: 'actualHours', header: 'Actual Hrs', cell: ({ row }) => <span className="tabular-nums">{row.original.actualHours}h</span> },
      { accessorKey: 'approvedHours', header: 'Approved Hrs', cell: ({ row }) => <span className="tabular-nums font-medium">{row.original.approvedHours}h</span> },
      { accessorKey: 'approvedAmountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.approvedAmountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'approve',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status === 'Submitted' ? (
            <button
              type="button"
              onClick={async () => {
                await db.timesheets.update(row.original.id, { status: 'Approved' });
                toast.success(`Timesheet ${row.original.refNumber} approved`);
              }}
              className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
            >
              <CheckCircle2 className="h-3 w-3" /> Approve
            </button>
          ) : null,
      },
    ],
    [],
  );

  const payCols = useMemo<ColumnDef<StaffPayment, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Ref #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'personName', header: 'Staff Member' },
      { accessorKey: 'personType', header: 'Type' },
      { accessorKey: 'workPeriod', header: 'Period', cell: ({ row }) => formatDate(row.original.workPeriod) },
      { accessorKey: 'approvedAmountPaise', header: 'Approved', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.approvedAmountPaise)}</span> },
      { accessorKey: 'paidPaise', header: 'Recorded Paid', cell: ({ row }) => <span className="tabular-nums font-semibold text-status-success">{formatINR(row.original.paidPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [],
  );

  const titles = {
    employees: 'Employees Directory',
    freelancers: 'Freelancers & Temporary Crew',
    schedule: 'Crew Scheduling & Shift Allocation',
    attendance: 'Attendance Tracking',
    timesheets: 'Timesheets & Approval',
    payments: 'Staff Payments (Demo Recorded)',
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={titles[mode]}
        description="Fictional workforce records. Staff payments are internal demo records — not statutory payroll or live bank transfers."
      />
      {mode === 'employees' && <DataTable data={employees} columns={empCols} searchPlaceholder="Search employee name, department…" />}
      {mode === 'freelancers' && <DataTable data={freelancers} columns={flrCols} searchPlaceholder="Search freelancer, category…" />}
      {mode === 'schedule' && <DataTable data={assignments} columns={schCols} searchPlaceholder="Search crew member, role…" />}
      {mode === 'attendance' && <DataTable data={attendance} columns={attCols} searchPlaceholder="Search attendance…" />}
      {mode === 'timesheets' && <DataTable data={timesheets} columns={tsCols} searchPlaceholder="Search timesheets…" />}
      {mode === 'payments' && <DataTable data={payments} columns={payCols} searchPlaceholder="Search staff payments…" />}
    </div>
  );
}
