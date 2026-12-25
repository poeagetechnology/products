import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Maximize2,
  RotateCcw,
  Save,
  Send,
} from 'lucide-react';
import { db } from '@/database/db';
import { MathText } from '@/components/common/MathText';
import { getRemainingSeconds } from '@/services/timer.service';
import { finalizeAttempt } from '@/services/attempt.service';
import { formatSeconds } from '@/utils';

export const ExamPlayerPage: React.FC = () => {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();

  const attempt = useLiveQuery(() => (attemptId ? db.examAttempts.get(attemptId) : undefined), [attemptId]);
  const exam = useLiveQuery(() => (attempt ? db.examinations.get(attempt.examId) : undefined), [attempt?.examId]);
  const learner = useLiveQuery(() => (attempt ? db.learners.get(attempt.learnerId) : undefined), [attempt?.learnerId]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saveLabel, setSaveLabel] = useState('Saved locally');

  // Restore saved index once
  useEffect(() => {
    if (attempt && attempt.currentQuestionIndex >= 0) {
      setCurrentIdx(attempt.currentQuestionIndex);
    }
  }, [attempt?.id]);

  // Persistent deadline countdown
  useEffect(() => {
    if (!attempt || attempt.status !== 'In Progress') return;
    const tick = () => {
      const rem = getRemainingSeconds(attempt.effectiveDeadline);
      setRemainingSec(rem);
      if (rem <= 0) {
        finalizeAttempt(attempt.id, 'time_expired').then(({ result }) => {
          toast.warning('Time expired. Your examination has been finalized.');
          navigate(`/results/${result.id}`, { replace: true });
        });
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [attempt?.id, attempt?.effectiveDeadline, attempt?.status, navigate]);

  const orderedSnapshots = useMemo(() => {
    if (!attempt || !exam) return [];
    const map = new Map(exam.questionSnapshots.map((s) => [s.snapshotId, s]));
    return attempt.questionOrder.map((sid) => map.get(sid)).filter(Boolean) as typeof exam.questionSnapshots;
  }, [attempt, exam]);

  if (!attempt || !exam) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">Loading examination player...</div>;
  }

  if (attempt.status !== 'In Progress') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <CheckCircle2 className="h-12 w-12 text-emerald-600" />
        <h1 className="text-xl font-bold">Attempt Already Submitted</h1>
        <p className="text-sm text-muted-foreground">This examination attempt ({attempt.attemptCode}) is locked ({attempt.status}).</p>
        <button onClick={() => navigate('/results')} className="h-9 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground">
          View Results
        </button>
      </div>
    );
  }

  const currentSnap = orderedSnapshots[currentIdx];
  const currentResponse = currentSnap ? attempt.responses[currentSnap.snapshotId] : undefined;
  const isMarked = currentSnap ? !!attempt.reviewFlags[currentSnap.snapshotId] : false;

  const displayOptions = currentSnap
    ? (() => {
        const order = attempt.optionOrderMap[currentSnap.snapshotId];
        if (!order?.length) return currentSnap.options;
        const optMap = new Map(currentSnap.options.map((o) => [o.id, o]));
        return order.map((oid) => optMap.get(oid)).filter(Boolean) as typeof currentSnap.options;
      })()
    : [];

  const updateResponse = async (value: any) => {
    if (!currentSnap) return;
    setSaveLabel('Saving...');
    const now = new Date().toISOString();
    await db.examAttempts.update(attempt.id, {
      responses: { ...attempt.responses, [currentSnap.snapshotId]: value },
      visitedFlags: { ...attempt.visitedFlags, [currentSnap.snapshotId]: true },
      lastSavedAt: now,
      updatedAt: now,
    });
    setSaveLabel('Saved locally');
  };

  const clearResponse = async () => {
    if (!currentSnap) return;
    const next = { ...attempt.responses };
    delete next[currentSnap.snapshotId];
    await db.examAttempts.update(attempt.id, { responses: next, updatedAt: new Date().toISOString() });
  };

  const toggleReview = async () => {
    if (!currentSnap) return;
    await db.examAttempts.update(attempt.id, {
      reviewFlags: { ...attempt.reviewFlags, [currentSnap.snapshotId]: !isMarked },
      updatedAt: new Date().toISOString(),
    });
  };

  const goTo = async (idx: number) => {
    if (idx < 0 || idx >= orderedSnapshots.length) return;
    setCurrentIdx(idx);
    const snap = orderedSnapshots[idx];
    await db.examAttempts.update(attempt.id, {
      currentQuestionIndex: idx,
      visitedFlags: { ...attempt.visitedFlags, [snap.snapshotId]: true },
    });
  };

  const confirmSubmit = async () => {
    setSubmitting(true);
    try {
      const { result } = await finalizeAttempt(attempt.id, 'manual_submit');
      toast.success('Examination submitted successfully!');
      navigate(`/results/${result.id}`, { replace: true });
    } catch (err: any) {
      toast.error(err?.message ?? 'Submission failed');
      setSubmitting(false);
    }
  };

  const answeredCount = orderedSnapshots.filter((s) => {
    const r = attempt.responses[s.snapshotId];
    return r !== undefined && r !== null && r !== '' && (!Array.isArray(r) || r.length > 0);
  }).length;
  const reviewCount = orderedSnapshots.filter((s) => !!attempt.reviewFlags[s.snapshotId]).length;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Focused Header */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b bg-card px-4 py-2.5 shadow-sm">
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-bold truncate">{exam.title}</h1>
          <p className="text-[11px] text-muted-foreground font-mono">
            {learner?.name ?? attempt.learnerId} • {attempt.attemptCode} •{' '}
            <span className="inline-flex items-center gap-1 text-emerald-600"><Save className="h-3 w-3" /> {saveLabel}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-sm font-bold tabular-nums ${
              remainingSec <= 300 ? 'border-red-300 bg-red-50 text-red-700 animate-pulse' : 'bg-muted/40 text-foreground'
            }`}
          >
            <Clock className="h-4 w-4" />
            {formatSeconds(remainingSec)}
          </div>
          <button
            type="button"
            onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}
            className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-md border hover:bg-muted"
            title="Enter fullscreen"
            aria-label="Enter fullscreen"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setShowSubmitModal(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Send className="h-3.5 w-3.5" /> Submit
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 max-w-[1440px] w-full mx-auto">
        {/* Question Canvas */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-4">
          {currentSnap && (
            <div className="flex-1 rounded-xl border bg-card p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-2 border-b pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="rounded bg-primary/10 px-2.5 py-0.5 text-xs font-bold font-mono text-primary">
                    Q{currentIdx + 1} of {orderedSnapshots.length}
                  </span>
                  <span className="text-[11px] font-mono uppercase text-muted-foreground">
                    {currentSnap.type.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-emerald-700 font-semibold">+{currentSnap.positiveMarks}</span>
                  {exam.allowNegativeMarking && currentSnap.negativeMarks > 0 && (
                    <span className="text-red-600">-{currentSnap.negativeMarks}</span>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-base font-medium leading-relaxed text-foreground">{currentSnap.content}</p>
                {currentSnap.mathExpression && (
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <MathText expression={currentSnap.mathExpression} displayMode />
                  </div>
                )}
              </div>

              {/* Response Inputs */}
              <div className="space-y-2.5 pt-1">
                {currentSnap.type === 'single_mcq' &&
                  displayOptions.map((opt, oi) => {
                    const checked = currentResponse === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer transition-colors ${
                          checked ? 'border-primary bg-primary/5' : 'hover:bg-muted/40'
                        }`}
                      >
                        <input
                          type="radio"
                          name={currentSnap.snapshotId}
                          checked={checked}
                          onChange={() => updateResponse(opt.id)}
                          className="mt-1"
                        />
                        <span className="text-sm">
                          <strong className="font-mono mr-1.5">{String.fromCharCode(65 + oi)}.</strong>
                          {opt.text}
                        </span>
                      </label>
                    );
                  })}

                {currentSnap.type === 'multiple_mcq' &&
                  displayOptions.map((opt, oi) => {
                    const selectedArr: string[] = Array.isArray(currentResponse) ? currentResponse : [];
                    const checked = selectedArr.includes(opt.id);
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer transition-colors ${
                          checked ? 'border-primary bg-primary/5' : 'hover:bg-muted/40'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = checked
                              ? selectedArr.filter((id) => id !== opt.id)
                              : [...selectedArr, opt.id];
                            updateResponse(next);
                          }}
                          className="mt-1"
                        />
                        <span className="text-sm">
                          <strong className="font-mono mr-1.5">{String.fromCharCode(65 + oi)}.</strong>
                          {opt.text}
                        </span>
                      </label>
                    );
                  })}

                {currentSnap.type === 'true_false' && (
                  <div className="flex gap-3">
                    {[true, false].map((val) => (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() => updateResponse(val)}
                        className={`flex-1 rounded-lg border py-3 text-sm font-medium transition-colors ${
                          currentResponse === val ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-muted/40'
                        }`}
                      >
                        {val ? 'True' : 'False'}
                      </button>
                    ))}
                  </div>
                )}

                {currentSnap.type === 'numerical' && (
                  <input
                    type="number"
                    step="any"
                    value={currentResponse ?? ''}
                    onChange={(e) => updateResponse(e.target.value)}
                    placeholder="Enter numerical answer..."
                    className="h-11 w-full max-w-xs rounded-lg border bg-background px-3.5 text-base font-mono"
                  />
                )}

                {(currentSnap.type === 'descriptive' || currentSnap.type === 'short_answer' || currentSnap.type === 'fill_blank') && (
                  <textarea
                    rows={currentSnap.type === 'fill_blank' ? 2 : 7}
                    value={typeof currentResponse === 'string' ? currentResponse : ''}
                    onChange={(e) => updateResponse(e.target.value)}
                    placeholder="Type your response here..."
                    className="w-full rounded-lg border bg-background p-3.5 text-sm leading-relaxed"
                  />
                )}
              </div>
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3">
            <div className="flex items-center gap-2">
              <button
                onClick={toggleReview}
                className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium ${
                  isMarked ? 'border-purple-400 bg-purple-50 text-purple-700' : 'hover:bg-muted'
                }`}
              >
                <Flag className="h-3.5 w-3.5" /> {isMarked ? 'Unmark Review' : 'Mark for Review'}
              </button>
              <button
                onClick={clearResponse}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium hover:bg-muted"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={currentIdx <= 0}
                onClick={() => goTo(currentIdx - 1)}
                className="inline-flex h-9 items-center gap-1 rounded-md border px-3 text-xs font-medium disabled:opacity-40 hover:bg-muted"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                disabled={currentIdx >= orderedSnapshots.length - 1}
                onClick={() => goTo(currentIdx + 1)}
                className="inline-flex h-9 items-center gap-1 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground disabled:opacity-40 hover:bg-primary/90"
              >
                Save &amp; Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Question Palette */}
        <aside className="lg:col-span-4 xl:col-span-3 rounded-xl border bg-card p-4 flex flex-col gap-4 h-fit">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Question Palette</h2>
            <div className="grid grid-cols-5 gap-2 mt-3">
              {orderedSnapshots.map((s, idx) => {
                const r = attempt.responses[s.snapshotId];
                const answered = r !== undefined && r !== null && r !== '' && (!Array.isArray(r) || r.length > 0);
                const marked = !!attempt.reviewFlags[s.snapshotId];
                const visited = !!attempt.visitedFlags[s.snapshotId];
                const isCurrent = idx === currentIdx;

                let cls = 'bg-muted text-muted-foreground border-border';
                if (marked && answered) cls = 'bg-purple-600 text-white border-purple-700';
                else if (marked) cls = 'bg-purple-100 text-purple-800 border-purple-300';
                else if (answered) cls = 'bg-emerald-600 text-white border-emerald-700';
                else if (visited) cls = 'bg-amber-100 text-amber-800 border-amber-300';

                return (
                  <button
                    key={s.snapshotId}
                    type="button"
                    onClick={() => goTo(idx)}
                    aria-label={`Question ${idx + 1} ${answered ? 'answered' : 'unanswered'}${marked ? ' marked for review' : ''}`}
                    className={`h-9 rounded-md border font-mono text-xs font-semibold transition-all ${cls} ${
                      isCurrent ? 'ring-2 ring-primary ring-offset-1' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t pt-3 space-y-1.5 text-[11px] text-muted-foreground">
            <div className="flex justify-between"><span>Answered</span><strong className="font-mono text-emerald-700">{answeredCount}</strong></div>
            <div className="flex justify-between"><span>Unanswered</span><strong className="font-mono text-foreground">{orderedSnapshots.length - answeredCount}</strong></div>
            <div className="flex justify-between"><span>Marked for Review</span><strong className="font-mono text-purple-700">{reviewCount}</strong></div>
          </div>
        </aside>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold">Confirm Examination Submission</h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-md bg-muted/50 p-2.5"><p className="text-muted-foreground">Total Questions</p><p className="text-base font-bold font-mono">{orderedSnapshots.length}</p></div>
              <div className="rounded-md bg-emerald-50 p-2.5"><p className="text-emerald-700">Answered</p><p className="text-base font-bold font-mono text-emerald-800">{answeredCount}</p></div>
              <div className="rounded-md bg-amber-50 p-2.5"><p className="text-amber-700">Unanswered</p><p className="text-base font-bold font-mono text-amber-800">{orderedSnapshots.length - answeredCount}</p></div>
              <div className="rounded-md bg-purple-50 p-2.5"><p className="text-purple-700">Marked Review</p><p className="text-base font-bold font-mono text-purple-800">{reviewCount}</p></div>
            </div>
            <p className="text-xs text-muted-foreground">
              Once submitted, your attempt will be locked and objective responses will be evaluated immediately.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowSubmitModal(false)} className="h-9 rounded-md border px-4 text-xs font-medium">
                Return to Exam
              </button>
              <button
                disabled={submitting}
                onClick={confirmSubmit}
                className="h-9 rounded-md bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Confirm Submission'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
