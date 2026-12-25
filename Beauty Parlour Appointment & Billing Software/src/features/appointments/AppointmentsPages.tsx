import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Plus,
  ScanBarcode,
  SearchCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import {
  calculateAppointmentEndTime,
  calculateLineTotals,
  checkSlotConflicts,
} from '@/domain/calculations';
import { formatDate, formatDuration, formatINR, formatTime, generateId, todayISO } from '@/utils/format';
import type { Appointment, AppointmentServiceLine, WalkInQueueEntry } from '@/types/models';

export const AllAppointmentsPage: React.FC<{ presetFilter?: 'All' | 'Requested' | 'Rescheduled' | 'Cancelled' }> = ({
  presetFilter = 'All',
}) => {
  const navigate = useNavigate();
  const { selectedBranchId } = useAppStore();
  const appointments = useLiveQuery(() => db.appointments.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const lines = useLiveQuery(() => db.appointmentServiceLines.toArray(), []) ?? [];

  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const brMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);

  const data = useMemo(() => {
    return appointments
      .filter((a) => (selectedBranchId === 'all' ? true : a.branchId === selectedBranchId))
      .filter((a) => {
        if (presetFilter === 'Requested') return a.status === 'Requested' || a.status === 'Tentative';
        if (presetFilter === 'Rescheduled') return a.rescheduleCount > 0;
        if (presetFilter === 'Cancelled') return a.status === 'Cancelled' || a.status === 'No-Show';
        return true;
      })
      .sort((a, b) => `${b.date}${b.startTime}`.localeCompare(`${a.date}${a.startTime}`));
  }, [appointments, selectedBranchId, presetFilter]);

  const titleMap = {
    All: 'All Appointments',
    Requested: 'Appointment Requests & Tentative',
    Rescheduled: 'Rescheduled Appointments',
    Cancelled: 'Cancellations & No-Shows',
  };

  const columns: ColumnDef<Appointment>[] = [
    {
      key: 'ref',
      header: 'Ref',
      sortValue: (a) => a.ref,
      exportValue: (a) => a.ref,
      render: (a) => <span className="font-mono text-xs font-semibold text-primary">{a.ref}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      sortValue: (a) => custMap.get(a.customerId)?.name ?? '',
      exportValue: (a) => custMap.get(a.customerId)?.name ?? '',
      render: (a) => (
        <div>
          <p className="font-semibold text-text">{custMap.get(a.customerId)?.name ?? 'Customer'}</p>
          <p className="text-[11px] text-text-muted">{brMap.get(a.branchId)?.city ?? ''}</p>
        </div>
      ),
    },
    {
      key: 'schedule',
      header: 'Date & Time',
      sortValue: (a) => `${a.date}${a.startTime}`,
      exportValue: (a) => `${a.date} ${a.startTime}`,
      render: (a) => (
        <div>
          <p className="font-medium tabular-nums">{formatDate(a.date)}</p>
          <p className="text-[11px] text-text-muted tabular-nums">{formatTime(a.startTime)} • {formatDuration(a.totalDurationMin)}</p>
        </div>
      ),
    },
    {
      key: 'services',
      header: 'Services',
      exportValue: (a) => lines.filter((l) => l.appointmentId === a.id).map((l) => l.serviceName).join('; '),
      render: (a) => {
        const sNames = lines.filter((l) => l.appointmentId === a.id).map((l) => l.serviceName);
        return <span className="text-xs text-text-secondary line-clamp-1 max-w-[200px]">{sNames.join(', ') || '—'}</span>;
      },
    },
    {
      key: 'staff',
      header: 'Beautician',
      exportValue: (a) => empMap.get(a.primaryBeauticianId)?.name ?? '',
      render: (a) => <span className="text-xs font-medium">{empMap.get(a.primaryBeauticianId)?.name ?? '—'}</span>,
    },
    {
      key: 'value',
      header: 'Value',
      sortValue: (a) => a.estimatedTotalPaise,
      exportValue: (a) => a.estimatedTotalPaise / 100,
      render: (a) => <span className="font-semibold tabular-nums">{formatINR(a.estimatedTotalPaise)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      exportValue: (a) => a.status,
      render: (a) => <Badge>{a.status}</Badge>,
    },
    {
      key: 'pay',
      header: 'Payment',
      exportValue: (a) => a.paymentStatus,
      render: (a) => <Badge tone={a.paymentStatus === 'Paid' ? 'success' : a.paymentStatus === 'Deposit Paid' ? 'info' : 'neutral'}>{a.paymentStatus}</Badge>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={titleMap[presetFilter]}
        description="Track customer visits, schedules, assigned beauticians, and billing statuses."
        actions={
          <Button onClick={() => navigate('/appointments/new')}>
            <CalendarPlus className="h-4 w-4" /> New Appointment
          </Button>
        }
      />
      <DataTable
        data={data}
        columns={columns}
        searchPlaceholder="Search by ref, customer, beautician..."
        searchFilter={(a, q) =>
          a.ref.toLowerCase().includes(q) ||
          (custMap.get(a.customerId)?.name.toLowerCase().includes(q) ?? false) ||
          (empMap.get(a.primaryBeauticianId)?.name.toLowerCase().includes(q) ?? false)
        }
        statusOptions={['Draft', 'Requested', 'Tentative', 'Confirmed', 'Arrived', 'Waiting', 'In Service', 'Completed', 'No-Show', 'Cancelled']}
        getStatus={(a) => a.status}
        exportFilename={`poeage-appointments-${presetFilter.toLowerCase()}`}
        onRowClick={(a) => navigate(`/appointments/${a.id}`)}
        emptyMessage="No appointments match the selected filters."
      />
    </div>
  );
};

export const NewAppointmentWizardPage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedBranchId, activeUserName } = useAppStore();
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const services = useLiveQuery(() => db.services.where('status').equals('Active').toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.where('status').equals('Active').toArray(), []) ?? [];
  const stations = useLiveQuery(() => db.serviceStations.toArray(), []) ?? [];
  const appointments = useLiveQuery(() => db.appointments.toArray(), []) ?? [];
  const shifts = useLiveQuery(() => db.staffShifts.toArray(), []) ?? [];
  const bridalFunctions = useLiveQuery(() => db.bridalFunctions.toArray(), []) ?? [];

  const [step, setStep] = useState(1);
  const [branchId, setBranchId] = useState(selectedBranchId === 'all' ? 'br-erode' : selectedBranchId);
  const [customerId, setCustomerId] = useState('');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [date, setDate] = useState(todayISO());
  const [startTime, setStartTime] = useState('11:00');
  const [employeeId, setEmployeeId] = useState('');
  const [stationId, setStationId] = useState('');
  const [source, setSource] = useState<Appointment['source']>('Reception');
  const [depositRupees, setDepositRupees] = useState('0');
  const [discountRupees, setDiscountRupees] = useState('0');
  const [saveStatus, setSaveStatus] = useState<'Confirmed' | 'Tentative' | 'Requested'>('Confirmed');
  const [notes, setNotes] = useState('');

  const selectedServices = useMemo(
    () => selectedServiceIds.map((id) => services.find((s) => s.id === id)).filter(Boolean) as typeof services,
    [selectedServiceIds, services],
  );
  const totalDuration = useMemo(
    () => selectedServices.reduce((s, x) => s + x.durationMin, 0) || 45,
    [selectedServices],
  );
  const subtotalPaise = useMemo(
    () => selectedServices.reduce((s, x) => s + x.basePricePaise, 0),
    [selectedServices],
  );
  const discountPaise = Math.min(subtotalPaise, Math.max(0, Math.round(Number(discountRupees || 0) * 100)));
  const taxPaise = Math.round(((subtotalPaise - discountPaise) * 18) / 100);
  const grandTotalPaise = subtotalPaise - discountPaise + taxPaise;
  const endTime = calculateAppointmentEndTime(startTime, totalDuration);

  const conflicts = useMemo(() => {
    if (!employeeId || !date || !startTime) return [];
    return checkSlotConflicts({
      date,
      startTime,
      durationMin: totalDuration,
      employeeId,
      stationId: stationId || undefined,
      appointments,
      bridalFunctions,
      shifts,
      employees,
      stations,
    });
  }, [date, startTime, totalDuration, employeeId, stationId, appointments, bridalFunctions, shifts, employees, stations]);

  const branchStaff = useMemo(
    () => employees.filter((e) => e.branchId === branchId || employees.length < 10),
    [employees, branchId],
  );
  const branchStations = useMemo(
    () => stations.filter((s) => s.branchId === branchId),
    [stations, branchId],
  );

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleConfirm = async () => {
    if (!customerId) return toast.error('Please select a customer.');
    if (selectedServices.length === 0) return toast.error('Please select at least one service.');
    if (!employeeId) return toast.error('Please assign a beautician.');
    if (saveStatus === 'Confirmed' && conflicts.length > 0) {
      return toast.error('Scheduling conflict detected. Choose another time/beautician or save as Tentative.');
    }

    const aptId = generateId();
    const ref = await nextRef('APT', true);
    const depositPaise = Math.min(grandTotalPaise, Math.max(0, Math.round(Number(depositRupees || 0) * 100)));
    const now = new Date().toISOString();

    const apt: Appointment = {
      id: aptId,
      ref,
      branchId,
      customerId,
      date,
      startTime,
      endTime,
      totalDurationMin: totalDuration,
      primaryBeauticianId: employeeId,
      primaryStationId: stationId || undefined,
      source,
      estimatedTotalPaise: grandTotalPaise,
      discountPaise,
      taxPaise,
      depositRequiredPaise: depositPaise,
      depositPaidPaise: depositPaise,
      paymentStatus: depositPaise >= grandTotalPaise && grandTotalPaise > 0 ? 'Paid' : depositPaise > 0 ? 'Deposit Paid' : 'Unpaid',
      notes,
      rescheduleCount: 0,
      status: saveStatus,
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    };

    let cursorMin = Number(startTime.split(':')[0]) * 60 + Number(startTime.split(':')[1]);
    const serviceLines: AppointmentServiceLine[] = selectedServices.map((srv, idx) => {
      const plannedStart = `${String(Math.floor(cursorMin / 60) % 24).padStart(2, '0')}:${String(cursorMin % 60).padStart(2, '0')}`;
      cursorMin += srv.durationMin;
      return {
        id: generateId(),
        appointmentId: aptId,
        serviceId: srv.id,
        serviceName: srv.name,
        employeeId,
        stationId: stationId || undefined,
        plannedStart,
        plannedDurationMin: srv.durationMin,
        prepBufferMin: srv.prepBufferMin,
        cleanupBufferMin: srv.cleanupBufferMin,
        quotedRatePaise: srv.basePricePaise,
        discountPaise: 0,
        taxRatePct: srv.taxRatePct,
        isPackageRedemption: false,
        sortOrder: idx,
        status: 'Scheduled',
      };
    });

    await db.transaction('rw', [db.appointments, db.appointmentServiceLines, db.customerPayments], async () => {
      await db.appointments.add(apt);
      await db.appointmentServiceLines.bulkAdd(serviceLines);
      if (depositPaise > 0) {
        const payRef = await nextRef('ADV', true);
        await db.customerPayments.add({
          id: generateId(),
          ref: payRef,
          branchId,
          customerId,
          appointmentId: aptId,
          paymentKind: 'Appointment Deposit',
          amountPaise: depositPaise,
          date: todayISO(),
          method: 'UPI Recorded',
          txnRef: `DEMO-ADV-${Date.now().toString().slice(-5)}`,
          status: 'Recorded',
          createdAt: now,
          updatedAt: now,
          createdBy: activeUserName,
          updatedBy: activeUserName,
        });
      }
    });

    await logActivity({
      branchId,
      module: 'Appointments',
      recordRef: ref,
      action: 'Create Appointment',
      summary: `Booked ${selectedServices.length} service(s) for ${date} ${startTime} (${saveStatus}).`,
    });

    toast.success(`Appointment ${ref} created successfully!`);
    navigate(`/appointments/${aptId}`);
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <PageHeader
        title="New Appointment Wizard"
        description="Guided 5-step booking with real-time beautician and service station conflict detection."
        actions={
          <Button variant="outline" onClick={() => navigate('/appointments')}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        }
      />

      {/* Stepper */}
      <div className="grid grid-cols-5 gap-2">
        {['1. Customer', '2. Services', '3. Schedule', '4. Pricing', '5. Confirm'].map((label, idx) => {
          const sNum = idx + 1;
          const active = step === sNum;
          const done = step > sNum;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setStep(sNum)}
              className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-primary bg-primary text-white dark:text-[#19151C]'
                  : done
                  ? 'border-success/40 bg-success/10 text-success'
                  : 'border-border bg-card text-text-muted'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <Card className="p-6 space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Select Branch &amp; Customer</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Branch</Label>
                <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Customer *</Label>
                <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                  <option value="">-- Choose fictional customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.ref})</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Booking Source</Label>
                <Select value={source} onChange={(e) => setSource(e.target.value as Appointment['source'])}>
                  {['Reception', 'Walk-In', 'Telephone Enquiry', 'Existing Customer Referral', 'Social Media Reference', 'Bridal Enquiry'].map((src) => (
                    <option key={src} value={src}>{src}</option>
                  ))}
                </Select>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Select Services ({selectedServiceIds.length} selected)</h2>
              <span className="text-xs font-semibold text-primary">
                Total: {formatDuration(totalDuration)} • {formatINR(subtotalPaise)}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-[380px] overflow-y-auto pr-1">
              {services.map((srv) => {
                const picked = selectedServiceIds.includes(srv.id);
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => toggleService(srv.id)}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      picked ? 'border-primary bg-soft-accent' : 'border-border bg-card hover:bg-surface/60'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-semibold text-text truncate">{srv.name}</p>
                      <p className="text-[11px] text-text-muted">
                        {formatDuration(srv.durationMin)} • {srv.requiredSkill}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-primary tabular-nums shrink-0">
                      {formatINR(srv.basePricePaise)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Assign Beautician, Station &amp; Time</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Appointment Date *</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div>
                <Label>Start Time *</Label>
                <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </div>
              <div>
                <Label>Assigned Beautician *</Label>
                <Select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
                  <option value="">-- Select staff --</option>
                  {branchStaff.map((e) => (
                    <option key={e.id} value={e.id}>{e.name} — {e.designation}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Service Station</Label>
                <Select value={stationId} onChange={(e) => setStationId(e.target.value)}>
                  <option value="">-- Optional station --</option>
                  {branchStations.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.category})</option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-surface/50 p-3 text-xs">
              Scheduled Interval: <strong>{formatTime(startTime)} – {formatTime(endTime)}</strong> ({formatDuration(totalDuration)})
            </div>
            {employeeId && conflicts.length === 0 && (
              <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-xs text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> No staff, shift, break, bridal, or station conflicts detected.
              </div>
            )}
            {conflicts.length > 0 && (
              <div className="space-y-1 rounded-lg border border-error/30 bg-error/10 p-3 text-xs text-error">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="h-4 w-4" /> Scheduling Conflict Detected
                </div>
                {conflicts.map((c, i) => (
                  <p key={i}>• {c.message}</p>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Pricing &amp; Deposit Estimate</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Approved Discount (₹)</Label>
                <Input type="number" min="0" value={discountRupees} onChange={(e) => setDiscountRupees(e.target.value)} />
              </div>
              <div>
                <Label>Booking Deposit Recorded (₹)</Label>
                <Input type="number" min="0" value={depositRupees} onChange={(e) => setDepositRupees(e.target.value)} />
              </div>
            </div>
            <div className="rounded-xl border border-border bg-surface/40 p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-text-secondary">Service Subtotal</span><span className="tabular-nums">{formatINR(subtotalPaise)}</span></div>
              <div className="flex justify-between"><span className="text-text-secondary">Discount</span><span className="tabular-nums text-success">-{formatINR(discountPaise)}</span></div>
              <div className="flex justify-between"><span className="text-text-secondary">Illustrative Tax (18%)</span><span className="tabular-nums">{formatINR(taxPaise)}</span></div>
              <div className="border-t border-border pt-2 flex justify-between font-bold text-base">
                <span>Estimated Total</span>
                <span className="tabular-nums text-primary">{formatINR(grandTotalPaise)}</span>
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Confirm Booking</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Save Status</Label>
                <Select value={saveStatus} onChange={(e) => setSaveStatus(e.target.value as 'Confirmed' | 'Tentative' | 'Requested')}>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Tentative">Tentative Hold</option>
                  <option value="Requested">Requested (Pending)</option>
                </Select>
              </div>
              <div>
                <Label>Notes / Preferences</Label>
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Customer requests or instructions..." />
              </div>
            </div>
            <div className="rounded-xl border border-border bg-soft-accent/50 p-4 text-xs space-y-1.5">
              <p><strong>Customer:</strong> {customers.find((c) => c.id === customerId)?.name ?? 'Not selected'}</p>
              <p><strong>Services:</strong> {selectedServices.map((s) => s.name).join(', ') || 'None'}</p>
              <p><strong>Schedule:</strong> {formatDate(date)} • {formatTime(startTime)} – {formatTime(endTime)}</p>
              <p><strong>Beautician:</strong> {employees.find((e) => e.id === employeeId)?.name ?? 'Not selected'}</p>
              <p><strong>Estimated Total:</strong> {formatINR(grandTotalPaise)}</p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-border pt-4">
          <Button variant="outline" disabled={step === 1} onClick={() => setStep((s) => Math.max(1, s - 1))}>
            Previous
          </Button>
          {step < 5 ? (
            <Button onClick={() => setStep((s) => Math.min(5, s + 1))}>Next Step</Button>
          ) : (
            <Button onClick={handleConfirm}>
              <CheckCircle2 className="h-4 w-4" /> Create Appointment
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

export const AppointmentDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const apt = useLiveQuery(() => (id ? db.appointments.get(id) : undefined), [id]);
  const customer = useLiveQuery(() => (apt ? db.customers.get(apt.customerId) : undefined), [apt?.customerId]);
  const employee = useLiveQuery(() => (apt ? db.employees.get(apt.primaryBeauticianId) : undefined), [apt?.primaryBeauticianId]);
  const station = useLiveQuery(() => (apt?.primaryStationId ? db.serviceStations.get(apt.primaryStationId) : undefined), [apt?.primaryStationId]);
  const lines = useLiveQuery(() => (id ? db.appointmentServiceLines.where('appointmentId').equals(id).toArray() : []), [id]) ?? [];

  if (!apt) {
    return (
      <Card className="p-10 text-center">
        <p className="text-sm text-text-muted">Appointment not found.</p>
        <Button className="mt-4" variant="outline" onClick={() => navigate('/appointments')}>
          Back to Appointments
        </Button>
      </Card>
    );
  }

  const changeStatus = async (status: Appointment['status']) => {
    await db.appointments.update(apt.id, { status, updatedAt: new Date().toISOString() });
    await logActivity({
      branchId: apt.branchId,
      module: 'Appointments',
      recordRef: apt.ref,
      action: `Status -> ${status}`,
      summary: `Appointment ${apt.ref} updated to ${status}.`,
    });
    toast.success(`Appointment marked as ${status}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${apt.ref} — ${customer?.name ?? 'Customer'}`}
        description={`${formatDate(apt.date)} • ${formatTime(apt.startTime)} to ${formatTime(apt.endTime)} (${formatDuration(apt.totalDurationMin)})`}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/appointments')}>
              <ArrowLeft className="h-4 w-4" /> All Appointments
            </Button>
            {apt.status !== 'Completed' && apt.status !== 'Cancelled' && (
              <Button variant="success" onClick={() => changeStatus('Completed')}>
                Mark Completed
              </Button>
            )}
            <Button onClick={() => navigate(`/pos?appointmentId=${apt.id}`)}>
              <ScanBarcode className="h-4 w-4" /> Open in POS
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-text-muted">Appointment Status</p>
          <div className="mt-2"><Badge>{apt.status}</Badge></div>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-text-muted">Primary Beautician</p>
          <p className="mt-1 text-sm font-bold">{employee?.name ?? '—'}</p>
          <p className="text-xs text-text-muted">{station?.name ?? 'No station'}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-text-muted">Estimated Total</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-primary">{formatINR(apt.estimatedTotalPaise)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-text-muted">Payment Status</p>
          <div className="mt-2"><Badge>{apt.paymentStatus}</Badge></div>
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-bold">Service Lines</h2>
          <div className="flex flex-wrap gap-1.5">
            {(['Arrived', 'Waiting', 'In Service', 'Completed', 'No-Show', 'Cancelled'] as const).map((s) => (
              <Button key={s} size="sm" variant={apt.status === s ? 'primary' : 'outline'} onClick={() => changeStatus(s)}>
                {s}
              </Button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface/65 text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-2.5">Service</th>
                <th className="px-4 py-2.5">Planned</th>
                <th className="px-4 py-2.5">Duration</th>
                <th className="px-4 py-2.5">Quoted Rate</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {lines.map((l) => (
                <tr key={l.id} className="h-12">
                  <td className="px-4 font-medium">{l.serviceName}</td>
                  <td className="px-4 tabular-nums">{formatTime(l.plannedStart)}</td>
                  <td className="px-4">{formatDuration(l.plannedDurationMin)}</td>
                  <td className="px-4 tabular-nums">{formatINR(l.quotedRatePaise)}</td>
                  <td className="px-4"><Badge>{l.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export const WalkInQueuePage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedBranchId, activeUserName } = useAppStore();
  const queue = useLiveQuery(() => db.walkInQueue.toArray(), []) ?? [];
  const services = useLiveQuery(() => db.services.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.where('status').equals('Active').toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91 98*** ***99');
  const [serviceId, setServiceId] = useState('srv-13');
  const [priority, setPriority] = useState<WalkInQueueEntry['priority']>('Normal');

  const srvMap = useMemo(() => new Map(services.map((s) => [s.id, s])), [services]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const activeQueue = useMemo(
    () =>
      queue
        .filter((q) => (selectedBranchId === 'all' ? true : q.branchId === selectedBranchId))
        .filter((q) => !['Completed', 'Left Without Service', 'Cancelled'].includes(q.status))
        .sort((a, b) => a.queueNumber - b.queueNumber),
    [queue, selectedBranchId],
  );

  const addWalkIn = async () => {
    if (!name.trim()) return toast.error('Enter customer name.');
    const srv = srvMap.get(serviceId);
    const maxNo = queue.reduce((m, x) => Math.max(m, x.queueNumber), 0);
    const ref = await nextRef('WLQ', true);
    const now = new Date().toISOString();
    await db.walkInQueue.add({
      id: generateId(),
      ref,
      branchId: selectedBranchId === 'all' ? 'br-erode' : selectedBranchId,
      queueNumber: maxNo + 1,
      customerName: name.trim(),
      phone,
      serviceIds: [serviceId],
      estimatedDurationMin: srv?.durationMin ?? 30,
      arrivalTime: now,
      priority,
      notes: 'Added at reception walk-in queue.',
      status: 'Waiting',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    toast.success(`Walk-in #${maxNo + 1} added to queue`);
    setName('');
    setOpen(false);
  };

  const assignAndStart = async (w: WalkInQueueEntry) => {
    const emp = employees.find((e) => e.branchId === w.branchId) ?? employees[0];
    if (!emp) return;
    await db.walkInQueue.update(w.id, { assignedBeauticianId: emp.id, status: 'In Service', updatedAt: new Date().toISOString() });
    toast.success(`${w.customerName} assigned to ${emp.name}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Walk-In Customer Queue"
        description="Reception-friendly live queue with arrival timers, priorities, and instant beautician assignment."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add Walk-In
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {activeQueue.length === 0 ? (
          <Card className="p-10 text-center text-sm text-text-muted md:col-span-3">
            No walk-in customers are currently waiting.
          </Card>
        ) : (
          activeQueue.map((w) => {
            const waitMin = Math.max(0, Math.round((Date.now() - new Date(w.arrivalTime).getTime()) / 60000));
            return (
              <Card key={w.id} className="p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-primary">Queue #{w.queueNumber}</span>
                      <h3 className="text-base font-bold text-text">{w.customerName}</h3>
                      <p className="text-xs text-text-muted">{w.ref} • {w.phone}</p>
                    </div>
                    <Badge tone={w.priority === 'Urgent' ? 'error' : w.priority === 'VIP' ? 'lavender' : 'warning'}>
                      {w.priority}
                    </Badge>
                  </div>
                  <div className="mt-3 text-xs text-text-secondary space-y-1">
                    <p>Service: <strong>{w.serviceIds.map((id) => srvMap.get(id)?.name ?? id).join(', ')}</strong></p>
                    <p className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> Waiting: <strong>{waitMin} min</strong> • Est. {formatDuration(w.estimatedDurationMin)}</p>
                    {w.assignedBeauticianId && <p>Assigned: <strong>{empMap.get(w.assignedBeauticianId)?.name}</strong></p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border">
                  {w.status === 'Waiting' && (
                    <Button size="sm" onClick={() => assignAndStart(w)}>
                      <UserCheck className="h-3.5 w-3.5" /> Assign &amp; Start
                    </Button>
                  )}
                  {w.status === 'In Service' && (
                    <Button size="sm" variant="success" onClick={() => db.walkInQueue.update(w.id, { status: 'Completed' })}>
                      Complete
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => navigate('/pos')}>
                    POS Bill
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => db.walkInQueue.update(w.id, { status: 'Left Without Service' })}>
                    Remove
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Walk-In Customer">
        <div className="space-y-4">
          <div>
            <Label>Customer Name *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Divya Kumar" />
          </div>
          <div>
            <Label>Masked Contact</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <Label>Requested Service</Label>
            <Select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({formatDuration(s.durationMin)})</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Priority</Label>
            <Select value={priority} onChange={(e) => setPriority(e.target.value as WalkInQueueEntry['priority'])}>
              <option value="Normal">Normal</option>
              <option value="VIP">VIP</option>
              <option value="Urgent">Urgent</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={addWalkIn}>Add to Queue</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export const AvailabilityCheckerPage: React.FC = () => {
  const navigate = useNavigate();
  const [date, setDate] = useState(todayISO());
  const [startTime, setStartTime] = useState('11:00');
  const [serviceId, setServiceId] = useState('srv-28');
  const services = useLiveQuery(() => db.services.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.where('status').equals('Active').toArray(), []) ?? [];
  const appointments = useLiveQuery(() => db.appointments.toArray(), []) ?? [];
  const shifts = useLiveQuery(() => db.staffShifts.toArray(), []) ?? [];
  const bridalFunctions = useLiveQuery(() => db.bridalFunctions.toArray(), []) ?? [];

  const srv = services.find((s) => s.id === serviceId);
  const duration = srv?.durationMin ?? 60;

  const results = useMemo(() => {
    return employees.slice(0, 14).map((emp) => {
      const conflicts = checkSlotConflicts({
        date,
        startTime,
        durationMin: duration,
        employeeId: emp.id,
        appointments,
        bridalFunctions,
        shifts,
        employees,
      });
      return { emp, conflicts, available: conflicts.length === 0 };
    });
  }, [employees, date, startTime, duration, appointments, bridalFunctions, shifts]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Appointment Availability Checker"
        description="Real-time engine validating shifts, breaks, existing appointments, and bridal travel buffers."
      />
      <Card className="p-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label>Date</Label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <Label>Preferred Time</Label>
          <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        </div>
        <div>
          <Label>Service</Label>
          <Select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({formatDuration(s.durationMin)})</option>
            ))}
          </Select>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {results.map(({ emp, conflicts, available }) => (
          <Card key={emp.id} className="p-4 flex flex-col justify-between gap-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-text">{emp.name}</p>
                <p className="text-xs text-text-muted">{emp.designation}</p>
              </div>
              <Badge tone={available ? 'success' : 'error'}>{available ? 'Available' : 'Busy'}</Badge>
            </div>
            {available ? (
              <p className="text-xs text-success">
                Open {formatTime(startTime)} – {formatTime(calculateAppointmentEndTime(startTime, duration))}
              </p>
            ) : (
              <div className="text-[11px] text-error space-y-0.5">
                {conflicts.map((c, i) => <p key={i}>• {c.message}</p>)}
              </div>
            )}
            <Button size="sm" variant={available ? 'primary' : 'outline'} onClick={() => navigate('/appointments/new')}>
              {available ? 'Book Slot' : 'View Wizard'}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const TodayOperationsPage: React.FC = () => {
  const navigate = useNavigate();
  const today = todayISO();
  const appointments = useLiveQuery(() => db.appointments.where('date').equals(today).toArray(), [today]) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const stations = useLiveQuery(() => db.serviceStations.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  const groups = [
    { label: 'Arriving / Confirmed', items: appointments.filter((a) => ['Confirmed', 'Arrived'].includes(a.status)), next: 'In Service' as const, btn: 'Start Service' },
    { label: 'Active Services (In Chair)', items: appointments.filter((a) => a.status === 'In Service'), next: 'Completed' as const, btn: 'Complete' },
    { label: 'Completed Awaiting Billing', items: appointments.filter((a) => a.status === 'Completed' && a.paymentStatus !== 'Paid'), next: null, btn: 'Send to POS' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Today's Beauty Studio Operations"
        description={`Live floor control for ${formatDate(today)} across active chairs, rooms, and billing.`}
        actions={<Button onClick={() => navigate('/pos')}><ScanBarcode className="h-4 w-4" /> Open POS</Button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {groups.map((g) => (
          <Card key={g.label} className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-text">{g.label}</h2>
              <Badge tone="primary">{g.items.length}</Badge>
            </div>
            <div className="space-y-2">
              {g.items.length === 0 ? (
                <p className="text-xs text-text-muted py-6 text-center">No records right now.</p>
              ) : (
                g.items.map((a) => (
                  <div key={a.id} className="rounded-lg border border-border bg-surface/40 p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{custMap.get(a.customerId)?.name ?? a.ref}</p>
                      <p className="text-[11px] text-text-muted">{formatTime(a.startTime)} • {formatINR(a.estimatedTotalPaise)}</p>
                    </div>
                    <Button
                      size="sm"
                      onClick={async () => {
                        if (g.next) {
                          await db.appointments.update(a.id, { status: g.next });
                          toast.success(`${a.ref} -> ${g.next}`);
                        } else {
                          navigate(`/pos?appointmentId=${a.id}`);
                        }
                      }}
                    >
                      {g.btn}
                    </Button>
                  </div>
                ))
              )}
            </div>
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <h2 className="text-sm font-bold mb-3">Service Stations Readiness</h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
          {stations.slice(0, 10).map((s) => (
            <div key={s.id} className="rounded-lg border border-border p-3 text-xs">
              <p className="font-semibold truncate">{s.name}</p>
              <p className="text-[10px] text-text-muted truncate">{s.category}</p>
              <Badge className="mt-2">{s.status}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export const MyWorkspacePage: React.FC = () => {
  const navigate = useNavigate();
  const { activeUserName, activeRoleId } = useAppStore();
  const today = todayISO();
  const appointments = useLiveQuery(() => db.appointments.where('date').equals(today).toArray(), [today]) ?? [];
  const commissions = useLiveQuery(() => db.commissionEntries.toArray(), []) ?? [];
  const followUps = useLiveQuery(() => db.customerFollowUps.where('status').equals('Pending').toArray(), []) ?? [];
  const totalComPaise = commissions.slice(0, 15).reduce((s, c) => s + c.commissionPaise, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Welcome, ${activeUserName}`}
        description={`Personal demonstration workspace (${activeRoleId.replace('_', ' ')}).`}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs text-text-muted">Today's Studio Appointments</p>
          <p className="text-2xl font-bold mt-1 tabular-nums">{appointments.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-text-muted">Pending Follow-Ups</p>
          <p className="text-2xl font-bold mt-1 tabular-nums">{followUps.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-text-muted">Sample Commission Summary</p>
          <p className="text-2xl font-bold mt-1 tabular-nums text-primary">{formatINR(totalComPaise)}</p>
        </Card>
      </div>
      <Card className="p-5">
        <h2 className="text-sm font-bold mb-3">Quick Personal Actions</h2>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => navigate('/today-operations')}>Today's Operations</Button>
          <Button variant="outline" onClick={() => navigate('/calendar')}>My Schedule</Button>
          <Button variant="outline" onClick={() => navigate('/follow-ups')}>Assigned Follow-Ups</Button>
          <Button variant="outline" onClick={() => navigate('/commissions')}>My Commissions</Button>
        </div>
      </Card>
    </div>
  );
};
