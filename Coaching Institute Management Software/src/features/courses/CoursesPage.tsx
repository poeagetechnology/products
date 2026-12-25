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
import { formatINR, rupeesToPaise } from '@/utils/format';
import { makeId } from '@/utils/id';
import type { Course } from '@/types/entities';

export function CoursesPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', category: 'Competitive Examination' as Course['category'], targetExam: '', duration: 6, plannedHours: 240, fee: '25000', mode: 'Hybrid' as Course['learningMode'], description: '' });

  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const enrolments = useLiveQuery(() => db.enrolments.toArray(), []) ?? [];

  const handleSave = async () => {
    if (!form.code.trim() || !form.name.trim()) return toast.error('Course code and name are required.');
    const now = new Date().toISOString();
    await db.courses.put({
      id: makeId('crs'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      category: form.category,
      targetExam: form.targetExam.trim() || form.name.trim(),
      description: form.description,
      duration: Number(form.duration) || 6,
      durationUnit: 'months',
      plannedHours: Number(form.plannedHours) || 240,
      eligibility: 'Open',
      learningMode: form.mode,
      standardFeePaise: rupeesToPaise(form.fee),
      registrationFeePaise: 150000,
      materialFeePaise: 250000,
      maxBatchCapacity: 45,
      accessDurationDays: 180,
      branchIds: ['br-salem', 'br-erode', 'br-cbe'],
      coordinatorName: 'Dr. Anitha Rajendran',
      version: 1,
      status: 'Active',
    });
    toast.success('Course created.');
    setOpen(false);
  };

  const columns = useMemo<ColumnDef<Course, any>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'name', header: 'Course Name', cell: ({ row }) => <div><div className="font-semibold">{row.original.name}</div><div className="text-[11px] text-[var(--text-secondary)]">{row.original.targetExam} • {row.original.learningMode}</div></div> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'duration', header: 'Duration', cell: ({ row }) => `${row.original.duration} ${row.original.durationUnit}` },
      { id: 'batches', header: 'Batches', cell: ({ row }) => batches.filter((b) => b.courseId === row.original.id).length },
      { id: 'students', header: 'Students', cell: ({ row }) => enrolments.filter((e) => e.courseId === row.original.id).length },
      { accessorKey: 'standardFeePaise', header: 'Standard Fee', cell: ({ getValue }) => <span className="font-num font-semibold">{formatINR(getValue())}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    [batches, enrolments]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Course Catalogue" description="Configurable coaching programs across competitive exams, tuition, languages, and tech skills." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add Course</Button>} />
      <DataTable data={courses} columns={columns} exportTitle="Course Catalogue" exportFilename="poeage-courses" />
      <Modal open={open} onOpenChange={setOpen} title="Create Course">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Course Code" required><input className={inputCls} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CUET-27" /></Field>
          <Field label="Course Name" required><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Category"><select className={selectCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as any })}>{['Competitive Examination', 'School Tuition', 'Entrance Examination', 'Foundation Program', 'Language Training', 'Skill Development', 'Test Series'].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Mode"><select className={selectCls} value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as any })}><option>Offline</option><option>Online</option><option>Hybrid</option></select></Field>
          <Field label="Duration (months)"><input type="number" className={inputCls} value={form.duration} onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })} /></Field>
          <Field label="Standard Fee (₹)"><input type="number" className={inputCls} value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Field label="Description"><textarea rows={2} className={textareaCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSave}>Save Course</Button></div>
      </Modal>
    </div>
  );
}
