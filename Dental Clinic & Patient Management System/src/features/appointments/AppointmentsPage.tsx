import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { CalendarDays, CheckCircle2, Plus, Printer, XCircle } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { formatDateDisplay, formatTimeDisplay, nowISO, todayISO } from '@/utils/date';
import { createAppointmentSafe, checkInAndCreateConsultation, logActivity } from '@/domain/services';
import { DataTable } from '@/components/data-table/DataTable';
import {
  Button, Card, CardContent, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle,
  Input, Label, NativeSelect, PageHeader, StatusBadge, Textarea,
} from '@/components/ui/primitives';
import { generateDocumentPDF } from '@/utils/pdf';
import { toast } from 'sonner';
import type { AppointmentCategory, BookingSource } from '@/types/models';

const CATEGORIES: AppointmentCategory[] = [
  'Initial Consultation', 'Routine Dental Review', 'Treatment Consultation',
  'Treatment Session', 'Orthodontic Follow-up', 'Procedure Review',
  'Dental Laboratory Fitting', 'Recall Appointment',
];

interface ApptRow extends Record<string, unknown> {
  id: string;
  referenceNumber: string;
  patientId: string;
  patientName: string;
  dentistName: string;
  chairName: string;
  category: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  status: string;
}

export const AppointmentsPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [view, setView] = useState<'list' | 'day'>('list');
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [dialogOpen, setDialogOpen] = useState(params.get('new') === '1');

  const [form, setForm] = useState({
    patientId: params.get('patientId') || '',
    dentistId: '',
    chairId: '',
    branchId: 'br-erode',
    category: 'Initial Consultation' as AppointmentCategory,
    date: todayISO(),
    startTime: '11:00',
    durationMinutes: 30,
    bookingSource: 'Reception' as BookingSource,
    visitReason: 'Routine dental review',
    notes: '',
  });

  const data = useLiveQuery(async () => {
    const [appointments, patients, dentists, chairs, branches] = await Promise.all([
      db.appointments.toArray(),
      db.patients.toArray(),
      db.dentists.toArray(),
      db.chairs.toArray(),
      db.branches.toArray(),
    ]);
    return { appointments, patients, dentists, chairs, branches };
  }, []);

  useEffect(() => {
    if (data && !form.patientId && data.patients.length > 0) {
      setForm((f) => ({
        ...f,
        patientId: f.patientId || data.patients[0].id,
        dentistId: f.dentistId || data.dentists[0]?.id || '',
        chairId: f.chairId || data.chairs[0]?.id || '',
      }));
    }
  }, [data, form.patientId]);

  const rows: ApptRow[] = useMemo(() => {
    if (!data) return [];
    const patMap = new Map(data.patients.map((p) => [p.id, p.fullName]));
    const denMap = new Map(data.dentists.map((d) => [d.id, d.name]));
    const chrMap = new Map(data.chairs.map((c) => [c.id, c.name]));
    return data.appointments
      .filter((a) => branchId === 'all' || a.branchId === branchId)
      .sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime))
      .map((a) => ({
        id: a.id,
        referenceNumber: a.referenceNumber,
        patientId: a.patientId,
        patientName: patMap.get(a.patientId) || 'Unknown',
        dentistName: denMap.get(a.dentistId) || 'Unknown',
        chairName: chrMap.get(a.chairId) || 'Unassigned',
        category: a.category,
        date: a.date,
        startTime: a.startTime,
        durationMinutes: a.durationMinutes,
        status: a.status,
      }));
  }, [data, branchId]);

  const dayRows = useMemo(() => rows.filter((r) => r.date === selectedDate).sort((a, b) => a.startTime.localeCompare(b.startTime)), [rows, selectedDate]);

  const handleCreate = async () => {
    if (!form.patientId || !form.dentistId || !form.chairId) {
      toast.error('Please select a patient, dentist, and dental chair.');
      return;
    }
    const res = await createAppointmentSafe({
      branchId: form.branchId,
      patientId: form.patientId,
      dentistId: form.dentistId,
      chairId: form.chairId,
      category: form.category,
      date: form.date,
      startTime: form.startTime,
      durationMinutes: Number(form.durationMinutes),
      bookingSource: form.bookingSource,
      visitReason: form.visitReason,
      notes: form.notes,
      status: 'Scheduled',
    });
    if (res.ok) {
      toast.success(`Scheduled ${res.appointment.referenceNumber}.`);
      setDialogOpen(false);
    } else {
      toast.error(res.error);
    }
  };

  const handlePrintSlip = async (r: ApptRow) => {
    await generateDocumentPDF(
      {
        title: 'Appointment Slip',
        referenceNumber: r.referenceNumber,
        metaRows: [
          { label: 'Patient', value: r.patientName },
          { label: 'Dentist', value: r.dentistName },
          { label: 'Dental Chair', value: r.chairName },
          { label: 'Date / Time', value: `${formatDateDisplay(r.date)} • ${formatTimeDisplay(r.startTime)}` },
          { label: 'Category', value: r.category },
          { label: 'Status', value: r.status },
        ],
        columns: [{ header: 'Detail', dataKey: 'k' }, { header: 'Value', dataKey: 'v' }],
        rows: [
          { k: 'Duration', v: `${r.durationMinutes} minutes` },
          { k: 'Notice', v: 'Local demonstration appointment slip — no SMS/WhatsApp sent.' },
        ],
      },
      `appointment-${r.referenceNumber}`
    );
  };

  const columns: ColumnDef<ApptRow, unknown>[] = [
    { accessorKey: 'referenceNumber', header: 'Appointment ID', cell: ({ row }) => <span className="font-mono text-xs font-semibold text-primary">{row.original.referenceNumber}</span> },
    {
      accessorKey: 'patientName',
      header: 'Patient',
      cell: ({ row }) => (
        <button className="font-semibold text-text-primary hover:text-primary text-left" onClick={() => navigate(`/patients/${row.original.patientId}`)}>
          {row.original.patientName}
        </button>
      ),
    },
    { accessorKey: 'dentistName', header: 'Dentist', cell: ({ row }) => <span className="text-xs">{row.original.dentistName}</span> },
    { accessorKey: 'chairName', header: 'Chair', cell: ({ row }) => <span className="text-xs">{row.original.chairName}</span> },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => <span className="text-xs">{row.original.category}</span> },
    {
      accessorKey: 'date',
      header: 'Date / Time',
      cell: ({ row }) => <span className="text-xs tabular-nums whitespace-nowrap">{formatDateDisplay(row.original.date)} • {formatTimeDisplay(row.original.startTime)}</span>,
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {['Scheduled', 'Confirmed'].includes(row.original.status) && (
            <Button
              size="xs"
              variant="ghost"
              title="Check In"
              onClick={async () => {
                const res = await checkInAndCreateConsultation(row.original.id);
                if (res.ok) toast.success(`Checked in → ${res.consultation.referenceNumber}`);
                else toast.error(res.error);
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
            </Button>
          )}
          <Button size="xs" variant="ghost" title="Print slip" onClick={() => handlePrintSlip(row.original)}>
            <Printer className="h-3.5 w-3.5" />
          </Button>
          {!['Cancelled', 'Completed'].includes(row.original.status) && (
            <Button
              size="xs"
              variant="ghost"
              title="Cancel appointment"
              onClick={async () => {
                await db.appointments.update(row.original.id, { status: 'Cancelled', updatedAt: nowISO() });
                await logActivity('Appointments', 'Cancel', `Cancelled ${row.original.referenceNumber}`, row.original.referenceNumber);
                toast.info(`Cancelled ${row.original.referenceNumber}.`);
              }}
            >
              <XCircle className="h-3.5 w-3.5 text-danger" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Appointment Calendar & Booking"
        description="Conflict-checked dentist and dental chair scheduling with approved-leave protection."
        actions={
          <>
            <div className="flex rounded-lg border border-border bg-surface p-0.5">
              <button onClick={() => setView('list')} className={`rounded-md px-3 py-1 text-xs font-semibold ${view === 'list' ? 'bg-primary text-white' : 'text-text-secondary'}`}>List View</button>
              <button onClick={() => setView('day')} className={`rounded-md px-3 py-1 text-xs font-semibold ${view === 'day' ? 'bg-primary text-white' : 'text-text-secondary'}`}>Day View</button>
            </div>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4" /> Schedule Appointment
            </Button>
          </>
        }
      />

      {view === 'list' ? (
        <DataTable data={rows} columns={columns} searchPlaceholder="Search appointment ID, patient, dentist, chair..." exportTitle="Appointment Register — Demo" exportFilename="poeage-dental-appointments" />
      ) : (
        <Card>
          <CardContent className="space-y-4 p-4">
            <div className="flex items-center gap-3">
              <CalendarDays className="h-4 w-4 text-primary" />
              <Input type="date" className="w-44" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
              <span className="text-xs text-text-muted tabular-nums">{dayRows.length} appointment(s)</span>
            </div>
            <div className="divide-y divide-border rounded-lg border border-border">
              {dayRows.length === 0 ? (
                <div className="p-8 text-center text-xs text-text-muted">No appointments scheduled on {formatDateDisplay(selectedDate)}.</div>
              ) : (
                dayRows.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="w-20 font-bold text-primary tabular-nums">{formatTimeDisplay(r.startTime)}</span>
                      <div>
                        <div className="font-semibold text-text-primary">{r.patientName} <span className="font-normal text-text-muted">({r.referenceNumber})</span></div>
                        <div className="text-text-muted">{r.dentistName} • {r.chairName} • {r.category} ({r.durationMinutes}m)</div>
                      </div>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent size="lg">
          <DialogHeader><DialogTitle>Schedule New Appointment</DialogTitle></DialogHeader>
          <DialogBody className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <Label>Patient *</Label>
              <NativeSelect value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}>
                {(data?.patients || []).filter((p) => p.status === 'Active').slice(0, 120).map((p) => (
                  <option key={p.id} value={p.id}>{p.fullName} ({p.referenceNumber})</option>
                ))}
              </NativeSelect>
            </div>
            <div>
              <Label>Branch</Label>
              <NativeSelect value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {(data?.branches || []).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </NativeSelect>
            </div>
            <div>
              <Label>Assigned Dentist *</Label>
              <NativeSelect value={form.dentistId} onChange={(e) => setForm({ ...form, dentistId: e.target.value })}>
                {(data?.dentists || []).filter((d) => d.status === 'Active').map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>
                ))}
              </NativeSelect>
            </div>
            <div>
              <Label>Dental Chair *</Label>
              <NativeSelect value={form.chairId} onChange={(e) => setForm({ ...form, chairId: e.target.value })}>
                {(data?.chairs || []).map((c) => <option key={c.id} value={c.id}>{c.name} — {c.status}</option>)}
              </NativeSelect>
            </div>
            <div>
              <Label>Category</Label>
              <NativeSelect value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as AppointmentCategory })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </NativeSelect>
            </div>
            <div>
              <Label>Date *</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div>
              <Label>Start Time *</Label>
              <Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </div>
            <div>
              <Label>Duration (minutes)</Label>
              <NativeSelect value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}>
                {[15, 20, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} min</option>)}
              </NativeSelect>
            </div>
            <div className="sm:col-span-2">
              <Label>Visit Reason</Label>
              <Input value={form.visitReason} onChange={(e) => setForm({ ...form, visitReason: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <Label>Administrative Notes</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Schedule Appointment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
