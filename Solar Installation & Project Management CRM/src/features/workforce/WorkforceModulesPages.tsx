import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCapacity, formatDate } from '@/utils/format';

export function InstallationTeamsPage() {
  const teams = useLiveQuery(() => db.installationTeams.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.installationProjects.toArray(), []) ?? [];
  const eMap = new Map(employees.map((e) => [e.id, e.name]));

  return (
    <div>
      <PageHeader title="Installation Teams" description="Field crew assignments, specializations, working hours, and current project load." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Installation Teams' }]} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {teams.map((t) => {
          const assigned = projects.filter((p) => p.assignedTeamId === t.id && !['Completed', 'Cancelled'].includes(p.status));
          return (
            <Card key={t.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{t.name}</CardTitle>
                    <p className="text-xs text-muted-foreground font-mono-tech">{t.refNumber} • Leader: {eMap.get(t.leaderId) || '—'}</p>
                  </div>
                  <StatusBadge status={t.availability} />
                </div>
              </CardHeader>
              <CardContent className="text-xs space-y-2">
                <div><span className="text-muted-foreground">Specializations:</span> {t.specializations.join(', ')}</div>
                <div><span className="text-muted-foreground">Working Hours:</span> {t.workingHours} ({t.workingDays.join(', ')})</div>
                <div><span className="text-muted-foreground">Active Projects:</span> <strong className="text-foreground tabular-nums">{assigned.length}</strong> ({formatCapacity(assigned.reduce((s, p) => s + p.plannedDcKwp, 0), 'kWp', 1)})</div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function EmployeesPage() {
  const emps = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const cols: ColumnDef<(typeof emps)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Emp ID', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'name', header: 'Name', cell: ({ row }) => <div><div className="font-medium">{row.original.name}</div><div className="text-[11px] text-muted-foreground">{row.original.email}</div></div> },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'experienceYears', header: 'Exp (Demo)', cell: ({ row }) => `${row.original.experienceYears} yrs` },
    { accessorKey: 'joiningDate', header: 'Joined', cell: ({ row }) => formatDate(row.original.joiningDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Employees" description="Demonstration employee directory and fictional roles/skills." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Employees' }]} />
      <DataTable data={emps} columns={cols} searchPlaceholder="Search employee ID, name, designation..." />
    </div>
  );
}

export function AttendancePage() {
  const records = useLiveQuery(() => db.attendanceRecords.orderBy('date').reverse().toArray(), []) ?? [];
  const emps = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const eMap = new Map(emps.map((e) => [e.id, e.name]));
  const rows = records.map((r) => ({ ...r, empName: eMap.get(r.employeeId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'empName', header: 'Employee', cell: ({ row }) => <span className="font-medium">{row.original.empName}</span> },
    { accessorKey: 'checkIn', header: 'Check-In', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.checkIn || '—'}</span> },
    { accessorKey: 'checkOut', header: 'Check-Out', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.checkOut || '—'}</span> },
    { accessorKey: 'hoursWorked', header: 'Hours', cell: ({ row }) => <span className="tabular-nums">{row.original.hoursWorked}h</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Attendance" description="Manual demonstration attendance register — no biometric or GPS tracking." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Attendance' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search employee, date..." />
    </div>
  );
}

export function TeamPerformancePage() {
  const teams = useLiveQuery(() => db.installationTeams.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.installationProjects.toArray(), []) ?? [];
  const workOrders = useLiveQuery(() => db.workOrders.toArray(), []) ?? [];

  const rows = teams.map((t) => {
    const teamProjects = projects.filter((p) => p.assignedTeamId === t.id);
    const completedProjects = teamProjects.filter((p) => p.status === 'Completed');
    const teamWos = workOrders.filter((w) => w.assignedTeamId === t.id);
    return {
      ...t,
      totalProjects: teamProjects.length,
      completedProjects: completedProjects.length,
      installedDcKwp: completedProjects.reduce((s, p) => s + p.plannedDcKwp, 0),
      completedWos: teamWos.filter((w) => w.status === 'Completed').length,
    };
  });

  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'name', header: 'Team', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'totalProjects', header: 'Assigned Projects', cell: ({ row }) => <span className="tabular-nums">{row.original.totalProjects}</span> },
    { accessorKey: 'completedProjects', header: 'Completed', cell: ({ row }) => <span className="tabular-nums">{row.original.completedProjects}</span> },
    { accessorKey: 'installedDcKwp', header: 'Installed DC (Team)', cell: ({ row }) => <span className="tabular-nums font-medium">{formatCapacity(row.original.installedDcKwp, 'kWp', 1)}</span> },
    { accessorKey: 'completedWos', header: 'Work Orders Done', cell: ({ row }) => <span className="tabular-nums">{row.original.completedWos}</span> },
    { accessorKey: 'availability', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.availability} /> },
  ];

  return (
    <div>
      <PageHeader title="Team Performance" description="Shared team contributions calculated from stored projects and work orders without double-counting." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Team Performance' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search teams..." />
    </div>
  );
}
