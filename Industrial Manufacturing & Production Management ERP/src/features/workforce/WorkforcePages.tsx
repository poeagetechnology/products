import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import type { AttendanceRecord, Department, Employee, LabourAllocation, ShiftTemplate } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR } from '@/utils/format';

export function EmployeesPage() {
  const rows = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const depts = useLiveQuery(() => db.departments.toArray(), []) ?? [];
  const dMap = new Map(depts.map((d) => [d.id, d.name]));
  const columns: ColumnDef<Employee, unknown>[] = [
    { accessorKey: 'empCode', header: 'Emp ID', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'designation', header: 'Designation' },
    { id: 'dept', header: 'Department', accessorFn: (r) => dMap.get(r.departmentId) ?? '—' },
    { accessorKey: 'experienceYears', header: 'Exp (y)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'hourlyCostPaise', header: 'Hourly Rate', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Employees" subtitle="Fictional factory workforce directory with internal hourly costing rates." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-employees" exportTitle="Employees Directory" />
    </div>
  );
}

export function DepartmentsPage() {
  const rows = useLiveQuery(() => db.departments.toArray(), []) ?? [];
  const columns: ColumnDef<Department, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Department Name' },
    { accessorKey: 'headName', header: 'Head' },
    { accessorKey: 'description', header: 'Description' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Departments" subtitle="Factory departments and reporting hierarchy." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-departments" exportTitle="Departments" />
    </div>
  );
}

export function ShiftsPage() {
  const rows = useLiveQuery(() => db.shifts.toArray(), []) ?? [];
  const columns: ColumnDef<ShiftTemplate, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Shift Name' },
    { accessorKey: 'startTime', header: 'Start', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
    { accessorKey: 'endTime', header: 'End', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
    { accessorKey: 'availableMinutes', header: 'Avail. (min)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { id: 'overnight', header: 'Overnight', accessorFn: (r) => (r.isOvernight ? 'Yes' : 'No') },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Shift Management" subtitle="Configured shift templates across manufacturing plants including overnight Shift C." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-shifts" exportTitle="Shift Management" />
    </div>
  );
}

export function AttendancePage() {
  const rows = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const emps = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const eMap = new Map(emps.map((e) => [e.id, e.name]));
  const columns: ColumnDef<AttendanceRecord, unknown>[] = [
    { id: 'employee', header: 'Employee', accessorFn: (r) => eMap.get(r.employeeId) ?? '—' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'checkIn', header: 'Check In', cell: ({ getValue }) => <span className="font-mono">{String(getValue() ?? '—')}</span> },
    { accessorKey: 'checkOut', header: 'Check Out', cell: ({ getValue }) => <span className="font-mono">{String(getValue() ?? '—')}</span> },
    { accessorKey: 'workingHours', header: 'Hours', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Attendance" subtitle="Manual demonstration attendance logs (no biometric hardware integration)." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-attendance" exportTitle="Attendance" />
    </div>
  );
}

export function LabourAllocationPage() {
  const rows = useLiveQuery(() => db.labourAllocations.toArray(), []) ?? [];
  const emps = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const eMap = new Map(emps.map((e) => [e.id, e.name]));
  const columns: ColumnDef<LabourAllocation, unknown>[] = [
    { id: 'employee', header: 'Employee', accessorFn: (r) => eMap.get(r.employeeId) ?? '—' },
    { accessorKey: 'plannedHours', header: 'Planned (h)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'recordedHours', header: 'Recorded (h)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { id: 'cost', header: 'Recorded Cost', accessorFn: (r) => Math.round(r.recordedHours * r.hourlyCostRatePaise), cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Labour Allocation" subtitle="Assigned shop floor hours and rate-snapshot labour costing." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-labour" exportTitle="Labour Allocation" />
    </div>
  );
}

export function ProductivityPage() {
  return <LabourAllocationPage />;
}
