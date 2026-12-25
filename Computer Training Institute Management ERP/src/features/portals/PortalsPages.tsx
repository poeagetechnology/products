import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, Code2, Monitor, CheckSquare, Award, Wallet, ClipboardCheck, Wrench } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { KpiCard } from '@/components/common/KpiCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR } from '@/utils/format';

export function StudentPortalPage() {
  const student = useLiveQuery(() => db.students.limit(1).first(), []);
  const enrollments = useLiveQuery(() => (student ? db.enrollments.where('studentId').equals(student.id).toArray() : []), [student?.id]) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const demands = useLiveQuery(() => (student ? db.feeDemands.where('studentId').equals(student.id).toArray() : []), [student?.id]) ?? [];
  const exercises = useLiveQuery(() => db.exercises.limit(5).toArray(), []) ?? [];
  const assessments = useLiveQuery(() => db.assessments.limit(4).toArray(), []) ?? [];

  const balance = demands.reduce((s, d) => s + d.balancePaise, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Student Learning Portal — ${student?.name ?? 'Demo Learner'}`}
        subtitle={`${student?.studentId ?? ''} • Limited demonstration view for enrolled courses, coding practice, exams, and fee ledger.`}
        badge="STUDENT PORTAL"
        actions={
          <Link to="/practicals/EXR-001/workspace" className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">
            <Code2 className="h-4 w-4" /> Open Coding Workspace
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Active Enrollments" value={enrollments.length} icon={BookOpen} tone="blue" />
        <KpiCard label="Theory Progress" value={`${enrollments[0]?.theoryProgressPct ?? 0}%`} icon={CheckSquare} tone="cyan" />
        <KpiCard label="Verified Practical Hrs" value={`${enrollments[0]?.practicalHoursVerified ?? 0} hrs`} icon={Monitor} tone="green" />
        <KpiCard label="Pending Fee Balance" value={formatINR(balance)} icon={Wallet} tone={balance > 0 ? 'amber' : 'green'} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="surface-card p-4 space-y-2.5">
          <h3 className="font-heading text-sm font-bold">My Courses</h3>
          {enrollments.map((e) => (
            <div key={e.id} className="surface-elevated p-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">{courses.find((c) => c.id === e.courseId)?.name ?? e.courseId}</p>
                <p className="font-mono-num text-[11px] text-[var(--text-secondary)]">Progress: {e.theoryProgressPct}% • Mode: {e.trainingMode}</p>
              </div>
              <StatusBadge status={e.status} />
            </div>
          ))}
        </div>

        <div className="surface-card p-4 space-y-2.5">
          <h3 className="font-heading text-sm font-bold">Quick Practical Exercises</h3>
          {exercises.map((ex) => (
            <Link key={ex.id} to={`/practicals/${ex.id}/workspace`} className="surface-elevated flex items-center justify-between p-2.5 hover:border-blue-400">
              <div>
                <p className="text-xs font-semibold">{ex.title}</p>
                <p className="font-mono text-[10px] text-[var(--text-secondary)]">{ex.exerciseCode} • {ex.language.toUpperCase()}</p>
              </div>
              <Code2 className="h-4 w-4 text-blue-600" />
            </Link>
          ))}
        </div>

        <div className="surface-card p-4 space-y-2.5 lg:col-span-2">
          <h3 className="font-heading text-sm font-bold">Available Theory &amp; Practical Assessments</h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {assessments.map((a) => (
              <div key={a.id} className="surface-elevated flex items-center justify-between p-3 text-xs">
                <div>
                  <p className="font-semibold">{a.title}</p>
                  <p className="font-mono-num text-[var(--text-secondary)]">{formatDate(a.date)} • {a.durationMinutes} min</p>
                </div>
                {a.examType === 'Theory' ? (
                  <Link to={`/assessments/attempt/${a.id}`} className="rounded bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white">Attempt</Link>
                ) : (
                  <StatusBadge status={a.examType} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TrainerPortalPage() {
  const sessions = useLiveQuery(() => db.trainingSessions.limit(8).toArray(), []) ?? [];
  const pendingSubs = useLiveQuery(() => db.exerciseSubmissions.where('status').equals('Submitted').count(), []) ?? 0;
  const openDoubts = useLiveQuery(() => db.doubts.where('status').equals('Open').count(), []) ?? 0;
  const batches = useLiveQuery(() => db.batches.where('status').equals('Active').count(), []) ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader title="Trainer Operations Portal" subtitle="Track classes, practical evaluations, attendance, and technical doubts." badge="TRAINER PORTAL" />
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Active Batches" value={batches} icon={BookOpen} tone="blue" to="/batches" />
        <KpiCard label="Pending Evaluations" value={pendingSubs} icon={ClipboardCheck} tone="amber" to="/practicals" />
        <KpiCard label="Open Student Doubts" value={openDoubts} icon={CheckSquare} tone="purple" to="/training/doubts" />
        <KpiCard label="Certificates Ready" value="View" icon={Award} tone="green" to="/certificates" />
      </div>
      <div className="surface-card p-4 space-y-2.5">
        <h3 className="font-heading text-sm font-bold">Upcoming Theory &amp; Practical Classes</h3>
        {sessions.map((s) => (
          <div key={s.id} className="surface-elevated flex items-center justify-between p-2.5 text-xs">
            <div>
              <p className="font-semibold">{s.topicName}</p>
              <p className="font-mono-num text-[var(--text-secondary)]">{formatDate(s.date)} • {s.startTime}–{s.endTime}</p>
            </div>
            <StatusBadge status={s.sessionType} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function LabAdminPortalPage() {
  const pcs = useLiveQuery(() => db.computers.toArray(), []) ?? [];
  const tickets = useLiveQuery(() => db.maintenanceTickets.toArray(), []) ?? [];
  const licenses = useLiveQuery(() => db.softwareLicenses.toArray(), []) ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Lab Administrator Console"
        subtitle="Recorded inventory, workstation allocations, maintenance tickets, and license renewals (no remote machine control)."
        badge="LAB ADMIN"
        actions={<Link to="/labs/workstations" className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">Workstation Map</Link>}
      />
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Available PCs" value={pcs.filter((p) => p.status === 'Available').length} icon={Monitor} tone="green" to="/labs/workstations" />
        <KpiCard label="Allocated PCs" value={pcs.filter((p) => p.status === 'Allocated').length} icon={Monitor} tone="blue" to="/labs/reservations" />
        <KpiCard label="Open Maintenance" value={tickets.filter((t) => !['Resolved', 'Verified', 'Closed'].includes(t.status)).length} icon={Wrench} tone="purple" to="/maintenance" />
        <KpiCard label="License Alerts" value={licenses.filter((l) => l.status !== 'Active').length} icon={CheckSquare} tone="amber" to="/software" />
      </div>
    </div>
  );
}
