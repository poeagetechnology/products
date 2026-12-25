import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, CreditCard } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/format';
import { downloadStudentIdCardPDF } from '@/services/pdf';
import type { Student } from '@/types/models';

export function StudentsPage() {
  const { activeBranchId } = useAppStore();
  const navigate = useNavigate();
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.enrollments.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = useMemo(
    () =>
      students.filter(
        (s) =>
          (activeBranchId === 'ALL' || s.branchId === activeBranchId) &&
          (statusFilter === 'ALL' || s.academicStatus === statusFilter)
      ),
    [students, activeBranchId, statusFilter]
  );

  const getPrimaryCourse = (sid: string) => {
    const enr = enrollments.find((e) => e.studentId === sid);
    return courses.find((c) => c.id === enr?.courseId)?.name ?? '—';
  };
  const getBranch = (bid: string) => branches.find((b) => b.id === bid)?.city ?? bid;

  const columns: ColumnDef<Student>[] = [
    { key: 'studentId', header: 'Student ID', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.studentId}</span> },
    { key: 'name', header: 'Name', render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-[11px] text-[var(--text-secondary)]">{r.mobile}</p></div> },
    { key: 'branchId', header: 'Branch', render: (r) => getBranch(r.branchId) },
    { key: 'course', header: 'Primary Course', render: (r) => <span className="text-xs">{getPrimaryCourse(r.id)}</span>, sortValue: (r) => getPrimaryCourse(r.id) },
    { key: 'admissionDate', header: 'Admitted', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.admissionDate)}</span> },
    { key: 'academicStatus', header: 'Academic', render: (r) => <StatusBadge status={r.academicStatus} /> },
    { key: 'careerStatus', header: 'Career', render: (r) => <StatusBadge status={r.careerStatus} /> },
    {
      key: 'actions',
      header: 'ID Card',
      render: (r) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            downloadStudentIdCardPDF(r, getPrimaryCourse(r.id), getBranch(r.branchId));
          }}
          className="inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium hover:border-blue-400"
        >
          <CreditCard className="h-3 w-3" />
          PDF
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Student Directory"
        subtitle="Academic status is tracked separately from employment/placement status."
        actions={
          <Link
            to="/students/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" />
            New Admission
          </Link>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search student ID, name, mobile..."
        searchKeys={(r) => `${r.studentId} ${r.name} ${r.mobile} ${getPrimaryCourse(r.id)}`}
        onRowClick={(r) => navigate(`/students/${r.id}`)}
        exportFilename="poeage-students"
        toolbarExtra={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Academic Statuses</option>
            {['Active', 'On Hold', 'Course Completed', 'Alumni', 'Withdrawn'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        }
      />
    </div>
  );
}

export function EnrollmentsPage() {
  const enrollments = useLiveQuery(() => db.enrollments.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];

  const cols: ColumnDef<any>[] = [
    { key: 'id', header: 'Enrollment', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.id}</span> },
    { key: 'studentId', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.name ?? r.studentId },
    { key: 'courseId', header: 'Course', render: (r) => courses.find((c) => c.id === r.courseId)?.name ?? r.courseId },
    { key: 'courseVersion', header: 'Version' },
    { key: 'batchId', header: 'Batch', render: (r) => batches.find((b) => b.id === r.batchId)?.code ?? '—' },
    { key: 'theoryProgressPct', header: 'Theory %', render: (r) => <span className="font-mono-num">{r.theoryProgressPct}%</span> },
    { key: 'practicalHoursVerified', header: 'Practical Hrs', render: (r) => <span className="font-mono-num">{r.practicalHoursVerified} hrs</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Course Enrollments" subtitle="Each enrollment preserves original course version and applicable fee terms." />
      <DataTable data={enrollments} columns={cols} exportFilename="poeage-enrollments" />
    </div>
  );
}
