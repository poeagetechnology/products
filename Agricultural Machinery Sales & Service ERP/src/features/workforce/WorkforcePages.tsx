import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/dates';
import { formatINR, safePercent } from '@/utils/currency';
import type { AttendanceRecord, Employee } from '@/types/erp';

export function TechniciansPage() {
  const data = useLiveQuery(async () => {
    const [emps, jobs] = await Promise.all([db.employees.toArray(), db.workshopJobCards.toArray()]);
    return { techs: emps.filter((e) => e.isTechnician), jobs };
  }, [], { techs: [], jobs: [] });

  const jobCountMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const j of data.jobs) if (j.mechanicId) m.set(j.mechanicId, (m.get(j.mechanicId) ?? 0) + 1);
    return m;
  }, [data.jobs]);

  const columns: ColumnDef<Employee, any>[] = [
    { accessorKey: 'employeeId', header: 'Emp ID', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Technician Name' },
    { accessorKey: 'designation', header: 'Designation' },
    { id: 'spec', header: 'Specializations', accessorFn: (r) => r.specializations.join(', ') || 'General' },
    { id: 'loc', header: 'Service Localities', accessorFn: (r) => r.serviceLocalities.join(', ') },
    { id: 'jobs', header: 'Jobs Assigned', accessorFn: (r) => jobCountMap.get(r.id) ?? 0, cell: ({ getValue }) => <span className="tabular-nums font-semibold">{String(getValue())}</span> },
    { accessorKey: 'availability', header: 'Availability', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Mechanics & Technicians" subtitle="Fictional workshop mechanics and field service technicians (qualifications are demonstration data)." />
      <DataTable data={data.techs} columns={columns} searchPlaceholder="Search mechanic name, locality…" exportFilename="poeage-agromach-technicians" exportTitle="Mechanics & Technicians" />
    </div>
  );
}

export function StaffPage() {
  const rows = useLiveQuery(() => db.employees.toArray(), [], []);
  const columns: ColumnDef<Employee, any>[] = [
    { accessorKey: 'employeeId', header: 'Emp ID', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'phone', header: 'Phone (Masked)' },
    { accessorKey: 'joiningDate', header: 'Joined', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Staff Management" subtitle="Dealership workforce records across sales, workshop, inventory, procurement, and accounts." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search staff name, department…" exportFilename="poeage-agromach-staff" exportTitle="Staff Directory" />
    </div>
  );
}

export function AttendancePage() {
  const data = useLiveQuery(async () => {
    const [records, emps] = await Promise.all([db.attendanceRecords.toArray(), db.employees.toArray()]);
    return { records: records.sort((a, b) => b.date.localeCompare(a.date)), emps };
  }, [], { records: [], emps: [] });
  const empMap = useMemo(() => new Map(data.emps.map((e) => [e.id, e.name])), [data.emps]);
  const columns: ColumnDef<AttendanceRecord, any>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'employeeId', header: 'Employee', cell: ({ getValue }) => empMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'checkIn', header: 'Check-In', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue() ?? '—')}</span> },
    { accessorKey: 'checkOut', header: 'Check-Out', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue() ?? '—')}</span> },
    { accessorKey: 'workingHours', header: 'Hours', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())} h</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Attendance" subtitle="Manually logged attendance and leave records used for scheduling awareness (no biometric or GPS)." />
      <DataTable data={data.records} columns={columns} searchPlaceholder="Search employee, date…" exportFilename="poeage-agromach-attendance" exportTitle="Attendance Records" />
    </div>
  );
}

export function EmployeePerformancePage() {
  const data = useLiveQuery(async () => {
    const [emps, leads, orders, jobs] = await Promise.all([
      db.employees.toArray(),
      db.leads.toArray(),
      db.salesOrders.toArray(),
      db.workshopJobCards.toArray(),
    ]);
    return { emps, leads, orders, jobs };
  }, [], { emps: [], leads: [], orders: [], jobs: [] });

  const salesRows = useMemo(() => {
    return data.emps.filter((e) => e.role === 'sales_executive').map((e) => {
      const assigned = data.leads.filter((l) => l.assignedExecutiveId === e.id).length;
      const won = data.leads.filter((l) => l.assignedExecutiveId === e.id && l.status === 'Won').length;
      const rev = data.orders.filter((o) => o.assignedExecutiveId === e.id).reduce((s, o) => s + o.totalPaise, 0);
      return { id: e.id, name: e.name, assigned, won, conv: `${safePercent(won, assigned)}%`, rev };
    });
  }, [data]);

  const techRows = useMemo(() => {
    return data.emps.filter((e) => e.isTechnician).map((e) => {
      const assigned = data.jobs.filter((j) => j.mechanicId === e.id).length;
      const done = data.jobs.filter((j) => j.mechanicId === e.id && ['Closed', 'Delivered', 'Ready for Collection'].includes(j.status)).length;
      return { id: e.id, name: e.name, designation: e.designation, assigned, done, rate: `${safePercent(done, assigned)}%` };
    });
  }, [data]);

  return (
    <div className="space-y-5">
      <PageHeader title="Employee Performance" subtitle="Metrics computed strictly from stored demonstration records (no invented ratings)." />
      <div className="rounded-[8px] border border-border bg-surface p-4">
        <h2 className="font-heading text-base font-bold mb-3">Sales Executive Activity</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-border text-[11px] uppercase text-text-muted">
              <tr><th className="py-2 pr-3">Executive</th><th className="py-2 pr-3">Leads Assigned</th><th className="py-2 pr-3">Leads Won</th><th className="py-2 pr-3">Conversion</th><th className="py-2">Order Value</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {salesRows.map((r) => (
                <tr key={r.id}><td className="py-2 pr-3 font-medium">{r.name}</td><td className="py-2 pr-3 tabular-nums">{r.assigned}</td><td className="py-2 pr-3 tabular-nums">{r.won}</td><td className="py-2 pr-3 tabular-nums">{r.conv}</td><td className="py-2 tabular-nums font-semibold">{formatINR(r.rev)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="rounded-[8px] border border-border bg-surface p-4">
        <h2 className="font-heading text-base font-bold mb-3">Workshop Mechanic Workload</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-border text-[11px] uppercase text-text-muted">
              <tr><th className="py-2 pr-3">Mechanic</th><th className="py-2 pr-3">Role</th><th className="py-2 pr-3">Jobs Assigned</th><th className="py-2 pr-3">Completed</th><th className="py-2">Completion Rate</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {techRows.map((r) => (
                <tr key={r.id}><td className="py-2 pr-3 font-medium">{r.name}</td><td className="py-2 pr-3 text-text-secondary">{r.designation}</td><td className="py-2 pr-3 tabular-nums">{r.assigned}</td><td className="py-2 pr-3 tabular-nums">{r.done}</td><td className="py-2 tabular-nums font-semibold">{r.rate}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
