import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { Plus, MonitorPlay } from 'lucide-react'
import { db, nextRef } from '@/database/db'
import { formatDate, formatINR, formatTime12h, todayISO, toPaise, uid } from '@/utils/format'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, StatusBadge, Button, Modal, Label, Input, Select } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/tables/DataTable'
import type { PrivateSession, ClassOccurrence, CorporateProgram, Workshop, RetreatProgram } from '@/types/models'

export function PrivateSessionsPage() {
  const packages = useLiveQuery(() => db.privateSessionPackages.toArray(), []) ?? []
  const sessions = useLiveQuery(() => db.privateSessions.toArray(), []) ?? []
  const students = useLiveQuery(() => db.students.toArray(), []) ?? []
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? []
  const studios = useLiveQuery(() => db.studios.toArray(), []) ?? []

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ studentId: '', instructorId: 'ins-6', date: todayISO(), startTime: '10:00', category: 'Private Yoga' })

  const handleBook = async () => {
    const stu = students.find((s) => s.id === form.studentId) ?? students[0]
    const inst = instructors.find((i) => i.id === form.instructorId) ?? instructors[0]
    const studio = studios.find((s) => s.branchId === stu.branchId) ?? studios[0]
    const ref = await nextRef('private', 'PVT')
    const now = new Date().toISOString()
    await db.privateSessions.put({
      id: uid(),
      ref,
      branchId: stu.branchId,
      studentId: stu.id,
      studentName: stu.name,
      instructorId: inst.id,
      studioId: studio.id,
      date: form.date,
      startTime: form.startTime,
      endTime: `${String(Number(form.startTime.split(':')[0]) + 1).padStart(2, '0')}:00`,
      category: form.category,
      feePaise: toPaise(700),
      creditRedeemed: false,
      notes: 'Booked locally.',
      status: 'Confirmed',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Demo User',
      updatedBy: 'Demo User',
    })
    toast.success(`Private session ${ref} booked for ${stu.name}`)
    setOpen(false)
  }

  const columns: Column<PrivateSession>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'student', header: 'Student', accessor: (r) => r.studentName },
    { key: 'inst', header: 'Instructor', accessor: (r) => instructors.find((i) => i.id === r.instructorId)?.name ?? '—' },
    { key: 'cat', header: 'Category', accessor: (r) => r.category },
    { key: 'date', header: 'Date & Time', accessor: (r) => r.date, render: (r) => `${formatDate(r.date)} ${formatTime12h(r.startTime)}` },
    { key: 'fee', header: 'Demo Rate', accessor: (r) => r.feePaise, render: (r) => formatINR(r.feePaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Private Yoga Sessions"
        description="Illustrative private packages and one-on-one studio session bookings (no automated therapy prescriptions)."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Book Private Session</Button>}
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {packages.slice(0, 3).map((pk) => (
          <Card key={pk.id} className="p-4">
            <p className="font-semibold text-sm">{pk.name}</p>
            <p className="text-xl font-bold tabular-nums text-[var(--primary)] mt-1">{formatINR(pk.pricePaise)}</p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">{pk.sessionCount} session(s) • {pk.durationMinutes} min • Valid {pk.validityDays}d</p>
          </Card>
        ))}
      </div>
      <DataTable title="Private Sessions" data={sessions} columns={columns} exportFilename="poeage-yoga-private-sessions" />
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Book Private Yoga Session"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleBook}>Confirm Booking</Button></>}
      >
        <div className="space-y-3">
          <div>
            <Label>Student</Label>
            <Select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>
              {students.slice(0, 40).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.ref})</option>)}
            </Select>
          </div>
          <div>
            <Label>Instructor</Label>
            <Select value={form.instructorId} onChange={(e) => setForm({ ...form, instructorId: e.target.value })}>
              {instructors.slice(0, 15).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Date</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            <div><Label>Start Time</Label><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export function MeditationSessionsPage() {
  const occs = useLiveQuery(() => db.classOccurrences.toArray(), []) ?? []
  const data = occs.filter((o) => o.category.includes('Meditation') || o.category.includes('Relaxation'))
  const columns: Column<ClassOccurrence>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Session', accessor: (r) => r.className },
    { key: 'date', header: 'Date', accessor: (r) => r.date, render: (r) => formatDate(r.date) },
    { key: 'time', header: 'Time', accessor: (r) => formatTime12h(r.startTime), mono: true },
    { key: 'cap', header: 'Reserved / Cap', accessor: (r) => `${r.reservedCount}/${r.capacity}` },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Meditation Sessions" description="Quiet group and guided relaxation programs using shared class scheduling. No medical or psychiatric claims." />
      <DataTable title="Meditation Sessions" data={data} columns={columns} exportFilename="poeage-yoga-meditation" />
    </div>
  )
}

