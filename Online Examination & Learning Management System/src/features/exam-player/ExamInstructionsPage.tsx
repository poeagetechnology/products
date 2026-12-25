import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { AlertTriangle, ArrowLeft, Clock, FileCheck, Play } from 'lucide-react';
import { db } from '@/database/db';
import { startOrResumeAttempt } from '@/services/attempt.service';
import { BRAND_CONFIG } from '@/config/brand';

export const ExamInstructionsPage: React.FC = () => {
  const { registrationId } = useParams<{ registrationId: string }>();
  const navigate = useNavigate();
  const [ack, setAck] = useState(false);
  const [starting, setStarting] = useState(false);

  const reg = useLiveQuery(() => (registrationId ? db.candidateRegistrations.get(registrationId) : undefined), [registrationId]);
  const exam = useLiveQuery(() => (reg ? db.examinations.get(reg.examId) : undefined), [reg?.examId]);
  const learner = useLiveQuery(() => (reg ? db.learners.get(reg.learnerId) : undefined), [reg?.learnerId]);

  if (!reg || !exam) {
    return <div className="p-10 text-center text-sm text-muted-foreground">Loading examination instructions...</div>;
  }

  const handleStart = async () => {
    setStarting(true);
    try {
      const attempt = await startOrResumeAttempt(reg, exam);
      navigate(`/exam/attempt/${attempt.id}`);
    } catch (err: any) {
      toast.error(err?.message ?? 'Could not start attempt.');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8 flex items-center justify-center">
      <div className="w-full max-w-3xl rounded-xl border bg-card p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-start justify-between gap-4 border-b pb-4">
          <div>
            <Link to="/examinations" className="inline-flex items-center gap-1 text-xs text-primary hover:underline mb-2">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Examinations
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold">{exam.title}</h1>
            <p className="text-xs text-muted-foreground font-mono mt-1">
              {exam.code} • Candidate: {learner?.name ?? reg.learnerId} ({reg.candidateCode})
            </p>
          </div>
          <span className="rounded bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-semibold uppercase shrink-0">
            DEMO EXAM
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="rounded-lg border bg-muted/30 p-3">
            <Clock className="h-4 w-4 mx-auto text-primary mb-1" />
            <p className="text-lg font-bold font-mono">{exam.durationMinutes + (reg.extraTimeMinutes || 0)}m</p>
            <p className="text-[11px] text-muted-foreground">Total Time</p>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3">
            <FileCheck className="h-4 w-4 mx-auto text-blue-600 mb-1" />
            <p className="text-lg font-bold font-mono">{exam.questionSnapshots.length}</p>
            <p className="text-[11px] text-muted-foreground">Questions</p>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="text-lg font-bold font-mono mt-2">{exam.maxMarks}</p>
            <p className="text-[11px] text-muted-foreground">Max Marks</p>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="text-lg font-bold font-mono mt-2">{exam.passingPct}%</p>
            <p className="text-[11px] text-muted-foreground">Pass Threshold</p>
          </div>
        </div>

        <div className="space-y-2 text-sm text-muted-foreground">
          <h2 className="text-sm font-semibold text-foreground">Examination Rules &amp; Policies</h2>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li>Negative marking: <strong>{exam.allowNegativeMarking ? 'Enabled (per question snapshot)' : 'Disabled'}</strong>.</li>
            <li>Navigation mode: <strong className="uppercase">{exam.navigationMode}</strong>.</li>
            <li>Answers autosave immediately into local IndexedDB storage.</li>
            <li>The countdown timer is calculated from your stored deadline and survives browser refreshes.</li>
            {reg.extraTimeMinutes > 0 && (
              <li className="text-emerald-700 font-medium">Approved accommodation applied: +{reg.extraTimeMinutes} extra minutes.</li>
            )}
          </ul>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300 flex gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>
            <strong>Demonstration Notice:</strong> {BRAND_CONFIG.productShortName} is a frontend-only demonstration platform. Browser timers depend on local device time and are not tamper-resistant or server-proctored.
          </p>
        </div>

        <label className="flex items-start gap-2.5 text-xs cursor-pointer select-none">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5" />
          <span>I have read and understood the examination instructions and wish to begin my timed attempt.</span>
        </label>

        <div className="flex justify-end gap-2 border-t pt-4">
          <Link to="/examinations" className="inline-flex h-10 items-center rounded-md border px-4 text-xs font-medium">Cancel</Link>
          <button
            disabled={!ack || starting}
            onClick={handleStart}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            <Play className="h-4 w-4" /> {starting ? 'Starting...' : 'Start Examination'}
          </button>
        </div>
      </div>
    </div>
  );
};
