import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Clock, Flag, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { evaluateTestAttempt } from '@/services/business.service';
import { Button, inputCls } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

export function TestPlayerPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number>(0);

  const attempt = useLiveQuery(() => (attemptId ? db.testAttempts.get(attemptId) : undefined), [attemptId]);
  const test = useLiveQuery(() => (attempt ? db.tests.get(attempt.testId) : undefined), [attempt?.testId]);

  const handleSubmit = async (auto = false) => {
    if (!attempt || !test || attempt.status === 'Evaluated' || attempt.status === 'Submitted') return;
    const result = evaluateTestAttempt(test.questionSnapshots, attempt.responses, test.negativeMarkingEnabled);
    await db.testAttempts.update(attempt.id, {
      status: 'Evaluated',
      submittedAt: new Date().toISOString(),
      obtainedMarks: result.obtainedMarks,
      correctCount: result.correctCount,
      incorrectCount: result.incorrectCount,
      unansweredCount: result.unansweredCount,
      pendingEvaluationCount: result.pendingEvaluationCount,
      accuracyPercent: result.accuracyPercent ?? undefined,
      attemptRatePercent: result.attemptRatePercent ?? undefined,
      scorePercent: result.scorePercent ?? undefined,
      resultStatus: result.pendingEvaluationCount > 0 ? 'Pending Evaluation' : 'Published',
    });
    toast.success(auto ? 'Time expired — test auto-submitted and evaluated!' : `Test submitted! Score: ${result.obtainedMarks}/${result.maxMarks}`);
    navigate('/exams/results');
  };

  useEffect(() => {
    if (!attempt || !test || attempt.status !== 'In Progress') return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(attempt.deadlineAt).getTime() - Date.now()) / 1000));
      setRemainingSec(diff);
      if (diff === 0) {
        void handleSubmit(true);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt?.deadlineAt, attempt?.status, test?.id]);

  if (!attempt || !test) {
    return <div className="py-12 text-center text-sm text-[var(--text-secondary)]">Loading examination player…</div>;
  }

  if (attempt.status === 'Evaluated') {
    return (
      <div className="card-surface mx-auto max-w-lg p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h2 className="mt-2 font-display text-lg font-bold">Attempt Already Submitted</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Score: <strong className="font-num text-[var(--text-primary)]">{attempt.obtainedMarks} / {attempt.maxMarks}</strong> ({attempt.scorePercent}%)
        </p>
        <Link to="/exams/results" className="mt-4 inline-block"><Button>View Results & Ranks</Button></Link>
      </div>
    );
  }

  const questions = test.questionSnapshots;
  const q = questions[currentIdx];
  const resp = attempt.responses[q.questionId] ?? '';
  const isMarked = attempt.markedForReview.includes(q.questionId);
  const answeredCount = questions.filter((item) => (attempt.responses[item.questionId] ?? '').trim().length > 0).length;
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;

  const setResponse = async (val: string) => {
    const nextResp = { ...attempt.responses, [q.questionId]: val };
    const nextVisited = attempt.visitedIds.includes(q.questionId) ? attempt.visitedIds : [...attempt.visitedIds, q.questionId];
    await db.testAttempts.update(attempt.id, { responses: nextResp, visitedIds: nextVisited, updatedAt: new Date().toISOString() });
  };

  const toggleReview = async () => {
    const next = isMarked ? attempt.markedForReview.filter((x) => x !== q.questionId) : [...attempt.markedForReview, q.questionId];
    await db.testAttempts.update(attempt.id, { markedForReview: next });
  };

  return (
    <div className="space-y-4">
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div>
          <h1 className="font-display text-base font-bold text-[var(--text-primary)]">{test.name}</h1>
          <p className="text-[11px] text-[var(--text-secondary)]">Question {currentIdx + 1} of {questions.length} • {test.negativeMarkingEnabled ? 'Negative marking active (-1)' : 'No negative marking'}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-num text-sm font-bold ${remainingSec < 120 ? 'bg-red-500/15 text-[#DC2626]' : 'bg-[var(--primary)]/12 text-[var(--primary)]'}`}>
            <Clock className="h-4 w-4" />
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </div>
          <Button variant="success" size="sm" onClick={() => setConfirmOpen(true)}>Submit Test</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <div className="card-surface flex flex-col justify-between p-5 lg:col-span-3">
          <div>
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--primary)]">Question {currentIdx + 1} • {q.topicName}</span>
              <span className="font-num text-[var(--text-secondary)]">+{q.marks} / -{test.negativeMarkingEnabled ? q.negativeMarks : 0}</span>
            </div>
            <p className="text-sm font-medium leading-relaxed text-[var(--text-primary)]">{q.text}</p>

            <div className="mt-5 space-y-2.5">
              {q.type === 'numerical' ? (
                <div className="max-w-xs">
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Enter Numerical Answer</label>
                  <input className={inputCls} value={resp} onChange={(e) => setResponse(e.target.value)} placeholder="Type value…" />
                </div>
              ) : (
                q.options.map((opt) => {
                  const selected = resp === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setResponse(opt.id)}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3 text-left text-sm transition-colors ${
                        selected
                          ? 'border-[var(--primary)] bg-[var(--primary)]/10 font-semibold text-[var(--primary)]'
                          : 'border-[var(--border-color)] hover:bg-[var(--bg)]'
                      }`}
                    >
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${selected ? 'bg-[var(--primary)] text-white' : 'bg-[var(--bg)] text-[var(--text-secondary)]'}`}>
                        {opt.id}
                      </span>
                      <span>{opt.text}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-4">
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={toggleReview}>
                <Flag className={`h-3.5 w-3.5 ${isMarked ? 'text-amber-500' : ''}`} />
                {isMarked ? 'Unmark Review' : 'Mark for Review'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setResponse('')}>Clear</Button>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={currentIdx === 0} onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}>
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </Button>
              <Button size="sm" disabled={currentIdx === questions.length - 1} onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}>
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>

        <div className="card-surface h-fit p-4">
          <h3 className="mb-3 font-display text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">Question Palette</h3>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((item, idx) => {
              const ans = (attempt.responses[item.questionId] ?? '').trim().length > 0;
              const rev = attempt.markedForReview.includes(item.questionId);
              return (
                <button
                  key={item.questionId}
                  onClick={() => setCurrentIdx(idx)}
                  className={`font-num flex h-9 cursor-pointer items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                    idx === currentIdx
                      ? 'ring-2 ring-[var(--primary)] ring-offset-1'
                      : ''
                  } ${
                    rev
                      ? 'border-purple-500 bg-purple-600 text-white'
                      : ans
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-[var(--border-color)] bg-[var(--bg)] text-[var(--text-secondary)]'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-4 space-y-1 text-[11px] text-[var(--text-secondary)]">
            <div>Answered: <strong className="font-num text-[var(--text-primary)]">{answeredCount}</strong></div>
            <div>Unanswered: <strong className="font-num text-[var(--text-primary)]">{questions.length - answeredCount}</strong></div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Submit Examination?"
        description={`You have answered ${answeredCount} of ${questions.length} questions (${questions.length - answeredCount} unanswered). Submit now to evaluate your attempt?`}
        confirmLabel="Submit & Evaluate"
        variant="primary"
        onConfirm={() => void handleSubmit(false)}
      />
    </div>
  );
}
