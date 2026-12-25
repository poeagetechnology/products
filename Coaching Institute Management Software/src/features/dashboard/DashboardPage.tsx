import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Users,
  UserPlus,
  TrendingUp,
  Layers,
  CalendarClock,
  ClipboardCheck,
  IndianRupee,
  AlertCircle,
  Award,
  RefreshCw,
  PhoneCall,
  GraduationCap,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { KpiCard } from '@/components/common/KpiCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { formatCompactINR, formatDate, formatINR, formatPercent } from '@/utils/format';
import { calculateAttendancePercentage, calculateLeadConversionRate } from '@/services/business.service';

const CHART_COLORS = ['#6D28D9', '#4338CA', '#10B981', '#F97360', '#D97706', '#2563EB', '#9333EA', '#0D9488'];

export function DashboardPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const inBranch = (bId: string) => branchId === 'all' || bId === branchId;

  const data = useLiveQuery(async () => {
    const [
      branches,
      students,
      enquiries,
      batches,
      enrolments,
      sessions,
      attendance,
      feeDemands,
      payments,
      expenses,
      tests,
      attempts,
      followUps,
      renewals,
      staff,
      courses,
      demos,
    ] = await Promise.all([
      db.branches.toArray(),
      db.students.toArray(),
      db.enquiries.toArray(),
      db.batches.toArray(),
      db.enrolments.toArray(),
      db.classSessions.toArray(),
      db.attendance.toArray(),
      db.feeDemands.toArray(),
      db.payments.toArray(),
      db.expenses.toArray(),
      db.tests.toArray(),
      db.testAttempts.toArray(),
      db.followUps.toArray(),
      db.renewals.toArray(),
      db.staff.toArray(),
      db.courses.toArray(),
      db.demoClasses.toArray(),
    ]);
    return {
      branches,
      students: students.filter((x) => inBranch(x.branchId)),
      enquiries: enquiries.filter((x) => inBranch(x.branchId)),
      batches: batches.filter((x) => inBranch(x.branchId)),
      enrolments: enrolments.filter((x) => inBranch(x.branchId)),
      sessions: sessions.filter((x) => inBranch(x.branchId)),
      attendance,
      feeDemands: feeDemands.filter((x) => inBranch(x.branchId)),
      payments: payments.filter((x) => !x.reversed && inBranch(x.branchId)),
      expenses: expenses.filter((x) => x.status !== 'Reversed' && inBranch(x.branchId)),
      tests,
      attempts,
      followUps: followUps.filter((x) => inBranch(x.branchId)),
      renewals: renewals.filter((x) => inBranch(x.branchId)),
      staff: staff.filter((x) => inBranch(x.branchId)),
      courses,
      demos: demos.filter((x) => inBranch(x.branchId)),
    };
  }, [branchId]);

  const metrics = useMemo(() => {
    if (!data) return null;
    const refDate = BRAND.demoReferenceDate;
    const monthPrefix = refDate.slice(0, 7);

    const activeStudents = data.students.filter((s) => s.status === 'Active').length;
    const newAdmissions = data.students.filter((s) => s.admissionDate.startsWith(monthPrefix)).length;
    const openEnquiries = data.enquiries.filter((e) => e.status === 'Open').length;
    const confirmedLeads = data.enquiries.filter((e) => e.stage === 'Admission Confirmed').length;
    const convRate = calculateLeadConversionRate(confirmedLeads, data.enquiries.length);
    const activeBatches = data.batches.filter((b) => b.status === 'Active' || b.status === 'Open for Admission').length;
    const todayClasses = data.sessions.filter((s) => s.date === refDate).length;

    const studentIds = new Set(data.students.map((s) => s.id));
    const scopedAtt = data.attendance.filter((a) => studentIds.has(a.studentId));
    const avgAttendance = calculateAttendancePercentage(scopedAtt);

    const totalFaculty = data.staff.filter((s) => s.kind === 'Faculty').length;
    const activeFaculty = data.staff.filter((s) => s.kind === 'Faculty' && s.status === 'Active').length;

    const totalNetDemand = data.feeDemands.reduce((s, d) => s + d.netAmountPaise, 0);
    const totalCollected = data.payments.reduce((s, p) => s + p.amountPaise, 0);
    const monthlyCollected = data.payments.filter((p) => p.paymentDate.startsWith(monthPrefix)).reduce((s, p) => s + p.amountPaise, 0);
    const outstanding = data.feeDemands.reduce((s, d) => s + Math.max(0, d.netAmountPaise - (d.paidAmountPaise - d.refundedAmountPaise)), 0);
    const overdueCount = data.feeDemands.filter((d) => d.status === 'Overdue').length;

    const upcomingTests = data.tests.filter((t) => t.status === 'Scheduled' || t.status === 'Active').length;
    const evaluatedAttempts = data.attempts.filter((a) => typeof a.scorePercent === 'number' && studentIds.has(a.studentId));
    const avgScore =
      evaluatedAttempts.length > 0
        ? Number((evaluatedAttempts.reduce((s, a) => s + (a.scorePercent ?? 0), 0) / evaluatedAttempts.length).toFixed(1))
        : null;

    const renewalsDue = data.renewals.filter((r) => ['Upcoming', 'Contact Pending', 'Interested'].includes(r.status)).length;
    const pendingFollowUps = data.followUps.filter((f) => ['Scheduled', 'Pending', 'Overdue'].includes(f.status)).length;

    // Lead source chart
    const srcMap = new Map<string, number>();
    data.enquiries.forEach((e) => srcMap.set(e.leadSource, (srcMap.get(e.leadSource) ?? 0) + 1));
    const leadSourceChart = Array.from(srcMap.entries())
      .map(([name, value]) => ({ name: name.replace(' campaign', '').replace(' enquiry', ''), value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    // Course enrolment chart
    const courseCount = new Map<string, number>();
    data.enrolments.forEach((e) => courseCount.set(e.courseId, (courseCount.get(e.courseId) ?? 0) + 1));
    const courseChart = data.courses
      .map((c) => ({ name: c.code, students: courseCount.get(c.id) ?? 0 }))
      .filter((c) => c.students > 0)
      .sort((a, b) => b.students - a.students)
      .slice(0, 8);

    // Monthly Finance Trend (last 5 months)
    const months = ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];
    const financeTrend = months.map((m) => {
      const col = data.payments.filter((p) => p.paymentDate.startsWith(m)).reduce((s, p) => s + p.amountPaise, 0) / 100000;
      const exp = data.expenses.filter((e) => e.date.startsWith(m)).reduce((s, e) => s + e.amountPaise, 0) / 100000;
      return { month: m.slice(5) + '/26', collectionLakhs: Number(col.toFixed(2)), expenseLakhs: Number(exp.toFixed(2)) };
    });

    // Monthly Enquiry vs Admission Trend
    const admissionTrend = months.map((m) => ({
      month: m.slice(5) + '/26',
      enquiries: data.enquiries.filter((e) => e.enquiryDate.startsWith(m)).length,
      admissions: data.students.filter((s) => s.admissionDate.startsWith(m)).length,
    }));

    // Batch Occupancy top 6
    const batchOcc = data.batches
      .filter((b) => b.status === 'Active' || b.status === 'Open for Admission')
      .slice(0, 7)
      .map((b) => {
        const count = data.enrolments.filter((e) => e.batchId === b.id && e.status === 'Active').length;
        return { name: b.code, enrolled: count, capacity: b.maxCapacity };
      });

    // Branch performance
    const branchPerf = data.branches.map((b) => ({
      name: b.city,
      students: data.students.filter((s) => s.branchId === b.id).length,
      collectedLakhs: Number(
        (data.payments.filter((p) => p.branchId === b.id).reduce((s, p) => s + p.amountPaise, 0) / 100000).toFixed(2)
      ),
    }));

    return {
      activeStudents,
      newAdmissions,
      openEnquiries,
      convRate,
      confirmedLeads,
      activeBatches,
      todayClasses,
      avgAttendance,
      totalFaculty,
      activeFaculty,
      totalNetDemand,
      totalCollected,
      monthlyCollected,
      outstanding,
      overdueCount,
      upcomingTests,
      avgScore,
      renewalsDue,
      pendingFollowUps,
      leadSourceChart,
      courseChart,
      financeTrend,
      admissionTrend,
      batchOcc,
      branchPerf,
    };
  }, [data]);

  if (!data || !metrics) {
    return <div className="py-16 text-center text-sm text-[var(--text-secondary)]">Loading dashboard metrics from IndexedDB…</div>;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Executive Operations Dashboard"
        description={`Real-time metrics derived from local IndexedDB • Reference Date: ${formatDate(BRAND.demoReferenceDate)}`}
        badge={
          <span className="rounded-full bg-[var(--primary)]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
            {branchId === 'all' ? 'All 3 Branches' : data.branches.find((b) => b.id === branchId)?.name}
          </span>
        }
        actions={
          <>
            <Link to="/crm/enquiries"><Button variant="outline" size="sm"><Plus className="h-3.5 w-3.5" />Enquiry</Button></Link>
            <Link to="/students/new"><Button size="sm"><UserPlus className="h-3.5 w-3.5" />Admission</Button></Link>
            <Link to="/finance/collections"><Button variant="success" size="sm"><IndianRupee className="h-3.5 w-3.5" />Collect Fee</Button></Link>
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard label="Active Students" value={metrics.activeStudents} sublabel={`${metrics.newAdmissions} joined this month`} icon={Users} tone="primary" to="/students" />
        <KpiCard label="Open Enquiries" value={metrics.openEnquiries} sublabel={`${metrics.pendingFollowUps} follow-ups due`} icon={PhoneCall} tone="indigo" to="/crm/enquiries" />
        <KpiCard label="Conversion Rate" value={formatPercent(metrics.convRate)} sublabel={`${metrics.confirmedLeads} of ${data.enquiries.length} leads`} icon={TrendingUp} tone="mint" to="/crm/pipeline" />
        <KpiCard label="Active Batches" value={metrics.activeBatches} sublabel={`${metrics.todayClasses} classes scheduled`} icon={Layers} tone="info" to="/batches" />
        <KpiCard label="Student Attendance" value={formatPercent(metrics.avgAttendance)} sublabel="Eligible session avg" icon={ClipboardCheck} tone="mint" to="/attendance" />
        <KpiCard label="Faculty Available" value={`${metrics.activeFaculty}/${metrics.totalFaculty}`} sublabel="Active teaching staff" icon={GraduationCap} tone="indigo" to="/faculty" />
      </div>

      {/* Finance & Academic KPI Row */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard label="Total Collected" value={formatCompactINR(metrics.totalCollected)} sublabel={`${formatCompactINR(metrics.monthlyCollected)} this month`} icon={IndianRupee} tone="mint" to="/finance" />
        <KpiCard label="Outstanding Fees" value={formatCompactINR(metrics.outstanding)} sublabel={`${metrics.overdueCount} overdue demands`} icon={AlertCircle} tone="danger" to="/finance/collections" />
        <KpiCard label="Avg Test Score" value={formatPercent(metrics.avgScore)} sublabel={`${metrics.upcomingTests} active/sched. tests`} icon={Award} tone="primary" to="/exams/results" />
        <KpiCard label="Renewals Due" value={metrics.renewalsDue} sublabel="Upcoming opportunities" icon={RefreshCw} tone="warning" to="/students/renewals" />
        <KpiCard label="Upcoming Demos" value={data.demos.filter((d) => d.status === 'Scheduled').length} sublabel="Demo class pipeline" icon={CalendarClock} tone="coral" to="/crm/demo-classes" />
        <KpiCard label="Pending Follow-ups" value={metrics.pendingFollowUps} sublabel="Counsellor action queue" icon={PhoneCall} tone="warning" to="/crm/follow-ups" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">Monthly Enquiries vs Admissions</h2>
            <span className="text-[11px] text-[var(--text-secondary)]">Last 5 months</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics.admissionTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="enquiries" name="Enquiries" stroke="#6D28D9" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="admissions" name="Admissions" stroke="#10B981" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">Fee Collection vs Expenses (₹ Lakhs)</h2>
            <span className="text-[11px] text-[var(--text-secondary)]">Posted records</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.financeTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="collectionLakhs" name="Collected (₹L)" fill="#6D28D9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenseLakhs" name="Expenses (₹L)" fill="#F97360" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card-surface p-4">
          <h2 className="mb-3 font-display text-sm font-bold text-[var(--text-primary)]">Lead Source Distribution</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={metrics.leadSourceChart} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={80} paddingAngle={2}>
                  {metrics.leadSourceChart.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-4">
          <h2 className="mb-3 font-display text-sm font-bold text-[var(--text-primary)]">Course-wise Enrolments</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.courseChart} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis type="number" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                <YAxis type="category" dataKey="name" width={68} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="students" name="Students" fill="#4338CA" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-4">
          <h2 className="mb-3 font-display text-sm font-bold text-[var(--text-primary)]">Batch Occupancy</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.batchOcc}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: 'var(--text-secondary)' }} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="enrolled" name="Enrolled" fill="#10B981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="capacity" name="Capacity" fill="#E6E3F0" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Operational Panels */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Pending Follow-ups */}
        <div className="card-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">Pending Follow-ups</h3>
            <Link to="/crm/follow-ups" className="text-xs font-medium text-[var(--primary)] hover:underline">View all</Link>
          </div>
          <div className="space-y-2">
            {data.followUps
              .filter((f) => f.status !== 'Completed')
              .slice(0, 5)
              .map((f) => (
                <div key={f.id} className="flex items-center justify-between rounded-lg border border-[var(--border-color)] p-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-[var(--text-primary)]">{f.studentName}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{f.assignedCounsellor} • {formatDate(f.followUpDate)}</div>
                  </div>
                  <StatusBadge status={f.status} />
                </div>
              ))}
          </div>
        </div>

        {/* Overdue Fees */}
        <div className="card-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">Overdue Fee Demands</h3>
            <Link to="/finance/collections" className="text-xs font-medium text-[var(--primary)] hover:underline">Collect</Link>
          </div>
          <div className="space-y-2">
            {data.feeDemands
              .filter((d) => d.status === 'Overdue')
              .slice(0, 5)
              .map((d) => {
                const stu = data.students.find((s) => s.id === d.studentId);
                const bal = Math.max(0, d.netAmountPaise - d.paidAmountPaise);
                return (
                  <div key={d.id} className="flex items-center justify-between rounded-lg border border-[var(--border-color)] p-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[var(--text-primary)]">{stu?.name ?? d.studentId}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">{d.invoiceNo} • Due {formatDate(d.dueDate)}</div>
                    </div>
                    <span className="font-num text-xs font-bold text-[#DC2626]">{formatINR(bal)}</span>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Recently Admitted */}
        <div className="card-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">Recent Admissions</h3>
            <Link to="/students" className="text-xs font-medium text-[var(--primary)] hover:underline">Directory</Link>
          </div>
          <div className="space-y-2">
            {[...data.students]
              .sort((a, b) => b.admissionDate.localeCompare(a.admissionDate))
              .slice(0, 5)
              .map((s) => (
                <Link key={s.id} to={`/students/${s.id}`} className="flex items-center justify-between rounded-lg border border-[var(--border-color)] p-2.5 transition-colors hover:bg-[var(--bg)]">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-[var(--text-primary)]">{s.name}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{s.studentNo} • {formatDate(s.admissionDate)}</div>
                  </div>
                  <StatusBadge status={s.status} />
                </Link>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
