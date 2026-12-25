import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ArrowLeft, Wand2 } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { generateId, seededShuffle } from '@/utils';
import { logActivity } from '@/services/activity.service';
import type { Examination, ExamQuestionSnapshot } from '@/types/models';

export const ExamBuilderPage: React.FC = () => {
  const navigate = useNavigate();
  const questions = useLiveQuery(() => db.questions.where('status').equals('Published').toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];

  const [title, setTitle] = useState('');
  const [examType, setExamType] = useState('Unit test');
  const [courseId, setCourseId] = useState('crs_1');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [passingPct, setPassingPct] = useState(40);
  const [allowNegative, setAllowNegative] = useState(true);
  const [randomizeQuestions, setRandomizeQuestions] = useState(true);
  const [randomizeOptions, setRandomizeOptions] = useState(true);
  const [subject, setSubject] = useState('all');
  const [questionCount, setQuestionCount] = useState(10);
  const [includeDescriptive, setIncludeDescriptive] = useState(true);
  const [seed, setSeed] = useState('POEAGE-2026');
  const [isPractice, setIsPractice] = useState(false);

  const subjects = useMemo(() => Array.from(new Set(questions.map((q) => q.subject))).sort(), [questions]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Examination title is required.');
      return;
    }

    const pool = questions.filter(
      (q) => q.type !== 'descriptive' && q.type !== 'short_answer' && (subject === 'all' || q.subject === subject)
    );
    if (pool.length < questionCount) {
      toast.error(`Insufficient approved questions: requested ${questionCount}, available ${pool.length}.`);
      return;
    }

    const chosenObj = seededShuffle(pool, seed).slice(0, questionCount);
    const descPool = questions.filter((q) => q.type === 'descriptive');
    const chosen = includeDescriptive && descPool.length > 0 ? [...chosenObj, descPool[0]] : chosenObj;

    const examId = generateId('exam');
    const secAId = generateId('sec');
    const secBId = generateId('sec');
    const now = new Date().toISOString();

    const snapshots: ExamQuestionSnapshot[] = chosen.map((q, idx) => ({
      snapshotId: generateId('snap'),
      questionId: q.id,
      questionVersion: q.version,
      sectionId: q.type === 'descriptive' ? secBId : secAId,
      order: idx + 1,
      code: q.code,
      title: q.title,
      content: q.content,
      mathExpression: q.mathExpression,
      type: q.type,
      difficulty: q.difficulty,
      subject: q.subject,
      topic: q.topic,
      options: q.options,
      correctAnswer: q.correctAnswer,
      numericalTolerance: q.numericalTolerance,
      acceptedAnswers: q.acceptedAnswers,
      explanation: q.explanation,
      positiveMarks: q.positiveMarks,
      negativeMarks: q.negativeMarks,
      partialCredit: q.partialCredit,
      allowOptionShuffle: q.allowOptionShuffle,
    }));

    const maxMarks = snapshots.reduce((s, q) => s + q.positiveMarks, 0);
    const exam: Examination = {
      id: examId,
      code: `EXM-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      title: title.trim(),
      examType: isPractice ? 'Practice quiz' : examType,
      institutionId: 'inst_1',
      departmentId: 'dept_1',
      courseId,
      targetGroupIds: ['grp_1'],
      description: `Generated examination using deterministic blueprint seed "${seed}".`,
      instructions: 'Read every question carefully. Your answers autosave automatically. The timer survives browser refresh.',
      durationMinutes: Number(durationMinutes) || 45,
      maxMarks,
      passingPct: Number(passingPct) || 40,
      availabilityStart: new Date(Date.now() - 86400000).toISOString(),
      availabilityEnd: new Date(Date.now() + 30 * 86400000).toISOString(),
      attemptLimit: isPractice ? 5 : 2,
      navigationMode: 'free',
      randomizeQuestions,
      randomizeOptions,
      allowNegativeMarking: allowNegative,
      resultPublicationMode: includeDescriptive ? 'after_evaluation' : 'immediate',
      allowAnswerReview: true,
      requiresEvaluation: includeDescriptive,
      isPractice,
      sections: [
        {
          id: secAId,
          name: 'Section A — Objective',
          subject: subject === 'all' ? 'Mixed' : subject,
          instructions: 'Select the best answer for each question.',
          questionCount: chosenObj.length,
          requiredCount: chosenObj.length,
          maxMarks: chosenObj.reduce((s, q) => s + q.positiveMarks, 0),
          isOptional: false,
          positiveMarks: 2,
          negativeMarks: allowNegative ? 0.5 : 0,
          questionIds: chosenObj.map((q) => q.id),
        },
        ...(includeDescriptive && descPool.length > 0
          ? [{
              id: secBId,
              name: 'Section B — Descriptive',
              subject: 'Applied Analysis',
              instructions: 'Provide a structured written explanation.',
              questionCount: 1,
              requiredCount: 1,
              maxMarks: descPool[0].positiveMarks,
              isOptional: false,
              positiveMarks: descPool[0].positiveMarks,
              negativeMarks: 0,
              questionIds: [descPool[0].id],
            }]
          : []),
      ],
      questionSnapshots: snapshots,
      version: 1,
      status: 'Published',
      createdAt: now,
      updatedAt: now,
      createdBy: 'admin',
      updatedBy: 'admin',
    };

    await db.examinations.put(exam);
    await logActivity('Examinations', 'Published Exam', exam.code, `Created "${exam.title}" with ${snapshots.length} immutable question snapshots.`);
    toast.success(`Published "${exam.title}" (${snapshots.length} questions, ${maxMarks} marks).`);
    navigate('/examinations');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <Link to="/examinations" className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Examinations
      </Link>
      <PageHeader
        title="Examination Builder & Blueprint Paper Generator"
        description="Creates an immutable question snapshot version using deterministic seeded selection."
      />

      <form onSubmit={handleCreate} className="rounded-lg border bg-card p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="text-xs font-medium block mb-1">Examination Title *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Data Structures Midterm 2026" className="h-9 w-full rounded-md border bg-background px-3 text-sm" required />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Examination Type</label>
            <select value={examType} onChange={(e) => setExamType(e.target.value)} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
              {['Unit test', 'Chapter test', 'Midterm assessment', 'Final examination', 'Mock examination', 'Certification examination'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Linked Course</label>
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Duration (minutes)</label>
            <input type="number" min={5} max={240} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="h-9 w-full rounded-md border bg-background px-3 text-sm font-mono" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Passing Percentage (%)</label>
            <input type="number" min={10} max={100} value={passingPct} onChange={(e) => setPassingPct(Number(e.target.value))} className="h-9 w-full rounded-md border bg-background px-3 text-sm font-mono" />
          </div>
        </div>

        <div className="rounded-md border bg-muted/30 p-4 space-y-3">
          <p className="text-xs font-semibold flex items-center gap-1.5">
            <Wand2 className="h-3.5 w-3.5 text-primary" /> Deterministic Blueprint Paper Generator
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium block mb-1">Subject Filter</label>
              <select value={subject} onChange={(e) => setSubject(e.target.value)} className="h-8 w-full rounded-md border bg-background px-2 text-xs">
                <option value="all">All Subjects</option>
                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Objective Question Count</label>
              <input type="number" min={1} max={50} value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))} className="h-8 w-full rounded-md border bg-background px-2.5 text-xs font-mono" />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Random Seed</label>
              <input value={seed} onChange={(e) => setSeed(e.target.value)} className="h-8 w-full rounded-md border bg-background px-2.5 text-xs font-mono" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
          <label className="flex items-center gap-2"><input type="checkbox" checked={allowNegative} onChange={(e) => setAllowNegative(e.target.checked)} /> Enable Negative Marking</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={randomizeQuestions} onChange={(e) => setRandomizeQuestions(e.target.checked)} /> Randomize Question Order</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={randomizeOptions} onChange={(e) => setRandomizeOptions(e.target.checked)} /> Randomize Option Order</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={includeDescriptive} onChange={(e) => setIncludeDescriptive(e.target.checked)} /> Include Section B Descriptive Question</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={isPractice} onChange={(e) => setIsPractice(e.target.checked)} /> Mark as Practice Quiz</label>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t">
          <Link to="/examinations" className="inline-flex h-9 items-center rounded-md border px-4 text-xs font-medium">Cancel</Link>
          <button type="submit" className="inline-flex h-9 items-center rounded-md bg-primary px-5 text-xs font-medium text-primary-foreground hover:bg-primary/90">
            Generate Snapshot &amp; Publish Exam
          </button>
        </div>
      </form>
    </div>
  );
};
