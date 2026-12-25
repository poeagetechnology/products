import { useLiveQuery } from 'dexie-react-hooks';
import { Award } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/format';
import { downloadCertificatePDF } from '@/services/pdf';
import type { Certificate, Project } from '@/types/models';

export function ProjectsPage() {
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const trainers = useLiveQuery(() => db.trainers.toArray(), []) ?? [];
  const cols: ColumnDef<Project>[] = [
    { key: 'projectCode', header: 'Code', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.projectCode}</span> },
    { key: 'title', header: 'Project Title' },
    { key: 'category', header: 'Category' },
    { key: 'courseId', header: 'Course', render: (r) => courses.find((c) => c.id === r.courseId)?.code ?? r.courseId },
    { key: 'mentorTrainerId', header: 'Mentor', render: (r) => trainers.find((t) => t.id === r.mentorTrainerId)?.name ?? r.mentorTrainerId },
    { key: 'awardedMarks', header: 'Score', render: (r) => <span className="font-mono-num">{r.awardedMarks !== undefined ? `${r.awardedMarks}/${r.maxMarks}` : 'Pending'}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Mini & Major Project Management" subtitle="Applied student projects, milestones, rubrics, and portfolio records." />
      <DataTable data={projects} columns={cols} exportFilename="poeage-projects" />
    </div>
  );
}

export function CertificatesPage() {
  const certs = useLiveQuery(() => db.certificates.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const cols: ColumnDef<Certificate>[] = [
    { key: 'certificateNo', header: 'Certificate No', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.certificateNo}</span> },
    { key: 'studentId', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.name ?? r.studentId },
    { key: 'courseId', header: 'Course', render: (r) => courses.find((c) => c.id === r.courseId)?.name ?? r.courseId },
    { key: 'type', header: 'Type' },
    { key: 'grade', header: 'Grade', render: (r) => <span className="font-mono-num font-bold">{r.grade}</span> },
    { key: 'issueDate', header: 'Issued', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.issueDate)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'PDF',
      render: (r) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            downloadCertificatePDF(
              r,
              students.find((s) => s.id === r.studentId),
              courses.find((c) => c.id === r.courseId)
            );
          }}
          className="inline-flex items-center gap-1 rounded bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-800"
        >
          <Award className="h-3 w-3" /> PDF
        </button>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Certificate Management" subtitle="Generate downloadable DEMO PDF certificates. Does not claim external accreditation or government affiliation." />
      <DataTable data={certs} columns={cols} exportFilename="poeage-certificates" />
    </div>
  );
}
