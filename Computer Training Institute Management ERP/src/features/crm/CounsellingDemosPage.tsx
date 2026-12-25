import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR } from '@/utils/format';
import type { CounsellingAppointment, DemoSession } from '@/types/models';

export function CounsellingPage() {
  const rows = useLiveQuery(() => db.counselling.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const cols: ColumnDef<CounsellingAppointment>[] = [
    { key: 'studentName', header: 'Student' },
    { key: 'qualification', header: 'Qualification' },
    { key: 'careerInterest', header: 'Career Interest' },
    { key: 'recommendedCourseId', header: 'Recommended Course', render: (r) => courses.find((c) => c.id === r.recommendedCourseId)?.name ?? r.recommendedCourseId },
    { key: 'proposedFeePaise', header: 'Proposed Fee', render: (r) => <span className="font-mono-num">{formatINR(r.proposedFeePaise)}</span> },
    { key: 'appointmentDate', header: 'Appointment', render: (r) => formatDate(r.appointmentDate) },
    { key: 'outcome', header: 'Outcome', render: (r) => <StatusBadge status={r.outcome} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Technical Course Counselling" subtitle="Course recommendations, career paths, and prerequisite reviews (no guaranteed salary claims)." />
      <DataTable data={rows} columns={cols} exportFilename="poeage-counselling" />
    </div>
  );
}

import { db } from '@/database/db';

export function DemosPage() {
  const rows = useLiveQuery(() => db.demoSessions.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const trainers = useLiveQuery(() => db.trainers.toArray(), []) ?? [];
  const cols: ColumnDef<DemoSession>[] = [
    { key: 'topic', header: 'Demo Topic' },
    { key: 'courseId', header: 'Course', render: (r) => courses.find((c) => c.id === r.courseId)?.name ?? r.courseId },
    { key: 'trainerId', header: 'Trainer', render: (r) => trainers.find((t) => t.id === r.trainerId)?.name ?? r.trainerId },
    { key: 'date', header: 'Date & Time', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.date)} • {r.startTime}</span> },
    { key: 'availableSeats', header: 'Seats', render: (r) => <span className="font-mono-num">{r.registeredEnquiryIds.length}/{r.availableSeats}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Demo Class Management" subtitle="Schedule trial lab sessions, monitor seat capacity, and track conversion." />
      <DataTable data={rows} columns={cols} exportFilename="poeage-demos" />
    </div>
  );
}
