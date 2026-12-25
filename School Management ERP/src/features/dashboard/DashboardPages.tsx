import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  BookOpen,
  Briefcase,
  Bus,
  Calendar as CalendarIcon,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  Plus,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { useAppStore } from '@/stores/useAppStore';
import { formatDate, formatINR, formatRupeesCompact } from '@/config/regional';
import { getRoleDef } from '@/config/permissions';
import { Button, Card, EmptyState, KpiCard, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { calculateAttendancePercentage } from '@/services/erpServices';

const CHART_COLORS = ['#4338CA', '#059669', '#D97706', '#2563EB', '#7C3AED', '#DC2626'];

export function DashboardPage() {
  const navigate = useNavigate();
  const { selectedCampusId, demoRole } = useAppStore();
  const roleDef = getRoleDef(demoRole);

  const school = useLiveQuery(() => db.schoolProfiles.toCollection().first(), []);
  const campuses = useLiveQuery(() => db.campuses.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.orderBy('displayOrder').toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.studentEnrollments.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.studentAttendance.toArray(), []) ?? [];
  const empAttendance = useLiveQuery(() => db.employeeAttendance.toArray(), []) ?? [];
  const applications = useLiveQuery(() => db.admissionApplications.toArray(), []) ?? [];
  const feeDemands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const exams = useLiveQuery(() => db.examGroups.toArray(), []) ?? [];
  const results = useLiveQuery(() => db.resultRecords.toArray(), []) ?? [];
  const loans = useLiveQuery(() => db.libraryLoans.toArray(), []) ?? [];
  const transportAlloc = useLiveQuery(() => db.transportAllocations.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const announcements = useLiveQuery(() => db.announcements.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.calendarEvents.toArray(), []) ?? [];
  const substitutions = useLiveQuery(() => db.substitutions.toArray(), []) ?? [];

  const scope = (item: { campusId?: string }) => selectedCampusId === 'all' || !item.campusId || item.campusId === selectedCampusId;

  const stats = useMemo(() => {
    const scStudents = students.filter((s) => s.status === 'Active' && scope(s));
    const scStaff = employees.filter((e) => e.status === 'Active' && scope(e));
    const teachers = scStaff.filter((e) => e.employeeType === 'Teaching');
    const scAtt = attendance.filter((a) => scope(a));
    const latestDate = scAtt.reduce((max, r) => (r.date > max ? r.date : max), '');
    const todayStuAtt = scAtt.filter((a) => a.date === latestDate);
    const stuAttCalc = calculateAttendancePercentage(todayStuAtt);

    const scEmpAtt = empAttendance.filter((a) => scope(a));
    const latestEmpDate = scEmpAtt.reduce((max, r) => (r.date > max ? r.date : max), '');
    const todayEmpAtt = scEmpAtt.filter((a) => a.date === latestEmpDate);
    const empPresent = todayEmpAtt.filter((a) => a.status === 'Present' || a.status === 'Late').length;
    const empAttPct = todayEmpAtt.length ? ((empPresent / todayEmpAtt.length) * 100).toFixed(1) : '100.0';

    const pendingApps = applications.filter((a) => scope(a) && !['Admitted', 'Rejected', 'Withdrawn'].includes(a.status)).length;
    const scDemands = feeDemands.filter((d) => scope(d));
    const outstandingPaise = scDemands.reduce((s, d) => s + d.balancePaise, 0);
    const collectedPaise = payments.filter((p) => scope(p) && p.status === 'Completed').reduce((s, p) => s + p.amountPaise, 0);
    const expensesPaise = expenses.filter((e) => scope(e) && e.status === 'Paid').reduce((s, e) => s + e.amountPaise, 0);
    const overdueBooks = loans.filter((l) => l.status === 'Overdue').length;
    const pendingTasks = tasks.filter((t) => t.status === 'Pending' || t.status === 'In Progress').length;
    const upcomingExams = exams.filter((e) => e.status === 'Scheduled').length;
    const activeTransport = transportAlloc.filter((t) => t.status === 'Active').length;
    const pendingSubs = substitutions.filter((s) => s.status === 'Required').length;

    return {
      activeStudents: scStudents.length,
      totalTeachers: teachers.length,
      totalStaff: scStaff.length,
      stuAttPct: stuAttCalc.percentage,
      latestAttDate: latestDate,
      empAttPct,
      pendingApps,
      collectedPaise,
      outstandingPaise,
      expensesPaise,
      overdueBooks,
      pendingTasks,
      upcomingExams,
      activeTransport,
      pendingSubs,
    };
  }, [students, employees, attendance, empAttendance, applications, feeDemands, payments, expenses, loans, tasks, exams, transportAlloc, substitutions, selectedCampusId]);

  // Chart 1: Class-wise Student Strength
  const classStrengthData = useMemo(() => {
    const scEnroll = enrollments.filter((e) => e.status === 'Active' && scope(e));
    return grades.map((g) => ({
      name: g.name.replace('Class ', 'G'),
      students: scEnroll.filter((e) => e.gradeId === g.id).length,
    }));
  }, [grades, enrollments, selectedCampusId]);

  // Chart 2: Attendance Trend
  const attendanceTrendData = useMemo(() => {
    const byDate: Record<string, { present: number; total: number }> = {};
    attendance
      .filter((a) => scope(a))
      .forEach((a) => {
        if (!byDate[a.date]) byDate[a.date] = { present: 0, total: 0 };
        if (a.status !== 'Not Marked') {
          byDate[a.date].total += 1;
          if (a.status === 'Present' || a.status === 'Late') byDate[a.date].present += 1;
          else if (a.status === 'Half Day') byDate[a.date].present += 0.5;
        }
      });
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dt, v]) => ({
        date: dt.slice(5),
        pct: v.total ? Number(((v.present / v.total) * 100).toFixed(1)) : 0,
      }));
  }, [attendance, selectedCampusId]);

  // Chart 3: Fee Collection vs Outstanding
  const feeSummaryData = useMemo(() => {
    const scDemands = feeDemands.filter((d) => scope(d));
    const term1Paid = scDemands.filter((d) => d.installmentName.includes('Term I') && !d.installmentName.includes('II')).reduce((s, d) => s + d.paidPaise, 0) / 100;
    const term1Due = scDemands.filter((d) => d.installmentName.includes('Term I') && !d.installmentName.includes('II')).reduce((s, d) => s + d.balancePaise, 0) / 100;
    const term2Paid = scDemands.filter((d) => d.installmentName.includes('Term II')).reduce((s, d) => s + d.paidPaise, 0) / 100;
    const term2Due = scDemands.filter((d) => d.installmentName.includes('Term II')).reduce((s, d) => s + d.balancePaise, 0) / 100;
    return [
      { term: 'Term I', Collected: Math.round(term1Paid), Outstanding: Math.round(term1Due) },
      { term: 'Term II', Collected: Math.round(term2Paid), Outstanding: Math.round(term2Due) },
    ];
  }, [feeDemands, selectedCampusId]);

  // Chart 4: Grade Distribution
  const gradeDistData = useMemo(() => {
    const counts: Record<string, number> = {};
    results.forEach((r) => {
      counts[r.grade] = (counts[r.grade] ?? 0) + 1;
    });
    return ['A+', 'A', 'B+', 'B', 'C', 'D', 'E']
      .filter((g) => counts[g])
      .map((g) => ({ name: g, value: counts[g] }));
  }, [results]);

  const activeCampusName =
    selectedCampusId === 'all' ? 'All Campuses' : campuses.find((c) => c.id === selectedCampusId)?.name ?? 'Campus';

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${roleDef.label} Dashboard`}
        description={`${school?.schoolName ?? 'Cauvery Valley Academy'} · ${activeCampusName} · Term II (2026-27) · ${formatDate('2026-12-21')}`}
        badge={
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
            Academic Day · Active
          </span>
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/attendance/daily')}>
              <ClipboardCheck className="h-3.5 w-3.5" /> Mark Attendance
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/fees/collection')}>
              <Wallet className="h-3.5 w-3.5" /> Collect Fees
            </Button>
            <Button size="sm" onClick={() => navigate('/admissions/applications')}>
              <UserPlus className="h-3.5 w-3.5" /> Admissions
            </Button>
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        <KpiCard
          label="Active Students"
          value={stats.activeStudents}
          sublabel="Enrolled AY 2026-27"
          icon={<Users className="h-5 w-5" />}
          tone="indigo"
          onClick={() => navigate('/students')}
        />
        <KpiCard
          label="Teachers / Total Staff"
          value={`${stats.totalTeachers} / ${stats.totalStaff}`}
          sublabel={`Staff attendance ${stats.empAttPct}%`}
          icon={<Briefcase className="h-5 w-5" />}
          tone="blue"
          onClick={() => navigate('/hr/employees')}
        />
        <KpiCard
          label="Student Attendance"
          value={`${stats.stuAttPct}%`}
          sublabel={stats.latestAttDate ? `Latest: ${formatDate(stats.latestAttDate)}` : 'Current'}
          icon={<ClipboardCheck className="h-5 w-5" />}
          tone="emerald"
          onClick={() => navigate('/attendance/daily')}
        />
        <KpiCard
          label="Fees Collected"
          value={formatRupeesCompact(stats.collectedPaise)}
          sublabel={`Outstanding: ${formatRupeesCompact(stats.outstandingPaise)}`}
          icon={<Wallet className="h-5 w-5" />}
          tone="emerald"
          onClick={() => navigate('/fees/demands')}
        />
        <KpiCard
          label="Pending Applications"
          value={stats.pendingApps}
          sublabel={`${stats.upcomingExams} upcoming exams`}
          icon={<UserPlus className="h-5 w-5" />}
          tone="amber"
          onClick={() => navigate('/admissions/applications')}
        />
      </div>

      {/* Secondary Operational Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => navigate('/academics/substitutions')}
          className="text-left p-3.5 rounded-xl bg-white dark:bg-[#162033] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#4338CA]/50 flex items-center justify-between"
        >
          <div>
            <div className="text-[11px] text-[#64748B]">Pending Substitutions</div>
            <div className="text-lg font-bold text-[#172033] dark:text-[#F1F5F9]">{stats.pendingSubs}</div>
          </div>
          <Clock className="h-4 w-4 text-[#D97706]" />
        </button>
        <button
          type="button"
          onClick={() => navigate('/library/overdue')}
          className="text-left p-3.5 rounded-xl bg-white dark:bg-[#162033] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#4338CA]/50 flex items-center justify-between"
        >
          <div>
            <div className="text-[11px] text-[#64748B]">Overdue Library Books</div>
            <div className="text-lg font-bold text-[#DC2626]">{stats.overdueBooks}</div>
          </div>
          <BookOpen className="h-4 w-4 text-[#DC2626]" />
        </button>
        <button
          type="button"
          onClick={() => navigate('/transport/allocations')}
          className="text-left p-3.5 rounded-xl bg-white dark:bg-[#162033] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#4338CA]/50 flex items-center justify-between"
        >
          <div>
            <div className="text-[11px] text-[#64748B]">Transport Assigned</div>
            <div className="text-lg font-bold text-[#172033] dark:text-[#F1F5F9]">{stats.activeTransport}</div>
          </div>
          <Bus className="h-4 w-4 text-[#2563EB]" />
        </button>
        <button
          type="button"
          onClick={() => navigate('/tasks')}
          className="text-left p-3.5 rounded-xl bg-white dark:bg-[#162033] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#4338CA]/50 flex items-center justify-between"
        >
          <div>
            <div className="text-[11px] text-[#64748B]">Pending Tasks & Approvals</div>
            <div className="text-lg font-bold text-[#4338CA] dark:text-indigo-300">{stats.pendingTasks}</div>
          </div>
          <CheckSquare className="h-4 w-4 text-[#4338CA]" />
        </button>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-[#172033] dark:text-[#F1F5F9]">Class-wise Student Strength</h3>
              <p className="text-xs text-[#64748B]">Derived from active enrollments</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classStrengthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="students" fill="#4338CA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-[#172033] dark:text-[#F1F5F9]">Daily Attendance Trend (%)</h3>
              <p className="text-xs text-[#64748B]">Recent 12 working days</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={attendanceTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[75, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="pct" stroke="#059669" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="p-4 lg:col-span-2">
          <h3 className="text-sm font-bold text-[#172033] dark:text-[#F1F5F9] mb-1">Fee Collection vs Outstanding Dues (₹)</h3>
          <p className="text-xs text-[#64748B] mb-3">Live reconciliation of fee demands and recorded receipts</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={feeSummaryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="term" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} />
                <Legend />
                <Bar dataKey="Collected" fill="#059669" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Outstanding" fill="#D97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-bold text-[#172033] dark:text-[#F1F5F9] mb-1">Term I Grade Distribution</h3>
          <p className="text-xs text-[#64748B] mb-3">Published results (Classes 8–12)</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={gradeDistData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={80} paddingAngle={2}>
                  {gradeDistData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#172033] dark:text-[#F1F5F9]">Pending Tasks & Approvals</h3>
            <Button variant="ghost" size="sm" onClick={() => navigate('/tasks')}>View All</Button>
          </div>
          <div className="space-y-2.5">
            {tasks.slice(0, 4).map((t) => (
              <div key={t.id} className="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#334155] flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#172033] dark:text-[#F1F5F9] truncate">{t.title}</p>
                  <p className="text-[11px] text-[#64748B] mt-0.5">{t.module} · Due {formatDate(t.dueDate)}</p>
                </div>
                <StatusBadge status={t.priority} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#172033] dark:text-[#F1F5F9]">Important Notices</h3>
            <Button variant="ghost" size="sm" onClick={() => navigate('/communication/announcements')}>Manage</Button>
          </div>
          <div className="space-y-2.5">
            {announcements.slice(0, 4).map((a) => (
              <div key={a.id} className="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#334155]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#4338CA] dark:text-indigo-300">{a.category}</span>
                  <span className="text-[10px] text-[#64748B]">{formatDate(a.publishDate)}</span>
                </div>
                <p className="text-xs font-semibold text-[#172033] dark:text-[#F1F5F9] mt-0.5">{a.title}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#172033] dark:text-[#F1F5F9]">Upcoming Calendar Events</h3>
            <Button variant="ghost" size="sm" onClick={() => navigate('/calendar')}>Calendar</Button>
          </div>
          <div className="space-y-2.5">
            {events.slice(0, 4).map((ev) => (
              <div key={ev.id} className="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#334155] flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-[#4338CA] dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <CalendarIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#172033] dark:text-[#F1F5F9] truncate">{ev.title}</p>
                  <p className="text-[11px] text-[#64748B]">{formatDate(ev.startDate)} · {ev.category}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function CalendarPage() {
  const events = useLiveQuery(() => db.calendarEvents.orderBy('startDate').toArray(), []) ?? [];
  const [catFilter, setCatFilter] = useState('All');
  const filtered = catFilter === 'All' ? events : events.filter((e) => e.category === catFilter);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Academic Calendar"
        description="Institution-wide schedule of terms, examinations, holidays, parent meetings, and events."
      />
      <div className="flex gap-2 flex-wrap">
        {['All', 'Holiday', 'Examination', 'Parent Meeting', 'Sports Event', 'Staff Meeting', 'Admission Event'].map((c) => (
          <Button key={c} variant={catFilter === c ? 'primary' : 'outline'} size="sm" onClick={() => setCatFilter(c)}>
            {c}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((ev) => (
          <Card key={ev.id} className="p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#4338CA] dark:text-indigo-300">{ev.category}</span>
              <StatusBadge status={ev.status} />
            </div>
            <h3 className="text-sm font-bold text-[#172033] dark:text-[#F1F5F9]">{ev.title}</h3>
            <p className="text-xs text-[#64748B]">
              {formatDate(ev.startDate)}
              {ev.endDate !== ev.startDate ? ` – ${formatDate(ev.endDate)}` : ''}
            </p>
            {ev.description && <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">{ev.description}</p>}
          </Card>
        ))}
      </div>
    </div>
  );
}

export function TasksPage() {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const updateStatus = async (id: string, status: 'Approved' | 'Rejected' | 'Completed') => {
    await db.tasks.update(id, { status, updatedAt: new Date().toISOString() });
    toast.success(`Task marked as ${status}.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="My Tasks & Approvals" description="Centralized operational tasks and pending institutional approvals." />
      <div className="space-y-3">
        {tasks.map((t) => (
          <Card key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-[#172033] dark:text-[#F1F5F9]">{t.title}</span>
                <StatusBadge status={t.priority} />
                <StatusBadge status={t.status} />
              </div>
              <p className="text-xs text-[#64748B]">{t.description}</p>
              <p className="text-[11px] text-[#94A3B8]">
                Module: {t.module} · Ref: {t.relatedRef ?? '—'} · Due: {formatDate(t.dueDate)}
              </p>
            </div>
            {(t.status === 'Pending' || t.status === 'In Progress') && (
              <div className="flex items-center gap-2 shrink-0">
                <Button size="sm" variant="success" onClick={() => updateStatus(t.id, 'Approved')}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                </Button>
                <Button size="sm" variant="outline" onClick={() => updateStatus(t.id, 'Rejected')}>
                  Reject
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const notifications = useLiveQuery(() => db.notifications.toArray(), []) ?? [];
  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    toast.success('All notifications marked as read.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notification Centre"
        description="Automated in-app alerts derived from admissions, attendance, library, inventory, and transport records."
        actions={
          <Button variant="outline" size="sm" onClick={markAllRead}>
            Mark All Read
          </Button>
        }
      />
      {notifications.length === 0 ? (
        <EmptyState icon={<AlertCircle className="h-6 w-6" />} title="All caught up" description="No active notifications." />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <Card
              key={n.id}
              className={`p-4 flex items-center justify-between gap-4 ${!n.read ? 'border-l-4 border-l-[#4338CA]' : 'opacity-80'}`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#172033] dark:text-[#F1F5F9]">{n.title}</span>
                  {!n.read && <span className="h-2 w-2 rounded-full bg-[#4338CA]" />}
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">{n.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.route && (
                  <Button size="sm" variant="outline" onClick={() => navigate(n.route!)}>
                    Open
                  </Button>
                )}
                {!n.read && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => db.notifications.update(n.id, { read: true })}
                  >
                    Mark Read
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
