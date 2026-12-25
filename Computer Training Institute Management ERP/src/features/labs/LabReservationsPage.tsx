import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { hasLabReservationConflict } from '@/services/business';
import { formatDate, generateId, nowISO, todayISO } from '@/utils/format';
import type { LabReservation } from '@/types/models';

export function LabReservationsPage() {
  const { activeBranchId } = useAppStore();
  const reservations = useLiveQuery(() => db.labReservations.toArray(), []) ?? [];
  const labs = useLiveQuery(() => db.labs.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const trainers = useLiveQuery(() => db.trainers.toArray(), []) ?? [];

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    labId: 'LAB-SLM-01',
    batchId: 'BAT-001',
    date: todayISO(),
    startTime: '14:00',
    endTime: '16:00',
    requiredWorkstations: 12,
    purpose: 'Regular practical class' as LabReservation['purpose'],
  });

  const filtered = reservations.filter((r) => activeBranchId === 'ALL' || r.branchId === activeBranchId);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.startTime >= form.endTime) {
      toast.error('End time must be after start time.');
      return;
    }
    const conflict = hasLabReservationConflict(form, reservations);
    if (conflict) {
      toast.error('Reservation conflict detected! This lab already has an overlapping booking.');
      return;
    }
    const lab = labs.find((l) => l.id === form.labId);
    const batch = batches.find((b) => b.id === form.batchId);
    const resNo = `LR-26-${Date.now().toString().slice(-4)}`;
    await db.labReservations.put({
      id: generateId('RES'),
      reservationNo: resNo,
      labId: form.labId,
      branchId: lab?.branchId ?? 'BR-SLM',
      courseId: batch?.courseId ?? 'CRS-001',
      batchId: form.batchId,
      trainerId: batch?.trainerId ?? 'TRN-001',
      requiredWorkstations: form.requiredWorkstations,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      purpose: form.purpose,
      approvalStatus: 'Approved',
      createdAt: nowISO(),
      updatedAt: nowISO(),
      createdBy: 'Demo Admin',
      updatedBy: 'Demo Admin',
    });
    toast.success(`Lab reservation ${resNo} confirmed.`);
    setOpen(false);
  };

  const cols: ColumnDef<LabReservation>[] = [
    { key: 'reservationNo', header: 'Reservation ID', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.reservationNo}</span> },
    { key: 'labId', header: 'Lab', render: (r) => labs.find((l) => l.id === r.labId)?.code ?? r.labId },
    { key: 'batchId', header: 'Batch', render: (r) => batches.find((b) => b.id === r.batchId)?.code ?? r.batchId },
    { key: 'trainerId', header: 'Trainer', render: (r) => trainers.find((t) => t.id === r.trainerId)?.name ?? r.trainerId },
    { key: 'date', header: 'Date & Slot', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.date)} • {r.startTime}–{r.endTime}</span> },
    { key: 'requiredWorkstations', header: 'Seats', render: (r) => <span className="font-mono-num">{r.requiredWorkstations}</span> },
    { key: 'purpose', header: 'Purpose' },
    { key: 'approvalStatus', header: 'Status', render: (r) => <StatusBadge status={r.approvalStatus} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Lab Reservation Management"
        subtitle="Overlapping lab time-slots are automatically validated and prevented."
        actions={
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">
            <Plus className="h-4 w-4" /> Reserve Lab
          </button>
        }
      />
      <DataTable data={filtered} columns={cols} exportFilename="poeage-lab-reservations" />

      <Modal open={open} onClose={() => setOpen(false)} title="Reserve Computer Laboratory">
        <form onSubmit={handleBook} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium">Laboratory</label>
            <select value={form.labId} onChange={(e) => setForm({ ...form, labId: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
              {labs.map((l) => <option key={l.id} value={l.id}>{l.code} — {l.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium">Batch</label>
            <select value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
              {batches.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium">Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium">Required Workstations</label>
            <input type="number" min={1} max={30} value={form.requiredWorkstations} onChange={(e) => setForm({ ...form, requiredWorkstations: Number(e.target.value) })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <label className="text-xs font-medium">Start Time</label>
            <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium">End Time</label>
            <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 text-xs">Cancel</button>
            <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white">Confirm Reservation</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
