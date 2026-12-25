import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, Card, PageHeader } from '@/components/ui/primitives';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { formatDate, formatDuration, formatINR } from '@/utils/format';
import type { AttendanceRecord, CommissionEntry, Employee, ServiceStation, StaffPayment, StaffShift } from '@/types/models';

export const EmployeesPage: React.FC<{ beauticiansOnly?: boolean }> = ({ beauticiansOnly = false }) => {
  const { selectedBranchId } = useAppStore();
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const brMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);

  const data = useMemo(
    () =>
      employees
        .filter((e) => (selectedBranchId === 'all' ? true : e.branchId === selectedBranchId))
        .filter((e) => !beauticiansOnly || ['Senior Beautician', 'Junior Beautician', 'Hair Stylist', 'Nail Technician', 'Makeup Artist', 'Bridal Makeup Artist'].includes(e.category)),
    [employees, selectedBranchId, beauticiansOnly],
  );

  const columns: ColumnDef<Employee>[] = [
    { key: 'ref', header: 'ID', exportValue: (e) => e.ref, render: (e) => <span className="font-mono text-xs font-semibold text-primary">{e.ref}</span> },
    { key: 'name', header: 'Employee Name', sortValue: (e) => e.name, exportValue: (e) => e.name, render: (e) => <div><p className="font-semibold">{e.name}</p><p className="text-[11px] text-text-muted">{e.designation} • {e.experienceTier}</p></div> },
    { key: 'branch', header: 'Branch', render: (e) => brMap.get(e.branchId)?.city ?? '—' },
    { key: 'skills', header: 'Skills', render: (e) => <span className="text-xs text-text-secondary">{e.skills.slice(0, 3).join(', ')}</span> },
    { key: 'comm', header: 'Comm %', render: (e) => `${e.serviceCommissionPct}% svc / ${e.retailCommissionPct}% ret` },
    { key: 'shift', header: 'Default Shift', render: (e) => `${e.defaultShiftStart}–${e.defaultShiftEnd}` },
    { key: 'status', header: 'Status', render: (e) => <Badge>{e.status}</Badge> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={beauticiansOnly ? 'Beauticians & Makeup Artists' : 'Employee Directory'}
        description="Fictional staff records, experience tiers, default shifts, and commission plans."
      />
      <DataTable data={data} columns={columns} statusOptions={['Active', 'On Leave', 'Inactive']} getStatus={(e) => e.status} exportFilename="poeage-employees" />
    </div>
  );
};

