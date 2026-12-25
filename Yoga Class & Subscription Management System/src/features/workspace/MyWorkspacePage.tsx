import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/stores/appStore'
import { ROLE_DEFINITIONS } from '@/config/roles'
import { db } from '@/database/db'
import { formatDate, formatINR, formatTime12h, todayISO } from '@/utils/format'
import { PageHeader, Card, CardHeader, CardTitle, CardContent, StatCard, StatusBadge, Button } from '@/components/ui/primitives'
import { BadgeCheck, CalendarDays, Wallet, ClipboardCheck, Users, RefreshCw } from 'lucide-react'

export default function MyWorkspacePage() {
  const activeRole = useAppStore((s) => s.activeRole)
  const navigate = useNavigate()
  const roleDef = ROLE_DEFINITIONS[activeRole]
  const today = todayISO()

  const students = useLiveQuery(() => db.students.toArray(), []) ?? []
  const subs = useLiveQuery(() => db.subscriptions.toArray(), []) ?? []
  const occs = useLiveQuery(() => db.classOccurrences.where('date').equals(today).toArray(), [today]) ?? []
  const reservations = useLiveQuery(() => db.classReservations.toArray(), []) ?? []
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? []
  const makeups = useLiveQuery(() => db.makeupEntitlements.toArray(), []) ?? []

  if (roleDef.isStudentView) {
    const stu = students[0]
    const mySub = subs.find((s) => s.studentId === stu?.id) ?? subs[0]
    const myRes = reservations.filter((r) => r.studentId === stu?.id).slice(0, 8)
    const myInv = invoices.filter((i) => i.studentId === stu?.id).slice(0, 5)
    const myMakeup = makeups.filter((m) => m.studentId === stu?.id)
    const remaining = mySub ? Math.max(0, mySub.totalCredits - mySub.usedCredits - mySub.reservedCredits) : 0

    return (
      <div className="space-y-5">
        <PageHeader
          title={`Welcome, ${stu?.name ?? 'Demo Student'}`}
          description="Restricted Demo Student workspace — view your fictional subscription, class credits, and reservations."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Current Plan" value={mySub?.planSnapshot.name.split(' ')[0] ?? 'None'} sublabel={mySub?.status} icon={BadgeCheck} />
          <StatCard label="Remaining Credits" value={remaining} sublabel={`Expiry: ${formatDate(mySub?.expiryDate)}`} icon={Wallet} accent="eucalyptus" />
          <StatCard label="My Reservations" value={myRes.length} icon={CalendarDays} accent="info" />
          <StatCard label="Make-Up Credits" value={myMakeup.length} icon={RefreshCw} accent="terracotta" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader><CardTitle>My Reservations &amp; Attendance</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {myRes.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">No upcoming class reservations.</p>
              ) : (
                myRes.map((r) => (
                  <div key={r.id} className="flex items-center justify-between py-2 border-b border-[var(--border-color)] last:border-0 text-sm">
                    <div>
                      <p className="font-medium">{r.ref} • {r.eligibilityType}</p>
                      <p className="text-xs text-[var(--text-muted)]">Reserved {formatDate(r.reservationDate)}</p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>My Payment Summary</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {myInv.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">No payment records available.</p>
              ) : (
                myInv.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between py-2 border-b border-[var(--border-color)] last:border-0 text-sm">
                    <div>
                      <p className="font-medium">{inv.invoiceType}</p>
                      <p className="text-xs text-[var(--text-muted)] font-mono">{inv.ref} • {formatDate(inv.issueDate)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums">{formatINR(inv.grandTotalPaise)}</p>
                      <StatusBadge status={inv.status} />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={`My Workspace — ${roleDef.label}`}
        description={roleDef.description}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/today')}>Today's Classes</Button>
            <Button onClick={() => navigate('/classes/attendance')}>Quick Attendance</Button>
          </>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Classes Today" value={occs.length} icon={CalendarDays} />
        <StatCard label="Active Students" value={students.filter((s) => s.status === 'Active').length} icon={Users} accent="eucalyptus" />
        <StatCard label="Active Subscriptions" value={subs.filter((s) => s.status === 'Active').length} icon={BadgeCheck} accent="info" />
        <StatCard label="Pending Attendance" value={occs.filter((c) => c.status === 'In Progress' || c.status === 'Ready to Start').length} icon={ClipboardCheck} accent="warning" />
      </div>
      <Card>
        <CardHeader><CardTitle>Today's Assigned Schedule</CardTitle></CardHeader>
        <CardContent className="divide-y divide-[var(--border-color)]">
          {occs.slice(0, 8).map((c) => (
            <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <div>
                <p className="font-medium">{c.className} <span className="text-xs font-mono text-[var(--text-muted)] ml-1">{c.ref}</span></p>
                <p className="text-xs text-[var(--text-secondary)]">{formatTime12h(c.startTime)} – {formatTime12h(c.endTime)} • {c.reservedCount}/{c.capacity} reserved</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={c.status} />
                <Button variant="outline" size="sm" onClick={() => navigate('/classes/attendance')}>Mark Attendance</Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
