import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { formatDate, formatINR, formatTime12h } from '@/utils/format'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, StatusBadge, Button } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/tables/DataTable'
import type { Instructor, InstructorSubstitution, StaffMember, StaffAttendance, LeaveRequest, InstructorCompensation, StaffPayment } from '@/types/models'

export function InstructorsPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId)
  const raw = useLiveQuery(() => db.instructors.toArray(), []) ?? []
  const data = activeBranchId === 'all' ? raw : raw.filter((i) => i.branchId === activeBranchId)
  const columns: Column<Instructor>[] = [
    { key: 'ref', header: 'ID', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Instructor', accessor: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'cat', header: 'Specialization', accessor: (r) => r.category },
    { key: 'emp', header: 'Employment', accessor: (r) => r.employmentType },
    { key: 'hours', header: 'Working Hours', accessor: (r) => r.workingHours },
    { key: 'fee', header: 'Class Fee', accessor: (r) => r.classFeePaise, render: (r) => formatINR(r.classFeePaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Instructors Directory" description="All profiles and internal skill labels are fictional demonstration records, not verified certifications." />
      <DataTable title="Instructors" data={data} columns={columns} exportFilename="poeage-yoga-instructors" />
    </div>
  )
}

export function InstructorSkillsPage() {
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? []
  return (
    <div className="space-y-5">
      <PageHeader title="Instructor Skills & Eligibility Matrix" description="Internal facilitation categories used to validate class and substitution assignments." />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {instructors.slice(0, 12).map((i) => (
          <Card key={i.id}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{i.name}</CardTitle>
              <StatusBadge status={i.status} />
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {i.skills.map((s) => (
                <span key={s} className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--secondary)] text-[var(--primary)] font-medium">{s}</span>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

export function InstructorSchedulingPage() {
  const occs = useLiveQuery(() => db.classOccurrences.toArray(), []) ?? []
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? []
  return (
    <div className="space-y-5">
      <PageHeader title="Instructor Scheduling & Workload" description="View scheduled teaching sessions and upcoming instructor assignments." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {instructors.slice(0, 12).map((inst) => {
          const assigned = occs.filter((o) => (o.substituteInstructorId || o.instructorId) === inst.id && o.status !== 'Cancelled')
          return (
            <Card key={inst.id} className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-sm">{inst.name}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{inst.category}</p>
                </div>
                <span className="text-sm font-bold tabular-nums text-[var(--primary)]">{assigned.length} classes</span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-2">Hours: {inst.workingHours}</p>
              {assigned[0] && (
                <p className="text-xs mt-1.5 text-[var(--text-secondary)]">
                  Next: {assigned[0].className} ({formatDate(assigned[0].date)} {formatTime12h(assigned[0].startTime)})
                </p>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}

export function SubstitutionsPage() {
  const data = useLiveQuery(() => db.instructorSubstitutions.toArray(), []) ?? []
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? []
  const iName = (id: string) => instructors.find((i) => i.id === id)?.name ?? id
  const approve = async (row: InstructorSubstitution) => {
    await db.instructorSubstitutions.update(row.id, { status: 'Approved', approvedBy: 'Demo Manager', updatedAt: new Date().toISOString() })
    await db.classOccurrences.update(row.classOccurrenceId, { substituteInstructorId: row.substituteInstructorId })
    toast.success(`Substitution ${row.ref} approved. Student reservations preserved.`)
  }
  const columns: Column<InstructorSubstitution>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'cls', header: 'Class', accessor: (r) => r.className },
    { key: 'date', header: 'Date', accessor: (r) => r.classDate, render: (r) => formatDate(r.classDate) },
    { key: 'orig', header: 'Original', accessor: (r) => iName(r.originalInstructorId) },
    { key: 'sub', header: 'Substitute', accessor: (r) => iName(r.substituteInstructorId) },
    { key: 'reason', header: 'Reason', accessor: (r) => r.reason },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      sortable: false,
      accessor: () => '',
      render: (r) => r.status === 'Requested' || r.status === 'Under Review' ? <Button size="sm" variant="outline" onClick={() => approve(r)}>Approve</Button> : null,
    },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Instructor Substitutions" description="Assign eligible substitute instructors without cancelling student reservations." />
      <DataTable title="Substitutions" data={data} columns={columns} exportFilename="poeage-yoga-substitutions" />
    </div>
  )
}

export function StaffDirectoryPage() {
  const data = useLiveQuery(() => db.staffMembers.toArray(), []) ?? []
  const columns: Column<StaffMember>[] = [
    { key: 'ref', header: 'Emp ID', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Name', accessor: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'dept', header: 'Department', accessor: (r) => r.department },
    { key: 'desig', header: 'Designation', accessor: (r) => r.designation },
    { key: 'shift', header: 'Shift', accessor: (r) => r.shiftSchedule },
    { key: 'sal', header: 'Monthly (Demo)', accessor: (r) => r.monthlySalaryPaise, render: (r) => formatINR(r.monthlySalaryPaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Staff Directory" description="Studio managers, receptionists, instructors, coordinators, and operations team." />
      <DataTable title="Staff Directory" data={data} columns={columns} exportFilename="poeage-yoga-staff" />
    </div>
  )
}

export function StaffAttendancePage() {
  const data = useLiveQuery(() => db.staffAttendance.toArray(), []) ?? []
  const columns: Column<StaffAttendance>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Employee', accessor: (r) => r.staffName },
    { key: 'date', header: 'Date', accessor: (r) => r.date, render: (r) => formatDate(r.date) },
    { key: 'in', header: 'Check In', accessor: (r) => r.checkIn ?? '—', mono: true },
    { key: 'out', header: 'Check Out', accessor: (r) => r.checkOut ?? '—', mono: true },
    { key: 'hrs', header: 'Hours', accessor: (r) => r.hoursWorked },
    { key: 'status', header: 'Status', accessor: (r) => r.attendanceStatus, render: (r) => <StatusBadge status={r.attendanceStatus} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Staff Attendance" description="Daily shift check-in and working hours tracking." />
      <DataTable title="Staff Attendance" data={data} columns={columns} exportFilename="poeage-yoga-staff-attendance" />
    </div>
  )
}

export function LeaveManagementPage() {
  const data = useLiveQuery(() => db.leaveRequests.toArray(), []) ?? []
  const approve = async (row: LeaveRequest) => {
    await db.leaveRequests.update(row.id, { status: 'Approved', approvedBy: 'Demo Manager', updatedAt: new Date().toISOString() })
    toast.success(`Leave request ${row.ref} approved.`)
  }
  const columns: Column<LeaveRequest>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Employee', accessor: (r) => r.staffName },
    { key: 'type', header: 'Leave Type', accessor: (r) => r.leaveType },
    { key: 'start', header: 'Start', accessor: (r) => r.startDate, render: (r) => formatDate(r.startDate) },
    { key: 'end', header: 'End', accessor: (r) => r.endDate, render: (r) => formatDate(r.endDate) },
    { key: 'cls', header: 'Classes Affected', accessor: (r) => r.affectedClassCount },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      sortable: false,
      accessor: () => '',
      render: (r) => r.status === 'Pending' ? <Button size="sm" variant="outline" onClick={() => approve(r)}>Approve</Button> : null,
    },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Leave Management" description="Review affected classes and substitute coverage before approving instructor leave." />
      <DataTable title="Leave Requests" data={data} columns={columns} exportFilename="poeage-yoga-leave" />
    </div>
  )
}

export function CompensationPage() {
  const data = useLiveQuery(() => db.instructorCompensation.toArray(), []) ?? []
  const columns: Column<InstructorCompensation>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'inst', header: 'Instructor', accessor: (r) => r.instructorName },
    { key: 'type', header: 'Source Type', accessor: (r) => r.sourceType },
    { key: 'date', header: 'Date', accessor: (r) => r.date, render: (r) => formatDate(r.date) },
    { key: 'amt', header: 'Amount', accessor: (r) => r.amountPaise, render: (r) => formatINR(r.amountPaise) },
    { key: 'paid', header: 'Paid', accessor: (r) => r.paidPaise, render: (r) => formatINR(r.paidPaise) },
    { key: 'status', header: 'Approval', accessor: (r) => r.approvalStatus, render: (r) => <StatusBadge status={r.approvalStatus} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Instructor Compensation" description="Local demonstration fee snapshots separated from payroll transfers. No duplicate recognition." />
      <DataTable title="Instructor Compensation" data={data} columns={columns} exportFilename="poeage-yoga-compensation" />
    </div>
  )
}

export function StaffPaymentsPage() {
  const data = useLiveQuery(() => db.staffPayments.toArray(), []) ?? []
  const columns: Column<StaffPayment>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Payee', accessor: (r) => r.payeeName },
    { key: 'type', header: 'Type', accessor: (r) => r.payeeType },
    { key: 'period', header: 'Period', accessor: (r) => r.period },
    { key: 'payable', header: 'Payable', accessor: (r) => r.amountPayablePaise, render: (r) => formatINR(r.amountPayablePaise) },
    { key: 'paid', header: 'Recorded Paid', accessor: (r) => r.paidPaise, render: (r) => formatINR(r.paidPaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Staff Payment Records" description="Local demonstration payment records. No real bank or payroll transfers occur." />
      <DataTable title="Staff Payments" data={data} columns={columns} exportFilename="poeage-yoga-staff-payments" />
    </div>
  )
}