export function CorporateYogaPage() {
  const clients = useLiveQuery(() => db.corporateClients.toArray(), []) ?? []
  const programs = useLiveQuery(() => db.corporatePrograms.toArray(), []) ?? []
  const columns: Column<CorporateProgram>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'client', header: 'Organization (Fictional)', accessor: (r) => r.clientName },
    { key: 'prog', header: 'Program', accessor: (r) => r.programName },
    { key: 'loc', header: 'Location', accessor: (r) => r.locationType },
    { key: 'val', header: 'Contract Value', accessor: (r) => r.contractValuePaise, render: (r) => formatINR(r.contractValuePaise) },
    { key: 'sess', header: 'Progress', accessor: (r) => `${r.sessionsCompleted}/${r.totalSessions}` },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Corporate Yoga Programs" description={`${clients.length} fictional corporate clients. Off-site instructor travel buffers are tracked locally.`} />
      <DataTable title="Corporate Programs" data={programs} columns={columns} exportFilename="poeage-yoga-corporate" />
    </div>
  )
}

export function OnlineDemosPage() {
  const occs = useLiveQuery(() => db.classOccurrences.toArray(), []) ?? []
  const data = occs.filter((o) => o.mode !== 'In-Studio')
  const columns: Column<ClassOccurrence>[] = [
    { key: 'ref', header: 'Demo Ref', accessor: (r) => r.demoSessionRef || r.ref, mono: true },
    { key: 'name', header: 'Class', accessor: (r) => r.className },
    { key: 'mode', header: 'Mode', accessor: (r) => r.mode },
    { key: 'date', header: 'Date', accessor: (r) => r.date, render: (r) => formatDate(r.date) },
    { key: 'time', header: 'Time', accessor: (r) => formatTime12h(r.startTime), mono: true },
    { key: 'cap', header: 'Online Cap', accessor: (r) => r.onlineCapacity ?? 15 },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Details',
      sortable: false,
      accessor: () => '',
      render: (r) => (
        <Button size="sm" variant="outline" onClick={() => toast.info(`Local demo session ${r.demoSessionRef || r.ref} — no live video broadcast.`)}>
          <MonitorPlay className="h-3.5 w-3.5" /> View Demo Details
        </Button>
      ),
    },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Online & Hybrid Class Demonstrations" description="Frontend-only scheduling representation. No live video streaming or external meeting links are active." />
      <DataTable title="Online Demo Classes" data={data} columns={columns} exportFilename="poeage-yoga-online-demos" />
    </div>
  )
}

export function WorkshopsPage() {
  const data = useLiveQuery(() => db.workshops.toArray(), []) ?? []
  const columns: Column<Workshop>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Workshop', accessor: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'cat', header: 'Category', accessor: (r) => r.category },
    { key: 'date', header: 'Date', accessor: (r) => r.date, render: (r) => formatDate(r.date) },
    { key: 'time', header: 'Time', accessor: (r) => `${formatTime12h(r.startTime)} – ${formatTime12h(r.endTime)}` },
    { key: 'seats', header: 'Registered / Cap', accessor: (r) => `${r.registeredCount}/${r.capacity}` },
    { key: 'fee', header: 'Fee', accessor: (r) => r.feePaise, render: (r) => formatINR(r.feePaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Workshops & Community Events" description="Manage special yoga workshops, registrations, member discounts, and attendance sheets." />
      <DataTable title="Workshops" data={data} columns={columns} exportFilename="poeage-yoga-workshops" />
    </div>
  )
}

export function RetreatsPage() {
  const data = useLiveQuery(() => db.retreatPrograms.toArray(), []) ?? []
  return (
    <div className="space-y-5">
      <PageHeader title="Wellness Retreat Programs (Demo)" description="Fictional supervised retreat demonstration records. No real accommodation bookings or restrictive diet protocols." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {data.map((r: RetreatProgram) => (
          <Card key={r.id}>
            <CardHeader>
              <div>
                <CardTitle>{r.name}</CardTitle>
                <p className="text-xs font-mono text-[var(--text-muted)] mt-0.5">{r.ref} • {r.location}</p>
              </div>
              <StatusBadge status={r.status} />
            </CardHeader>
            <CardContent className="text-sm space-y-2">
              <p><strong>Dates:</strong> {formatDate(r.startDate)} – {formatDate(r.endDate)}</p>
              <p><strong>Coordinator:</strong> {r.coordinatorName}</p>
              <p><strong>Capacity:</strong> {r.registeredCount} / {r.capacity} registered</p>
              <p><strong>Fee (Demo):</strong> <span className="font-semibold tabular-nums">{formatINR(r.feePaise)}</span> (Advance: {formatINR(r.advancePaise)})</p>
              <p className="text-xs text-[var(--text-secondary)] pt-1">{r.itinerarySummary}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
