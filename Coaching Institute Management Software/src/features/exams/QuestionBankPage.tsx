import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, Field, inputCls, selectCls, textareaCls } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { makeCode, makeId } from '@/utils/id';
import type { Question } from '@/types/entities';

export function QuestionBankPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    text: '',
    courseId: '',
    difficulty: 'Moderate' as Question['difficulty'],
    topicName: 'Core Concepts',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctAnswer: 'A',
    explanation: '',
    marks: 4,
    negativeMarks: 1,
  });

  const questions = useLiveQuery(() => db.questions.reverse().toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];

  const handleSave = async () => {
    if (!form.text.trim() || !form.courseId) return toast.error('Question text and course are required.');
    const now = new Date().toISOString();
    await db.questions.put({
      id: makeId('q'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      code: makeCode('QB', questions.length + 1),
      title: form.text.slice(0, 40),
      text: form.text.trim(),
      courseId: form.courseId,
      subjectId: subjects.find((s) => s.courseId === form.courseId)?.id ?? '',
      chapterName: 'Custom Chapter',
      topicName: form.topicName.trim() || 'General',
      difficulty: form.difficulty,
      type: 'single_mcq',
      options: [
        { id: 'A', text: form.optA || 'Option A' },
        { id: 'B', text: form.optB || 'Option B' },
        { id: 'C', text: form.optC || 'Option C' },
        { id: 'D', text: form.optD || 'Option D' },
      ],
      correctAnswer: form.correctAnswer,
      explanation: form.explanation,
      marks: Number(form.marks) || 4,
      negativeMarks: Number(form.negativeMarks) || 0,
      estimatedSeconds: 60,
      tags: ['demo'],
      authorName: 'Subject Expert',
      reviewStatus: 'Approved',
      version: 1,
      status: 'Active',
    });
    toast.success('Question added to bank.');
    setOpen(false);
  };

  const columns = useMemo<ColumnDef<Question, any>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'text', header: 'Question', cell: ({ getValue }) => <div className="max-w-md truncate font-medium">{getValue()}</div> },
      { accessorKey: 'courseId', header: 'Course', cell: ({ getValue }) => courses.find((c) => c.id === getValue())?.code ?? '—' },
      { accessorKey: 'topicName', header: 'Topic' },
      { accessorKey: 'difficulty', header: 'Difficulty', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      { accessorKey: 'marks', header: 'Marks', cell: ({ row }) => <span className="font-num">+{row.original.marks} / -{row.original.negativeMarks}</span> },
      { accessorKey: 'reviewStatus', header: 'Review', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    [courses]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Question Bank" description="Reusable original practice questions with marking rules, answers, and explanations." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add Question</Button>} />
      <DataTable data={questions} columns={columns} exportTitle="Question Bank" exportFilename="poeage-question-bank" />
      <Modal open={open} onOpenChange={setOpen} title="Add Practice Question" size="lg">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Question Text" required><textarea rows={2} className={textareaCls} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} /></Field></div>
          <Field label="Course" required><select className={selectCls} value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}><option value="">Select…</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Difficulty"><select className={selectCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as any })}><option>Easy</option><option>Moderate</option><option>Difficult</option></select></Field>
          <Field label="Option A"><input className={inputCls} value={form.optA} onChange={(e) => setForm({ ...form, optA: e.target.value })} /></Field>
          <Field label="Option B"><input className={inputCls} value={form.optB} onChange={(e) => setForm({ ...form, optB: e.target.value })} /></Field>
          <Field label="Option C"><input className={inputCls} value={form.optC} onChange={(e) => setForm({ ...form, optC: e.target.value })} /></Field>
          <Field label="Option D"><input className={inputCls} value={form.optD} onChange={(e) => setForm({ ...form, optD: e.target.value })} /></Field>
          <Field label="Correct Option"><select className={selectCls} value={form.correctAnswer} onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })}><option>A</option><option>B</option><option>C</option><option>D</option></select></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Marks"><input type="number" className={inputCls} value={form.marks} onChange={(e) => setForm({ ...form, marks: Number(e.target.value) })} /></Field>
            <Field label="Neg Marks"><input type="number" className={inputCls} value={form.negativeMarks} onChange={(e) => setForm({ ...form, negativeMarks: Number(e.target.value) })} /></Field>
          </div>
          <div className="sm:col-span-2"><Field label="Explanation"><textarea rows={2} className={textareaCls} value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} /></Field></div>
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSave}>Save Question</Button></div>
      </Modal>
    </div>
  );
}
