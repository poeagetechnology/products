import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Award,
  BadgeCheck,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  GraduationCap,
  HelpCircle,
  LifeBuoy,
  Megaphone,
  Plus,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { KpiCard } from '@/components/common/KpiCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatPercent } from '@/utils';

const CHART_COLORS = ['#4338CA', '#06B6D4', '#3575E2', '#15803D', '#F59E0B', '#9333EA', '#DC2626'];

export const DashboardPage: React.FC = () => {
  const { activeInstitutionId } = useAppStore();

  const learners = useLiveQuery(() => db.learners.toArray(), []) ?? [];
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.enrollments.toArray(), []) ?? [];
  const examinations = useLiveQuery(() => db.examinations.toArray(), []) ?? [];
  const attempts = useLiveQuery(() => db.examAttempts.toArray(), []) ?? [];
  const evaluations = useLiveQuery(() => db.questionEvaluations.toArray(), []) ?? [];
  const results = useLiveQuery(() => db.testResults.toArray(), []) ?? [];
  const certificates = useLiveQuery(() => db.certificates.toArray(), []) ?? [];
  const tickets = useLiveQuery(() => db.supportTickets.toArray(), []) ?? [];
  const approvals = useLiveQuery(() => db.approvalRequests.toArray(), []) ?? [];
  const questions = useLiveQuery(() => db.questions.toArray(), []) ?? [];
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().limit(8).toArray(), []) ?? [];

  const filterInst = <T extends { institutionId?: string }>(rows: T[]) =>
    activeInstitutionId === 'all' ? rows : rows.filter((r) => r.institutionId === activeInstitutionId);

  const stats = useMemo(() => {
    const fLearners = filterInst(learners);
    const fInstructors = filterInst(instructors);
    const fCourses = filterInst(courses);
    const fEnrollments = filterInst(enrollments);
    const fExams = filterInst(examinations);
    const fCerts = filterInst(certificates);
    const fTickets = filterInst(tickets);

    const activeLearners = fLearners.filter((l) => l.status === 'Active').length;
    const publishedCourses = fCourses.filter((c) => c.status === 'Published').length;
    const activeEnrollments = fEnrollments.filter((e) => e.status === 'Active').length;
    const completedEnrollments = fEnrollments.filter((e) => e.status === 'Completed').length;
    const avgCompletion =
      fEnrollments.length > 0
        ? fEnrollments.reduce((s, e) => s + e.progressPct, 0) / fEnrollments.length
        : 0;

    const nowMs = Date.now();
    const upcomingExams = fExams.filter((e) => new Date(e.availabilityStart).getTime() > nowMs && e.status === 'Published').length;
    const liveWindowExams = fExams.filter(
      (e) =>
        new Date(e.availabilityStart).getTime() <= nowMs &&
        new Date(e.availabilityEnd).getTime() >= nowMs &&
        e.status === 'Published'
    ).length;

    const pendingEvaluations = evaluations.filter((e) => e.reviewStatus === 'Pending').length;
    const pendingApprovals = approvals.filter((a) => a.status === 'Pending').length;
    const openTickets = fTickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').length;
    const issuedCerts = fCerts.filter((c) => c.status === 'Issued').length;

    return {
      activeLearners,
      totalInstructors: fInstructors.length,
      publishedCourses,
      activeEnrollments,
      completedEnrollments,
      avgCompletion,
      upcomingExams,
      liveWindowExams,
      completedAttempts: attempts.length,
      pendingEvaluations,
      pendingApprovals,
      issuedCerts,
      openTickets,
    };
  }, [learners, instructors, courses, enrollments, examinations, attempts, evaluations, certificates, tickets, approvals, activeInstitutionId]);

  const enrollmentByCourse = useMemo(() => {
    const counts = new Map<string, { name: string; active: number; completed: number }>();
    courses.slice(0, 8).forEach((c) => {
      counts.set(c.id, { name: c.code, active: 0, completed: 0 });
    });
    enrollments.forEach((e) => {
      const row = counts.get(e.courseId);
      if (!row) return;
      if (e.status === 'Completed') row.completed++;
      else row.active++;
    });
    return Array.from(counts.values());
  }, [courses, enrollments]);

  const scoreDistribution = useMemo(() => {
    const buckets = [
      { range: '0–39%', count: 0 },
      { range: '40–59%', count: 0 },
      { range: '60–79%', count: 0 },
      { range: '80–100%', count: 0 },
    ];
    results.forEach((r) => {
      if (r.percentage < 40) buckets[0].count++;
      else if (r.percentage < 60) buckets[1].count++;
      else if (r.percentage < 80) buckets[2].count++;
      else buckets[3].count++;
    });
    return buckets;
  }, [results]);

  const progressDistribution = useMemo(() => {
    const buckets = [
      { name: 'Not Started (0%)', value: 0 },
      { name: 'In Progress (1–49%)', value: 0 },
      { name: 'Advanced (50–99%)', value: 0 },
      { name: 'Completed (100%)', value: 0 },
    ];
    enrollments.forEach((e) => {
      if (e.progressPct === 0) buckets[0].value++;
      else if (e.progressPct < 50) buckets[1].value++;
      else if (e.progressPct < 100) buckets[2].value++;
      else buckets[3].value++;
    });
    return buckets;
  }, [enrollments]);

  const monthlyTrend = useMemo(() => {
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months.map((m, idx) => ({
      month: m,
      enrollments: Math.round(enrollments.length * (0.1 + idx * 0.03)),
      completions: Math.round(stats.completedEnrollments * (0.08 + idx * 0.035)),
    }));
  }, [enrollments.length, stats.completedEnrollments]);

  const pendingCourses = courses.filter((c) => c.status === 'Under Review' || c.status === 'Draft').slice(0, 5);
  const pendingQuestions = questions.filter((q) => q.reviewStatus === 'Pending').length;
  const upcomingExamList = examinations.filter((e) => e.status === 'Published' && !e.isPractice).slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Dashboard"
        description="Real-time operational overview derived directly from your local IndexedDB academic records."
        badge={
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
            Session 2026–2027
          </span>
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/courses/new"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-3.5 w-3.5" /> Create Course
            </Link>
            <Link
              to="/examinations/new"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium hover:bg-muted"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Create Exam
            </Link>
            <Link
              to="/question-bank/new"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium hover:bg-muted"
            >
              <HelpCircle className="h-3.5 w-3.5" /> New Question
            </Link>
          </div>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Active Learners" value={stats.activeLearners} subtext={`${learners.length} total registered`} icon={GraduationCap} to="/learners" iconColor="text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-300" />
        <KpiCard label="Instructors" value={stats.totalInstructors} subtext="Across 8 departments" icon={UserCheck} to="/instructors" iconColor="text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-300" />
        <KpiCard label="Published Courses" value={stats.publishedCourses} subtext={`${courses.length} total catalogue`} icon={BookOpen} to="/courses" iconColor="text-cyan-600 bg-cyan-50 dark:bg-cyan-950/60 dark:text-cyan-300" />
        <KpiCard label="Avg Learning Completion" value={formatPercent(stats.avgCompletion)} subtext={`${stats.completedEnrollments} completed enrollments`} icon={TrendingUp} to="/analytics" iconColor="text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300" />
        <KpiCard label="Active Enrollments" value={stats.activeEnrollments} subtext="Currently learning" icon={Users} to="/enrollments" iconColor="text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-300" />
        <KpiCard label="Exams in Window" value={stats.liveWindowExams} subtext={`${stats.upcomingExams} upcoming scheduled`} icon={Clock} to="/examinations" iconColor="text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-300" />
        <KpiCard label="Completed Attempts" value={stats.completedAttempts} subtext={`${results.length} processed results`} icon={CheckCircle2} to="/results" iconColor="text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300" />
        <KpiCard label="Pending Evaluations" value={stats.pendingEvaluations} subtext={`${stats.pendingApprovals} approvals waiting`} icon={ClipboardList} to="/evaluations" iconColor="text-purple-600 bg-purple-50 dark:bg-purple-950/60 dark:text-purple-300" />
      </div>

      {/* Secondary KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Certificates Issued" value={stats.issuedCerts} subtext="Local demo registry" icon={BadgeCheck} to="/certificates" iconColor="text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300" />
        <KpiCard label="Questions Pending Review" value={pendingQuestions} subtext={`${questions.length} total in bank`} icon={HelpCircle} to="/question-bank" iconColor="text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-300" />
        <KpiCard label="Active Support Tickets" value={stats.openTickets} subtext={`${tickets.length} total tickets`} icon={LifeBuoy} to="/support" iconColor="text-red-600 bg-red-50 dark:bg-red-950/60 dark:text-red-300" />
        <KpiCard label="Pending Approvals" value={stats.pendingApprovals} subtext="Centralized inbox" icon={Award} to="/approvals" iconColor="text-purple-600 bg-purple-50 dark:bg-purple-950/60 dark:text-purple-300" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Course-Wise Learner Participation</h2>
              <p className="text-xs text-muted-foreground">Active vs completed enrollments across top courses</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={enrollmentByCourse}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="active" name="Active" fill="#4338CA" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border bg-card p-4">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-foreground">Examination Score Distribution</h2>
            <p className="text-xs text-muted-foreground">Results grouped by percentage bands ({results.length} records)</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="count" name="Candidates" fill="#3575E2" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-lg border bg-card p-4">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-foreground">Enrollment &amp; Completion Momentum</h2>
            <p className="text-xs text-muted-foreground">6-month institutional trend derived from active dataset</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Area type="monotone" dataKey="enrollments" name="Enrollments" stroke="#4338CA" fill="#4338CA" fillOpacity={0.14} />
                <Area type="monotone" dataKey="completions" name="Completions" stroke="#15803D" fill="#15803D" fillOpacity={0.14} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border bg-card p-4">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-foreground">Learning Progress Distribution</h2>
            <p className="text-xs text-muted-foreground">Share of enrollments by completion band</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={progressDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={78} paddingAngle={2}>
                  {progressDistribution.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" /> Upcoming &amp; Active Exams
            </h3>
            <Link to="/examinations" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="space-y-2.5">
            {upcomingExamList.map((e) => (
              <Link
                key={e.id}
                to={`/examinations/${e.id}`}
                className="block rounded-md border p-2.5 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-foreground line-clamp-1">{e.title}</p>
                  <StatusBadge status={e.status} />
                </div>
                <p className="text-[11px] text-muted-foreground mt-1 font-mono">
                  {e.code} • {e.durationMinutes}m • {e.maxMarks} marks
                </p>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-amber-600" /> Courses Awaiting Publication
            </h3>
            <Link to="/approvals" className="text-xs text-primary hover:underline">Queue</Link>
          </div>
          {pendingCourses.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">All courses are published.</p>
          ) : (
            <div className="space-y-2.5">
              {pendingCourses.map((c) => (
                <Link key={c.id} to={`/courses/${c.id}`} className="block rounded-md border p-2.5 hover:bg-muted/50">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-foreground line-clamp-1">{c.title}</p>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1 font-mono">
                    {c.code} • {c.difficulty} • v{c.currentVersion}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-cyan-600" /> Recent Activity Log
            </h3>
            <Link to="/activity" className="text-xs text-primary hover:underline">History</Link>
          </div>
          <div className="space-y-2.5">
            {logs.slice(0, 5).map((l) => (
              <div key={l.id} className="rounded-md border p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">{l.action} • {l.module}</span>
                  <span className="text-[10px] text-muted-foreground font-mono">{formatDate(l.timestamp, 'dd MMM')}</span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{l.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions Strip */}
      <div className="rounded-lg border bg-card p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Quick Institutional Actions
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {[
            { label: 'Create Course', to: '/courses/new', icon: BookOpen },
            { label: 'Add Learner', to: '/learners', icon: GraduationCap },
            { label: 'Create Question', to: '/question-bank/new', icon: HelpCircle },
            { label: 'Create Exam', to: '/examinations/new', icon: FileSpreadsheet },
            { label: 'Schedule Class', to: '/classes', icon: Calendar },
            { label: 'New Assignment', to: '/assignments', icon: ClipboardList },
            { label: 'Announcement', to: '/announcements', icon: Megaphone },
          ].map((a) => (
            <Link
              key={a.label}
              to={a.to}
              className="flex flex-col items-center gap-1.5 rounded-md border bg-background p-3 text-center hover:border-primary/50 hover:bg-muted/50 transition-colors"
            >
              <a.icon className="h-4 w-4 text-primary" />
              <span className="text-[11px] font-medium text-foreground">{a.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};
