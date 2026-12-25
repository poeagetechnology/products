import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROLE_LABELS } from '@/constants/branding';
import { db } from '@/database/db';
import { computeEmployeeUtilization } from '@/services/calculation.service';

export function TeamPage() {
  const employees = useLiveQuery(() => db.employees.filter((e) => !e.isArchived).toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.filter((t) => !t.isArchived).toArray(), []) ?? [];
  const timesheets = useLiveQuery(() => db.timesheets.filter((t) => !t.isArchived).toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b.city])), [branches]);

  const rows = useMemo(
    () =>
      employees.map((e) => {
        const empTasks = tasks.filter((t) => t.assignedEmployeeId === e.id);
        const done = empTasks.filter((t) => t.status === 'Completed' || t.status === 'Approved').length;
        const util = computeEmployeeUtilization(
          timesheets.filter((t) => t.employeeId === e.id),
          e.weeklyCapacityHours,
        );
        return {
          ...e,
          branchCity: branchMap.get(e.branchId) || '—',
          roleLabel: ROLE_LABELS[e.roleId],
          assignedTasks: empTasks.length,
          doneTasks: done,
          loggedHours: util.totalHours,
          utilizationPct: util.utilizationPercent,
        };
      }),
    [employees, tasks, timesheets, branchMap],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Team Management & Performance"
        description="Employee directory, workload, and utilization calculated directly from actual stored tasks and timesheet records."
      />
      <DataTable
        data={rows}
        exportTitle="Team Directory & Workload"
        exportFilename="poeage-ca-team"
        columns={[
          { accessorKey: 'employeeCode', header: 'ID' },
          { accessorKey: 'fullName', header: 'Name' },
          { accessorKey: 'designation', header: 'Designation' },
          { accessorKey: 'department', header: 'Dept' },
          { accessorKey: 'branchCity', header: 'Branch' },
          { accessorKey: 'roleLabel', header: 'Role Preset' },
          { id: 'tasks', header: 'Tasks (Done/All)', cell: ({ row }) => <span className="tabular-nums">{row.original.doneTasks}/{row.original.assignedTasks}</span> },
          { accessorKey: 'loggedHours', header: 'Hours', cell: ({ row }) => <span className="tabular-nums">{row.original.loggedHours}h</span> },
          { accessorKey: 'utilizationPct', header: 'Utilization', cell: ({ row }) => <span className="tabular-nums font-medium">{row.original.utilizationPct}%</span> },
          { id: 'active', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.isActive ? 'Active' : 'Inactive'} /> },
        ]}
      />
    </div>
  );
}
