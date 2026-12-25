import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { addDays, format, parseISO, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, Plus, Calendar as CalIcon } from 'lucide-react'
import { db, nextRef } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { findScheduleConflicts, minutesToTime, timeToMinutes } from '@/domain/calculations'
import { formatDate, formatTime12h, todayISO, uid } from '@/utils/format'
import { PageHeader, Card, CardContent, Button, StatusBadge, Modal, Label, Input, Select } from '@/components/ui/primitives'
import type { ClassOccurrence } from '@/types/models'

export default function ClassCalendarPage() {
  const navigate = useNavigate()
  const activeBranchId = useAppStore((s) => s.activeBranchId)
  const today = todayISO()

  const [view, setView] = useState<'week' | 'day' | 'agenda'>('week')
  const [anchorDate, setAnchorDate] = useState(today)
  const [createOpen, setCreateOpen] = useState(false)

  const occsRaw = useLiveQuery(() => db.classOccurrences.toArray(), []) ?? []
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? []
  const studios = useLiveQuery(() => db.studios.toArray(), []) ?? []
  const classesCat = useLiveQuery(() => db.yogaClasses.toArray(), []) ?? []

  const occs = useMemo(
    () => (activeBranchId === 'all' ? occsRaw : occsRaw.filter((o) => o.branchId === activeBranchId)),
    [occsRaw, activeBranchId],
  )

  const [form, setForm] = useState({
    yogaClassId: 'cls-1',
    date: today,
    startTime: '06:30',
    durationMinutes: '60',
    instructorId: 'ins-1',
    studioId: studios[0]?.id ?? 'std-brn-erode-1',
    mode: 'In-Studio' as ClassOccurrence['mode'],
  })

  const weekStart = startOfWeek(parseISO(anchorDate), { weekStartsOn: 1 })
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i)
    return { iso: format(d, 'yyyy-MM-dd'), label: format(d, 'EEE'), full: format(d, 'dd MMM') }
  })

  const instName = (id: string) => instructors.find((i) => i.id === id)?.name ?? 'Instructor'
  const studioName = (id: string) => studios.find((s) => s.id === id)?.name ?? 'Studio'

  const handleSchedule = async () => {
    const cls = classesCat.find((c) => c.id === form.yogaClassId) ?? classesCat[0]
    const studio = studios.find((s) => s.id === form.studioId) ?? studios[0]
    if (!cls || !studio) return

    const dur = Math.max(30, Number(form.durationMinutes || 60))
    const endTime = minutesToTime(timeToMinutes(form.startTime) + dur)

    const conflicts = findScheduleConflicts(
      { date: form.date, startTime: form.startTime, endTime, instructorId: form.instructorId, studioId: studio.id },
      occsRaw,
      10,
    )
    if (conflicts.instructorConflict) {
      toast.error(`Instructor overlap with ${conflicts.instructorConflict.className} at ${formatTime12h(conflicts.instructorConflict.startTime)}`)
      return
    }
    if (conflicts.studioConflict) {
      toast.error(`Studio overlap with ${conflicts.studioConflict.className} at ${formatTime12h(conflicts.studioConflict.startTime)}`)
      return
    }

    const ref = await nextRef('occurrence', 'CLS')
    const now = new Date().toISOString()
    await db.classOccurrences.put({
      id: uid(),
      ref,
      branchId: studio.branchId,
      yogaClassId: cls.id,
      className: cls.name,
      category: cls.category,
      mode: form.mode,
      date: form.date,
      startTime: form.startTime,
      endTime,
      durationMinutes: dur,
      instructorId: form.instructorId,
      studioId: studio.id,
      capacity: studio.capacity,
      reservedCount: 0,
      checkedInCount: 0,
      waitlistCount: 0,
      notes: 'Scheduled via calendar.',
      status: 'Registration Open',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Demo User',
      updatedBy: 'Demo User',
    })
    toast.success(`Class ${ref} scheduled`)
    setCreateOpen(false)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Weekly Class Timetable & Calendar"
        description="Calendar-first studio schedule with instructor and room conflict detection."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Schedule Class
          </Button>
        }
      />

      <Card className="p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={() => setAnchorDate(format(addDays(parseISO(anchorDate), -7), 'yyyy-MM-dd'))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setAnchorDate(today)}>Today</Button>
          <Button variant="outline" size="sm" onClick={() => setAnchorDate(format(addDays(parseISO(anchorDate), 7), 'yyyy-MM-dd'))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="ml-2 text-sm font-semibold flex items-center gap-1.5">
            <CalIcon className="h-4 w-4 text-[var(--primary)]" />
            {weekDays[0].full} – {weekDays[6].full}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {(['week', 'day', 'agenda'] as const).map((v) => (
            <Button key={v} size="sm" variant={view === v ? 'primary' : 'outline'} onClick={() => setView(v)} className="capitalize">
              {v}
            </Button>
          ))}
        </div>
      </Card>

      {view === 'week' && (
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-7 gap-3 min-w-[980px]">
            {weekDays.map((day) => {
              const items = occs.filter((o) => o.date === day.iso).sort((a, b) => a.startTime.localeCompare(b.startTime))
              const isToday = day.iso === today
              return (
                <div
                  key={day.iso}
                  className={`rounded-[12px] border p-2.5 min-h-[380px] ${isToday ? 'border-[var(--primary)] bg-[var(--primary)]/4' : 'border-[var(--border-color)] bg-[var(--surface)]'}`}
                >
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border-color)]">
                    <span className="text-xs font-semibold text-[var(--text-secondary)]">{day.label}</span>
                    <span className={`text-xs font-bold tabular-nums px-1.5 py-0.5 rounded ${isToday ? 'bg-[var(--primary)] text-white' : ''}`}>{day.full}</span>
                  </div>
                  <div className="space-y-2">
                    {items.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)] text-center py-6">No classes</p>
                    ) : (
                      items.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => navigate(`/classes/attendance?classId=${c.id}`)}
                          className={`w-full text-left rounded-[8px] border p-2 text-xs transition-colors hover:border-[var(--primary)] ${
                            c.status === 'Cancelled' ? 'bg-[var(--error-bg)]/40 border-[var(--error)]/30 opacity-75' : 'bg-[var(--bg)] border-[var(--border-color)]'
                          }`}
                        >
                          <p className="font-mono text-[10px] font-semibold text-[var(--primary)]">{formatTime12h(c.startTime)} – {formatTime12h(c.endTime)}</p>
                          <p className="font-semibold text-[var(--text-primary)] truncate mt-0.5">{c.className}</p>
                          <p className="text-[11px] text-[var(--text-secondary)] truncate">{instName(c.substituteInstructorId || c.instructorId)}</p>
                          <div className="flex items-center justify-between mt-1.5 text-[10px] text-[var(--text-muted)]">
                            <span className="tabular-nums font-medium">{c.reservedCount}/{c.capacity} seats</span>
                            <span>{c.status === 'Cancelled' ? 'Cancelled' : c.mode === 'In-Studio' ? 'Studio' : 'Demo'}</span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {view === 'day' && (
        <Card>
          <CardContent className="divide-y divide-[var(--border-color)]">
            {occs.filter((o) => o.date === anchorDate).sort((a, b) => a.startTime.localeCompare(b.startTime)).map((c) => (
              <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-[var(--primary)]">{formatTime12h(c.startTime)} – {formatTime12h(c.endTime)}</p>
                  <p className="font-semibold text-sm">{c.className}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{instName(c.instructorId)} • {studioName(c.studioId)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs tabular-nums font-medium">{c.reservedCount}/{c.capacity} seats</span>
                  <StatusBadge status={c.status} />
                  <Button size="sm" variant="outline" onClick={() => navigate(`/classes/attendance?classId=${c.id}`)}>Attendance</Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {view === 'agenda' && (
        <Card>
          <CardContent className="divide-y divide-[var(--border-color)]">
            {occs.slice().sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)).slice(0, 40).map((c) => (
              <div key={c.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-[var(--text-muted)] w-24">{formatDate(c.date)}</span>
                  <span className="font-mono text-xs text-[var(--primary)] w-20">{formatTime12h(c.startTime)}</span>
                  <div>
                    <p className="font-medium">{c.className}</p>
                    <p className="text-xs text-[var(--text-secondary)]">{instName(c.instructorId)}</p>
                  </div>
                </div>
                <StatusBadge status={c.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Yoga Class Occurrence"
        subtitle="Automatically checks instructor and studio overlaps with a 10-minute buffer."
        footer={<><Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button><Button onClick={handleSchedule}>Schedule Class</Button></>}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Yoga Class</Label>
            <Select value={form.yogaClassId} onChange={(e) => setForm({ ...form, yogaClassId: e.target.value })}>
              {classesCat.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Mode</Label>
            <Select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as ClassOccurrence['mode'] })}>
              <option value="In-Studio">In-Studio</option>
              <option value="Online Demonstration">Online Demonstration</option>
              <option value="Hybrid Demonstration">Hybrid Demonstration</option>
            </Select>
          </div>
          <div><Label>Date</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div><Label>Start Time</Label><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
          <div>
            <Label>Instructor</Label>
            <Select value={form.instructorId} onChange={(e) => setForm({ ...form, instructorId: e.target.value })}>
              {instructors.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Studio</Label>
            <Select value={form.studioId} onChange={(e) => setForm({ ...form, studioId: e.target.value })}>
              {studios.map((s) => <option key={s.id} value={s.id}>{s.name} (Cap {s.capacity})</option>)}
            </Select>
          </div>
        </div>
      </Modal>
    </div>
  )
}