export const SkillsPage: React.FC = () => {
  const skills = useLiveQuery(() => db.employeeSkills.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  return (
    <div className="space-y-5">
      <PageHeader title="Skill & Service Qualifications" description="Internal fictional proficiency matrix used for smart beautician assignment suggestions." />
      <DataTable
        data={skills}
        columns={[
          { key: 'emp', header: 'Employee', render: (s) => <span className="font-semibold">{empMap.get(s.employeeId)?.name ?? 'Staff'}</span> },
          { key: 'skill', header: 'Skill Category', render: (s) => s.skillName },
          { key: 'tier', header: 'Proficiency (Demo)', render: (s) => <Badge tone="lavender">{s.proficiency}</Badge> },
          { key: 'date', header: 'Effective Date', render: (s) => formatDate(s.effectiveDate) },
          { key: 'status', header: 'Status', render: (s) => <Badge>{s.status}</Badge> },
        ]}
      />
    </div>
  );
};

export const StaffSchedulesPage: React.FC = () => {
  const shifts = useLiveQuery(() => db.staffShifts.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const columns: ColumnDef<StaffShift>[] = [
    { key: 'date', header: 'Date', sortValue: (s) => s.date, render: (s) => formatDate(s.date) },
    { key: 'emp', header: 'Employee', render: (s) => <span className="font-semibold">{empMap.get(s.employeeId)?.name ?? 'Staff'}</span> },
    { key: 'role', header: 'Role', render: (s) => s.roleLabel },
    { key: 'time', header: 'Shift Window', render: (s) => `${s.startTime} – ${s.endTime}` },
    { key: 'brk', header: 'Break', render: (s) => `${s.breakStart ?? '—'} – ${s.breakEnd ?? '—'}` },
    { key: 'status', header: 'Status', render: (s) => <Badge>{s.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Staff Schedules & Shifts" description="Daily shift rosters and breaks linked directly to the availability checker." />
      <DataTable data={shifts} columns={columns} statusOptions={['Scheduled', 'Completed', 'On Leave', 'Off']} getStatus={(s) => s.status} />
    </div>
  );
};

export const ServiceStationsPage: React.FC = () => {
  const { selectedBranchId } = useAppStore();
  const stations = useLiveQuery(() => db.serviceStations.toArray(), []) ?? [];
  const data = useMemo(() => stations.filter((s) => (selectedBranchId === 'all' ? true : s.branchId === selectedBranchId)), [stations, selectedBranchId]);
  const columns: ColumnDef<ServiceStation>[] = [
    { key: 'ref', header: 'ID', render: (s) => <span className="font-mono text-xs font-semibold text-primary">{s.ref}</span> },
    { key: 'name', header: 'Station Name', render: (s) => <span className="font-semibold">{s.name}</span> },
    { key: 'cat', header: 'Category', render: (s) => s.category },
    { key: 'type', header: 'Usage', render: (s) => s.exclusive ? 'Exclusive (1:1)' : `Shared (Cap ${s.capacity})` },
    { key: 'clean', header: 'Cleanup Buffer', render: (s) => `${s.cleanupBufferMin} min` },
    { key: 'status', header: 'Status', render: (s) => <Badge>{s.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Service Stations & Rooms" description="Chairs, facial suites, bridal rooms, manicure & pedicure stations." />
      <DataTable data={data} columns={columns} statusOptions={['Available', 'Reserved', 'In Use', 'Cleaning', 'Maintenance']} getStatus={(s) => s.status} />
    </div>
  );
};

export const AttendancePage: React.FC = () => {
  const records = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const columns: ColumnDef<AttendanceRecord>[] = [
    { key: 'date', header: 'Date', sortValue: (a) => a.date, render: (a) => formatDate(a.date) },
    { key: 'emp', header: 'Employee', render: (a) => <span className="font-semibold">{empMap.get(a.employeeId)?.name ?? 'Staff'}</span> },
    { key: 'in', header: 'Check In', render: (a) => a.actualCheckIn ?? '—' },
    { key: 'out', header: 'Check Out', render: (a) => a.actualCheckOut ?? '—' },
    { key: 'hrs', header: 'Worked', render: (a) => formatDuration(a.workingMinutes) },
    { key: 'status', header: 'Status', render: (a) => <Badge>{a.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Staff Attendance & Timesheets" description="Recorded check-ins, breaks, late marks, and total working duration." />
      <DataTable data={records} columns={columns} statusOptions={['Present', 'Late', 'Absent', 'Leave']} getStatus={(a) => a.status} exportFilename="poeage-attendance" />
    </div>
  );
};

export const CommissionsPage: React.FC = () => {
  const entries = useLiveQuery(() => db.commissionEntries.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const totalPending = entries.filter((c) => c.status === 'Pending Approval').reduce((s, c) => s + c.commissionPaise, 0);
  const totalApproved = entries.filter((c) => c.status === 'Approved').reduce((s, c) => s + c.commissionPaise, 0);

  const columns: ColumnDef<CommissionEntry>[] = [
    { key: 'date', header: 'Date', render: (c) => formatDate(c.date) },
    { key: 'emp', header: 'Employee', render: (c) => <span className="font-semibold">{empMap.get(c.employeeId)?.name ?? 'Staff'}</span> },
    { key: 'src', header: 'Source', render: (c) => <span className="font-mono text-xs">{c.sourceRef}</span> },
    { key: 'type', header: 'Type', render: (c) => c.sourceType },
    { key: 'base', header: 'Eligible Base', render: (c) => <span className="tabular-nums">{formatINR(c.eligibleBasePaise)}</span> },
    { key: 'rate', header: 'Rate', render: (c) => `${c.ratePct}%` },
    { key: 'amt', header: 'Commission', render: (c) => <span className="font-bold tabular-nums text-primary">{formatINR(c.commissionPaise)}</span> },
    { key: 'status', header: 'Status', render: (c) => <Badge>{c.status}</Badge> },
    {
      key: 'act',
      header: 'Action',
      render: (c) => c.status === 'Pending Approval' ? (
        <Button size="sm" variant="outline" onClick={async () => { await db.commissionEntries.update(c.id, { status: 'Approved' }); toast.success('Commission approved.'); }}>
          Approve
        </Button>
      ) : null,
    },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Beautician Commissions" description="Net-of-tax commission engine with approval workflow." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="p-4"><p className="text-xs text-text-muted">Pending Approval</p><p className="text-2xl font-bold mt-1 text-warning tabular-nums">{formatINR(totalPending)}</p></Card>
        <Card className="p-4"><p className="text-xs text-text-muted">Approved Awaiting Payout</p><p className="text-2xl font-bold mt-1 text-success tabular-nums">{formatINR(totalApproved)}</p></Card>
      </div>
      <DataTable data={entries} columns={columns} statusOptions={['Pending Approval', 'Approved', 'Paid Recorded']} getStatus={(c) => c.status} exportFilename="poeage-commissions" />
    </div>
  );
};

export const StaffPaymentsPage: React.FC = () => {
  const payments = useLiveQuery(() => db.staffPayments.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const columns: ColumnDef<StaffPayment>[] = [
    { key: 'ref', header: 'Ref', render: (p) => <span className="font-mono text-xs font-semibold text-primary">{p.ref}</span> },
    { key: 'emp', header: 'Employee', render: (p) => empMap.get(p.employeeId)?.name ?? 'Staff' },
    { key: 'period', header: 'Period', render: (p) => p.periodLabel },
    { key: 'base', header: 'Base', render: (p) => formatINR(p.baseAmountPaise) },
    { key: 'com', header: 'Commission', render: (p) => formatINR(p.commissionAmountPaise) },
    { key: 'tip', header: 'Tips', render: (p) => formatINR(p.tipAmountPaise) },
    { key: 'total', header: 'Total Payout', render: (p) => <span className="font-bold tabular-nums">{formatINR(p.totalPaise)}</span> },
    { key: 'status', header: 'Status', render: (p) => <Badge>{p.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Staff Payments & Tips Payout" description="Recorded demonstration payouts only — no bank transfer integration." />
      <DataTable data={payments} columns={columns} statusOptions={['Approved', 'Paid Recorded']} getStatus={(p) => p.status} />
    </div>
  );
};
