import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import type { AttendanceRecord, StaffMember } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { Card, PageHeader, StatusBadge, DateDisplay } from '@/components/ui/primitives';

export function TechniciansPage() {
  const techs = useLiveQuery(() => db.staff.filter((s) => s.isTechnician).toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const brMap = new Map(branches.map((b) => [b.id, b.name]));

  return (
    <div className="space-y-4">
      <PageHeader title="Technicians" description="Fictional field technician profiles, specializations and assigned service localities." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {techs.map((t) => (
          <Card key={t.id} className="p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-sm">{t.name}</div>
                <div className="text-xs text-muted-foreground">{t.designation} • <span className="font-mono">{t.employeeId}</span></div>
              </div>
              <StatusBadge status={t.availabilityStatus || 'Available'} />
            </div>
            <div className="text-xs space-y-1 text-muted-foreground">
              <div><span className="text-foreground font-medium">Branch:</span> {brMap.get(t.branchId) || '—'}</div>
              <div><span className="text-foreground font-medium">Localities:</span> {(t.localities || []).join(', ')}</div>
              <div><span className="text-foreground font-medium">Skills:</span> {(t.specializations || []).join(', ')}</div>
              <div><span className="text-foreground font-medium">Hours:</span> {t.workingHours} ({t.workingDays})</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function StaffPage() {
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const brMap = new Map(branches.map((b) => [b.id, b.name]));

  const columns: ColumnDef<StaffMember>[] = [
    { accessorKey: 'employeeId', header: 'Emp ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.employeeId}</span> },
    { accessorKey: 'name', header: 'Name', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'designation', header: 'Designation' },
    { id: 'branch', header: 'Branch', cell: ({ row }) => brMap.get(row.original.branchId) || '—' },
    { accessorKey: 'role', header: 'Sim. Role', cell: ({ row }) => <span className="uppercase text-[11px] font-mono">{row.original.role}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Staff Management" description="Demonstration workforce directory across sales, coordination, technicians, inventory, procurement and finance." />
      <DataTable data={staff} columns={columns} searchPlaceholder="Search staff..." exportTitle="Staff Directory" />
    </div>
  );
}

export function AttendancePage() {
  const records = useLiveQuery(() => db.attendance.reverse().toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const staffMap = new Map(staff.map((s) => [s.id, s.name]));

  const columns: ColumnDef<AttendanceRecord>[] = [
    { id: 'emp', header: 'Employee', cell: ({ row }) => <span className="font-medium">{staffMap.get(row.original.employeeId) || '—'}</span> },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.date} /> },
    { accessorKey: 'checkIn', header: 'Check In', cell: ({ row }) => <span className="font-mono text-xs">{row.original.checkIn || '—'}</span> },
    { accessorKey: 'checkOut', header: 'Check Out', cell: ({ row }) => <span className="font-mono text-xs">{row.original.checkOut || '—'}</span> },
    { accessorKey: 'hoursWorked', header: 'Hours', cell: ({ row }) => <span className="tabular-nums">{row.original.hoursWorked}h</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Attendance" description="Frontline workforce attendance and leave records used for demonstration availability planning." />
      <DataTable data={records} columns={columns} searchPlaceholder="Search attendance..." exportTitle="Attendance" />
    </div>
  );
}

export function TechnicianPerformancePage() {
  const techs = useLiveQuery(() => db.staff.filter((s) => s.isTechnician).toArray(), []) ?? [];
  const workOrders = useLiveQuery(() => db.workOrders.toArray(), []) ?? [];

  const rows = techs.map((t) => {
    const jobs = workOrders.filter((w) => w.technicianId === t.id);
    const completed = jobs.filter((w) => w.status === 'Completed' || w.status === 'Reviewed').length;
    const pending = jobs.filter((w) => !['Completed', 'Reviewed', 'Cancelled'].includes(w.status)).length;
    const filters = jobs.filter((w) => w.type === 'Filter Replacement' && w.status === 'Completed').length;
    const amcVisits = jobs.filter((w) => w.type === 'AMC Service' && w.status === 'Completed').length;
    const rate = jobs.length > 0 ? Math.round((completed / jobs.length) * 100) : 0;
    return { id: t.id, name: t.name, assigned: jobs.length, completed, pending, filters, amcVisits, rate };
  });

  const columns: ColumnDef<typeof rows[number]>[] = [
    { accessorKey: 'name', header: 'Technician', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'assigned', header: 'Assigned' },
    { accessorKey: 'completed', header: 'Completed' },
    { accessorKey: 'pending', header: 'Pending' },
    { accessorKey: 'filters', header: 'Filter Repl.' },
    { accessorKey: 'amcVisits', header: 'AMC Visits' },
    { accessorKey: 'rate', header: 'Completion %', cell: ({ row }) => <span className="font-mono font-semibold text-primary">{row.original.rate}%</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Technician Performance" description="Operational metrics dynamically derived from assigned and completed work orders (no fabricated satisfaction scores)." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search technicians..." exportTitle="Technician Performance" />
    </div>
  );
}
