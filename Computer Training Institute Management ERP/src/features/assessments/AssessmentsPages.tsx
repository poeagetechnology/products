import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Play } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/format';
import type { Assessment, AssessmentAttempt, Question } from '@/types/models';

export function AssessmentsPage() {
  const navigate = useNavigate();
  const assessments = useLiveQuery(() => db.assessments.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const cols: ColumnDef<Assessment>[] = [
    { key: 'examCode', header: 'Exam Code', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.examCode}</span> },
    { key: 'title', header: 'Title' },
    { key: 'courseId', header: 'Course', render: (r) => courses.find((c) => c.id === r.courseId)?.code ?? r.courseId },
    { key: 'examType', header: 'Type', render: (r) => <StatusBadge status={r.examType} /> },
    { key: 'date', header: 'Date', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.date)}</span> },
    { key: 'durationMinutes', header: 'Duration', render: (r) => <span className="font-mono-num">{r.durationMinutes} min</span> },
    { key: 'maxMarks', header: 'Max / Pass', render: (r) => <span className="font-mono-num">{r.maxMarks} / {r.passMarks}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Player',
      render: (r) =>
        r.examType === 'Theory' ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/assessments/attempt/${r.id}`);
            }}
            className="inline-flex items-center gap-1 rounded bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white"
          >
            <Play className="h-3 w-3" /> Start Demo
          </button>
        ) : (
          <span className="text-[11px] text-[var(--text-secondary)]">Lab Rubric</span>
        ),
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Tests & Assessments" subtitle="Theory exams include a local persistent-timer player (not tamper-proof for high-stakes exams)." />
      <DataTable data={assessments} columns={cols} exportFilename="poeage-assessments" />
    </div>
  );
}

export function QuestionBankPage() {
  const questions = useLiveQuery(() => db.questions.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const cols: ColumnDef<Question>[] = [
    { key: 'questionCode', header: 'Code', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.questionCode}</span> },
    { key: 'courseId', header: 'Course', render: (r) => courses.find((c) => c.id === r.courseId)?.code ?? r.courseId },
    { key: 'type', header: 'Type' },
    { key: 'difficulty', header: 'Difficulty', render: (r) => <StatusBadge status={r.difficulty} /> },
    { key: 'content', header: 'Question' },
    { key: 'marks', header: 'Marks', render: (r) => <span className="font-mono-num">+{r.marks} / -{r.negativeMarks}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Question Bank" subtitle="Original validated educational questions supporting positive and negative marking." />
      <DataTable data={questions} columns={cols} exportFilename="poeage-question-bank" />
    </div>
  );
}

export function ResultsPage() {
  const attempts = useLiveQuery(() => db.assessmentAttempts.toArray(), []) ?? [];
  const assessments = useLiveQuery(() => db.assessments.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const cols: ColumnDef<AssessmentAttempt>[] = [
    { key: 'studentId', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.name ?? r.studentId },
    { key: 'assessmentId', header: 'Assessment', render: (r) => assessments.find((a) => a.id === r.assessmentId)?.title ?? r.assessmentId },
    { key: 'score', header: 'Score', render: (r) => <span className="font-mono-num font-semibold">{r.score ?? '—'} / {r.maxMarks}</span> },
    { key: 'percentage', header: '%', render: (r) => <span className="font-mono-num">{r.percentage !== undefined ? `${r.percentage}%` : '—'}</span> },
    { key: 'passed', header: 'Outcome', render: (r) => <StatusBadge status={r.passed ? 'Approved' : 'Pending'} /> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Published Assessment Results" subtitle="Pending evaluations remain pending rather than automatically receiving zero." />
      <DataTable data={attempts} columns={cols} exportFilename="poeage-results" />
    </div>
  );
}
