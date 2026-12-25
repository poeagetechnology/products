import { useLiveQuery } from 'dexie-react-hooks';
import { Printer } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { formatDate, formatINR, getInitials } from '@/config/regional';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, PageHeader, StatusBadge } from '@/components/ui/primitives';

export function EmployeesPage({ teachersOnly = false }: { teachersOnly?: boolean }) {
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const depts = useLiveQuery(() => db.departments.toArray(), []) ?? [];
  const desigs = useLiveQuery(() => db.designations.toArray(), []) ?? [];
  const list = teachersOnly ? employees.filter((e) => e.employeeType === 'Teaching') : employees;

  return (
    <div className="space-y-5">
      <PageHeader title={teachersOnly ? 'Teacher Directory' : 'Employee Directory'} description="Faculty, administrative, accounts, library, hostel, and transport staff." />
      <DataTable title={teachersOnly ? 'Teachers' : 'Employees'} exportFilename="employees" rows={list} searchKeys={(r) => `${r.employeeCode} ${r.fullName} ${r.employeeType}`} columns={[
        { key: 'code', header: 'Emp ID', exportValue: (r) => r.employeeCode, render: (r) => <span className="font-mono text-xs font-semibold">{r.employeeCode}</span> },
        { key: 'name', header: 'Employee', exportValue: (r) => r.fullName, render: (r) => <div className="flex items-center gap-2.5"><div className="h-8 w-8 rounded-full bg-emerald-100 dark:bg-emerald-950 text-[#059669] text-xs font-bold flex items-center justify-center">{getInitials(r.fullName)}</div><span className="font-medium">{r.fullName}</span></div> },
        { key: 'dept', header: 'Department', exportValue: (r) => depts.find((d) => d.id === r.departmentId)?.name ?? '', render: (r) => depts.find((d) => d.id === r.departmentId)?.name ?? '' },
        { key: 'desig', header: 'Designation', exportValue: (r) => desigs.find((d) => d.id === r.designationId)?.name ?? '', render: (r) => <span className="text-xs">{desigs.find((d) => d.id === r.designationId)?.name ?? ''}</span> },
        { key: 'qual', header: 'Qualification', render: (r) => <span className="text-xs">{r.qualification}</span> },
        { key: 'join', header: 'Joined', render: (r) => <span className="text-xs">{formatDate(r.joiningDate)}</span> },
        { key: 'status', header: 'Status', exportValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function DepartmentsPage() {
  const depts = useLiveQuery(() => db.departments.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Departments" description="Academic and operational departments." />
      <DataTable title="Departments" rows={depts} columns={[
        { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'name', header: 'Department', render: (r) => <span className="font-semibold">{r.name}</span> },
        { key: 'head', header: 'Head', render: (r) => r.headName ?? '—' },
        { key: 'cnt', header: 'Staff Count', align: 'right', render: (r) => employees.filter((e) => e.departmentId === r.id).length },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function DesignationsPage() {
  const desigs = useLiveQuery(() => db.designations.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Designations" description="Role hierarchy across teaching and non-teaching categories." />
      <DataTable title="Designations" rows={desigs} columns={[
        { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'name', header: 'Designation', render: (r) => <span className="font-semibold">{r.name}</span> },
        { key: 'cat', header: 'Category', render: (r) => r.category },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function EmployeeAttendancePage() {
  const att = useLiveQuery(() => db.employeeAttendance.limit(100).toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Employee Attendance" description="Daily staff check-in/out logs (no biometric hardware required)." />
      <DataTable title="Staff Attendance" rows={att} columns={[
        { key: 'emp', header: 'Employee', render: (r) => employees.find((e) => e.id === r.employeeId)?.fullName ?? r.employeeId },
        { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
        { key: 'in', header: 'Check-In', render: (r) => <span className="font-mono text-xs">{r.checkIn ?? '—'}</span> },
        { key: 'out', header: 'Check-Out', render: (r) => <span className="font-mono text-xs">{r.checkOut ?? '—'}</span> },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function EmployeeLeavesPage() {
  const leaves = useLiveQuery(() => db.employeeLeaves.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Employee Leave Management" description="Approved teacher leaves automatically surface substitution requirements." />
      <DataTable title="Leave Requests" rows={leaves} columns={[
        { key: 'emp', header: 'Employee', render: (r) => employees.find((e) => e.id === r.employeeId)?.fullName ?? r.employeeId },
        { key: 'type', header: 'Leave Type', render: (r) => r.leaveType },
        { key: 'dates', header: 'Dates', render: (r) => `${formatDate(r.startDate)} – ${formatDate(r.endDate)} (${r.days}d)` },
        { key: 'reason', header: 'Reason', render: (r) => <span className="text-xs">{r.reason}</span> },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        {
          key: 'act',
          header: 'Action',
          render: (r) =>
            r.status === 'Pending' ? (
              <Button size="sm" variant="success" onClick={() => db.employeeLeaves.update(r.id, { status: 'Approved', approver: 'Principal' }).then(() => toast.success('Leave approved.'))}>
                Approve
              </Button>
            ) : null,
        },
      ]} />
    </div>
  );
}

export function TeacherWorkloadPage() {
  const employees = useLiveQuery(() => db.employees.filter((e) => e.employeeType === 'Teaching').toArray(), []) ?? [];
  const assignments = useLiveQuery(() => db.teacherAssignments.toArray(), []) ?? [];
  const rows = employees.map((t) => {
    const periods = assignments.filter((a) => a.teacherId === t.id).reduce((s, a) => s + a.weeklyPeriods, 0);
    return { ...t, periods, util: Math.round((periods / t.workloadLimit) * 100) };
  });
  return (
    <div className="space-y-5">
      <PageHeader title="Teacher Workload" description="Weekly allocated periods compared against school-configured demonstration limits." />
      <DataTable title="Workload Summary" rows={rows} columns={[
        { key: 'code', header: 'Emp ID', render: (r) => <span className="font-mono text-xs">{r.employeeCode}</span> },
        { key: 'name', header: 'Teacher', render: (r) => <span className="font-medium">{r.fullName}</span> },
        { key: 'per', header: 'Weekly Periods', align: 'center', sortable: true, exportValue: (r) => r.periods, render: (r) => `${r.periods} / ${r.workloadLimit}` },
        { key: 'util', header: 'Utilization', render: (r) => <div className="flex items-center gap-2"><div className="w-24 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden"><div className={`h-full ${r.util > 100 ? 'bg-[#DC2626]' : 'bg-[#059669]'}`} style={{ width: `${Math.min(100, r.util)}%` }} /></div><span className="text-xs font-mono">{r.util}%</span></div> },
      ]} />
    </div>
  );
}

export function PayrollPage() {
  const runs = useLiveQuery(() => db.payrollRuns.toArray(), []) ?? [];
  const entries = useLiveQuery(() => db.payrollEntries.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Payroll Processing" description="Demonstration payroll runs using configurable allowance & deduction percentages." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {runs.map((r) => (
          <Card key={r.id} className="p-4 space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold">{r.monthLabel}</span>
              <StatusBadge status={r.status} />
            </div>
            <div className="text-xs text-[#64748B]">{r.employeeCount} Employees</div>
            <div className="text-lg font-bold font-mono text-[#059669] pt-1">{formatINR(r.totalNetPaise)}</div>
          </Card>
        ))}
      </div>
      <DataTable title="Payroll Entries (Nov 2026)" exportFilename="payroll-nov-2026" rows={entries} columns={[
        { key: 'emp', header: 'Employee', exportValue: (r) => employees.find((e) => e.id === r.employeeId)?.fullName ?? '', render: (r) => employees.find((e) => e.id === r.employeeId)?.fullName ?? r.employeeId },
        { key: 'gross', header: 'Gross Pay', align: 'right', exportValue: (r) => r.grossPaise / 100, render: (r) => <span className="font-mono text-xs">{formatINR(r.grossPaise)}</span> },
        { key: 'ded', header: 'Deductions', align: 'right', exportValue: (r) => r.deductionsPaise / 100, render: (r) => <span className="font-mono text-xs text-[#DC2626]">-{formatINR(r.deductionsPaise)}</span> },
        { key: 'net', header: 'Net Pay', align: 'right', exportValue: (r) => r.netPaise / 100, render: (r) => <strong className="font-mono text-[#059669]">{formatINR(r.netPaise)}</strong> },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function PayslipsPage() {
  const entries = useLiveQuery(() => db.payrollEntries.limit(4).toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Payslips" description="Printable demonstration employee payslips." actions={<Button size="sm" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print Payslips</Button>} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {entries.map((e) => {
          const emp = employees.find((x) => x.id === e.employeeId);
          return (
            <Card key={e.id} className="p-4 text-xs space-y-2">
              <div className="flex justify-between border-b pb-2">
                <div>
                  <div className="font-bold text-sm">{emp?.fullName ?? e.employeeId}</div>
                  <div className="text-[#64748B] font-mono">{emp?.employeeCode} · Period {e.periodKey}</div>
                </div>
                <StatusBadge status="DEMO" />
              </div>
              <div className="grid grid-cols-2 gap-1">
                <span>Basic Salary</span><span className="text-right font-mono">{formatINR(e.basicPaise)}</span>
                <span>HRA + DA + Allowances</span><span className="text-right font-mono">{formatINR(e.hraPaise + e.daPaise + e.allowancesPaise)}</span>
                <span>PF + Tax Deductions</span><span className="text-right font-mono text-[#DC2626]">-{formatINR(e.deductionsPaise)}</span>
                <span className="font-bold pt-1 border-t">Net Pay</span><span className="text-right font-bold font-mono text-[#059669] pt-1 border-t">{formatINR(e.netPaise)}</span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
