import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { CheckCircle2 } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { calculatePercentage, resolveGrade } from '@/services/grading.service';
import { logActivity } from '@/services/activity.service';
import { roundNumber } from '@/utils';

export const EvaluationsPage: React.FC = () => {
  const [filter, setFilter] = useState<'Pending' | 'All'>('Pending');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [marksInput, setMarksInput] = useState('');
  const [feedbackInput, setFeedbackInput] = useState('');

  const evals = useLiveQuery(() => db.questionEvaluations.toArray(), []) ?? [];
  const attempts = useLiveQuery(() => db.examAttempts.toArray(), []) ?? [];
  const exams = useLiveQuery(() => db.examinations.toArray(), []) ?? [];
  const learners = useLiveQuery(() => db.learners.toArray(), []) ?? [];

  const filtered = useMemo(
    () => (filter === 'Pending' ? evals.filter((e) => e.reviewStatus === 'Pending') : evals).slice(0, 100),
    [evals, filter]
  );

  const selected = filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? null;
  const selectedAttempt = selected ? attempts.find((a) => a.id === selected.attemptId) : undefined;
  const selectedExam = selected ? exams.find((e) => e.id === selected.examId) : undefined;
  const selectedSnap = selected && selectedExam
    ? selectedExam.questionSnapshots.find((s) => s.snapshotId === selected.snapshotId)
    : undefined;
  const selectedLearner = selected ? learners.find((l) => l.id === selected.learnerId) : undefined;

  const submitEvaluation = async () => {
    if (!selected || !selectedAttempt || !selectedExam) return;
    const score = Number(marksInput);
    if (!Number.isFinite(score) || score < 0 || score > selected.maxMarks) {
      toast.error(`Awarded marks must be between 0 and ${selected.maxMarks}.`);
      return;
    }

    const now = new Date().toISOString();
    await db.questionEvaluations.update(selected.id, {
      awardedMarks: score,
      feedback: feedbackInput.trim() || 'Evaluated against rubric criteria.',
      evaluatedAt: now,
      reviewStatus: 'Approved',
      updatedAt: now,
    });

    // Recalculate attempt & result
    const siblingEvals = await db.questionEvaluations.where('attemptId').equals(selectedAttempt.id).toArray();
    const stillPending = siblingEvals.some((e) => e.id !== selected.id && e.reviewStatus === 'Pending');
    const descMarks = siblingEvals.reduce(
      (s, e) => s + (e.id === selected.id ? score : e.awardedMarks ?? 0),
      0
    );
    const total = roundNumber(selectedAttempt.objectiveMarksObtained + descMarks, 2);
    const pct = calculatePercentage(Math.max(0, total), selectedExam.maxMarks);
    const grade = resolveGrade(pct);

    await db.examAttempts.update(selectedAttempt.id, {
      descriptiveMarksObtained: descMarks,
      totalMarksObtained: total,
      status: stillPending ? 'Pending Evaluation' : 'Evaluated',
      updatedAt: now,
    });

    const result = await db.testResults.where('attemptId').equals(selectedAttempt.id).first();
    if (result) {
      await db.testResults.update(result.id, {
        obtainedMarks: total,
        percentage: pct,
        passStatus: stillPending ? 'Pending' : pct >= selectedExam.passingPct ? 'Pass' : 'Fail',
        grade: stillPending ? '—' : grade.label,
        gradePoint: stillPending ? 0 : grade.gradePoint,
        status: stillPending ? 'Pending Evaluation' : 'Evaluated',
        updatedAt: now,
      });
    }

    await logActivity('Evaluation', 'Evaluated Response', selectedAttempt.attemptCode, `Awarded ${score}/${selected.maxMarks} marks.`);
    toast.success(`Saved evaluation (${score}/${selected.maxMarks}).`);
    setMarksInput('');
    setFeedbackInput('');
    setSelectedId(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Evaluation Queue (Descriptive & Rubric)"
        description="Pending descriptive responses remain unevaluated until explicitly scored by an evaluator."
        actions={
          <div className="inline-flex rounded-md border bg-card p-0.5 text-xs">
            <button onClick={() => setFilter('Pending')} className={`rounded px-3 py-1 ${filter === 'Pending' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
              Pending ({evals.filter((e) => e.reviewStatus === 'Pending').length})
            </button>
            <button onClick={() => setFilter('All')} className={`rounded px-3 py-1 ${filter === 'All' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
              All ({evals.length})
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 rounded-lg border bg-card p-2.5 max-h-[65vh] overflow-y-auto space-y-1.5">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-muted-foreground">No evaluation tasks in this filter.</p>
          ) : (
            filtered.map((ev) => {
              const lrn = learners.find((l) => l.id === ev.learnerId);
              return (
                <button
                  key={ev.id}
                  onClick={() => {
                    setSelectedId(ev.id);
                    setMarksInput(ev.awardedMarks !== null ? String(ev.awardedMarks) : '');
                    setFeedbackInput(ev.feedback ?? '');
                  }}
                  className={`w-full rounded-md border p-2.5 text-left transition-colors ${
                    selected?.id === ev.id ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{lrn?.name ?? ev.learnerId}</span>
                    <StatusBadge status={ev.reviewStatus} />
                  </div>
                  <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                    Max {ev.maxMarks} marks • {ev.awardedMarks !== null ? `Scored ${ev.awardedMarks}` : 'Pending'}
                  </p>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-8 rounded-lg border bg-card p-5 space-y-4">
          {!selected ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Select a submission to evaluate.</div>
          ) : (
            <>
              <div className="border-b pb-3 flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold">{selectedExam?.title ?? 'Examination'}</h3>
                  <p className="text-xs text-muted-foreground">
                    Candidate: {selectedLearner?.name ?? selected.learnerId} • Max Marks: {selected.maxMarks}
                  </p>
                </div>
                <StatusBadge status={selected.reviewStatus} />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Question</p>
                <p className="text-sm text-foreground">{selectedSnap?.content ?? 'Descriptive response prompt'}</p>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Candidate Answer</p>
                <div className="rounded-md border bg-muted/30 p-3.5 text-sm leading-relaxed">
                  {String(selectedAttempt?.responses[selected.snapshotId] ?? 'No response submitted.')}
                </div>
              </div>

              {selectedSnap?.explanation && (
                <div className="rounded-md border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
                  <strong>Expected Guidance:</strong> {selectedSnap.explanation}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t pt-4">
                <div>
                  <label className="text-xs font-medium block mb-1">Awarded Marks (0 – {selected.maxMarks})</label>
                  <input
                    type="number"
                    min={0}
                    max={selected.maxMarks}
                    step="0.5"
                    value={marksInput}
                    onChange={(e) => setMarksInput(e.target.value)}
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium block mb-1">Evaluator Feedback</label>
                  <input
                    value={feedbackInput}
                    onChange={(e) => setFeedbackInput(e.target.value)}
                    placeholder="Provide constructive evaluation feedback..."
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={submitEvaluation}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" /> Submit Evaluation
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
