import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Play, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, Field, inputCls, selectCls } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { makeCode, makeId } from '@/utils/id';
import type { TestExam } from '@/types/entities';

export function TestsListPage() {
  const navigate = useNavigate();
  const studentId = useAppStore((s) => s.demoStudentId);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', courseId: '', count: 8, durationMinutes: 20, negativeMarking: true });

  const tests = useLiveQuery(() => db.tests.reverse().toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const questions = useLiveQuery(() => db.questions.where('reviewStatus').equals('Approved').toArray(), []) ?? [];

  const handleBuildTest = async () => {
    if (!form.name.trim() || !form.courseId) return toast.error('Test name and course are required.');
    const eligible = questions.filter((q) => q.courseId === form.courseId);
    const pool = eligible.length >= form.count ? eligible.slice(0, form.count) : questions.slice(0, form.count);
    if (pool.length === 0) return toast.error('Insufficient approved questions in the question bank.');
    const snapshots = pool.map((q) => ({
      questionId: q.id,
      version: q.version,
      title: q.title,
      text: q.text,
      subjectId: q.subjectId,
      topicName: q.topicName,
      difficulty: q.difficulty,
      type: q.type,
      options: q.options,
      correctAnswer: q.correctAnswer,
      numericTolerance: q.numericTolerance,
      explanation: q.explanation,
      marks: q.marks,
      negativeMarks: q.negativeMarks,
    }));
    const now = new Date().toISOString();
    await db.tests.put({
      id: makeId('tst'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      code: makeCode('TST', tests.length + 1),
      name: form.name.trim(),
      courseId: form.courseId,
      batchIds: [],
      type: 'Mock examination',
      mode: 'Online',
      availableFrom: BRAND.demoReferenceDate,
      availableTo: '2027-06-30',
      durationMinutes: Number(form.durationMinutes) || 20,
      maxMarks: snapshots.reduce((s, q) => s + q.marks, 0),
      qualifyingMarks: Math.round(snapshots.reduce((s, q) => s + q.marks, 0) * 0.4),
      maxAttempts: 5,
      negativeMarkingEnabled: form.negativeMarking,
      allowAnswerReview: true,
      randomizeQuestions: false,
      instructions: form.negativeMarking ? 'Correct: +4, Incorrect: -1, Unanswered: 0' : 'No negative marking.',
      questionSnapshots: snapshots,
      status: 'Published',
    });
    toast.success(`Test published with ${snapshots.length} question snapshots.`);
    setOpen(false);
  };

  const startAttempt = async (test: TestExam) => {
    const now = new Date();
    const deadline = new Date(now.getTime() + test.durationMinutes * 60000);
    const attemptId = makeId('atm');
    await db.testAttempts.put({
      id: attemptId,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      createdBy: studentId,
      updatedBy: studentId,
      testId: test.id,
      studentId,
      batchId: 'bat-001',
      attemptNo: 1,
      startedAt: now.toISOString(),
      deadlineAt: deadline.toISOString(),
      responses: {},
      markedForReview: [],
      visitedIds: test.questionSnapshots[0] ? [test.questionSnapshots[0].questionId] : [],
      status: 'In Progress',
      maxMarks: test.maxMarks,
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: test.questionSnapshots.length,
      pendingEvaluationCount: 0,
      resultStatus: 'Pending Evaluation',
    });
    navigate(`/exams/attempt/${attemptId}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tests & Online Test Builder"
        description="Build snapshot-locked assessments from the Question Bank and launch the interactive online test player."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Build New Test</Button>}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tests.map((t) => (
          <div key={t.id} className="card-surface flex flex-col justify-between p-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="font-num text-[11px] font-semibold text-[var(--primary)]">{t.code}</span>
                <StatusBadge status={t.status} />
              </div>
              <h3 className="mt-1 text-sm font-bold text-[var(--text-primary)]">{t.name}</h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {courses.find((c) => c.id === t.courseId)?.code ?? ''} • {t.questionSnapshots.length} Qs • {t.maxMarks} marks • {t.durationMinutes} min
              </p>
              <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
                {t.negativeMarkingEnabled ? 'Negative marking enabled' : 'No negative marking'} • Mode: {t.mode}
              </p>
            </div>
            <div className="mt-4 flex justify-end border-t border-[var(--border-color)] pt-3">
              <Button size="sm" onClick={() => startAttempt(t)}>
                <Play className="h-3.5 w-3.5" /> Start Test
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onOpenChange={setOpen} title="Rule-Based Test Builder">
        <div className="space-y-3">
          <Field label="Test Name" required><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. NEET Weekly Grand Test" /></Field>
          <Field label="Course" required><select className={selectCls} value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}><option value="">Select…</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Question Count"><input type="number" min={1} max={30} className={inputCls} value={form.count} onChange={(e) => setForm({ ...form, count: Number(e.target.value) })} /></Field>
            <Field label="Duration (min)"><input type="number" min={5} max={180} className={inputCls} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} /></Field>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={form.negativeMarking} onChange={(e) => setForm({ ...form, negativeMarking: e.target.checked })} />
            Enable negative marking (-1 per wrong objective answer)
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleBuildTest}>Generate & Publish</Button></div>
      </Modal>
    </div>
  );
}
