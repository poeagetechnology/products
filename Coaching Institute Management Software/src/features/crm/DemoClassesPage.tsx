import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, Field, inputCls, selectCls } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { formatDate } from '@/utils/format';
import { makeCode, makeId } from '@/utils/id';

export function DemoClassesPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', courseId: '', branchId: 'br-salem', date: BRAND.demoReferenceDate as string, startTime: '15:00', capacity: 30, mode: 'Offline' as 'Offline' | 'Online' | 'Hybrid' });

  const demos = useLiveQuery(() => db.demoClasses.toArray(), []) ?? [];
  const regs = useLiveQuery(() => db.demoRegistrations.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.where('kind').equals('Faculty').toArray(), []) ?? [];
  const rooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];

  const filtered = useMemo(() => demos.filter((d) => branchId === 'all' || d.branchId === branchId), [demos, branchId]);

  const handleSave = async () => {
    if (!form.courseId) return toast.error('Select a course.');
    const course = courses.find((c) => c.id === form.courseId)!;
    const sub = subjects.find((s) => s.courseId === course.id);
    const room = rooms.find((r) => r.branchId === form.branchId) ?? rooms[0];
    const now = new Date().toISOString();
    await db.demoClasses.put({
      id: makeId('dmc'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      demoCode: makeCode('DEMO', demos.length + 1),
      title: form.title.trim() || `${course.name} Free Demo Session`,
      courseId: course.id,
      subjectId: sub?.id ?? '',
      facultyId: staff[0]?.id ?? '',
      branchId: form.branchId,
      classroomId: room?.id ?? '',
      date: form.date,
      startTime: form.startTime,
      durationMinutes: 60,
      capacity: Number(form.capacity) || 30,
      mode: form.mode,
      status: 'Scheduled',
    });
    toast.success('Demo class scheduled.');
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Demo Class Management"
        description="Schedule free trial classes, monitor registered leads, and track demo attendance."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Schedule Demo Class</Button>}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((dc) => {
          const dcRegs = regs.filter((r) => r.demoClassId === dc.id);
          const attended = dcRegs.filter((r) => r.attendanceStatus === 'Attended').length;
          return (
            <div key={dc.id} className="card-surface flex flex-col justify-between p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-num text-[11px] font-semibold text-[var(--primary)]">{dc.demoCode}</span>
                  <StatusBadge status={dc.status} />
                </div>
                <h3 className="mt-1 text-sm font-bold text-[var(--text-primary)]">{dc.title}</h3>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {branches.find((b) => b.id === dc.branchId)?.city} • {dc.mode} • {formatDate(dc.date)} at {dc.startTime}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-color)] pt-3 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                  <Users className="h-3.5 w-3.5" />
                  {dcRegs.length}/{dc.capacity} reg • {attended} attended
                </span>
                {dc.status === 'Scheduled' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await db.demoClasses.update(dc.id, { status: 'Completed' });
                      toast.success('Demo class marked completed.');
                    }}
                  >
                    Complete
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={open} onOpenChange={setOpen} title="Schedule Demo Class">
        <div className="space-y-3">
          <Field label="Title"><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Auto-filled from course if blank" /></Field>
          <Field label="Course" required>
            <select className={selectCls} value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
              <option value="">Select course…</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Branch"><select className={selectCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>{branches.map((b) => <option key={b.id} value={b.id}>{b.city}</option>)}</select></Field>
            <Field label="Mode"><select className={selectCls} value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as any })}><option>Offline</option><option>Online</option><option>Hybrid</option></select></Field>
            <Field label="Date"><input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Time"><input type="time" className={inputCls} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></Field>
          </div>
          <Field label="Capacity"><input type="number" className={inputCls} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} /></Field>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave}>Save Demo</Button>
        </div>
      </Modal>
    </div>
  );
}
