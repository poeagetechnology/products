import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Clock, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { scoreAssessmentAttempt } from '@/services/business';
import { generateId, nowISO } from '@/utils/format';

export function ExamPlayerPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const assessment = useLiveQuery(() => (id ? db.assessments.get(id) : undefined), [id]);
  const allQuestions = useLiveQuery(() => db.questions.toArray(), []) ?? [];
  const questions = assessment
    ? allQuestions.filter((q) => assessment.questionIds.includes(q.id))
    : [];

  const [responses, setResponses] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitted, setSubmitted] = useState<{ score: number; maxMarks: number; percentage: number; passed: boolean } | null>(null);

  useEffect(() => {
    if (!assessment) return;
    const key = `poeage-exam-deadline-${assessment.id}`;
    let deadline = Number(localStorage.getItem(key));
    if (!deadline || deadline < Date.now()) {
      deadline = Date.now() + assessment.durationMinutes * 60 * 1000;
      localStorage.setItem(key, String(deadline));
    }
    const tick = () => {
      const rem = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [assessment?.id]);

  const handleSubmit = async () => {
    if (!assessment) return;
    const result = scoreAssessmentAttempt(questions, responses, assessment.negativeMarking, assessment.passMarks);
    await db.assessmentAttempts.put({
      id: generateId('ATP'),
      assessmentId: assessment.id,
      studentId: 'STU-0001',
      startedAt: nowISO(),
      deadlineAt: nowISO(),
      submittedAt: nowISO(),
      responses,
      score: result.score,
      maxMarks: result.maxMarks,
      percentage: result.percentage,
      passed: result.passed,
      published: true,
      status: 'Evaluated',
      createdAt: nowISO(),
      updatedAt: nowISO(),
      createdBy: 'Demo Student',
      updatedBy: 'Demo Student',
    });
    localStorage.removeItem(`poeage-exam-deadline-${assessment.id}`);
    setSubmitted(result);
    toast.success(`Assessment submitted! Score: ${result.score}/${result.maxMarks}`);
  };

  if (!assessment) {
    return <div className="surface-card p-6 text-sm text-[var(--text-secondary)]">Assessment not found.</div>;
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-4 max-w-4xl">
      <PageHeader
        title={assessment.title}
        subtitle={`${assessment.examCode} • Local browser-based examination demo (not tamper-proof).`}
        actions={
          !submitted && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-mono-num text-sm font-bold text-amber-800">
              <Clock className="h-4 w-4" />
              {mm}:{ss}
            </div>
          )
        }
      />

      {submitted ? (
        <div className="surface-card p-8 text-center space-y-3">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="font-heading text-xl font-bold">Assessment Evaluated</h2>
          <p className="font-mono-num text-2xl font-bold text-blue-700 dark:text-sky-300">
            {submitted.score} / {submitted.maxMarks} ({submitted.percentage}%)
          </p>
          <p className="text-sm text-[var(--text-secondary)]">
            Result saved to IndexedDB. Outcome: <strong>{submitted.passed ? 'Passed' : 'Needs Improvement'}</strong>
          </p>
          <button onClick={() => navigate('/assessments/results')} className="mt-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white">
            View Published Results
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div key={q.id} className="surface-card p-4 space-y-2.5">
              <p className="text-sm font-semibold">
                <span className="mr-2 font-mono-num text-blue-600">Q{idx + 1}.</span>
                {q.content}
                <span className="ml-2 text-xs font-normal text-[var(--text-secondary)]">({q.marks} marks)</span>
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {q.options.map((opt) => (
                  <label
                    key={opt}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-xs ${
                      responses[q.id] === opt
                        ? 'border-blue-600 bg-blue-50 text-blue-900 dark:bg-blue-950/50 dark:text-sky-200'
                        : 'bg-[var(--bg-elevated)] hover:border-blue-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={responses[q.id] === opt}
                      onChange={() => setResponses((prev) => ({ ...prev, [q.id]: opt }))}
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <div className="flex justify-end">
            <button onClick={handleSubmit} className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800">
              Submit &amp; Evaluate Exam
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
