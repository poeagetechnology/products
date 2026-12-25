import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, Field, inputCls, selectCls, textareaCls } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { formatDate } from '@/utils/format';
import { makeCode, makeId } from '@/utils/id';

export function AssignmentsPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', batchId: '', subjectId: '', dueDate: BRAND.demoReferenceDate as string, maxMarks: 50, description: '' });

  const assignments = useLiveQuery(() => db.assignments.reverse().toArray(), []) ?? [];
  const subs = useLiveQuery(() => db.assignmentSubmissions.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];

  const handleSave = async () => {
    const bat = batches.find((b) => b.id === form.batchId);
    if (!form.title.trim() || !bat) return toast.error('Title and batch are required.');
    const now = new Date().toISOString();
    await db.assignments.put({
      id: makeId('asg'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      assignmentCode: makeCode('ASG', assignments.length + 1),
      title: form.title.trim(),
      courseId: bat.courseId,
      batchId: bat.id,
      subjectId: form.subjectId || subjects[0]?.id || '',
      chapterName: 'Module Practice',
      facultyId: bat.facultyIds[0] ?? '',
      description: form.description,
      assignedDate: BRAND.demoReferenceDate,
      dueDate: form.dueDate,
      maxMarks: Number(form.maxMarks) || 50,
      submissionType: 'Written response',
      status: 'Published',
    });
    toast.success('Assignment published to batch.');
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Homework & Assignments" description="Create, publish, and monitor batch assignments and evaluation progress." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />New Assignment</Button>} />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {assignments.map((a) => {
          const aSubs = subs.filter((s) => s.assignmentId === a.id);
          const evaluated = aSubs.filter((s) => s.status === 'Evaluated').length;
          return (
            <div key={a.id} className="card-surface flex flex-col justify-between p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-num text-[11px] font-semibold text-[var(--primary)]">{a.assignmentCode}</span>
                  <StatusBadge status={a.status} />
                </div>
                <h3 className="mt-1 text-sm font-bold text-[var(--text-primary)]">{a.title}</h3>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {batches.find((b) => b.id === a.batchId)?.code ?? ''} • Due {formatDate(a.dueDate)} • Max {a.maxMarks} marks
                </p>
              </div>
              <div className="mt-3 border-t border-[var(--border-color)] pt-2.5 text-[11px] text-[var(--text-secondary)]">
                {evaluated}/{aSubs.length} submissions evaluated
              </div>
            </div>
          );
        })}
      </div>
      <Modal open={open} onOpenChange={setOpen} title="Publish Assignment">
        <div className="space-y-3">
          <Field label="Title" required><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Batch" required><select className={selectCls} value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}><option value="">Select…</option>{batches.map((b) => <option key={b.id} value={b.id}>{b.code}</option>)}</select></Field>
            <Field label="Subject"><select className={selectCls} value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
            <Field label="Due Date"><input type="date" className={inputCls} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></Field>
            <Field label="Max Marks"><input type="number" className={inputCls} value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Instructions"><textarea rows={2} className={textareaCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSave}>Publish</Button></div>
      </Modal>
    </div>
  );
}
