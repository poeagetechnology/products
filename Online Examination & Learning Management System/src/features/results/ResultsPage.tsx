import React, { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle2, Download } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { generateResultPdf } from '@/services/document.service';
import { logActivity } from '@/services/activity.service';

export const ResultsPage: React.FC = () => {
  const navigate = useNavigate();
  const results = useLiveQuery(() => db.testResults.toArray(), []) ?? [];
  const learners = useLiveQuery(() => db.learners.toArray(), []) ?? [];
  const exams = useLiveQuery(() => db.examinations.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const lMap = new Map(learners.map((l) => [l.id, l.name]));
    const eMap = new Map(exams.map((e) => [e.id, e.title]));
    return results.map((r) => ({
      ...r,
      learnerName: lMap.get(r.learnerId) ?? r.learnerId,
      examTitle: eMap.get(r.examId) ?? r.examId,
    }));
  }, [results, learners, exams]);

  const publishResult = async (id: string, code: string) => {
    const now = new Date().toISOString();
    await db.testResults.update(id, { status: 'Published', publishedAt: now, approvedBy: 'Results Approver', updatedAt: now });
    await logActivity('Results', 'Published Result', code, `Approved and published result ${code}.`);
    toast.success(`Result ${code} published.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Results Processing & Publication"
        description={`${rows.length} examination results across evaluated, pending, approved, and published states.`}
      />
      <DataTable
        data={rows}
        exportFilename="poeage-results"
        onRowClick={(row) => navigate(`/results/${row.id}`)}
        columns={[
          { accessorKey: 'resultCode', header: 'Result ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'learnerName', header: 'Learner' },
          { accessorKey: 'examTitle', header: 'Examination' },
          { accessorKey: 'obtainedMarks', header: 'Score', cell: ({ row }) => <span className="font-mono">{row.original.obtainedMarks}/{row.original.maxMarks}</span> },
          { accessorKey: 'percentage', header: '%', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}%</span> },
          { accessorKey: 'grade', header: 'Grade', cell: ({ getValue }) => <span className="font-mono font-semibold">{String(getValue())}</span> },
          { accessorKey: 'passStatus', header: 'Pass', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          {
            id: 'actions',
            header: 'Action',
            cell: ({ row }) =>
              row.original.status === 'Evaluated' || row.original.status === 'Approved' ? (
                <button
                  onClick={(e) => { e.stopPropagation(); publishResult(row.original.id, row.original.resultCode); }}
                  className="inline-flex h-7 items-center gap-1 rounded bg-emerald-600 px-2 text-[11px] font-medium text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3 w-3" /> Publish
                </button>
              ) : null,
          },
        ]}
      />
    </div>
  );
};

export const ResultDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const result = useLiveQuery(() => (id ? db.testResults.get(id) : undefined), [id]);
  const learner = useLiveQuery(() => (result ? db.learners.get(result.learnerId) : undefined), [result?.learnerId]);
  const exam = useLiveQuery(() => (result ? db.examinations.get(result.examId) : undefined), [result?.examId]);
  const attempt = useLiveQuery(() => (result ? db.examAttempts.get(result.attemptId) : undefined), [result?.attemptId]);

  if (!result) {
    return <div className="p-10 text-center text-sm text-muted-foreground">Result record not found or loading...</div>;
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <Link to="/results" className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Results
      </Link>
      <PageHeader
        title={`Result Report: ${result.resultCode}`}
        description={`${exam?.title ?? result.examId} • ${learner?.name ?? result.learnerId}`}
        badge={<StatusBadge status={result.status} />}
        actions={
          <button
            onClick={() => generateResultPdf(result, learner?.name ?? result.learnerId, exam?.title ?? result.examId)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground"
          >
            <Download className="h-3.5 w-3.5" /> Download PDF
          </button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Obtained Marks</p>
          <p className="text-2xl font-bold font-mono mt-1">{result.obtainedMarks}/{result.maxMarks}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Percentage</p>
          <p className="text-2xl font-bold font-mono mt-1 text-primary">{result.percentage}%</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Grade</p>
          <p className="text-2xl font-bold font-mono mt-1">{result.grade}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Accuracy</p>
          <p className="text-2xl font-bold font-mono mt-1 text-emerald-600">{result.accuracyPct}%</p>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-5 grid grid-cols-3 gap-4 text-center text-sm">
        <div><p className="text-emerald-600 text-xl font-bold font-mono">{result.correctCount}</p><p className="text-xs text-muted-foreground">Correct</p></div>
        <div><p className="text-red-600 text-xl font-bold font-mono">{result.incorrectCount}</p><p className="text-xs text-muted-foreground">Incorrect</p></div>
        <div><p className="text-muted-foreground text-xl font-bold font-mono">{result.unansweredCount}</p><p className="text-xs text-muted-foreground">Unanswered</p></div>
      </div>

      {exam && attempt && (
        <div className="rounded-lg border bg-card p-5 space-y-3">
          <h3 className="text-sm font-semibold">Question Review &amp; Explanations</h3>
          <div className="space-y-3">
            {exam.questionSnapshots.map((sn, idx) => {
              const userResp = attempt.responses[sn.snapshotId];
              return (
                <div key={sn.snapshotId} className="rounded-md border p-3.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Q{idx + 1}: {sn.content}</span>
                    <span className="font-mono text-muted-foreground">{sn.positiveMarks}m</span>
                  </div>
                  <p className="text-muted-foreground"><strong>Your Response:</strong> {userResp !== undefined ? String(userResp) : 'Unanswered'}</p>
                  <p className="text-emerald-700 dark:text-emerald-400"><strong>Explanation:</strong> {sn.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
