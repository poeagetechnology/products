import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, Field, inputCls, selectCls } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { calculateBatchOccupancy } from '@/services/business.service';
import { formatDate, formatPercent } from '@/utils/format';
import { makeCode, makeId } from '@/utils/id';
import type { Batch } from '@/types/entities';

export function BatchesPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'batches' | 'waitlist'>('batches');
  const [form, setForm] = useState({ name: '', courseId: '', branchId: 'br-salem', category: 'Morning' as Batch['category'], maxCapacity: 40, timingLabel: '07:00 AM – 09:30 AM', startDate: BRAND.demoReferenceDate as string, endDate: '2027-06-30' });

  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const enrolments = useLiveQuery(() => db.enrolments.toArray(), []) ?? [];
  const waitList = useLiveQuery(() => db.waitingList.toArray(), []) ?? [];

  const filteredBatches = useMemo(() => batches.filter((b) => branchId === 'all' || b.branchId === branchId), [batches, branchId]);

  const handleSave = async () => {
    if (!form.courseId) return toast.error('Select a course.');
    const crs = courses.find((c) => c.id === form.courseId)!;
    const now = new Date().toISOString();
    await db.batches.put({
      id: makeId('bat'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      code: makeCode(crs.code.slice(0, 4), batches.length + 1),
      name: form.name.trim() || `${crs.name} (${form.category})`,
      courseId: crs.id,
      branchId: form.branchId,
      academicSession: BRAND.defaultInstitute.academicSession,
      category: form.category,
      startDate: form.startDate,
      endDate: form.endDate,
      maxCapacity: Number(form.maxCapacity) || 40,
      learningMode: crs.learningMode,
      timingLabel: form.timingLabel,
      facultyIds: [],
      coordinatorName: 'Dr. Anitha Rajendran',
      plannedHours: crs.plannedHours,
      color: '#6D28D9',
      status: 'Open for Admission',
    });
    toast.success('Batch created.');
    setOpen(false);
  };

  const columns = useMemo<ColumnDef<Batch, any>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <span className="inline-flex items-center gap-1.5 font-num font-semibold"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: row.original.color }} />{row.original.code}</span> },
      { accessorKey: 'name', header: 'Batch Name', cell: ({ row }) => <div><div className="font-semibold">{row.original.name}</div><div className="text-[11px] text-[var(--text-secondary)]">{row.original.timingLabel}</div></div> },
      { accessorKey: 'branchId', header: 'Branch', cell: ({ getValue }) => branches.find((b) => b.id === getValue())?.city ?? '—' },
      { accessorKey: 'category', header: 'Type' },
      {
        id: 'occupancy',
        header: 'Occupancy',
        cell: ({ row }) => {
          const count = enrolments.filter((e) => e.batchId === row.original.id && e.status === 'Active').length;
          const pct = calculateBatchOccupancy(count, row.original.maxCapacity) ?? 0;
          return (
            <div className="w-32">
              <div className="flex justify-between text-[11px]"><span className="font-num font-semibold">{count}/{row.original.maxCapacity}</span><span className="font-num text-[var(--text-secondary)]">{formatPercent(pct, 0)}</span></div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--bg)]"><div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${Math.min(100, pct)}%` }} /></div>
            </div>
          );
        },
      },
      { accessorKey: 'startDate', header: 'Start', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    [branches, enrolments]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Batch Management"
        description="Active, upcoming, and completed batches with real-time seat occupancy and waiting list."
        actions={
          <>
            <Button variant={tab === 'batches' ? 'primary' : 'outline'} size="sm" onClick={() => setTab('batches')}>Batches ({filteredBatches.length})</Button>
            <Button variant={tab === 'waitlist' ? 'primary' : 'outline'} size="sm" onClick={() => setTab('waitlist')}>Waiting List ({waitList.length})</Button>
            <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" />Create Batch</Button>
          </>
        }
      />

      {tab === 'batches' ? (
        <DataTable data={filteredBatches} columns={columns} exportTitle="Batch Occupancy" exportFilename="poeage-batches" />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-color)] bg-[var(--bg)]/60"><tr><th className="px-4 py-2.5">Student</th><th className="px-4 py-2.5">Phone</th><th className="px-4 py-2.5">Preferred Batch</th><th className="px-4 py-2.5">Priority</th><th className="px-4 py-2.5">Status</th></tr></thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {waitList.map((w) => (
                <tr key={w.id}><td className="px-4 py-2.5 font-semibold">{w.studentName}</td><td className="px-4 py-2.5">{w.phone}</td><td className="px-4 py-2.5">{batches.find((b) => b.id === w.preferredBatchId)?.code ?? '—'}</td><td className="px-4 py-2.5"><StatusBadge status={w.priority} /></td><td className="px-4 py-2.5"><StatusBadge status={w.status} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} onOpenChange={setOpen} title="Create New Batch">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Course" required><select className={selectCls} value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}><option value="">Select course…</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Branch"><select className={selectCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="Batch Name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Auto-generated if blank" /></Field>
          <Field label="Category"><select className={selectCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as any })}>{['Morning', 'Afternoon', 'Evening', 'Weekend', 'Regular', 'Intensive', 'Hybrid'].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Timing Label"><input className={inputCls} value={form.timingLabel} onChange={(e) => setForm({ ...form, timingLabel: e.target.value })} /></Field>
          <Field label="Max Capacity"><input type="number" className={inputCls} value={form.maxCapacity} onChange={(e) => setForm({ ...form, maxCapacity: Number(e.target.value) })} /></Field>
          <Field label="Start Date"><input type="date" className={inputCls} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field>
          <Field label="End Date"><input type="date" className={inputCls} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></Field>
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSave}>Create Batch</Button></div>
      </Modal>
    </div>
  );
}
