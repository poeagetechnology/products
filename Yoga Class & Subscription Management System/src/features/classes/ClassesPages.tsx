import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { formatDate, formatINR, formatTime12h } from '@/utils/format'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, StatusBadge, Button } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/tables/DataTable'
import type { YogaClass, Batch, ClassReservation, WaitingListEntry, MakeupEntitlement, Studio } from '@/types/models'

export function ClassCataloguePage() {
  const data = useLiveQuery(() => db.yogaClasses.toArray(), []) ?? []
  const columns: Column<YogaClass>[] = [
    { key: 'ref', header: 'Class ID', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Class Name', accessor: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'level', header: 'Experience', accessor: (r) => r.experienceLevel },
    { key: 'dur', header: 'Duration', accessor: (r) => `${r.durationMinutes} min` },
    { key: 'skill', header: 'Required Skill', accessor: (r) => r.requiredSkill },
    { key: 'cap', header: 'Default Cap', accessor: (r) => r.defaultCapacity },
    { key: 'dropin', header: 'Drop-In Rate', accessor: (r) => r.dropInPricePaise, render: (r) => formatINR(r.dropInPricePaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Yoga Class Catalogue" description="Neutral organizational descriptions of studio class categories. No medical claims or therapeutic prescriptions." />
      <DataTable title="Class Catalogue" data={data} columns={columns} exportFilename="poeage-yoga-catalogue" />
    </div>
  )
}

export function BatchesPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId)
  const raw = useLiveQuery(() => db.batches.toArray(), []) ?? []
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? []
  const data = activeBranchId === 'all' ? raw : raw.filter((b) => b.branchId === activeBranchId)
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const columns: Column<Batch>[] = [
    { key: 'ref', header: 'Batch ID', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Batch Name', accessor: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'days', header: 'Days', accessor: (r) => r.daysOfWeek.map((d) => dayNames[d]).join(', ') },
    { key: 'time', header: 'Start Time', accessor: (r) => formatTime12h(r.startTime), mono: true },
    { key: 'inst', header: 'Instructor', accessor: (r) => instructors.find((i) => i.id === r.instructorId)?.name ?? '—' },
    { key: 'enrolled', header: 'Enrolled / Cap', accessor: (r) => `${r.enrolledStudentIds.length} / ${r.maxCapacity}` },
    { key: 'open', header: 'Available', accessor: (r) => Math.max(0, r.maxCapacity - r.enrolledStudentIds.length) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Yoga Batches" description="Recurring fixed-batch enrollments with live seat capacity calculation." />
      <DataTable title="Yoga Batches" data={data} columns={columns} exportFilename="poeage-yoga-batches" />
    </div>
  )
}

export function RecurringSchedulePage() {
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? []
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return (
    <div className="space-y-5">
      <PageHeader title="Recurring Class Schedule Engine" description="Deterministic recurrence rules prevent duplicate class occurrences when refreshing the application." />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {batches.map((b) => (
          <Card key={b.id}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{b.name}</CardTitle>
              <StatusBadge status={b.status} />
            </CardHeader>
            <CardContent className="text-xs space-y-1.5 text-[var(--text-secondary)]">
              <p><strong>Days:</strong> {b.daysOfWeek.map((d) => dayNames[d]).join(', ')}</p>
              <p><strong>Time:</strong> {formatTime12h(b.startTime)} ({b.durationMinutes} min • +{b.cleaningMinutes} min buffer)</p>
              <p><strong>Seats:</strong> {b.fixedSeats} Fixed / {b.flexibleSeats} Flexible (Max {b.maxCapacity})</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

export function ReservationsPage() {
  const data = useLiveQuery(() => db.classReservations.toArray(), []) ?? []
  const columns: Column<ClassReservation>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'student', header: 'Student', accessor: (r) => r.studentName },
    { key: 'elig', header: 'Eligibility', accessor: (r) => r.eligibilityType },
    { key: 'credit', header: 'Credit Cost', accessor: (r) => r.creditCost },
    { key: 'date', header: 'Reserved On', accessor: (r) => r.reservationDate, render: (r) => formatDate(r.reservationDate) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Class Reservations" description="Track fixed-batch and flexible reservations without double-counting seats." />
      <DataTable title="Class Reservations" data={data} columns={columns} exportFilename="poeage-yoga-reservations" />
    </div>
  )
}

export function WaitingListsPage() {
  const data = useLiveQuery(() => db.classWaitingList.toArray(), []) ?? []
  const promote = async (w: WaitingListEntry) => {
    await db.classWaitingList.update(w.id, { status: 'Promoted', updatedAt: new Date().toISOString() })
    toast.success(`Promoted ${w.studentName} from waitlist locally.`)
  }
  const columns: Column<WaitingListEntry>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'pos', header: 'Queue #', accessor: (r) => r.queuePosition },
    { key: 'student', header: 'Student', accessor: (r) => r.studentName },
    { key: 'req', header: 'Requested', accessor: (r) => r.requestedAt, render: (r) => formatDate(r.requestedAt) },
    { key: 'deadline', header: 'Hold Until', accessor: (r) => r.promotionDeadline ?? '', render: (r) => formatDate(r.promotionDeadline) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      sortable: false,
      accessor: () => '',
      render: (r) => r.status !== 'Promoted' ? <Button size="sm" variant="outline" onClick={() => promote(r)}>Promote</Button> : null,
    },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Class Waiting Lists" description="Queue-ordered waiting list management. Promotions occur locally without external messaging." />
      <DataTable title="Waiting Lists" data={data} columns={columns} exportFilename="poeage-yoga-waitlist" />
    </div>
  )
}

export function MakeupClassesPage() {
  const data = useLiveQuery(() => db.makeupEntitlements.toArray(), []) ?? []
  const redeem = async (m: MakeupEntitlement) => {
    await db.makeupEntitlements.update(m.id, { status: 'Redeemed', updatedAt: new Date().toISOString() })
    toast.success(`Make-up entitlement ${m.ref} redeemed.`)
  }
  const columns: Column<MakeupEntitlement>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'student', header: 'Student', accessor: (r) => r.studentName },
    { key: 'orig', header: 'Original Class', accessor: (r) => r.originalClassName },
    { key: 'reason', header: 'Reason', accessor: (r) => r.reason },
    { key: 'issue', header: 'Issued', accessor: (r) => r.issueDate, render: (r) => formatDate(r.issueDate) },
    { key: 'exp', header: 'Expiry', accessor: (r) => r.expiryDate, render: (r) => formatDate(r.expiryDate) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      sortable: false,
      accessor: () => '',
      render: (r) => r.status === 'Available' || r.status === 'Approved' ? <Button size="sm" variant="outline" onClick={() => redeem(r)}>Redeem</Button> : null,
    },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Make-Up Class Entitlements" description="Issue and redeem replacement class credits without deducting ordinary class credits twice." />
      <DataTable title="Make-Up Entitlements" data={data} columns={columns} exportFilename="poeage-yoga-makeup" />
    </div>
  )
}

export function StudioAvailabilityPage() {
  const studios = useLiveQuery(() => db.studios.toArray(), []) ?? []
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? []
  const columns: Column<Studio>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Studio Name', accessor: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'branch', header: 'Branch', accessor: (r) => branches.find((b) => b.id === r.branchId)?.city ?? '—' },
    { key: 'type', header: 'Type', accessor: (r) => r.type },
    { key: 'cap', header: 'Capacity', accessor: (r) => r.capacity },
    { key: 'fac', header: 'Facilities', accessor: (r) => r.facilities.join(', ') },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Studio Availability & Halls" description="Monitor practice halls, meditation rooms, and private session spaces across branches." />
      <DataTable title="Studio Availability" data={studios} columns={columns} exportFilename="poeage-yoga-studios" />
    </div>
  )
}
