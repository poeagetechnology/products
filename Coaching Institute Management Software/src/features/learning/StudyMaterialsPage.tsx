import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { FolderOpen, Plus } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, Field, inputCls, selectCls, textareaCls } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { formatDate } from '@/utils/format';
import { makeCode, makeId } from '@/utils/id';
import type { StudyMaterial } from '@/types/entities';

export function StudyMaterialsPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', courseId: '', type: 'PDF notes' as StudyMaterial['type'], description: '' });
  const materials = useLiveQuery(() => db.studyMaterials.reverse().toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];

  const handleSave = async () => {
    if (!form.title.trim() || !form.courseId) return toast.error('Title and course required.');
    const now = new Date().toISOString();
    await db.studyMaterials.put({
      id: makeId('mat'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      code: makeCode('RES', materials.length + 1),
      title: form.title.trim(),
      description: form.description,
      courseId: form.courseId,
      subjectId: subjects.find((s) => s.courseId === form.courseId)?.id ?? '',
      chapterName: 'General',
      topicName: 'Reference',
      facultyId: 'stf-001',
      type: form.type,
      fileName: `${form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
      fileSizeKb: 520,
      batchIds: [],
      publishDate: BRAND.demoReferenceDate,
      version: 1,
      status: 'Published',
    });
    toast.success('Study material published.');
    setOpen(false);
  };

  const columns = useMemo<ColumnDef<StudyMaterial, any>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'title', header: 'Resource Title', cell: ({ row }) => <div className="flex items-center gap-2"><FolderOpen className="h-4 w-4 text-[var(--primary)]" /><div><div className="font-medium">{row.original.title}</div><div className="text-[11px] text-[var(--text-secondary)]">{row.original.fileName}</div></div></div> },
      { accessorKey: 'courseId', header: 'Course', cell: ({ getValue }) => courses.find((c) => c.id === getValue())?.code ?? '—' },
      { accessorKey: 'type', header: 'Type' },
      { accessorKey: 'publishDate', header: 'Published', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    [courses]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Study Material Library" description="Original sample PDF notes, formula sheets, worksheets, and revision guides." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add Material</Button>} />
      <DataTable data={materials} columns={columns} exportTitle="Study Materials" exportFilename="poeage-study-materials" />
      <Modal open={open} onOpenChange={setOpen} title="Add Study Material">
        <div className="space-y-3">
          <Field label="Title" required><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Course" required><select className={selectCls} value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}><option value="">Select…</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Type"><select className={selectCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as any })}>{['PDF notes', 'Formula sheet', 'Practice worksheet', 'Chapter summary', 'Model answer sheet', 'Video lesson'].map((t) => <option key={t}>{t}</option>)}</select></Field>
          </div>
          <Field label="Description"><textarea rows={2} className={textareaCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSave}>Publish</Button></div>
      </Modal>
    </div>
  );
}
