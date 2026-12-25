import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { Button, Field, inputCls, selectCls } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { detectTimetableConflicts } from '@/services/business.service';
import { makeId } from '@/utils/id';
import type { TimetableSlot } from '@/types/entities';

const DAYS: TimetableSlot['dayOfWeek'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function TimetablePage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ batchId: '', subjectId: '', facultyId: '', classroomId: '', dayOfWeek: 'Mon' as TimetableSlot['dayOfWeek'], startTime: '09:30', endTime: '11:30' });

  const slots = useLiveQuery(() => db.timetableSlots.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.where('kind').equals('Faculty').toArray(), []) ?? [];
  const rooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];

  const scoped = useMemo(() => slots.filter((s) => branchId === 'all' || s.branchId === branchId), [slots, branchId]);

  const handleSave = async () => {
    const batch = batches.find((b) => b.id === form.batchId);
    if (!batch || !form.subjectId || !form.facultyId || !form.classroomId) return toast.error('Complete all required slot fields.');
    const conflicts = detectTimetableConflicts(
      { dayOfWeek: form.dayOfWeek, startTime: form.startTime, endTime: form.endTime, facultyId: form.facultyId, classroomId: form.classroomId, batchId: form.batchId },
      slots
    );
    if (conflicts.length > 0) {
      toast.error(conflicts[0]);
      return;
    }
    const now = new Date().toISOString();
    await db.timetableSlots.put({
      id: makeId('tt'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      batchId: batch.id,
      courseId: batch.courseId,
      subjectId: form.subjectId,
      facultyId: form.facultyId,
      branchId: batch.branchId,
      classroomId: form.classroomId,
      dayOfWeek: form.dayOfWeek,
      startTime: form.startTime,
      endTime: form.endTime,
      sessionType: 'Regular class',
      effectiveFrom: batch.startDate,
      effectiveTo: batch.endDate,
      status: 'Active',
    });
    toast.success('Timetable slot added without conflicts.');
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Weekly Timetable"
        description="Conflict-checked master timetable across batches, faculty, and classrooms."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" />Print</Button>
            <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" />Add Slot</Button>
          </>
        }
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {DAYS.map((day) => {
          const daySlots = scoped.filter((s) => s.dayOfWeek === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
          return (
            <div key={day} className="card-surface p-3.5">
              <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-color)] pb-1.5">
                <span className="font-display text-sm font-bold text-[var(--primary)]">{day}</span>
                <span className="font-num text-[11px] text-[var(--text-secondary)]">{daySlots.length} classes</span>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {daySlots.map((s) => {
                  const b = batches.find((x) => x.id === s.batchId);
                  const sub = subjects.find((x) => x.id === s.subjectId);
                  const fac = staff.find((x) => x.id === s.facultyId);
                  const rm = rooms.find((x) => x.id === s.classroomId);
                  return (
                    <div key={s.id} className="rounded-lg border-l-2 border-[var(--primary)] bg-[var(--bg)] p-2 text-xs">
                      <div className="flex justify-between font-semibold">
                        <span>{sub?.name ?? 'Subject'}</span>
                        <span className="font-num text-[10px] text-[var(--text-secondary)]">{s.startTime}–{s.endTime}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{b?.code} • {fac?.name} • {rm?.code}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={open} onOpenChange={setOpen} title="Add Timetable Slot">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Batch" required><select className={selectCls} value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}><option value="">Select…</option>{batches.map((b) => <option key={b.id} value={b.id}>{b.code} – {b.category}</option>)}</select></Field>
          <Field label="Subject" required><select className={selectCls} value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}><option value="">Select…</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="Faculty" required><select className={selectCls} value={form.facultyId} onChange={(e) => setForm({ ...form, facultyId: e.target.value })}><option value="">Select…</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="Classroom" required><select className={selectCls} value={form.classroomId} onChange={(e) => setForm({ ...form, classroomId: e.target.value })}><option value="">Select…</option>{rooms.map((r) => <option key={r.id} value={r.id}>{r.code} ({r.capacity})</option>)}</select></Field>
          <Field label="Day"><select className={selectCls} value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value as any })}>{DAYS.map((d) => <option key={d}>{d}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Start"><input type="time" className={inputCls} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></Field>
            <Field label="End"><input type="time" className={inputCls} value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></Field>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSave}>Save Slot</Button></div>
      </Modal>
    </div>
  );
}
