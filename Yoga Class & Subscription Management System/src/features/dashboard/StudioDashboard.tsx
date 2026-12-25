import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Users,
  Clock,
  BadgeCheck,
  RefreshCw,
  BookmarkCheck,
  ClipboardCheck,
  Armchair,
  User,
  IndianRupee,
  AlertCircle,
  ArrowRight,
  CalendarDays,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { format, parseISO, addDays } from 'date-fns'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { formatINR, formatDate, formatTime12h, todayISO } from '@/utils/format'
import { daysUntilExpiry, invoiceOutstandingPaise, occupancyRate } from '@/domain/calculations'
import { Card, CardContent, CardHeader, CardTitle, Button, StatCard, StatusBadge, Select } from '@/components/ui/primitives'

const CHART_COLORS = ['#557764', '#77988A', '#BD8067', '#D7C4A5', '#326A91', '#304B40']

export default function StudioDashboard() {
  const navigate = useNavigate()
  const activeBranchId = useAppStore((s) => s.activeBranchId)
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'quarter'>('month')
  const [instructorFilter, setInstructorFilter] = useState('all')

  const today = todayISO()
  const inBranch = <T extends { branchId: string }>(arr: T[]) =>
    activeBranchId === 'all' ? arr : arr.filter((r) => r.branchId === activeBranchId)

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? []
  const studios = useLiveQuery(() => db.studios.toArray(), []) ?? []
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? []
  const studentsRaw = useLiveQuery(() => db.students.toArray(), []) ?? []
  const subsRaw = useLiveQuery(() => db.subscriptions.toArray(), []) ?? []
  const occsRaw = useLiveQuery(() => db.classOccurrences.toArray(), []) ?? []
  const privateRaw = useLiveQuery(() => db.privateSessions.toArray(), []) ?? []
  const invoicesRaw = useLiveQuery(() => db.invoices.toArray(), []) ?? []
  const attendanceRaw = useLiveQuery(() => db.classAttendance.toArray(), []) ?? []

  const students = useMemo(() => inBranch(studentsRaw), [studentsRaw, activeBranchId])
  const subs = useMemo(() => inBranch(subsRaw), [subsRaw, activeBranchId])
  const occs = useMemo(() => {
    const base = inBranch(occsRaw)
    return instructorFilter === 'all' ? base : base.filter((o) => o.instructorId === instructorFilter)
  }, [occsRaw, activeBranchId, instructorFilter])
  const privateSessions = useMemo(() => inBranch(privateRaw), [privateRaw, activeBranchId])
  const invoices = useMemo(() => inBranch(invoicesRaw), [invoicesRaw, activeBranchId])
  const attendance = useMemo(() => inBranch(attendanceRaw), [attendanceRaw, activeBranchId])

  const todayClasses = useMemo(
    () => occs.filter((o) => o.date === today).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [occs, today],
  )

  const kpis = useMemo(() => {
    const activeStudents = students.filter((s) => s.status === 'Active').length
    const activeSubs = subs.filter((s) => s.status === 'Active').length
    const upcomingRenewals = subs.filter((s) => s.status === 'Active' && daysUntilExpiry(s.expiryDate, today) <= 30).length
    const todayReservations = todayClasses.reduce((sum, c) => sum + c.reservedCount, 0)
    const attendedToday = todayClasses.reduce((sum, c) => sum + c.checkedInCount, 0)
    const availableSeats = todayClasses
      .filter((c) => c.status !== 'Cancelled' && c.status !== 'Completed')
      .reduce((sum, c) => sum + Math.max(0, c.capacity - c.reservedCount), 0)
    const privateScheduled = privateSessions.filter((p) => p.status === 'Confirmed' || p.status === 'Requested').length
    const monthlyInvoiced = invoices
      .filter((inv) => inv.status !== 'Void' && inv.status !== 'Draft')
      .reduce((sum, inv) => sum + inv.grandTotalPaise, 0)
    const outstandingBalance = invoices.reduce((sum, inv) => sum + invoiceOutstandingPaise(inv), 0)

    return {
      activeStudents,
      todaysClasses: todayClasses.length,
      activeSubs,
      upcomingRenewals,
      todayReservations,
      attendedToday,
      availableSeats,
      privateScheduled,
      monthlyInvoiced,
      outstandingBalance,
    }
  }, [students, subs, todayClasses, privateSessions, invoices, today])

  const renewalSummary = useMemo(() => {
    const expiringToday = subs.filter((s) => s.status === 'Active' && s.expiryDate === today).length
    const expiring7 = subs.filter((s) => s.status === 'Active' && daysUntilExpiry(s.expiryDate, today) > 0 && daysUntilExpiry(s.expiryDate, today) <= 7).length
    const expiring30 = subs.filter((s) => s.status === 'Active' && daysUntilExpiry(s.expiryDate, today) > 7 && daysUntilExpiry(s.expiryDate, today) <= 30).length
    const recentlyExpired = subs.filter((s) => s.status === 'Expired').length
    const pendingPay = subs.filter((s) => s.paymentStatus === 'Pending' || s.paymentStatus === 'Partially Paid').length
    const frozen = subs.filter((s) => s.status === 'Frozen').length
    return { expiringToday, expiring7, expiring30, recentlyExpired, pendingPay, frozen }
  }, [subs, today])

  // Charts
  const planRevenueData = useMemo(() => {
    const map = new Map<string, number>()
    for (const sub of subs) {
      const name = sub.planSnapshot.name.replace(' Membership', '').replace(' Subscription', '')
      map.set(name, (map.get(name) ?? 0) + sub.planSnapshot.pricePaise / 100)
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)
  }, [subs])

  const attendanceTrendData = useMemo(() => {
    const map = new Map<string, { date: string; present: number; absent: number }>()
    for (let i = -6; i <= 0; i++) {
      const d = format(addDays(parseISO(today), i), 'yyyy-MM-dd')
      map.set(d, { date: format(parseISO(d), 'dd MMM'), present: 0, absent: 0 })
    }
    for (const a of attendance) {
      const slot = map.get(a.date)
      if (!slot) continue
      if (a.attendanceStatus === 'Present' || a.attendanceStatus === 'Late') slot.present++
      else slot.absent++
    }
    return Array.from(map.values())
  }, [attendance, today])

  const branchComparisonData = useMemo(() => {
    return branches.map((b) => ({
      name: b.city,
      students: studentsRaw.filter((s) => s.branchId === b.id && s.status === 'Active').length,
      subscriptions: subsRaw.filter((s) => s.branchId === b.id && s.status === 'Active').length,
    }))
  }, [branches, studentsRaw, subsRaw])

  const occupancyByTimeData = useMemo(() => {
    const buckets: Record<string, { label: string; reserved: number; capacity: number }> = {
      sunrise: { label: '5:30–7 AM', reserved: 0, capacity: 0 },
      morning: { label: '7–11 AM', reserved: 0, capacity: 0 },
      evening: { label: '5–7 PM', reserved: 0, capacity: 0 },
      weekend: { label: 'Other', reserved: 0, capacity: 0 },
    }
    for (const c of occs) {
      if (c.status === 'Cancelled') continue
      const h = Number(c.startTime.split(':')[0])
      const key = h < 7 ? 'sunrise' : h < 11 ? 'morning' : h >= 17 && h <= 19 ? 'evening' : 'weekend'
      buckets[key].reserved += c.reservedCount
      buckets[key].capacity += c.capacity
    }
    return Object.values(buckets).map((b) => ({
      slot: b.label,
      occupancy: occupancyRate(b.reserved, b.capacity),
    }))
  }, [occs])

  // 7-day timetable preview
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(parseISO(today), i)
      const iso = format(d, 'yyyy-MM-dd')
      return {
        iso,
        label: format(d, 'EEE'),
        dayNum: format(d, 'dd'),
        classes: occs.filter((o) => o.date === iso && o.status !== 'Cancelled').slice(0, 4),
      }
    })
  }, [occs, today])

  const instName = (id: string) => instructors.find((i) => i.id === id)?.name ?? 'Instructor'
  const studioName = (id: string) => studios.find((s) => s.id === id)?.name ?? 'Studio'

  const capacityStats = useMemo(() => {
    const totalCap = todayClasses.filter((c) => c.status !== 'Cancelled').reduce((s, c) => s + c.capacity, 0)
    const totalRes = todayClasses.filter((c) => c.status !== 'Cancelled').reduce((s, c) => s + c.reservedCount, 0)
    const wait = todayClasses.reduce((s, c) => s + c.waitlistCount, 0)
    return { totalCap, totalRes, wait, pct: occupancyRate(totalRes, totalCap) }
  }, [todayClasses])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            Your Studio at a Glance
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Manage classes, support your students and keep your yoga centre running smoothly.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={period} onChange={(e) => setPeriod(e.target.value as typeof period)} className="w-auto min-w-[130px]" aria-label="Dashboard period">
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
          </Select>
          <Select value={instructorFilter} onChange={(e) => setInstructorFilter(e.target.value)} className="w-auto min-w-[160px]" aria-label="Filter by instructor">
            <option value="all">All Instructors</option>
            {instructors.slice(0, 12).map((i) => (
              <option key={i.id} value={i.id}>{i.name}</option>
            ))}
          </Select>
          <Button variant="primary" onClick={() => navigate('/subscriptions/enroll')}>
            New Enrollment
          </Button>
          <Button variant="outline" onClick={() => navigate('/classes/attendance')}>
            Record Attendance
          </Button>
        </div>
      </div>

      {/* 10 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard label="Active Students" value={kpis.activeStudents} icon={Users} accent="sage" onClick={() => navigate('/students')} />
        <StatCard label="Today's Classes" value={kpis.todaysClasses} icon={Clock} accent="eucalyptus" onClick={() => navigate('/today')} />
        <StatCard label="Active Subscriptions" value={kpis.activeSubs} icon={BadgeCheck} accent="sage" onClick={() => navigate('/subscriptions')} />
        <StatCard label="Upcoming Renewals" value={kpis.upcomingRenewals} sublabel="Next 30 days" icon={RefreshCw} accent="warning" onClick={() => navigate('/subscriptions/renewals')} />
        <StatCard label="Today's Reservations" value={kpis.todayReservations} icon={BookmarkCheck} accent="info" onClick={() => navigate('/classes/reservations')} />
        <StatCard label="Attended Today" value={kpis.attendedToday} icon={ClipboardCheck} accent="sage" onClick={() => navigate('/classes/attendance')} />
        <StatCard label="Available Class Seats" value={kpis.availableSeats} icon={Armchair} accent="eucalyptus" onClick={() => navigate('/today')} />
        <StatCard label="Private Sessions" value={kpis.privateScheduled} sublabel="Confirmed / Requested" icon={User} accent="terracotta" onClick={() => navigate('/private-sessions')} />
        <StatCard label="Invoiced Sales" value={formatINR(kpis.monthlyInvoiced)} sublabel="Illustrative demo total" icon={IndianRupee} accent="sandstone" onClick={() => navigate('/finance/invoices')} />
        <StatCard label="Outstanding Balances" value={formatINR(kpis.outstandingBalance)} icon={AlertCircle} accent="terracotta" onClick={() => navigate('/finance/invoices')} />
      </div>

      {/* Today's Timeline + Renewal & Capacity Side Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Today's Class Timeline</CardTitle>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{formatDate(today)} • {todayClasses.length} classes scheduled</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/today')}>
              Open Control Centre
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {todayClasses.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)] p-6 text-center">No classes are scheduled for this studio today.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[var(--surface-alt)]/60 border-b border-[var(--border-color)] text-[11px] uppercase tracking-wide text-[var(--text-secondary)]">
                      <th className="px-4 py-2.5">Time</th>
                      <th className="px-4 py-2.5">Class &amp; Batch</th>
                      <th className="px-4 py-2.5">Instructor</th>
                      <th className="px-4 py-2.5">Studio</th>
                      <th className="px-4 py-2.5">Seats</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)] text-[13px]">
                    {todayClasses.slice(0, 8).map((c) => {
                      const avail = Math.max(0, c.capacity - c.reservedCount)
                      return (
                        <tr key={c.id} className="hover:bg-[var(--surface-alt)]/40 cursor-pointer" onClick={() => navigate('/classes/attendance')}>
                          <td className="px-4 py-2.5 font-mono text-xs whitespace-nowrap">{formatTime12h(c.startTime)}</td>
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-[var(--text-primary)]">{c.className}</p>
                            <p className="text-xs text-[var(--text-muted)] truncate max-w-[200px]">{c.batchName || c.category}</p>
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">{instName(c.substituteInstructorId || c.instructorId)}</td>
                          <td className="px-4 py-2.5 text-xs text-[var(--text-secondary)] whitespace-nowrap">{studioName(c.studioId)}</td>
                          <td className="px-4 py-2.5 tabular-nums whitespace-nowrap">
                            <span className="font-semibold">{c.reservedCount}/{c.capacity}</span>
                            <span className="text-xs text-[var(--text-muted)] ml-1">({avail} open)</span>
                          </td>
                          <td className="px-4 py-2.5"><StatusBadge status={c.status} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-5">
          {/* Subscription Renewal Panel */}
          <Card>
            <CardHeader>
              <CardTitle>Subscription Renewals</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/subscriptions/renewals')}>Manage</Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {[
                { label: 'Expiring Today', value: renewalSummary.expiringToday, tone: 'text-[var(--error)]' },
                { label: 'Expiring Within 7 Days', value: renewalSummary.expiring7, tone: 'text-[var(--warning)]' },
                { label: 'Expiring Within 30 Days', value: renewalSummary.expiring30, tone: 'text-[var(--info)]' },
                { label: 'Frozen Subscriptions', value: renewalSummary.frozen, tone: 'text-[var(--primary)]' },
                { label: 'Pending Renewal Payment', value: renewalSummary.pendingPay, tone: 'text-[var(--terracotta)]' },
                { label: 'Recently Expired', value: renewalSummary.recentlyExpired, tone: 'text-[var(--text-secondary)]' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between text-sm py-1 border-b border-[var(--border-color)] last:border-0">
                  <span className="text-[var(--text-secondary)]">{row.label}</span>
                  <span className={`font-bold tabular-nums ${row.tone}`}>{row.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Class Capacity Overview */}
          <Card>
            <CardHeader>
              <CardTitle>Today's Capacity Overview</CardTitle>
              <span className="text-xs font-semibold tabular-nums text-[var(--primary)]">{capacityStats.pct}% Filled</span>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="h-2.5 w-full rounded-full bg-[var(--surface-alt)] overflow-hidden">
                <div className="h-full rounded-full bg-[var(--primary)] transition-all" style={{ width: `${capacityStats.pct}%` }} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="rounded-[8px] bg-[var(--bg)] p-2">
                  <p className="text-lg font-bold tabular-nums">{capacityStats.totalRes}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Reserved</p>
                </div>
                <div className="rounded-[8px] bg-[var(--bg)] p-2">
                  <p className="text-lg font-bold tabular-nums">{Math.max(0, capacityStats.totalCap - capacityStats.totalRes)}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Available</p>
                </div>
                <div className="rounded-[8px] bg-[var(--bg)] p-2">
                  <p className="text-lg font-bold tabular-nums text-[var(--warning)]">{capacityStats.wait}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Waitlist</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Weekly Timetable Preview */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[var(--primary)]" />
            <CardTitle>7-Day Timetable Preview</CardTitle>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/classes/calendar')}>Full Class Calendar</Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {weekDays.map((day) => (
              <div
                key={day.iso}
                className={`rounded-[10px] border p-2.5 min-h-[160px] ${day.iso === today ? 'border-[var(--primary)] bg-[var(--primary)]/5' : 'border-[var(--border-color)] bg-[var(--bg)]/50'}`}
              >
                <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[var(--border-color)]">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">{day.label}</span>
                  <span className={`text-xs font-bold tabular-nums px-1.5 py-0.5 rounded ${day.iso === today ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-primary)]'}`}>
                    {day.dayNum}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {day.classes.length === 0 ? (
                    <p className="text-[11px] text-[var(--text-muted)] italic">No classes</p>
                  ) : (
                    day.classes.map((c) => (
                      <div key={c.id} className="rounded-[6px] bg-[var(--surface)] border border-[var(--border-color)] p-1.5 text-[11px]">
                        <p className="font-mono text-[10px] text-[var(--primary)]">{formatTime12h(c.startTime)}</p>
                        <p className="font-medium text-[var(--text-primary)] truncate">{c.className}</p>
                        <p className="text-[10px] text-[var(--text-muted)] truncate">{c.reservedCount}/{c.capacity} seats</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader><CardTitle>Student Attendance Trend (Last 7 Days)</CardTitle></CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={attendanceTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
                <Area type="monotone" dataKey="present" name="Present / Late" stroke="#557764" fill="#557764" fillOpacity={0.22} />
                <Area type="monotone" dataKey="absent" name="Absent / No-Show" stroke="#BD8067" fill="#BD8067" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Subscription Value by Plan (₹)</CardTitle></CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={planRevenueData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={86} innerRadius={46} paddingAngle={2}>
                  {planRevenueData.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Class Occupancy by Time Slot (%)</CardTitle></CardHeader>
          <CardContent className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={occupancyByTimeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="slot" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
                <Bar dataKey="occupancy" name="Occupancy %" fill="#77988A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Branch Comparison (Active Students vs Subscriptions)</CardTitle></CardHeader>
          <CardContent className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchComparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
                <Bar dataKey="students" name="Active Students" fill="#557764" radius={[6, 6, 0, 0]} />
                <Bar dataKey="subscriptions" name="Active Subscriptions" fill="#D7C4A5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
