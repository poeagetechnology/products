import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, CheckCircle2 } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, Field, inputCls, selectCls, textareaCls } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { formatDate } from '@/utils/format';
import { makeId } from '@/utils/id';
import type { CounsellingAppointment } from '@/types/entities';

export function CounsellingPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    enquiryId: '',
    counsellor: 'Priya Venkatesh',
    appointmentDate: BRAND.demoReferenceDate as string,
    startTime: '11:00',
    mode: 'In-person' as CounsellingAppointment['mode'],
    academicGoals: '',
    notes: '',
  });

  const appointments = useLiveQuery(() => db.counselling.reverse().toArray(), []) ?? [];
  const enquiries = useLiveQuery(() => db.enquiries.where('status').equals('Open').toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];

  const filtered = useMemo(
    () => appointments.filter((a) => branchId === 'all' || a.branchId === branchId),
    [appointments, branchId]
  );

  const handleCreate = async () => {
    const enq = enquiries.find((e) => e.id === form.enquiryId);
    if (!enq) return toast.error('Select an enquiry.');
    const conflict = appointments.find(
      (a) => a.counsellor === form.counsellor && a.appointmentDate === form.appointmentDate && a.startTime === form.startTime && a.status === 'Scheduled'
    );
    if (conflict) {
      return toast.error(`Appointment conflict: ${form.counsellor} is already booked at ${form.startTime}.`);
    }
    const now = new Date().toISOString();
    await db.counselling.put({
      id: makeId('cns'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      enquiryId: enq.id,
      studentName: enq.studentName,
      guardianName: enq.guardianName,
      counsellor: form.counsellor,
      courseId: enq.courseId,
      appointmentDate: form.appointmentDate,
      startTime: form.startTime,
      durationMinutes: 30,
      branchId: enq.branchId,
      mode: form.mode,
      academicGoals: form.academicGoals,
      outcome: '',
      notes: form.notes,
      status: 'Scheduled',
    });
    await db.enquiries.update(enq.id, { stage: 'Counselling Scheduled' });
    toast.success('Counselling appointment scheduled.');
    setOpen(false);
  };

  const columns = useMemo<ColumnDef<CounsellingAppointment, any>[]>(
    () => [
      { accessorKey: 'studentName', header: 'Student' },
      { accessorKey: 'courseId', header: 'Course', cell: ({ getValue }) => courses.find((c) => c.id === getValue())?.name ?? '—' },
      { accessorKey: 'counsellor', header: 'Counsellor' },
      { accessorKey: 'appointmentDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'startTime', header: 'Time' },
      { accessorKey: 'mode', header: 'Mode' },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) =>
          row.original.status === 'Scheduled' ? (
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await db.counselling.update(row.original.id, { status: 'Completed', outcome: 'Completed counselling session' });
                await db.enquiries.update(row.original.enquiryId, { stage: 'Counselling Completed' });
                toast.success('Marked completed.');
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Complete
            </Button>
          ) : null,
      },
    ],
    [courses]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Counselling Appointments"
        description="Schedule 1-on-1 counselling sessions with conflict detection and outcome tracking."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Schedule Session</Button>}
      />
      <DataTable data={filtered} columns={columns} exportTitle="Counselling Schedule" exportFilename="poeage-counselling" />
      <Modal open={open} onOpenChange={setOpen} title="Schedule Counselling Appointment">
        <div className="space-y-3">
          <Field label="Open Enquiry" required>
            <select className={selectCls} value={form.enquiryId} onChange={(e) => setForm({ ...form, enquiryId: e.target.value })}>
              <option value="">Select lead…</option>
              {enquiries.slice(0, 60).map((e) => <option key={e.id} value={e.id}>{e.enquiryNo} – {e.studentName}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date"><input type="date" className={inputCls} value={form.appointmentDate} onChange={(e) => setForm({ ...form, appointmentDate: e.target.value })} /></Field>
            <Field label="Time"><input type="time" className={inputCls} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></Field>
          </div>
          <Field label="Counsellor">
            <select className={selectCls} value={form.counsellor} onChange={(e) => setForm({ ...form, counsellor: e.target.value })}>
              {['Priya Venkatesh', 'Deepa Balasubramanian', 'Aravindhan S', 'Saranya Moorthy'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Mode">
            <select className={selectCls} value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as CounsellingAppointment['mode'] })}>
              <option>In-person</option>
              <option>Phone</option>
              <option>Online meeting reference</option>
            </select>
          </Field>
          <Field label="Academic Goals / Notes">
            <textarea rows={2} className={textareaCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Schedule</Button>
        </div>
      </Modal>
    </div>
  );
}
