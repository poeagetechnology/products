import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, Award, IndianRupee, ClipboardCheck, PlayCircle } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { KpiCard } from '@/components/common/KpiCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { calculateAttendancePercentage } from '@/services/business.service';
import { formatINR, formatPercent } from '@/utils/format';

export function StudentPortalPage() {
  const studentId = useAppStore((s) => s.demoStudentId);
  const student = useLiveQuery(() => db.students.get(studentId), [studentId]);
  const attendance = useLiveQuery(() => db.attendance.where('studentId').equals(studentId).toArray(), [studentId]) ?? [];
  const attempts = useLiveQuery(() => db.testAttempts.where('studentId').equals(studentId).toArray(), [studentId]) ?? [];
  const demands = useLiveQuery(() => db.feeDemands.where('studentId').equals(studentId).toArray(), [studentId]) ?? [];
  const lessons = useLiveQuery(() => db.lessons.toArray(), []) ?? [];
  const announcements = useLiveQuery(() => db.announcements.limit(3).toArray(), []) ?? [];

  const attPct = calculateAttendancePercentage(attendance);
  const duePaise = demands.reduce((s, d) => s + Math.max(0, d.netAmountPaise - d.paidAmountPaise), 0);
  const completedLessons = lessons.filter((l) => l.completedByStudentIds.includes(studentId)).length;
  const avgScore = attempts.length ? Number((attempts.reduce((s, a) => s + (a.scorePercent ?? 0), 0) / attempts.length).toFixed(1)) : null;

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Welcome, ${student?.name ?? 'Student'}`}
        description={`Student Portal • ${student?.studentNo ?? ''} • Scoped to personal learning records`}
        actions={
          <>
            <Link to="/learning/modules"><Button variant="outline" size="sm"><PlayCircle className="h-3.5 w-3.5" />Resume Learning</Button></Link>
            <Link to="/exams/tests"><Button size="sm"><Award className="h-3.5 w-3.5" />Attempt Test</Button></Link>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="My Attendance" value={formatPercent(attPct)} icon={ClipboardCheck} tone="mint" />
        <KpiCard label="Lessons Completed" value={completedLessons} sublabel="Across enrolled modules" icon={BookOpen} tone="primary" to="/learning/modules" />
        <KpiCard label="Average Test Score" value={formatPercent(avgScore)} sublabel={`${attempts.length} attempts`} icon={Award} tone="indigo" to="/exams/results" />
        <KpiCard label="Fee Balance" value={formatINR(duePaise)} icon={IndianRupee} tone={duePaise > 0 ? 'danger' : 'mint'} />
      </div>
      <div className="card-surface p-4">
        <h3 className="mb-2 font-display text-sm font-bold">Latest Announcements</h3>
        <div className="space-y-2">
          {announcements.map((a) => (
            <div key={a.id} className="flex items-start justify-between rounded-lg border border-[var(--border-color)] p-3 text-xs">
              <div><div className="font-semibold">{a.title}</div><div className="text-[var(--text-secondary)]">{a.body}</div></div>
              <StatusBadge status={a.priority} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FacultyPortalPage() {
  const facultyId = useAppStore((s) => s.demoFacultyId);
  const faculty = useLiveQuery(() => db.staff.get(facultyId), [facultyId]);
  const sessions = useLiveQuery(() => db.classSessions.where('facultyId').equals(facultyId).toArray(), [facultyId]) ?? [];
  const doubts = useLiveQuery(() => db.doubts.where('assignedFacultyId').equals(facultyId).toArray(), [facultyId]) ?? [];

  const completedHrs = (sessions.filter((s) => s.status === 'Completed').reduce((s, x) => s + x.actualDurationMinutes, 0) / 60).toFixed(1);
  return (
    <div className="space-y-4">
      <PageHeader title={`Faculty Portal – ${faculty?.name ?? 'Faculty'}`} description="Your classes, teaching hours, attendance marking, and student doubts." actions={<Link to="/attendance"><Button size="sm">Mark Attendance</Button></Link>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <KpiCard label="Delivered Hours" value={`${completedHrs} h`} icon={BookOpen} tone="primary" />
        <KpiCard label="Assigned Sessions" value={sessions.length} icon={ClipboardCheck} tone="indigo" to="/academics/sessions" />
        <KpiCard label="Pending Doubts" value={doubts.filter((d) => d.status !== 'Resolved').length} icon={Award} tone="coral" to="/academics/doubts" />
      </div>
    </div>
  );
}

export function CounsellorPortalPage() {
  const counsellor = useAppStore((s) => s.demoCounsellorName);
  const enquiries = useLiveQuery(() => db.enquiries.where('assignedCounsellor').equals(counsellor).toArray(), [counsellor]) ?? [];
  const followUps = useLiveQuery(() => db.followUps.where('assignedCounsellor').equals(counsellor).toArray(), [counsellor]) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title={`Counsellor Portal – ${counsellor}`} description="Your lead queue, pending follow-ups, and conversions." actions={<Link to="/crm/enquiries"><Button size="sm">Open Enquiries</Button></Link>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <KpiCard label="Assigned Leads" value={enquiries.length} icon={BookOpen} tone="primary" to="/crm/enquiries" />
        <KpiCard label="Pending Follow-ups" value={followUps.filter((f) => f.status !== 'Completed').length} icon={ClipboardCheck} tone="warning" to="/crm/follow-ups" />
        <KpiCard label="Confirmed Admissions" value={enquiries.filter((e) => e.stage === 'Admission Confirmed').length} icon={Award} tone="mint" to="/crm/pipeline" />
      </div>
    </div>
  );
}

export function ParentPortalPage() {
  const studentId = useAppStore((s) => s.demoStudentId);
  const student = useLiveQuery(() => db.students.get(studentId), [studentId]);
  const attendance = useLiveQuery(() => db.attendance.where('studentId').equals(studentId).toArray(), [studentId]) ?? [];
  const demands = useLiveQuery(() => db.feeDemands.where('studentId').equals(studentId).toArray(), [studentId]) ?? [];
  const attPct = calculateAttendancePercentage(attendance);
  const duePaise = demands.reduce((s, d) => s + Math.max(0, d.netAmountPaise - d.paidAmountPaise), 0);

  return (
    <div className="space-y-4">
      <PageHeader title="Parent & Guardian Portal" description={`Viewing linked student: ${student?.name ?? ''} (${student?.studentNo ?? ''}). Unrelated student records are hidden.`} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <KpiCard label="Attendance" value={formatPercent(attPct)} icon={ClipboardCheck} tone="mint" />
        <KpiCard label="Outstanding Fee" value={formatINR(duePaise)} icon={IndianRupee} tone={duePaise > 0 ? 'danger' : 'mint'} />
        <KpiCard label="Current Status" value={student?.status ?? 'Active'} icon={Award} tone="primary" />
      </div>
    </div>
  );
}
