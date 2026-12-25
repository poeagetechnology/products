import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Code2 } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/format';
import type {
  AttendanceRecord,
  LearningMaterial,
  PracticalExercise,
  StudentDoubt,
  TrainingSession,
} from '@/types/models';

export function TrainingSessionsPage() {
  const sessions = useLiveQuery(() => db.trainingSessions.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const trainers = useLiveQuery(() => db.trainers.toArray(), []) ?? [];
  const cols: ColumnDef<TrainingSession>[] = [
    { key: 'sessionNo', header: 'Session', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.sessionNo}</span> },
    { key: 'topicName', header: 'Topic' },
    { key: 'batchId', header: 'Batch', render: (r) => batches.find((b) => b.id === r.batchId)?.code ?? r.batchId },
    { key: 'trainerId', header: 'Trainer', render: (r) => trainers.find((t) => t.id === r.trainerId)?.name ?? r.trainerId },
    { key: 'sessionType', header: 'Type', render: (r) => <StatusBadge status={r.sessionType} /> },
    { key: 'date', header: 'Date & Time', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.date)} • {r.startTime}–{r.endTime}</span> },
    { key: 'hours', header: 'Delivered / Planned', render: (r) => <span className="font-mono-num text-xs">{r.deliveredHours} / {r.plannedHours} hrs</span>, sortValue: (r) => r.deliveredHours },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Theory & Practical Sessions" subtitle="Scheduled hours are never automatically counted as delivered hours." />
      <DataTable data={sessions} columns={cols} exportFilename="poeage-training-sessions" />
    </div>
  );
}

export function AttendancePage() {
  const records = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const cols: ColumnDef<AttendanceRecord>[] = [
    { key: 'date', header: 'Date', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.date)}</span> },
    { key: 'studentId', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.name ?? r.studentId },
    { key: 'batchId', header: 'Batch', render: (r) => batches.find((b) => b.id === r.batchId)?.code ?? r.batchId },
    { key: 'sessionType', header: 'Type' },
    { key: 'verifiedMinutes', header: 'Verified Mins', render: (r) => <span className="font-mono-num">{r.verifiedMinutes}m</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Student Attendance Register" subtitle="Theory and practical attendance logs with verified training minutes." />
      <DataTable data={records} columns={cols} exportFilename="poeage-attendance" />
    </div>
  );
}

export function PracticalExercisesPage() {
  const navigate = useNavigate();
  const exercises = useLiveQuery(() => db.exercises.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const cols: ColumnDef<PracticalExercise>[] = [
    { key: 'exerciseCode', header: 'Code', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.exerciseCode}</span> },
    { key: 'title', header: 'Exercise Title' },
    { key: 'courseId', header: 'Course', render: (r) => courses.find((c) => c.id === r.courseId)?.code ?? r.courseId },
    { key: 'language', header: 'Language', render: (r) => <span className="font-mono uppercase text-xs font-semibold">{r.language}</span> },
    { key: 'difficulty', header: 'Difficulty', render: (r) => <StatusBadge status={r.difficulty} /> },
    { key: 'maxMarks', header: 'Marks', render: (r) => <span className="font-mono-num">{r.maxMarks}</span> },
    {
      key: 'actions',
      header: 'Workspace',
      render: (r) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/practicals/${r.id}/workspace`);
          }}
          className="inline-flex items-center gap-1 rounded bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-800"
        >
          <Code2 className="h-3 w-3" /> Open IDE
        </button>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Practical Exercise Library" subtitle="Launch any exercise directly in the CodeMirror 6 workspace." />
      <DataTable data={exercises} columns={cols} exportFilename="poeage-exercises" />
    </div>
  );
}

export function LearningMaterialsPage() {
  const materials = useLiveQuery(() => db.learningMaterials.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const cols: ColumnDef<LearningMaterial>[] = [
    { key: 'title', header: 'Learning Asset' },
    { key: 'courseId', header: 'Course', render: (r) => courses.find((c) => c.id === r.courseId)?.code ?? r.courseId },
    { key: 'moduleName', header: 'Module' },
    { key: 'resourceType', header: 'Type', render: (r) => <StatusBadge status={r.resourceType} /> },
    { key: 'durationOrPages', header: 'Length' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Learning Management System (LMS)" subtitle="Structured course notes, worksheets, recorded walkthroughs, and code references." />
      <DataTable data={materials} columns={cols} exportFilename="poeage-learning-materials" />
    </div>
  );
}

export function DoubtsPage() {
  const doubts = useLiveQuery(() => db.doubts.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const cols: ColumnDef<StudentDoubt>[] = [
    { key: 'studentId', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.name ?? r.studentId },
    { key: 'courseId', header: 'Course', render: (r) => courses.find((c) => c.id === r.courseId)?.code ?? r.courseId },
    { key: 'question', header: 'Technical Question' },
    { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Technical Doubts Queue" subtitle="Track student coding questions and trainer responses without external AI dependencies." />
      <DataTable data={doubts} columns={cols} exportFilename="poeage-doubts" />
    </div>
  );
}
