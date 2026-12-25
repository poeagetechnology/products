import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, IdCard, PlusCircle } from 'lucide-react'
import { db } from '@/database/db'
import { formatDate, formatINR, formatTime12h } from '@/utils/format'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, Button, StatusBadge, TabBar, EmptyState } from '@/components/ui/primitives'

export default function StudentProfilePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [tab, setTab] = useState('overview')

  const student = useLiveQuery(() => (id ? db.students.get(id) : undefined), [id])
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? []
  const subs = useLiveQuery(() => (id ? db.subscriptions.where('studentId').equals(id).toArray() : []), [id]) ?? []
  const creditTx = useLiveQuery(() => (id ? db.classCreditTransactions.where('studentId').equals(id).toArray() : []), [id]) ?? []
  const attendance = useLiveQuery(() => (id ? db.classAttendance.where('studentId').equals(id).toArray() : []), [id]) ?? []
  const makeups = useLiveQuery(() => (id ? db.makeupEntitlements.where('studentId').equals(id).toArray() : []), [id]) ?? []
  const privateSessions = useLiveQuery(() => (id ? db.privateSessions.where('studentId').equals(id).toArray() : []), [id]) ?? []
  const invoices = useLiveQuery(() => (id ? db.invoices.where('studentId').equals(id).toArray() : []), [id]) ?? []
  const followUps = useLiveQuery(() => (id ? db.studentFollowUps.where('studentId').equals(id).toArray() : []), [id]) ?? []

  if (!student) {
    return (
      <Card>
        <EmptyState
          title="Student record not found"
          description="Return to the student directory to select a valid fictional profile."
          action={<Button onClick={() => navigate('/students')}>Back to Students</Button>}
        />
      </Card>
    )
  }

  const branch = branches.find((b) => b.id === student.branchId)
  const activeSub = subs.find((s) => s.status === 'Active') ?? subs[0]

  return (
    <div className="space-y-5">
      <PageHeader
        title={student.name}
        description={`${student.ref} • ${branch?.name ?? 'Studio'} • ${student.category}`}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/students')}>
              <ArrowLeft className="h-4 w-4" /> Directory
            </Button>
            <Button variant="outline" onClick={() => navigate('/subscriptions/cards')}>
              <IdCard className="h-4 w-4" /> Subscription Card
            </Button>
            <Button onClick={() => navigate('/subscriptions/enroll')}>
              <PlusCircle className="h-4 w-4" /> New Subscription
            </Button>
          </>
        }
      />

      {/* Summary Banner */}
      <Card className="p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 bg-[var(--secondary)]/60">
        <div>
          <p className="text-[11px] uppercase text-[var(--text-muted)] font-semibold">Status</p>
          <div className="mt-1"><StatusBadge status={student.status} /></div>
        </div>
        <div>
          <p className="text-[11px] uppercase text-[var(--text-muted)] font-semibold">Active Plan</p>
          <p className="text-sm font-semibold mt-1 truncate">{activeSub?.planSnapshot.name ?? 'None'}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase text-[var(--text-muted)] font-semibold">Expiry</p>
          <p className="text-sm font-semibold tabular-nums mt-1">{formatDate(activeSub?.expiryDate)}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase text-[var(--text-muted)] font-semibold">Preferred Time</p>
          <p className="text-sm font-semibold mt-1">{student.preferredTime}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase text-[var(--text-muted)] font-semibold">Attendance</p>
          <p className="text-sm font-semibold tabular-nums mt-1">{attendance.length} records</p>
        </div>
        <div>
          <p className="text-[11px] uppercase text-[var(--text-muted)] font-semibold">Credits Used</p>
          <p className="text-sm font-semibold tabular-nums mt-1">{activeSub ? `${activeSub.usedCredits} / ${activeSub.totalCredits || '∞'}` : '—'}</p>
        </div>
      </Card>

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'subscriptions', label: 'Subscriptions', count: subs.length },
          { id: 'credits', label: 'Credit Wallet', count: creditTx.length },
          { id: 'attendance', label: 'Attendance', count: attendance.length },
          { id: 'makeup', label: 'Make-Up', count: makeups.length },
          { id: 'private', label: 'Private Sessions', count: privateSessions.length },
          { id: 'invoices', label: 'Invoices', count: invoices.length },
          { id: 'followups', label: 'Follow-Ups', count: followUps.length },
        ]}
      />

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card>
            <CardHeader><CardTitle>Contact &amp; Studio Details</CardTitle></CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Student ID</span><span className="font-mono">{student.ref}</span></div>
              <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Masked Phone</span><span className="font-mono">{student.phone}</span></div>
              <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Example Email</span><span>{student.email}</span></div>
              <div className="flex justify-between"><span className="text-[var(--text-secondary)]">City</span><span>{student.city}</span></div>
              <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Preferred Language</span><span>{student.preferredLanguage}</span></div>
              <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Referral Source</span><span>{student.referralSource}</span></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Participation Preferences (Neutral)</CardTitle></CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Experience Category</span><span>{student.experienceLevel}</span></div>
              <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Preferred Class</span><span>{student.preferredClassCategory}</span></div>
              <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Accessibility Notes</span><span>{student.accessibilityNotes || 'None noted'}</span></div>
              <div className="pt-2 border-t border-[var(--border-color)]">
                <p className="text-xs text-[var(--text-muted)] mb-1">Internal Notes</p>
                <p className="text-sm">{student.notes || 'No notes recorded.'}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'subscriptions' && (
        <Card>
          <CardContent className="divide-y divide-[var(--border-color)]">
            {subs.length === 0 ? (
              <EmptyState title="This student has no active subscription." />
            ) : (
              subs.map((s) => (
                <div key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-semibold">{s.planSnapshot.name}</p>
                    <p className="text-xs text-[var(--text-secondary)] font-mono">{s.ref} • {formatDate(s.activationDate)} → {formatDate(s.expiryDate)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="tabular-nums font-medium">{formatINR(s.planSnapshot.pricePaise)}</span>
                    <StatusBadge status={s.status} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'credits' && (
        <Card>
          <CardContent className="divide-y divide-[var(--border-color)]">
            {creditTx.length === 0 ? (
              <EmptyState title="No credit wallet transactions recorded." />
            ) : (
              creditTx.map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{t.type}</p>
                    <p className="text-xs text-[var(--text-muted)] font-mono">{t.ref} • {formatDate(t.issueDate)}</p>
                  </div>
                  <span className={`font-bold tabular-nums ${t.quantity >= 0 ? 'text-[var(--success)]' : 'text-[var(--error)]'}`}>
                    {t.quantity >= 0 ? `+${t.quantity}` : t.quantity}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'attendance' && (
        <Card>
          <CardContent className="divide-y divide-[var(--border-color)]">
            {attendance.length === 0 ? (
              <EmptyState title="No attendance records yet." />
            ) : (
              attendance.map((a) => (
                <div key={a.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{formatDate(a.date)}</p>
                    <p className="text-xs text-[var(--text-muted)] font-mono">{a.ref}</p>
                  </div>
                  <StatusBadge status={a.attendanceStatus} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'makeup' && (
        <Card>
          <CardContent className="divide-y divide-[var(--border-color)]">
            {makeups.length === 0 ? (
              <EmptyState title="All available make-up credits have been redeemed." />
            ) : (
              makeups.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{m.originalClassName}</p>
                    <p className="text-xs text-[var(--text-muted)]">{m.reason} • Expires {formatDate(m.expiryDate)}</p>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'private' && (
        <Card>
          <CardContent className="divide-y divide-[var(--border-color)]">
            {privateSessions.length === 0 ? (
              <EmptyState title="No private yoga sessions recorded." />
            ) : (
              privateSessions.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{p.category} • {formatDate(p.date)} {formatTime12h(p.startTime)}</p>
                    <p className="text-xs text-[var(--text-muted)] font-mono">{p.ref}</p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'invoices' && (
        <Card>
          <CardContent className="divide-y divide-[var(--border-color)]">
            {invoices.length === 0 ? (
              <EmptyState title="No invoices issued for this student." />
            ) : (
              invoices.map((inv) => (
                <div key={inv.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{inv.invoiceType}</p>
                    <p className="text-xs text-[var(--text-muted)] font-mono">{inv.ref} • {formatDate(inv.issueDate)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold tabular-nums">{formatINR(inv.grandTotalPaise)}</span>
                    <StatusBadge status={inv.status} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'followups' && (
        <Card>
          <CardContent className="divide-y divide-[var(--border-color)]">
            {followUps.length === 0 ? (
              <EmptyState title="No follow-ups scheduled." />
            ) : (
              followUps.map((f) => (
                <div key={f.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{f.category}</p>
                    <p className="text-xs text-[var(--text-muted)]">{formatDate(f.scheduledDate)} • {f.outcome}</p>
                  </div>
                  <StatusBadge status={f.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
