import React from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Award, BadgeCheck, BookOpen, CheckCircle2, FileSpreadsheet, Play } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { KpiCard } from '@/components/common/KpiCard';

export const LearnerPortalPage: React.FC = () => {
  const { activeLearnerId } = useAppStore();
  const learner = useLiveQuery(() => db.learners.get(activeLearnerId), [activeLearnerId]);
  const enrollments = useLiveQuery(() => db.enrollments.where('learnerId').equals(activeLearnerId).toArray(), [activeLearnerId]) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const results = useLiveQuery(() => db.testResults.where('learnerId').equals(activeLearnerId).toArray(), [activeLearnerId]) ?? [];
  const certs = useLiveQuery(() => db.certificates.where('learnerId').equals(activeLearnerId).toArray(), [activeLearnerId]) ?? [];
  const regs = useLiveQuery(() => db.candidateRegistrations.where('learnerId').equals(activeLearnerId).toArray(), [activeLearnerId]) ?? [];
  const exams = useLiveQuery(() => db.examinations.toArray(), []) ?? [];

  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const examMap = new Map(exams.map((e) => [e.id, e]));

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${learner?.name ?? 'Learner'}`}
        description="Your dedicated learning workspace, progress tracker, upcoming assessments, and certificates."
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Enrolled Courses" value={enrollments.length} icon={BookOpen} to="/courses" />
        <KpiCard label="Completed Courses" value={enrollments.filter((e) => e.status === 'Completed').length} icon={CheckCircle2} iconColor="text-emerald-600 bg-emerald-50" />
        <KpiCard label="Published Results" value={results.length} icon={Award} to="/results" iconColor="text-blue-600 bg-blue-50" />
        <KpiCard label="My Certificates" value={certs.length} icon={BadgeCheck} to="/certificates" iconColor="text-purple-600 bg-purple-50" />
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Continue Learning</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {enrollments.slice(0, 6).map((enr) => {
            const c = courseMap.get(enr.courseId);
            return (
              <div key={enr.id} className="rounded-lg border bg-card p-4 space-y-3">
                <div>
                  <span className="text-[10px] font-mono text-primary font-semibold">{c?.code}</span>
                  <h3 className="text-sm font-semibold">{c?.title ?? enr.courseId}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${enr.progressPct}%` }} />
                  </div>
                  <span className="font-mono text-xs">{enr.progressPct}%</span>
                </div>
                <Link
                  to={`/learning/${enr.id}`}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-primary text-xs font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Play className="h-3.5 w-3.5" /> Resume Lesson
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {regs.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold">Registered Examinations</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {regs.slice(0, 4).map((r) => (
              <div key={r.id} className="rounded-lg border bg-card p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{examMap.get(r.examId)?.title ?? r.examId}</p>
                  <p className="text-[11px] text-muted-foreground font-mono">{r.candidateCode}</p>
                </div>
                <Link to={`/exam/instructions/${r.id}`} className="inline-flex h-8 items-center gap-1 rounded-md bg-emerald-600 px-3 text-xs font-medium text-white shrink-0">
                  <FileSpreadsheet className="h-3.5 w-3.5" /> Launch
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const InstructorPortalPage: React.FC = () => {
  const courses = useLiveQuery(() => db.courses.limit(6).toArray(), []) ?? [];
  const pendingEvals = useLiveQuery(() => db.questionEvaluations.where('reviewStatus').equals('Pending').count(), []) ?? 0;
  const openDoubts = useLiveQuery(() => db.studentDoubts.where('status').equals('Open').count(), []) ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader title="Instructor Portal" description="Manage assigned courses, lessons, sessions, evaluations, and learner doubts." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiCard label="Assigned Courses" value={courses.length} icon={BookOpen} to="/courses" />
        <KpiCard label="Pending Evaluations" value={pendingEvals} icon={CheckCircle2} to="/evaluations" iconColor="text-purple-600 bg-purple-50" />
        <KpiCard label="Open Learner Doubts" value={openDoubts} icon={Award} to="/discussions" iconColor="text-amber-600 bg-amber-50" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {courses.map((c) => (
          <Link key={c.id} to={`/courses/${c.id}/builder`} className="rounded-lg border bg-card p-4 flex items-center justify-between hover:border-primary/40">
            <div>
              <p className="text-sm font-semibold">{c.title}</p>
              <p className="text-xs text-muted-foreground font-mono">{c.code} • v{c.currentVersion}</p>
            </div>
            <StatusBadge status={c.status} />
          </Link>
        ))}
      </div>
    </div>
  );
};

export const EvaluatorPortalPage: React.FC = () => {
  const pending = useLiveQuery(() => db.questionEvaluations.where('reviewStatus').equals('Pending').count(), []) ?? 0;
  const done = useLiveQuery(() => db.questionEvaluations.where('reviewStatus').equals('Approved').count(), []) ?? 0;
  return (
    <div className="space-y-5">
      <PageHeader title="Evaluator Portal" description="Dedicated workspace for rubric-based descriptive response evaluation." />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <KpiCard label="Pending Answer Sheets" value={pending} icon={FileSpreadsheet} to="/evaluations" iconColor="text-purple-600 bg-purple-50" />
        <KpiCard label="Completed Evaluations" value={done} icon={CheckCircle2} to="/evaluations" iconColor="text-emerald-600 bg-emerald-50" />
      </div>
      <Link to="/evaluations" className="inline-flex h-10 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground">
        Open Evaluation Queue
      </Link>
    </div>
  );
};

export const ParentPortalPage: React.FC = () => {
  const learner = useLiveQuery(() => db.learners.get('lrn_1'), []);
  const enrollments = useLiveQuery(() => db.enrollments.where('learnerId').equals('lrn_1').toArray(), []) ?? [];
  const results = useLiveQuery(() => db.testResults.where('learnerId').equals('lrn_1').toArray(), []) ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Parent / Guardian Portal"
        description={`Authorized demonstration progress view for linked learner: ${learner?.name ?? 'Aarav Subramanian'}.`}
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Active Courses" value={enrollments.length} icon={BookOpen} />
        <KpiCard label="Avg Progress" value={`${enrollments.length ? Math.round(enrollments.reduce((s, e) => s + e.progressPct, 0) / enrollments.length) : 0}%`} icon={CheckCircle2} iconColor="text-emerald-600 bg-emerald-50" />
        <KpiCard label="Published Results" value={results.filter((r) => r.status === 'Published').length} icon={Award} iconColor="text-blue-600 bg-blue-50" />
      </div>
    </div>
  );
};
