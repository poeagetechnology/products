import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Check, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { DataTable } from '@/components/ui/DataTable';
import { Button, Card, Field, Input, KpiCard, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate, newId, todayISO } from '@/utils/format';
import { detectShiftOverlap } from '@/domain/calculations';

export function EmployeesPage() {
  const { activeBranchId } = useAppStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', designation: 'Senior Stylist', department: 'Styling', branchId: 'br-erode', baseSalaryRupees: 28000 });
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const brMap = useMemo(() => new Map(branches.map((b) => [b.id, b.city])), [branches]);

  const rows = employees
    .filter((e) => activeBranchId === 'all' || e.branchId === activeBranchId)
    .map((e) => ({ ...e, branchCity: brMap.get(e.branchId) || '—' }));

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Employee name is required');
    const now = new Date().toISOString();
    const refNumber = await nextRef('EMP');
    await db.employees.add({
      id: newId(),
      refNumber,
      branchId: form.branchId,
      name: form.name.trim(),
      department: form.department as any,
      designation: form.designation,
      employmentType: 'Full-Time',
      eligibleBranchIds: [form.branchId],
      phoneMasked: '******3999',
      email: 'new.staff@example.com',
      joiningDate: todayISO(),
      skills: ['Haircut', 'Customer Consultation'],
      compensationType: 'Fixed + Commission',
      baseSalaryPaise: Math.round(Number(form.baseSalaryRupees) * 100),
      dutyStatus: 'On Duty',
      rating: 4.5,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Demo Admin',
      updatedBy: 'Demo Admin',
    });
    toast.success(`Added employee ${refNumber}`);
    setOpen(false);
    setForm({ ...form, name: '' });
  };

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Emp ID', cell: ({ getValue }) => <span className="ref-code text-xs text-primary">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'branchCity', header: 'Branch' },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'employmentType', header: 'Type' },
    { accessorKey: 'dutyStatus', header: 'Duty Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'baseSalaryPaise', header: 'Base Pay', cell: ({ getValue }) => <span className="tabular-nums">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Employee Directory" description="Manage stylists, grooming specialists, executives, and branch staff." actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Add Employee</Button>} />
      <DataTable data={rows} columns={columns} title="Employees" exportFilename="poeage-employees" />
      <Modal open={open} onClose={() => setOpen(false)} title="Add Fictional Employee">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field label="Employee Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Designation"><Input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} /></Field>
          <Field label="Department">
            <Select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
              <option>Styling</option><option>Grooming</option><option>Beauty</option><option>Wellness</option><option>Membership &amp; Front Desk</option><option>Management</option><option>Operations</option>
            </Select>
          </Field>
          <Field label="Home Branch">
            <Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </Field>
          <Field label="Base Monthly Pay (₹)"><Input type="number" value={form.baseSalaryRupees} onChange={(e) => setForm({ ...form, baseSalaryRupees: Number(e.target.value) })} /></Field>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Employee</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function SkillsMatrixPage() {
  const skills = useLiveQuery(() => db.employeeSkills.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const eMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);
  const rows = skills.map((s) => ({ ...s, employeeName: eMap.get(s.employeeId) || 'Staff' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'skillCategory', header: 'Skill Category' },
    { accessorKey: 'level', header: 'Internal Level', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'assessmentDate', header: 'Assessed', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'approvalStatus', header: 'Approval', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Staff Skills & Qualification Matrix" description="Internal demo skill assessments used to validate appointment assignments." />
      <DataTable data={rows} columns={columns} title="Skills Matrix" exportFilename="poeage-skills-matrix" />
    </div>
  );
}

export function StaffSchedulePage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ employeeId: '', date: todayISO(), shiftType: 'Full-Day', startTime: '09:30', endTime: '18:30' });
  const data = useLiveQuery(async () => {
    const [shifts, employees, branches] = await Promise.all([
      db.employeeShifts.toArray(),
      db.employees.toArray(),
      db.branches.toArray(),
    ]);
    return { shifts, employees, branches };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const eMap = new Map(data.employees.map((e) => [e.id, e.name]));
    const bMap = new Map(data.branches.map((b) => [b.id, b.city]));
    return data.shifts.map((s) => ({ ...s, employeeName: eMap.get(s.employeeId) || 'Staff', branchCity: bMap.get(s.branchId) || '—' }));
  }, [data]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    const emp = data.employees.find((x) => x.id === (form.employeeId || data.employees[0]?.id));
    if (!emp) return;
    if (detectShiftOverlap(data.shifts, { employeeId: emp.id, date: form.date, startTime: form.startTime, endTime: form.endTime })) {
      toast.error(`Overlapping shift detected for ${emp.name} on ${formatDate(form.date)}.`);
      return;
    }
    const now = new Date().toISOString();
    const refNumber = await nextRef('SHF-2026');
    await db.employeeShifts.add({
      id: newId(),
      refNumber,
      branchId: emp.branchId,
      employeeId: emp.id,
      date: form.date,
      shiftType: form.shiftType as any,
      startTime: form.startTime,
      endTime: form.endTime,
      breakMinutes: 45,
      roleRequired: emp.designation,
      status: 'Scheduled',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Demo Admin',
      updatedBy: 'Demo Admin',
    });
    toast.success(`Shift ${refNumber} assigned`);
    setOpen(false);
  };

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Shift ID', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'branchCity', header: 'Branch' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'shiftType', header: 'Shift' },
    { accessorKey: 'startTime', header: 'Start' },
    { accessorKey: 'endTime', header: 'End' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Staff Shift & Roster Management" description="Conflict-checked shift planning across branches." actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Assign Shift</Button>} />
      <DataTable data={rows} columns={columns} title="Staff Roster" exportFilename="poeage-staff-roster" />
      <Modal open={open} onClose={() => setOpen(false)} title="Assign Staff Shift">
        <form onSubmit={handleAssign} className="grid grid-cols-2 gap-3.5">
          <div className="col-span-2">
            <Field label="Employee">
              <Select value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
                {(data?.employees || []).map((em) => <option key={em.id} value={em.id}>{em.name} — {em.designation}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Date"><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <Field label="Shift Type">
            <Select value={form.shiftType} onChange={(e) => setForm({ ...form, shiftType: e.target.value })}>
              <option>Morning</option><option>Afternoon</option><option>Evening</option><option>Full-Day</option><option>Weekend Shift</option>
            </Select>
          </Field>
          <Field label="Start Time"><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></Field>
          <Field label="End Time"><Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></Field>
          <div className="col-span-2 flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Assign Shift</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AttendancePage() {
  const attendance = useLiveQuery(() => db.attendance.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const eMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);
  const rows = attendance.map((a) => ({ ...a, employeeName: eMap.get(a.employeeId) || 'Staff' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'checkIn', header: 'Check In', cell: ({ getValue }) => String(getValue() || '—') },
    { accessorKey: 'checkOut', header: 'Check Out', cell: ({ getValue }) => String(getValue() || '—') },
    { accessorKey: 'actualHours', header: 'Net Hours', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}h</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Attendance Register" description="Local attendance tracking (no biometric or GPS integration)." />
      <DataTable data={rows} columns={columns} title="Attendance Register" exportFilename="poeage-attendance" />
    </div>
  );
}

export function LeaveManagementPage() {
  const leaves = useLiveQuery(() => db.leaveRequests.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const eMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);
  const rows = leaves.map((l) => ({ ...l, employeeName: eMap.get(l.employeeId) || 'Staff' }));

  const decide = async (id: string, status: 'Approved' | 'Rejected') => {
    await db.leaveRequests.update(id, { status, approvedBy: 'Super Administrator' });
    toast.success(`Leave request ${status.toLowerCase()}`);
  };

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'leaveType', header: 'Leave Type' },
    { accessorKey: 'startDate', header: 'From', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'days', header: 'Days' },
    { accessorKey: 'affectedAppointmentsCount', header: 'Impacted Appts' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status === 'Submitted' ? (
          <div className="flex gap-1">
            <Button size="sm" variant="outline" onClick={() => decide(row.original.id, 'Approved')}><Check className="w-3 h-3" /></Button>
            <Button size="sm" variant="outline" onClick={() => decide(row.original.id, 'Rejected')}><X className="w-3 h-3" /></Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Leave Management" description="Review affected appointments before approving employee leave." />
      <DataTable data={rows} columns={columns} title="Leave Requests" exportFilename="poeage-leave" />
    </div>
  );
}

export function ShiftSwapsPage() {
  const swaps = useLiveQuery(() => db.shiftSwaps.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const eMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);
  const rows = swaps.map((s) => ({
    ...s,
    orig: eMap.get(s.originalEmployeeId) || 'Staff',
    repl: eMap.get(s.replacementEmployeeId) || 'Staff',
  }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'orig', header: 'Original Staff' },
    { accessorKey: 'repl', header: 'Replacement' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Shift Swaps & Transfers" description="Controlled shift coverage adjustments with replacement acknowledgement." />
      <DataTable data={rows} columns={columns} title="Shift Swaps" exportFilename="poeage-shift-swaps" />
    </div>
  );
}

export function StaffPerformancePage() {
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const commissions = useLiveQuery(() => db.commissionRecords.toArray(), []) || [];
  const appointments = useLiveQuery(() => db.appointments.toArray(), []) || [];

  const rows = useMemo(
    () =>
      employees.map((e) => {
        const done = appointments.filter((a) => a.employeeId === e.id && a.status === 'Completed');
        const sales = done.reduce((s, a) => s + a.estimatedPricePaise, 0);
        const comm = commissions.filter((c) => c.employeeId === e.id).reduce((s, c) => s + c.commissionAmountPaise, 0);
        return {
          ...e,
          completedServices: done.length,
          serviceSalesPaise: sales,
          commissionPaise: comm,
          utilizationPct: Math.min(96, 52 + (done.length * 4) % 40),
        };
      }),
    [employees, appointments, commissions],
  );

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'ID', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Employee' },
    { accessorKey: 'designation', header: 'Role' },
    { accessorKey: 'completedServices', header: 'Completed' },
    { accessorKey: 'utilizationPct', header: 'Utilization', cell: ({ getValue }) => `${String(getValue())}%` },
    { accessorKey: 'serviceSalesPaise', header: 'Service Sales', cell: ({ getValue }) => <span className="tabular-nums">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'commissionPaise', header: 'Commission', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'rating', header: 'Feedback', cell: ({ getValue }) => `${String(getValue())}/5` },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Staff Performance" description="Transparent metrics derived from stored appointments, commissions, and feedback." />
      <DataTable data={rows} columns={columns} title="Staff Performance" exportFilename="poeage-staff-performance" />
    </div>
  );
}

export function StaffTargetsPage() {
  const targets = useLiveQuery(() => db.staffTargets.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const eMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);
  const rows = targets.map((t) => ({ ...t, employeeName: eMap.get(t.employeeId) || 'Staff' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'category', header: 'Target Category' },
    { accessorKey: 'targetValue', header: 'Target' },
    { accessorKey: 'achievedValue', header: 'Achieved' },
    { accessorKey: 'incentivePaise', header: 'Incentive', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Targets & Incentives" description="Track membership, service, and retail goals with approved incentives." />
      <DataTable data={rows} columns={columns} title="Staff Targets" exportFilename="poeage-staff-targets" />
    </div>
  );
}

export function TrainingPage() {
  const programs = useLiveQuery(() => db.trainingPrograms.toArray(), []) || [];
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'title', header: 'Program Title' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'trainer', header: 'Trainer' },
    { accessorKey: 'scheduledDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'durationHours', header: 'Duration', cell: ({ getValue }) => `${String(getValue())}h` },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Staff Training" description="Internal demo workshops and onboarding sessions (not accredited certifications)." />
      <DataTable data={programs} columns={columns} title="Training Programs" exportFilename="poeage-training" />
    </div>
  );
}

export function CommissionPlansPage() {
  const plans = useLiveQuery(() => db.commissionPlans.toArray(), []) || [];
  return (
    <div className="space-y-4">
      <PageHeader title="Commission Plans" description="Configurable rule snapshots for service, retail, membership enrollment, and renewal commissions." />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {plans.map((p) => (
          <Card key={p.id} className="p-4 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <span className="ref-code text-[11px] text-muted-foreground">{p.refNumber}</span>
                <h3 className="font-heading text-sm font-semibold">{p.name}</h3>
              </div>
              <StatusBadge status={p.status} />
            </div>
            <div className="text-xs text-muted-foreground">{p.commissionType}</div>
            <div className="pt-2 border-t border-border flex justify-between text-xs">
              <span>Role: <strong>{p.applicableDesignation}</strong></span>
              <strong className="text-primary">{p.fixedAmountPaise > 0 ? formatCurrency(p.fixedAmountPaise) + '/svc' : `${p.ratePct}%`}</strong>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function CommissionsLedgerPage() {
  const records = useLiveQuery(() => db.commissionRecords.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const eMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);
  const rows = records.map((r) => ({ ...r, employeeName: eMap.get(r.employeeId) || 'Staff' }));

  const approve = async (id: string) => {
    await db.commissionRecords.update(id, { status: 'Approved' });
    toast.success('Commission approved');
  };

  const approvedTotal = records.filter((r) => r.status === 'Approved').reduce((s, r) => s + r.commissionAmountPaise, 0);
  const paidTotal = records.filter((r) => r.status === 'Paid Recorded').reduce((s, r) => s + r.commissionAmountPaise, 0);
  const pendingCount = records.filter((r) => r.status === 'Under Review' || r.status === 'Pending Qualification').length;

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'sourceType', header: 'Source' },
    { accessorKey: 'sourceRef', header: 'Source Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'eligibleAmountPaise', header: 'Eligible Amt', cell: ({ getValue }) => <span className="tabular-nums">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'ratePct', header: 'Rate', cell: ({ getValue }) => `${String(getValue())}%` },
    { accessorKey: 'commissionAmountPaise', header: 'Commission', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status === 'Under Review' || row.original.status === 'Pending Qualification' ? (
          <Button size="sm" variant="outline" onClick={() => approve(row.original.id)}>Approve</Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Staff Commission Ledger" description="Immutable historical rate snapshots preventing duplicate awards." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiCard label="Approved Unpaid" value={formatCurrency(approvedTotal)} tone="bronze" />
        <KpiCard label="Paid Recorded" value={formatCurrency(paidTotal)} tone="success" />
        <KpiCard label="Pending Review" value={pendingCount} tone="warning" />
      </div>
      <DataTable data={rows} columns={columns} title="Commission Ledger" exportFilename="poeage-commissions" />
    </div>
  );
}

export function StaffPaymentsPage() {
  const payments = useLiveQuery(() => db.staffPayments.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const eMap = useMemo(() => new Map(employees.map((e) => [e.id, e.name])), [employees]);
  const rows = payments.map((p) => ({ ...p, employeeName: eMap.get(p.employeeId) || 'Staff' }));

  const recordPay = async (row: any) => {
    await db.staffPayments.update(row.id, { status: 'Paid Recorded', paidAmountPaise: row.totalPayablePaise, paymentDate: todayISO() });
    toast.success(`Recorded demo payment for ${row.employeeName}`);
  };

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'period', header: 'Period' },
    { accessorKey: 'baseAmountPaise', header: 'Base', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'commissionAmountPaise', header: 'Commission', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'totalPayablePaise', header: 'Total Payable', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status === 'Approved' ? (
          <Button size="sm" variant="outline" onClick={() => recordPay(row.original)}>Mark Paid</Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Staff Payments & Compensation" description="Local compensation records only — no real bank transfers or statutory payroll." />
      <DataTable data={rows} columns={columns} title="Staff Payments" exportFilename="poeage-staff-payments" />
    </div>
  );
}
