import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Download, FileSpreadsheet } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { exportTablePdf, exportToCsv, exportToExcel } from '@/services/document.service';

export const AnalyticsPage: React.FC = () => {
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.enrollments.toArray(), []) ?? [];
  const results = useLiveQuery(() => db.testResults.toArray(), []) ?? [];
  const questions = useLiveQuery(() => db.questions.toArray(), []) ?? [];

  const coursePerf = useMemo(
    () =>
      courses.slice(0, 10).map((c) => {
        const cEnr = enrollments.filter((e) => e.courseId === c.id);
        const avg = cEnr.length ? Math.round(cEnr.reduce((s, e) => s + e.progressPct, 0) / cEnr.length) : 0;
        return { code: c.code, avgProgress: avg, count: cEnr.length };
      }),
    [courses, enrollments]
  );

  const subjectPerf = useMemo(() => {
    const map = new Map<string, number>();
    questions.forEach((q) => map.set(q.subject, (map.get(q.subject) ?? 0) + 1));
    return Array.from(map.entries()).map(([subject, count]) => ({ subject, count }));
  }, [questions]);

  const passRate = results.length
    ? Math.round((results.filter((r) => r.passStatus === 'Pass').length / results.length) * 100)
    : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Learning & Examination Analytics"
        description={`Computed live from ${enrollments.length} enrollments, ${results.length} results, and ${questions.length} questions. Pass rate: ${passRate}%.`}
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Average Completion % by Course</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={coursePerf}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="avgProgress" name="Avg %" fill="#4338CA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <h3 className="text-sm font-semibold mb-3">Question Bank Coverage by Subject</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectPerf}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="subject" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Questions" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export const QuestionAnalyticsPage: React.FC = () => {
  const questions = useLiveQuery(() => db.questions.toArray(), []) ?? [];
  const summary = useMemo(() => {
    const byDiff = ['Easy', 'Moderate', 'Difficult', 'Expert'].map((d) => ({
      difficulty: d,
      count: questions.filter((q) => q.difficulty === d).length,
    }));
    return byDiff;
  }, [questions]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Question Performance Analytics"
        description="Difficulty distribution and question coverage. Insufficient evidence is preserved where responses are absent."
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {summary.map((s) => (
          <div key={s.difficulty} className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground">{s.difficulty}</p>
            <p className="text-2xl font-bold font-mono mt-1">{s.count}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ReportsCenterPage: React.FC = () => {
  const learners = useLiveQuery(() => db.learners.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.enrollments.toArray(), []) ?? [];
  const results = useLiveQuery(() => db.testResults.toArray(), []) ?? [];
  const certificates = useLiveQuery(() => db.certificates.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.sessionAttendance.toArray(), []) ?? [];

  const reports = [
    {
      title: 'Learner Directory Report',
      desc: `${learners.length} registered learners`,
      csv: () => exportToCsv('poeage-learner-report', learners.map((l) => ({ ID: l.learnerCode, Name: l.name, Email: l.email, Status: l.status }))),
      xlsx: () => exportToExcel('poeage-learner-report', 'Learners', learners.map((l) => ({ ID: l.learnerCode, Name: l.name, Email: l.email, Status: l.status }))),
      pdf: () => exportTablePdf('Learner Directory Report', `${learners.length} records`, ['ID', 'Name', 'Email', 'Status'], learners.slice(0, 100).map((l) => [l.learnerCode, l.name, l.email, l.status]), 'poeage-learner-report'),
    },
    {
      title: 'Course Enrollment Report',
      desc: `${enrollments.length} enrollments`,
      csv: () => exportToCsv('poeage-enrollment-report', enrollments.map((e) => ({ Code: e.enrollmentCode, Course: e.courseId, Progress: `${e.progressPct}%`, Status: e.status }))),
      xlsx: () => exportToExcel('poeage-enrollment-report', 'Enrollments', enrollments.map((e) => ({ Code: e.enrollmentCode, Course: e.courseId, Progress: e.progressPct, Status: e.status }))),
      pdf: () => exportTablePdf('Course Enrollment Report', `${enrollments.length} records`, ['Code', 'Course', 'Progress', 'Status'], enrollments.slice(0, 100).map((e) => [e.enrollmentCode, e.courseId, `${e.progressPct}%`, e.status]), 'poeage-enrollment-report'),
    },
    {
      title: 'Examination Results Report',
      desc: `${results.length} results`,
      csv: () => exportToCsv('poeage-results-report', results.map((r) => ({ Code: r.resultCode, Marks: `${r.obtainedMarks}/${r.maxMarks}`, Pct: `${r.percentage}%`, Grade: r.grade, Status: r.status }))),
      xlsx: () => exportToExcel('poeage-results-report', 'Results', results.map((r) => ({ Code: r.resultCode, Obtained: r.obtainedMarks, Max: r.maxMarks, Pct: r.percentage, Grade: r.grade, Status: r.status }))),
      pdf: () => exportTablePdf('Examination Results Report', `${results.length} records`, ['Code', 'Score', '%', 'Grade', 'Status'], results.slice(0, 100).map((r) => [r.resultCode, `${r.obtainedMarks}/${r.maxMarks}`, `${r.percentage}%`, r.grade, r.status]), 'poeage-results-report'),
    },
    {
      title: 'Certificates Issued Report',
      desc: `${certificates.length} certificates`,
      csv: () => exportToCsv('poeage-certificates-report', certificates.map((c) => ({ Number: c.certificateNumber, Learner: c.learnerName, Course: c.courseTitle, Issued: c.issueDate, Status: c.status }))),
      xlsx: () => exportToExcel('poeage-certificates-report', 'Certificates', certificates.map((c) => ({ Number: c.certificateNumber, Learner: c.learnerName, Course: c.courseTitle, Issued: c.issueDate, Status: c.status }))),
      pdf: () => exportTablePdf('Certificates Report', `${certificates.length} records`, ['Number', 'Learner', 'Course', 'Issued', 'Status'], certificates.slice(0, 100).map((c) => [c.certificateNumber, c.learnerName, c.courseTitle, c.issueDate, c.status]), 'poeage-certificates-report'),
    },
    {
      title: 'Session Attendance Report',
      desc: `${attendance.length} attendance entries`,
      csv: () => exportToCsv('poeage-attendance-report', attendance.slice(0, 500).map((a) => ({ Session: a.sessionId, Learner: a.learnerId, Status: a.attendanceStatus }))),
      xlsx: () => exportToExcel('poeage-attendance-report', 'Attendance', attendance.slice(0, 500).map((a) => ({ Session: a.sessionId, Learner: a.learnerId, Status: a.attendanceStatus }))),
      pdf: () => exportTablePdf('Session Attendance Report', `${attendance.length} records`, ['Session', 'Learner', 'Status'], attendance.slice(0, 100).map((a) => [a.sessionId, a.learnerId, a.attendanceStatus]), 'poeage-attendance-report'),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Reports Center" description="Export live institutional data as PDF, Excel (.xlsx), or CSV documents." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reports.map((r) => (
          <div key={r.title} className="rounded-lg border bg-card p-4 space-y-3">
            <div>
              <h3 className="text-sm font-semibold">{r.title}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{r.desc}</p>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t">
              <button onClick={r.pdf} className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-2.5 text-[11px] font-medium text-primary-foreground">
                <Download className="h-3 w-3" /> PDF
              </button>
              <button onClick={r.xlsx} className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-[11px] font-medium hover:bg-muted">
                <FileSpreadsheet className="h-3 w-3" /> Excel
              </button>
              <button onClick={r.csv} className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-[11px] font-medium hover:bg-muted">
                CSV
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
