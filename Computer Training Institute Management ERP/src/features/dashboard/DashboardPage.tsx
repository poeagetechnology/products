import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Users,
  UserPlus,
  PhoneCall,
  TrendingUp,
  Layers,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  Monitor,
  CheckCircle2,
  Cpu,
  Wrench,
  Wallet,
  CreditCard,
  Award,
  Briefcase,
  FolderKanban,
  AlertTriangle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { KpiCard } from '@/components/common/KpiCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR, formatPct } from '@/utils/format';

const CHART_COLORS = ['#1D4ED8', '#0891B2', '#65A30D', '#EA580C', '#9333EA', '#D97706', '#64748B'];

export function DashboardPage() {
  const { activeBranchId } = useAppStore();
  const branchMatch = (bid?: string) => activeBranchId === 'ALL' || bid === activeBranchId;

  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const computers = useLiveQuery(() => db.computers.toArray(), []) ?? [];
  const labs = useLiveQuery(() => db.labs.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const feeDemands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.trainingSessions.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const tickets = useLiveQuery(() => db.maintenanceTickets.toArray(), []) ?? [];
  const licenses = useLiveQuery(() => db.softwareLicenses.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const certificates = useLiveQuery(() => db.certificates.toArray(), []) ?? [];
  const offers = useLiveQuery(() => db.placementOffers.toArray(), []) ?? [];
  const assessments = useLiveQuery(() => db.assessments.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.enrollments.toArray(), []) ?? [];

  const stats = useMemo(() => {
    const fStudents = students.filter((s) => branchMatch(s.branchId));
    const fEnquiries = enquiries.filter((e) => branchMatch(e.branchId));
    const fBatches = batches.filter((b) => branchMatch(b.branchId));
    const fComputers = computers.filter((c) => branchMatch(c.branchId));
    const fDemands = feeDemands.filter((d) => branchMatch(d.branchId));
    const fPayments = payments.filter((p) => branchMatch(p.branchId) && p.status === 'Completed');
    const fExpenses = expenses.filter((e) => branchMatch(e.branchId));
    const fSessions = sessions.filter((s) => branchMatch(s.branchId));
    const fTickets = tickets.filter((t) => branchMatch(t.branchId));
    const fCerts = certificates.filter((c) => branchMatch(c.branchId));
    const fProjects = projects.filter((p) => branchMatch(p.branchId));
    const fAssessments = assessments.filter((a) => branchMatch(a.branchId));
    const fEnrollments = enrollments.filter((e) => branchMatch(e.branchId));

    const activeStudents = fStudents.filter((s) => s.academicStatus === 'Active').length;
    const confirmedLeads = fEnquiries.filter((e) => e.status === 'Admission Confirmed').length;
    const openEnquiries = fEnquiries.filter((e) => e.status !== 'Admission Confirmed' && e.status !== 'Lost Lead').length;
    const availPCs = fComputers.filter((c) => c.status === 'Available').length;
    const allocPCs = fComputers.filter((c) => c.status === 'Allocated' || c.status === 'Reserved').length;
    const maintPCs = fComputers.filter((c) => c.status === 'Under Maintenance' || c.status === 'Faulty' || c.status === 'Out of Service').length;
    const totalOutstanding = fDemands.reduce((s, d) => s + d.balancePaise, 0);
    const totalCollected = fPayments.reduce((s, p) => s + p.amountPaise, 0);
    const totalExpense = fExpenses.reduce((s, e) => s + e.amountPaise, 0);
    const todayStr = new Date().toISOString().slice(0, 10);
    const todaySessions = fSessions.filter((s) => s.date === todayStr).length || fSessions.slice(0, 8).length;
    const presentAtt = attendance.filter((a) => a.status === 'Present' || a.status === 'Late').length;
    const pendingProjects = fProjects.filter((p) => p.status === 'Submitted' || p.status === 'Under Review').length;
    const placedUnique = new Set(
      offers.filter((o) => o.stage === 'Offer Accepted' || o.stage === 'Joined').map((o) => o.studentId)
    ).size;

    // Course popularity chart
    const courseCounts = new Map<string, number>();
    fEnrollments.forEach((e) => {
      courseCounts.set(e.courseId, (courseCounts.get(e.courseId) ?? 0) + 1);
    });
    const topCourses = [...courseCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([cid, count]) => ({
        name: (courses.find((c) => c.id === cid)?.code ?? cid),
        students: count,
      }));

    // Computer status pie
    const pcStatusDist = [
      { name: 'Available', value: availPCs },
      { name: 'Allocated', value: fComputers.filter((c) => c.status === 'Allocated').length },
      { name: 'Reserved', value: fComputers.filter((c) => c.status === 'Reserved').length },
      { name: 'Maintenance/Faulty', value: maintPCs },
    ].filter((x) => x.value > 0);

    // Monthly collections vs expenses
    const months = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthIdx = [7, 8, 9, 10, 11];
    const financeTrend = months.map((m, i) => {
      const mNum = monthIdx[i];
      const col = fPayments
        .filter((p) => new Date(p.paymentDate).getMonth() === mNum)
        .reduce((s, p) => s + p.amountPaise, 0);
      const exp = fExpenses
        .filter((e) => new Date(e.date).getMonth() === mNum)
        .reduce((s, e) => s + e.amountPaise, 0);
      return { month: m, collected: Math.round(col / 100), expenses: Math.round(exp / 100) };
    });

    // Enquiries vs Admissions funnel
    const leadFunnel = [
      { stage: 'New', count: fEnquiries.filter((e) => e.status === 'New Enquiry' || e.status === 'Contacted').length },
      { stage: 'Counselling', count: fEnquiries.filter((e) => e.status.includes('Counselling')).length },
      { stage: 'Demo', count: fEnquiries.filter((e) => e.status.includes('Demo')).length },
      { stage: 'Negotiation', count: fEnquiries.filter((e) => ['Interested', 'Fee Discussion', 'Admission Pending'].includes(e.status)).length },
      { stage: 'Admitted', count: confirmedLeads },
    ];

    return {
      activeStudents,
      totalStudents: fStudents.length,
      openEnquiries,
      confirmedLeads,
      conversionRate: formatPct(confirmedLeads, fEnquiries.length),
      activeBatches: fBatches.filter((b) => b.status === 'Active').length,
      totalCourses: courses.filter((c) => c.status === 'Active').length,
      todaySessions,
      attendanceRate: formatPct(presentAtt, attendance.length),
      totalPCs: fComputers.length,
      availPCs,
      allocPCs,
      maintPCs,
      totalOutstanding,
      totalCollected,
      totalExpense,
      upcomingExams: fAssessments.filter((a) => a.status === 'Scheduled').length,
      pendingProjects,
      certsIssued: fCerts.filter((c) => c.status === 'Issued').length,
      placedUnique,
      openTickets: fTickets.filter((t) => !['Resolved', 'Verified', 'Closed'].includes(t.status)),
      expiringLicenses: licenses.filter((l) => l.status === 'Expiring Soon' || l.status === 'Expired' || l.status === 'Over-Allocated'),
      todaySessionList: fSessions.slice(0, 6),
      topCourses,
      pcStatusDist,
      financeTrend,
      leadFunnel,
      activeLabs: labs.filter((l) => branchMatch(l.branchId)).length,
    };
  }, [
    students, enquiries, courses, batches, computers, labs, payments,
    feeDemands, expenses, sessions, attendance, tickets, licenses,
    projects, certificates, offers, assessments, enrollments, activeBranchId,
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operations Dashboard"
        subtitle={`Live metrics computed from local IndexedDB records • ${activeBranchId === 'ALL' ? 'All Branches (Salem, Erode, Coimbatore)' : activeBranchId}`}
        badge="DEMO LIVE DATA"
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/crm/enquiries" className="rounded-lg border bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium hover:border-blue-400">
              + Enquiry
            </Link>
            <Link to="/students/new" className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800">
              + Register Student
            </Link>
            <Link to="/labs/workstations" className="rounded-lg border bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium hover:border-cyan-500">
              Workstation Map
            </Link>
            <Link to="/finance/collections" className="rounded-lg border bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium hover:border-emerald-500">
              Collect Fee
            </Link>
          </div>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
        <KpiCard label="Active Students" value={stats.activeStudents} sublabel={`${stats.totalStudents} total registered`} icon={Users} tone="blue" to="/students" />
        <KpiCard label="Open Enquiries" value={stats.openEnquiries} sublabel={`${stats.confirmedLeads} admitted`} icon={PhoneCall} tone="cyan" to="/crm/enquiries" />
        <KpiCard label="Conversion Rate" value={stats.conversionRate} sublabel="Admitted / total leads" icon={TrendingUp} tone="green" to="/crm/pipeline" />
        <KpiCard label="Active Batches" value={stats.activeBatches} sublabel={`${stats.totalCourses} active courses`} icon={Layers} tone="blue" to="/batches" />
        <KpiCard label="Attendance Rate" value={stats.attendanceRate} sublabel={`${stats.todaySessions} sessions today`} icon={ClipboardCheck} tone="green" to="/attendance" />
        <KpiCard label="Total Computers" value={stats.totalPCs} sublabel={`${stats.activeLabs} laboratories`} icon={Monitor} tone="cyan" to="/computers" />
        <KpiCard label="Available PCs" value={stats.availPCs} sublabel="Ready for allocation" icon={CheckCircle2} tone="green" to="/labs/workstations" />
        <KpiCard label="Allocated / Reserved" value={stats.allocPCs} sublabel="Recorded assignments" icon={Cpu} tone="blue" to="/labs/reservations" />
        <KpiCard label="Maintenance / Faulty" value={stats.maintPCs} sublabel={`${stats.openTickets.length} open tickets`} icon={Wrench} tone="purple" to="/maintenance" />
        <KpiCard label="Fees Collected" value={formatINR(stats.totalCollected)} sublabel="Recorded receipts" icon={Wallet} tone="green" to="/finance" />
        <KpiCard label="Outstanding Fees" value={formatINR(stats.totalOutstanding)} sublabel="Collectible balance" icon={CreditCard} tone="amber" to="/finance/installments" />
        <KpiCard label="Upcoming Exams" value={stats.upcomingExams} sublabel="Theory & practical" icon={BookOpen} tone="blue" to="/assessments" />
        <KpiCard label="Pending Projects" value={stats.pendingProjects} sublabel="Awaiting evaluation" icon={FolderKanban} tone="orange" to="/projects" />
        <KpiCard label="Certificates Issued" value={stats.certsIssued} sublabel="Demo credentials" icon={Award} tone="cyan" to="/certificates" />
        <KpiCard label="Unique Placed" value={stats.placedUnique} sublabel="Accepted / Joined" icon={Briefcase} tone="green" to="/placements" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="surface-card p-4 lg:col-span-2">
          <h2 className="font-heading text-sm font-bold text-[var(--text-primary)] mb-3">
            Recorded Fee Collections vs Expenses (₹)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.financeTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="collected" name="Collected (₹)" stroke="#1D4ED8" fill="#1D4ED8" fillOpacity={0.18} />
                <Area type="monotone" dataKey="expenses" name="Expenses (₹)" stroke="#EA580C" fill="#EA580C" fillOpacity={0.14} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-4">
          <h2 className="font-heading text-sm font-bold text-[var(--text-primary)] mb-3">
            Computer Asset Status Distribution
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.pcStatusDist} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2}>
                  {stats.pcStatusDist.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="surface-card p-4">
          <h2 className="font-heading text-sm font-bold text-[var(--text-primary)] mb-3">
            Top Courses by Enrollments
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.topCourses}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="students" name="Enrollments" fill="#0891B2" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-4">
          <h2 className="font-heading text-sm font-bold text-[var(--text-primary)] mb-3">
            Admission CRM Funnel
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.leadFunnel} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="stage" width={90} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Leads" fill="#1D4ED8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Operational Panels */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Upcoming / Today's Sessions */}
        <div className="surface-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-heading text-sm font-bold">Training Sessions</h3>
            <Link to="/training/sessions" className="text-xs font-medium text-blue-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-2.5">
            {stats.todaySessionList.map((s) => (
              <div key={s.id} className="surface-elevated p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-[var(--text-primary)]">{s.topicName}</span>
                  <StatusBadge status={s.sessionType} />
                </div>
                <p className="mt-1 font-mono-num text-[11px] text-[var(--text-secondary)]">
                  {formatDate(s.date)} • {s.startTime}–{s.endTime} • {s.classroom ?? s.labId ?? 'Lab'}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Maintenance Tickets */}
        <div className="surface-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-heading text-sm font-bold">Open Maintenance Tickets</h3>
            <Link to="/maintenance" className="text-xs font-medium text-blue-600 hover:underline">
              Manage
            </Link>
          </div>
          <div className="space-y-2.5">
            {stats.openTickets.slice(0, 5).map((t) => (
              <div key={t.id} className="surface-elevated p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs font-semibold">{t.ticketNo}</span>
                  <StatusBadge status={t.priority} />
                </div>
                <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">{t.category} — {t.description}</p>
                <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>{t.assignedTechnician}</span>
                  <StatusBadge status={t.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recorded License Alerts */}
        <div className="surface-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-heading flex items-center gap-1.5 text-sm font-bold">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Software License Alerts
            </h3>
            <Link to="/software" className="text-xs font-medium text-blue-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-2.5">
            {stats.expiringLicenses.slice(0, 5).map((l) => (
              <div key={l.id} className="surface-elevated p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold">{l.softwareName}</span>
                  <StatusBadge status={l.status} />
                </div>
                <p className="mt-1 font-mono-num text-[11px] text-[var(--text-secondary)]">
                  Seats: {l.allocatedSeats}/{l.purchasedSeats} • Renew: {formatDate(l.renewalDate)}
                </p>
              </div>
            ))}
            {stats.expiringLicenses.length === 0 && (
              <p className="text-xs text-[var(--text-secondary)]">No recorded license alerts.</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Operational Note */}
      <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-sky-200">
        <strong>Demonstration Scope Notice:</strong> All computer asset statuses, software records, fee receipts, placements, and notifications are persisted locally in browser IndexedDB using fictional demo data. No live hardware telemetry, remote execution, or external payments are performed.
      </div>
    </div>
  );
}
