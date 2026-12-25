import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils';

export const VirtualClassesPage: React.FC = () => {
  const sessions = useLiveQuery(() => db.learningSessions.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const cMap = new Map(courses.map((c) => [c.id, c.title]));
    const iMap = new Map(instructors.map((i) => [i.id, i.name]));
    return sessions.map((s) => ({
      ...s,
      courseTitle: cMap.get(s.courseId) ?? s.courseId,
      instructorName: iMap.get(s.instructorId) ?? '—',
    }));
  }, [sessions, courses, instructors]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Virtual Class Schedule"
        description="Scheduled learning sessions, meeting references, and recorded resources. (No simulated fake video calls.)"
      />
      <DataTable
        data={rows}
        exportFilename="poeage-class-schedule"
        columns={[
          { accessorKey: 'code', header: 'Session', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'title', header: 'Title' },
          { accessorKey: 'instructorName', header: 'Instructor' },
          { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => <span className="font-mono text-xs">{formatDate(String(getValue()))}</span> },
          { accessorKey: 'startTime', header: 'Time', cell: ({ row }) => <span className="font-mono text-xs">{row.original.startTime}–{row.original.endTime}</span> },
          { accessorKey: 'mode', header: 'Mode' },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
};

export const AttendancePage: React.FC = () => {
  const attendance = useLiveQuery(() => db.sessionAttendance.toArray(), []) ?? [];
  const learners = useLiveQuery(() => db.learners.toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.learningSessions.toArray(), []) ?? [];

  const summary = useMemo(() => {
    const total = attendance.length || 1;
    const present = attendance.filter((a) => a.attendanceStatus === 'Present').length;
    const late = attendance.filter((a) => a.attendanceStatus === 'Late').length;
    const absent = attendance.filter((a) => a.attendanceStatus === 'Absent').length;
    return { total: attendance.length, present, late, absent, pct: Math.round(((present + late) / total) * 100) };
  }, [attendance]);

  const rows = useMemo(() => {
    const lMap = new Map(learners.map((l) => [l.id, l.name]));
    const sMap = new Map(sessions.map((s) => [s.id, s.title]));
    return attendance.slice(0, 400).map((a) => ({
      ...a,
      learnerName: lMap.get(a.learnerId) ?? a.learnerId,
      sessionTitle: sMap.get(a.sessionId) ?? a.sessionId,
    }));
  }, [attendance, learners, sessions]);

  return (
    <div className="space-y-5">
      <PageHeader title="Session Attendance" description={`Overall attendance rate: ${summary.pct}% (${summary.total} recorded entries).`} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border bg-card p-3.5"><p className="text-xs text-muted-foreground">Present</p><p className="text-xl font-bold font-mono text-emerald-600">{summary.present}</p></div>
        <div className="rounded-lg border bg-card p-3.5"><p className="text-xs text-muted-foreground">Late</p><p className="text-xl font-bold font-mono text-amber-600">{summary.late}</p></div>
        <div className="rounded-lg border bg-card p-3.5"><p className="text-xs text-muted-foreground">Absent</p><p className="text-xl font-bold font-mono text-red-600">{summary.absent}</p></div>
        <div className="rounded-lg border bg-card p-3.5"><p className="text-xs text-muted-foreground">Rate</p><p className="text-xl font-bold font-mono text-primary">{summary.pct}%</p></div>
      </div>
      <DataTable
        data={rows}
        exportFilename="poeage-attendance"
        columns={[
          { accessorKey: 'learnerName', header: 'Learner' },
          { accessorKey: 'sessionTitle', header: 'Session' },
          { accessorKey: 'recordedAt', header: 'Recorded', cell: ({ getValue }) => <span className="font-mono text-xs">{formatDate(String(getValue()))}</span> },
          { accessorKey: 'attendanceStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
};

export const CalendarPage: React.FC = () => {
  const events = useLiveQuery(() => db.calendarEvents.orderBy('startDate').toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Academic Calendar" description="Unified schedule of examinations, classes, and assignment deadlines." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {events.map((ev) => (
          <div key={ev.id} className="rounded-lg border bg-card p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded bg-primary/10 text-primary px-2 py-0.5 text-[10px] font-medium">{ev.category}</span>
              <span className="text-[11px] font-mono text-muted-foreground">{formatDate(ev.startDate)}</span>
            </div>
            <p className="text-sm font-semibold">{ev.title}</p>
            <p className="text-[11px] text-muted-foreground font-mono">Ends: {formatDate(ev.endDate)}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
