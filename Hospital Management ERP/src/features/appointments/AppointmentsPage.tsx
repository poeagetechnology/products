import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { addDays, eachDayOfInterval, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from 'date-fns';
import { CalendarPlus, CheckCircle2, Printer, RefreshCw, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import {
  checkInAppointmentToOpd,
  createAppointment,
  getAvailableDoctorSlots,
  rescheduleAppointment,
  updateAppointmentStatus,
} from '@/domain/services/appointmentService';
import type { Appointment } from '@/types/models';
import { DataTable } from '@/components/data-table/DataTable';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { PrintDocumentDialog } from '@/components/printing/PrintDocumentDialog';
import { formatTimeDisplay, todayIsoDate } from '@/utils/format';

export const AppointmentsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectedBranchId, effectiveBranchId, branches, actor, can, settings } = useAppContext();

  const [viewMode, setViewMode] = useState<'list' | 'day' | 'week' | 'month'>('list');
  const [focusDate, setFocusDate] = useState(todayIsoDate());
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get('status') ?? 'all');

  const [newOpen, setNewOpen] = useState(searchParams.get('action') === 'new');
  const [reschedAppt, setReschedAppt] = useState<Appointment | null>(null);
  const [reschedDate, setReschedDate] = useState(todayIsoDate());
  const [reschedTime, setReschedTime] = useState('10:00');
  const [printAppt, setPrintAppt] = useState<Appointment | null>(null);

  // New appointment state
  const [patientId, setPatientId] = useState(searchParams.get('patientId') ?? '');
  const [branchId, setBranchId] = useState(effectiveBranchId);
  const [departmentId, setDepartmentId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [apptDate, setApptDate] = useState(todayIsoDate());
  const [startTime, setStartTime] = useState('');
  const [visitType, setVisitType] = useState<Appointment['visitType']>('New Consultation');
  const [bookingSource, setBookingSource] = useState<Appointment['bookingSource']>('Reception');
  const [reason, setReason] = useState('Outpatient consultation (Demo)');
  const [notes, setNotes] = useState('');
  const [slots, setSlots] = useState<Array<{ time: string; available: boolean; reason?: string }>>([]);

  const data = useLiveQuery(async () => {
    const [appointments, patients, doctors, departments] = await Promise.all([
      db.appointments.toArray(),
      db.patients.filter((p) => p.status === 'Active').toArray(),
      db.doctors.toArray(),
      db.departments.toArray(),
    ]);
    return { appointments, patients, doctors, departments };
  }, []);

  useEffect(() => {
    if (searchParams.get('action') === 'new') setNewOpen(true);
    const pId = searchParams.get('patientId');
    if (pId) setPatientId(pId);
  }, [searchParams]);

  const activeDoctorsForFilter = useMemo(() => {
    if (!data) return [];
    return data.doctors.filter(
      (d) =>
        d.status === 'Active' &&
        (!departmentId || d.departmentId === departmentId) &&
        (!branchId || d.branchId === branchId)
    );
  }, [data, departmentId, branchId]);

  useEffect(() => {
    if (!data || !doctorId || !apptDate) {
      setSlots([]);
      return;
    }
    const doc = data.doctors.find((d) => d.id === doctorId);
    if (!doc) {
      setSlots([]);
      return;
    }
    getAvailableDoctorSlots(doc, apptDate).then((s) => {
      setSlots(s);
      setStartTime((prev) => {
        if (s.some((x) => x.time === prev && x.available)) return prev;
        return s.find((x) => x.available)?.time ?? '';
      });
    });
  }, [data, doctorId, apptDate]);

  if (!data) return <LoadingSkeleton rows={6} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const doctorMap = new Map(data.doctors.map((d) => [d.id, d]));
  const deptMap = new Map(data.departments.map((d) => [d.id, d]));

  const filtered = data.appointments
    .filter((a) => selectedBranchId === 'all' || a.branchId === selectedBranchId)
    .filter((a) => statusFilter === 'all' || a.status === statusFilter)
    .sort((a, b) => `${b.appointmentDate} ${b.startTime}`.localeCompare(`${a.appointmentDate} ${a.startTime}`));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !doctorId || !departmentId || !startTime) {
      toast.error('Please select patient, department, doctor, and an available time slot.');
      return;
    }
    try {
      const created = await createAppointment(
        {
          patientId,
          branchId,
          departmentId,
          doctorId,
          appointmentDate: apptDate,
          startTime,
          visitType,
          bookingSource,
          reason,
          notes,
        },
        actor
      );
      toast.success(`Scheduled appointment ${created.referenceNumber}`);
      setNewOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to schedule appointment');
    }
  };

  const columns: ColumnDef<Appointment, unknown>[] = [
    {
      accessorKey: 'referenceNumber',
      header: 'Appointment ID',
      cell: ({ row }) => <span className="font-mono text-xs font-semibold tabular-nums">{row.original.referenceNumber}</span>,
    },
    {
      id: 'patient',
      header: 'Patient',
      accessorFn: (r) => patientMap.get(r.patientId)?.fullName ?? r.patientId,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => navigate(`/patients/${row.original.patientId}`)}
          className="text-left font-medium text-primary hover:underline"
        >
          {patientMap.get(row.original.patientId)?.fullName ?? row.original.patientId}
        </button>
      ),
    },
    {
      id: 'department',
      header: 'Department',
      accessorFn: (r) => deptMap.get(r.departmentId)?.name ?? '—',
    },
    {
      id: 'doctor',
      header: 'Doctor',
      accessorFn: (r) => doctorMap.get(r.doctorId)?.name ?? '—',
    },
    {
      accessorKey: 'appointmentDate',
      header: 'Date',
      cell: ({ row }) => <span className="tabular-nums">{row.original.appointmentDate}</span>,
    },
    {
      accessorKey: 'startTime',
      header: 'Time Slot',
      cell: ({ row }) => (
        <span className="tabular-nums">
          {formatTimeDisplay(row.original.startTime, settings.regional.timeFormat)}
        </span>
      ),
    },
    { accessorKey: 'visitType', header: 'Visit Type' },
    { accessorKey: 'bookingSource', header: 'Source' },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => {
        const a = row.original;
        const canCheckIn =
          can('opd', 'create') &&
          (a.status === 'Scheduled' || a.status === 'Confirmed');
        return (
          <div className="flex flex-wrap items-center gap-1">
            {canCheckIn && (
              <Button
                size="sm"
                variant="success"
                onClick={async () => {
                  try {
                    const enc = await checkInAppointmentToOpd(a.id, actor);
                    toast.success(`Checked in -> ${enc.referenceNumber} (${enc.queueToken})`);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Check-in failed');
                  }
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Check In
              </Button>
            )}
            {a.linkedEncounterId && (
              <Button size="sm" variant="outline" onClick={() => navigate(`/opd/${a.linkedEncounterId}`)}>
                OPD
              </Button>
            )}
            {can('appointments', 'edit') && a.status !== 'Completed' && a.status !== 'Cancelled' && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setReschedAppt(a);
                    setReschedDate(a.appointmentDate);
                    setReschedTime(a.startTime);
                  }}
                  title="Reschedule"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await updateAppointmentStatus(a.id, 'Cancelled', actor);
                    toast.success(`Cancelled ${a.referenceNumber} and released slot.`);
                  }}
                  title="Cancel Appointment"
                >
                  <XCircle className="h-3.5 w-3.5 text-danger" />
                </Button>
              </>
            )}
            <Button size="sm" variant="ghost" onClick={() => setPrintAppt(a)} title="Print Slip">
              <Printer className="h-3.5 w-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];

  // Calendar views
  const renderCalendarView = () => {
    const focus = new Date(focusDate);
    const days =
      viewMode === 'day'
        ? [focus]
        : viewMode === 'week'
          ? eachDayOfInterval({ start: startOfWeek(focus, { weekStartsOn: 1 }), end: endOfWeek(focus, { weekStartsOn: 1 }) })
          : eachDayOfInterval({ start: startOfMonth(focus), end: endOfMonth(focus) });

    return (
      <Card>
        <CardContent className="pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setFocusDate(format(addDays(focus, viewMode === 'day' ? -1 : -7), 'yyyy-MM-dd'))}>
                Prev
              </Button>
              <input
                type="date"
                value={focusDate}
                onChange={(e) => setFocusDate(e.target.value)}
                className="h-8 rounded border border-border bg-card px-2 text-xs"
              />
              <Button variant="outline" size="sm" onClick={() => setFocusDate(format(addDays(focus, viewMode === 'day' ? 1 : 7), 'yyyy-MM-dd'))}>
                Next
              </Button>
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {days.length} day(s) shown
            </span>
          </div>

          <div
            className={`grid gap-2 ${
              viewMode === 'day'
                ? 'grid-cols-1'
                : viewMode === 'week'
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-7'
                  : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7'
            }`}
          >
            {days.map((day) => {
              const dStr = format(day, 'yyyy-MM-dd');
              const dayAppts = filtered.filter((a) => a.appointmentDate === dStr);
              return (
                <div key={dStr} className="min-h-[110px] rounded-lg border border-border bg-surface/30 p-2">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold">
                    <span>{format(day, 'dd MMM (EEE)')}</span>
                    <span className="tabular-nums text-primary">{dayAppts.length}</span>
                  </div>
                  <div className="space-y-1 max-h-36 overflow-y-auto">
                    {dayAppts.slice(0, 6).map((a) => (
                      <div key={a.id} className="rounded border border-border/70 bg-card px-1.5 py-1 text-[10px]">
                        <div className="font-medium truncate">
                          {a.startTime} • {patientMap.get(a.patientId)?.fullName ?? a.patientId}
                        </div>
                        <div className="text-muted-foreground truncate">
                          {doctorMap.get(a.doctorId)?.name ?? '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Appointment Management"
        description="Schedule, confirm, check in to OPD, reschedule, or cancel appointments with schedule & leave validation."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-border bg-card p-0.5">
              {(['list', 'day', 'week', 'month'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
                    viewMode === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            {can('appointments', 'create') && (
              <Button size="sm" onClick={() => setNewOpen(true)}>
                <CalendarPlus className="h-4 w-4" /> Book Appointment
              </Button>
            )}
          </div>
        }
      />

      {viewMode === 'list' ? (
        <DataTable
          data={filtered}
          columns={columns}
          searchPlaceholder="Search appointment ID, patient, doctor..."
          toolbarExtra={
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-40 text-xs"
            >
              <option value="all">All Statuses</option>
              {['Scheduled', 'Confirmed', 'Checked In', 'Waiting', 'In Consultation', 'Completed', 'Cancelled', 'No Show'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          }
        />
      ) : (
        renderCalendarView()
      )}

      {/* Create Appointment Dialog */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>Schedule Demonstration Appointment</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <Label required>Patient</Label>
              <Select value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
                <option value="">Select patient...</option>
                {data.patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.referenceNumber})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Branch</Label>
              <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Department</Label>
              <Select
                value={departmentId}
                onChange={(e) => {
                  setDepartmentId(e.target.value);
                  setDoctorId('');
                }}
                required
              >
                <option value="">Select department...</option>
                {data.departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Doctor</Label>
              <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
                <option value="">Select active doctor...</option>
                {activeDoctorsForFilter.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.consultingRoom})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Appointment Date</Label>
              <Input type="date" value={apptDate} onChange={(e) => setApptDate(e.target.value)} required />
            </div>
            <div>
              <Label required>Available Time Slot</Label>
              <Select value={startTime} onChange={(e) => setStartTime(e.target.value)} required>
                <option value="">Select slot...</option>
                {slots.map((s) => (
                  <option key={s.time} value={s.time} disabled={!s.available}>
                    {s.time} {s.available ? '(Available)' : `(${s.reason})`}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Visit Type</Label>
              <Select value={visitType} onChange={(e) => setVisitType(e.target.value as Appointment['visitType'])}>
                {['New Consultation', 'Follow-up', 'Review', 'Specialist Consultation', 'Diagnostic Appointment'].map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Booking Source</Label>
              <Select value={bookingSource} onChange={(e) => setBookingSource(e.target.value as Appointment['bookingSource'])}>
                {['Walk-in', 'Reception', 'Phone Enquiry — Demo', 'Internal Referral'].map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label required>Administrative Reason</Label>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} required />
            </div>
            <div className="sm:col-span-2">
              <Label>Notes (Local Demo Only — no SMS/WhatsApp sent)</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit">Schedule Appointment</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reschedule Dialog */}
      <Dialog open={Boolean(reschedAppt)} onOpenChange={(o) => !o && setReschedAppt(null)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Reschedule {reschedAppt?.referenceNumber}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label required>New Date</Label>
              <Input type="date" value={reschedDate} onChange={(e) => setReschedDate(e.target.value)} />
            </div>
            <div>
              <Label required>New Start Time (HH:mm)</Label>
              <Input type="time" value={reschedTime} onChange={(e) => setReschedTime(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setReschedAppt(null)}>Cancel</Button>
              <Button
                size="sm"
                onClick={async () => {
                  if (!reschedAppt) return;
                  try {
                    await rescheduleAppointment(reschedAppt.id, reschedDate, reschedTime, actor);
                    toast.success(`Rescheduled ${reschedAppt.referenceNumber}`);
                    setReschedAppt(null);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Reschedule failed');
                  }
                }}
              >
                Confirm Reschedule
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Print Appointment Slip */}
      {printAppt && (
        <PrintDocumentDialog
          open={Boolean(printAppt)}
          onOpenChange={(o) => !o && setPrintAppt(null)}
          title="Demo Appointment Slip"
          referenceNumber={printAppt.referenceNumber}
        >
          <div className="grid grid-cols-2 gap-3 text-xs border border-slate-200 rounded-lg p-4">
            <div><span className="text-slate-500">Patient:</span> <strong>{patientMap.get(printAppt.patientId)?.fullName}</strong></div>
            <div><span className="text-slate-500">Doctor:</span> <strong>{doctorMap.get(printAppt.doctorId)?.name}</strong></div>
            <div><span className="text-slate-500">Department:</span> {deptMap.get(printAppt.departmentId)?.name}</div>
            <div><span className="text-slate-500">Date & Time:</span> {printAppt.appointmentDate} at {printAppt.startTime}</div>
            <div><span className="text-slate-500">Visit Type:</span> {printAppt.visitType}</div>
            <div><span className="text-slate-500">Status:</span> {printAppt.status}</div>
          </div>
        </PrintDocumentDialog>
      )}
    </div>
  );
};
