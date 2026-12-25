import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { Play, CheckCircle2, XCircle, ClipboardCheck, Users, Clock, MapPin } from 'lucide-react'
import { db, logActivity } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { formatDate, formatTime12h, todayISO } from '@/utils/format'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, Button, StatusBadge, TabBar, EmptyState } from '@/components/ui/primitives'
import type { ClassOccurrence } from '@/types/models'

const GROUPS: ClassOccurrence['status'][] = [
  'Upcoming',
  'Registration Open',
  'Ready to Start',
  'In Progress',
  'Completed',
  'Cancelled',
]

export default function TodaysClassesPage() {
  const navigate = useNavigate()
  const activeBranchId = useAppStore((s) => s.activeBranchId)
  const [selectedTab, setSelectedTab] = useState<string>('all')
  const today = todayISO()

  const classesRaw = useLiveQuery(() => db.classOccurrences.where('date').equals(today).toArray(), [today]) ?? []
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? []
  const studios = useLiveQuery(() => db.studios.toArray(), []) ?? []
  const privateRaw = useLiveQuery(() => db.privateSessions.where('date').equals(today).toArray(), [today]) ?? []

  const classes = useMemo(() => {
    const base = activeBranchId === 'all' ? classesRaw : classesRaw.filter((c) => c.branchId === activeBranchId)
    return base.sort((a, b) => a.startTime.localeCompare(b.startTime))
  }, [classesRaw, activeBranchId])

  const filtered = selectedTab === 'all' ? classes : classes.filter((c) => c.status === selectedTab)
  const instName = (id: string) => instructors.find((i) => i.id === id)?.name ?? 'Instructor'
  const studioName = (id: string) => studios.find((s) => s.id === id)?.name ?? 'Studio'

  const updateStatus = async (occ: ClassOccurrence, status: ClassOccurrence['status']) => {
    await db.classOccurrences.update(occ.id, {
      status,
      updatedAt: new Date().toISOString(),
      cancellationReason: status === 'Cancelled' ? 'Cancelled from Today control centre (demo)' : undefined,
    })
    await logActivity({
      userName: 'Demo User',
      module: 'Classes',
      recordRef: occ.ref,
      action: status,
      summary: `Marked ${occ.className} (${formatTime12h(occ.startTime)}) as ${status}.`,
      branchId: occ.branchId,
    })
    toast.success(`${occ.className} marked as ${status}`)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Today's Classes Control Centre"
        description={`${formatDate(today)} • Manage check-ins, start and complete classes, or assign substitutes.`}
        actions={
          <Button onClick={() => navigate('/classes/attendance')}>
            <ClipboardCheck className="h-4 w-4" />
            Open Attendance Desk
          </Button>
        }
      />

      <TabBar
        active={selectedTab}
        onChange={setSelectedTab}
        tabs={[
          { id: 'all', label: 'All Classes', count: classes.length },
          ...GROUPS.map((g) => ({ id: g, label: g, count: classes.filter((c) => c.status === g).length })),
        ]}
      />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No classes are scheduled for this studio today."
            description="Switch to All Branches or schedule a new class occurrence in the calendar."
            action={<Button variant="outline" onClick={() => navigate('/classes/calendar')}>Open Calendar</Button>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((occ) => {
            const availMats = Math.max(0, occ.capacity - occ.reservedCount)
            return (
              <Card key={occ.id} className="flex flex-col">
                <CardHeader className="pb-3">
                  <div className="min-w-0">
                    <CardTitle className="truncate">{occ.className}</CardTitle>
                    <p className="text-xs font-mono text-[var(--text-muted)] mt-0.5">{occ.ref} • {occ.mode}</p>
                  </div>
                  <StatusBadge status={occ.status} />
                </CardHeader>
                <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                    <p className="flex items-center gap-2"><Clock className="h-3.5 w-3.5 text-[var(--primary)]" /> {formatTime12h(occ.startTime)} – {formatTime12h(occ.endTime)} ({occ.durationMinutes} min)</p>
                    <p className="flex items-center gap-2"><Users className="h-3.5 w-3.5 text-[var(--primary)]" /> Instructor: <span className="font-medium text-[var(--text-primary)]">{instName(occ.substituteInstructorId || occ.instructorId)}</span></p>
                    <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-[var(--primary)]" /> {studioName(occ.studioId)}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center bg-[var(--bg)] rounded-[8px] p-2 border border-[var(--border-color)]">
                    <div>
                      <p className="text-sm font-bold tabular-nums">{occ.reservedCount}/{occ.capacity}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">Reserved</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold tabular-nums text-[var(--success)]">{occ.checkedInCount}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">Checked In</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold tabular-nums text-[var(--primary)]">{availMats}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">Mats Open</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Button variant="outline" size="sm" onClick={() => navigate(`/classes/attendance?classId=${occ.id}`)}>
                      <ClipboardCheck className="h-3.5 w-3.5" /> Attendance
                    </Button>
                    {(occ.status === 'Registration Open' || occ.status === 'Ready to Start' || occ.status === 'Upcoming') && (
                      <Button variant="primary" size="sm" onClick={() => updateStatus(occ, 'In Progress')}>
                        <Play className="h-3.5 w-3.5" /> Start
                      </Button>
                    )}
                    {occ.status === 'In Progress' && (
                      <Button variant="primary" size="sm" onClick={() => updateStatus(occ, 'Completed')}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                      </Button>
                    )}
                    {occ.status !== 'Completed' && occ.status !== 'Cancelled' && (
                      <Button variant="ghost" size="sm" onClick={() => updateStatus(occ, 'Cancelled')}>
                        <XCircle className="h-3.5 w-3.5 text-[var(--error)]" /> Cancel
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Private Sessions Today */}
      <Card>
        <CardHeader>
          <CardTitle>Private Sessions Today ({privateRaw.length})</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => navigate('/private-sessions')}>Manage Private Sessions</Button>
        </CardHeader>
        <CardContent>
          {privateRaw.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No private yoga sessions scheduled today.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {privateRaw.map((p) => (
                <div key={p.id} className="rounded-[8px] border border-[var(--border-color)] p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{p.studentName}</p>
                    <p className="text-xs text-[var(--text-secondary)]">{formatTime12h(p.startTime)} • {instName(p.instructorId)}</p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
