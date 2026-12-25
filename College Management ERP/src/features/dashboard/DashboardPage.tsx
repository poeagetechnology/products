import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Users, Briefcase, Building2, GraduationCap, ClipboardCheck,
  UserPlus, Wallet, FileSpreadsheet, TrendingUp, AlertTriangle,
  CheckSquare, Calendar, Plus, ArrowRight,
} from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, AreaChart, Area, Legend,
} from 'recharts'
import { db } from '@/database/db'
import { useAppStore } from '@/store/useAppStore'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatCompactINR, formatDate, formatIndianNumber } from '@/utils/format'

const CHART_COLORS = ['#193B60', '#4F46E5', '#0D9488', '#2563EB', '#D4A853', '#7C3AED', '#DC2626', '#059669']

export function DashboardPage() {
  const activeCampusId = useAppStore((s) => s.activeCampusId)
  const [selectedDept, setSelectedDept] = useState('all')

  const data = useLiveQuery(async () => {
    const [
      departments, programs, students, faculty, admissions,
      feeDemands, feePayments, exams, approvals, placementApps,
      calendarEvents, hostelBeds, financialTx,
    ] = await Promise.all([
      db.departments.toArray(),
      db.programs.toArray(),
      db.students.toArray(),
      db.faculty.toArray(),
      db.admissions.toArray(),
      db.feeDemands.toArray(),
      db.feePayments.toArray(),
      db.examinations.toArray(),
      db.approvalRequests.toArray(),
      db.placementApplications.toArray(),
      db.calendarEvents.toArray(),
      db.hostelBeds.toArray(),
      db.financialTransactions.toArray(),
    ])
    return {
      departments, programs, students, faculty, admissions,
      feeDemands, feePayments, exams, approvals, placementApps,
      calendarEvents, hostelBeds, financialTx,
    }
  }, [])

  const stats = useMemo(() => {
    if (!data) return null
    const campFilter = <T extends { campusId?: string }>(arr: T[]) =>
      activeCampusId === 'all' ? arr : arr.filter((x) => x.campusId === activeCampusId)
    const deptFilter = <T extends { departmentId?: string }>(arr: T[]) =>
      selectedDept === 'all' ? arr : arr.filter((x) => x.departmentId === selectedDept)

    const students = deptFilter(campFilter(data.students))
    const faculty = deptFilter(campFilter(data.faculty))
    const admissions = deptFilter(campFilter(data.admissions))
    const deptSet = new Set(students.map((s) => s.departmentId))
    const studentIdSet = new Set(students.map((s) => s.id))
    const feeDemands = data.feeDemands.filter((f) => studentIdSet.has(f.studentId))
    const feePayments = data.feePayments.filter((p) => studentIdSet.has(p.studentId) && !p.isReversed)

    const activeStudents = students.filter((s) => s.status === 'Active')
    const avgAttendance = activeStudents.length
      ? Number((activeStudents.reduce((s, st) => s + st.attendancePct, 0) / activeStudents.length).toFixed(1))
      : 0
    const facultyPresent = faculty.filter((f) => f.attendanceToday === 'Present').length
    const facultyAttPct = faculty.length ? Number(((facultyPresent / faculty.length) * 100).toFixed(1)) : 0

    const pendingAdmissions = admissions.filter((a) => !['Admission Confirmed', 'Rejected', 'Withdrawn'].includes(a.status)).length
    const totalCollectible = feeDemands.reduce((s, d) => s + Math.max(0, d.grossAmountPaise - d.waiverPaise - d.scholarshipPaise), 0) / 100
    const totalCollected = feePayments.reduce((s, p) => s + p.amountPaise, 0) / 100
    const outstanding = Math.max(0, totalCollectible - totalCollected)

    const upcomingExams = data.exams.filter((e) => e.status === 'Upcoming' || e.status === 'Ongoing').length
    const pendingApprovals = data.approvals.filter((a) => a.status === 'Pending')

    const placedIds = new Set(data.placementApps.filter((a) => a.status === 'Selected').map((a) => a.studentId))
    const eligibleCohort = Math.max(1, students.filter((s) => s.currentSemester >= 7 || s.status === 'Graduated').length)
    const placementRate = Number(((placedIds.size / eligibleCohort) * 100).toFixed(1))

    // Charts
    const enrolmentByDept = data.departments
      .filter((d) => activeCampusId === 'all' || d.campusId === activeCampusId)
      .map((d) => ({
        name: d.shortName,
        students: data.students.filter((s) => s.departmentId === d.id).length,
        avgCgpa: (() => {
          const list = data.students.filter((s) => s.departmentId === d.id)
          return list.length ? Number((list.reduce((a, b) => a + b.cgpa, 0) / list.length).toFixed(2)) : 0
        })(),
      }))

    const feeChart = [
      { name: 'Collected', value: Math.round(totalCollected) },
      { name: 'Outstanding', value: Math.round(outstanding) },
    ]

    const monthlyMap = new Map<string, { month: string; income: number; expense: number }>()
    for (const tx of data.financialTx) {
      const m = tx.date.slice(0, 7)
      const entry = monthlyMap.get(m) || { month: m, income: 0, expense: 0 }
      if (tx.type === 'Income') entry.income += Math.round(tx.amountPaise / 100)
      else entry.expense += Math.round(tx.amountPaise / 100)
      monthlyMap.set(m, entry)
    }
    const incomeVsExpense = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month)).slice(-6)

    const admStatusMap = new Map<string, number>()
    for (const a of admissions) admStatusMap.set(a.status, (admStatusMap.get(a.status) || 0) + 1)
    const admPie = Array.from(admStatusMap.entries()).slice(0, 6).map(([name, value]) => ({ name, value }))

    const occupiedBeds = data.hostelBeds.filter((b) => b.status === 'Occupied').length
    const hostelOccupancyPct = data.hostelBeds.length ? Number(((occupiedBeds / data.hostelBeds.length) * 100).toFixed(1)) : 0

    const shortageStudents = activeStudents.filter((s) => s.attendancePct < 75).sort((a, b) => a.attendancePct - b.attendancePct).slice(0, 6)
    const overdueDemands = feeDemands.filter((d) => d.status === 'Overdue').slice(0, 6)
    const upcomingEvents = data.calendarEvents.filter((e) => e.status === 'Scheduled').slice(0, 5)
    const recentAdmissions = [...admissions].sort((a, b) => b.applicationDate.localeCompare(a.applicationDate)).slice(0, 5)

    return {
      totalStudents: students.length,
      activeFaculty: faculty.length,
      totalDepts: selectedDept === 'all' ? deptSet.size : 1,
      activePrograms: data.programs.length,
      avgAttendance,
      facultyAttPct,
      totalAdmissions: admissions.length,
      pendingAdmissions,
      totalCollectible,
      totalCollected,
      outstanding,
      upcomingExams,
      placementRate,
      placedCount: placedIds.size,
      pendingApprovalsCount: pendingApprovals.length,
      pendingApprovals: pendingApprovals.slice(0, 5),
      hostelOccupancyPct,
      occupiedBeds,
      totalBeds: data.hostelBeds.length,
      enrolmentByDept,
      feeChart,
      incomeVsExpense,
      admPie,
      shortageStudents,
      overdueDemands,
      upcomingEvents,
      recentAdmissions,
      departments: data.departments,
      studentLookup: Object.fromEntries(data.students.map((s) => [s.id, s])),
    }
  }, [data, activeCampusId, selectedDept])

  if (!stats) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Institutional Intelligence Dashboard"
        subtitle="Live operational metrics computed directly from local IndexedDB records • AY 2026–2027"
        badge="LIVE DEMO DATA"
        actions={
          <>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              aria-label="Filter by department"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
            >
              <option value="all">All Departments</option>
              {stats.departments.map((d) => (
                <option key={d.id} value={d.id}>{d.shortName} — {d.code}</option>
              ))}
            </select>
            <Link
              to="/admissions/applications/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#193B60] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1f4875]"
            >
              <Plus className="h-3.5 w-3.5" /> New Admission
            </Link>
            <Link
              to="/finance/collections"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
            >
              <Wallet className="h-3.5 w-3.5" /> Collect Fee
            </Link>
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <KpiCard title="Total Students" value={formatIndianNumber(stats.totalStudents)} subtitle={`${stats.totalDepts} departments`} icon={Users} to="/students" tone="navy" />
        <KpiCard title="Active Faculty" value={stats.activeFaculty} subtitle={`${stats.facultyAttPct}% present today`} icon={Briefcase} to="/faculty" tone="indigo" />
        <KpiCard title="Programs" value={stats.activePrograms} subtitle="UG / PG Degrees" icon={GraduationCap} to="/academics/programs" tone="teal" />
        <KpiCard title="Student Attendance" value={`${stats.avgAttendance}%`} subtitle="Avg across active" icon={ClipboardCheck} to="/attendance/reports" tone="emerald" />
        <KpiCard title="Admissions (AY)" value={stats.totalAdmissions} subtitle={`${stats.pendingAdmissions} pending`} icon={UserPlus} to="/admissions/applications" tone="blue" />
        <KpiCard title="Fees Collected" value={formatCompactINR(stats.totalCollected)} subtitle={`of ${formatCompactINR(stats.totalCollectible)}`} icon={Wallet} to="/finance/collections" tone="gold" />
        <KpiCard title="Pending Approvals" value={stats.pendingApprovalsCount} subtitle={`${stats.upcomingExams} exams upcoming`} icon={CheckSquare} to="/approvals" tone="rose" />
      </div>

      {/* Secondary Executive Metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Outstanding Fees" value={formatCompactINR(stats.outstanding)} subtitle="Net collectible balance" icon={AlertTriangle} to="/finance" tone="amber" />
        <KpiCard title="Placement Rate" value={`${stats.placementRate}%`} subtitle={`${stats.placedCount} unique placed`} icon={TrendingUp} to="/placements" tone="emerald" />
        <KpiCard title="Hostel Occupancy" value={`${stats.hostelOccupancyPct}%`} subtitle={`${stats.occupiedBeds} / ${stats.totalBeds} beds`} icon={Building2} to="/hostel" tone="indigo" />
        <KpiCard title="Upcoming Exams" value={stats.upcomingExams} subtitle="Active & scheduled" icon={FileSpreadsheet} to="/examinations" tone="navy" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="erp-card p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">Student Enrolment by Department</h2>
              <p className="text-[11px] text-[var(--text-secondary)]">Total enrolled learners across academic departments</p>
            </div>
            <Link to="/students" className="text-[11px] font-medium text-indigo-600 hover:underline flex items-center gap-0.5">
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.enrolmentByDept}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="students" fill="#193B60" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="erp-card p-4">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">Fee Collection vs Outstanding</h2>
          <p className="mb-3 text-[11px] text-[var(--text-secondary)]">Live ratio from fee demand ledger</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.feeChart} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={80} paddingAngle={3}>
                  <Cell fill="#0D9488" />
                  <Cell fill="#D97706" />
                </Pie>
                <Tooltip formatter={(v: number) => formatCompactINR(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="erp-card p-4">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">Monthly Income vs Expenses</h2>
          <p className="mb-3 text-[11px] text-[var(--text-secondary)]">Recent 6 months cash flow (INR)</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.incomeVsExpense}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => `${Math.round(v / 100000)}L`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatCompactINR(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="income" stroke="#0D9488" fill="#0D9488" fillOpacity={0.2} name="Income" />
                <Area type="monotone" dataKey="expense" stroke="#DC2626" fill="#DC2626" fillOpacity={0.15} name="Expense" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="erp-card p-4">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">Admission Application Pipeline</h2>
          <p className="mb-3 text-[11px] text-[var(--text-secondary)]">Distribution by workflow stage</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.admPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={78} label={(e) => e.value}>
                  {stats.admPie.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Operational Panels */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Attendance Shortage Alerts */}
        <div className="erp-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">Attendance Shortage (&lt;75%)</h3>
            <Link to="/attendance/reports" className="text-[11px] font-medium text-indigo-600 hover:underline">Report</Link>
          </div>
          <div className="space-y-2">
            {stats.shortageStudents.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)] py-4 text-center">No attendance shortages.</p>
            ) : (
              stats.shortageStudents.map((s) => (
                <Link key={s.id} to={`/students/${s.id}`} className="flex items-center justify-between rounded-lg bg-[var(--elevated)] px-3 py-2 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{s.fullName}</p>
                    <p className="text-[10px] text-[var(--text-secondary)] font-numeric">{s.registerNumber} • Sem {s.currentSemester}</p>
                  </div>
                  <span className="font-numeric text-xs font-bold text-rose-600">{s.attendancePct.toFixed(1)}%</span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Pending Approvals */}
        <div className="erp-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">Pending Approvals</h3>
            <Link to="/approvals" className="text-[11px] font-medium text-indigo-600 hover:underline">Inbox</Link>
          </div>
          <div className="space-y-2">
            {stats.pendingApprovals.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg bg-[var(--elevated)] px-3 py-2">
                <div className="min-w-0 pr-2">
                  <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{a.title}</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">{a.module} • {formatDate(a.requestDate)}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="erp-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">Upcoming Calendar Events</h3>
            <Link to="/calendar" className="text-[11px] font-medium text-indigo-600 hover:underline flex items-center gap-1">
              <Calendar className="h-3 w-3" /> Calendar
            </Link>
          </div>
          <div className="space-y-2">
            {stats.upcomingEvents.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between rounded-lg bg-[var(--elevated)] px-3 py-2">
                <div className="min-w-0 pr-2">
                  <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{ev.title}</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">{ev.category} • {ev.venue}</p>
                </div>
                <span className="shrink-0 font-numeric text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {formatDate(ev.startDate)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Admissions Table */}
      <div className="erp-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">Recent Admission Applications</h3>
          <Link to="/admissions/applications" className="text-xs font-medium text-indigo-600 hover:underline">View All Applications</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--elevated)] text-[11px] uppercase text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-2">App ID</th>
                <th className="px-4 py-2">Applicant</th>
                <th className="px-4 py-2">Quota</th>
                <th className="px-4 py-2">Percentage</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {stats.recentAdmissions.map((a) => (
                <tr key={a.id} className="hover:bg-[var(--elevated)]/60">
                  <td className="px-4 py-2 font-numeric font-medium">{a.applicationNumber}</td>
                  <td className="px-4 py-2 font-semibold">{a.applicantName}</td>
                  <td className="px-4 py-2">{a.quota}</td>
                  <td className="px-4 py-2 font-numeric">{a.percentage}%</td>
                  <td className="px-4 py-2">{formatDate(a.applicationDate)}</td>
                  <td className="px-4 py-2"><StatusBadge status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
