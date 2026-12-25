import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus, Clock, CalendarCheck, Armchair } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { DataTable } from '@/components/ui/DataTable';
import { Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate, newId, todayISO } from '@/utils/format';
import { detectAppointmentConflict, minutesToTime, timeToMinutes } from '@/domain/calculations';

export function ServicesPage() {
  const services = useLiveQuery(() => db.services.toArray(), []) || [];
  const [catFilter, setCatFilter] = useState('All');
  const filtered = services.filter((s) => catFilter === 'All' || s.category === catFilter);

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Code', cell: ({ getValue }) => <span className="ref-code text-xs text-primary">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Service Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'durationMinutes', header: 'Duration', cell: ({ getValue }) => `${String(getValue())} min` },
    { accessorKey: 'requiredSkill', header: 'Required Skill' },
    { accessorKey: 'basePricePaise', header: 'Rate', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'eligibleForCredits', header: 'Credit Eligible', cell: ({ getValue }) => (getValue() ? 'Yes' : 'No') },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Service Catalogue"
        description="Unisex hair, grooming, beauty, and non-medical relaxation services with configurable rates."
        actions={
          <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="w-48">
            <option value="All">All Categories</option>
            <option>Hair Services</option>
            <option>Grooming</option>
            <option>Beauty Services</option>
            <option>Relaxation Services</option>
          </Select>
        }
      />
      <DataTable data={filtered} columns={columns} title="Service Catalogue" exportFilename="poeage-services" />
    </div>
  );
}

export function PackagesPage() {
  const packages = useLiveQuery(() => db.servicePackages.toArray(), []) || [];
  const customerPackages = useLiveQuery(() => db.customerPackages.toArray(), []) || [];

  return (
    <div className="space-y-5">
      <PageHeader title="Service Packages" description="Prepaid session bundles managed separately from recurring club memberships." />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {packages.map((p) => {
          const sold = customerPackages.filter((cp) => cp.packageId === p.id).length;
          return (
            <Card key={p.id} className="p-5">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="ref-code text-[11px] text-muted-foreground">{p.refNumber}</span>
                  <h3 className="font-heading text-base font-semibold">{p.name}</h3>
                </div>
                <StatusBadge status={p.status} />
              </div>
              <p className="text-xs text-muted-foreground mt-1">{p.description}</p>
              <div className="mt-4 pt-3 border-t border-border flex justify-between items-baseline">
                <span className="font-heading text-xl font-semibold text-primary tabular-nums">{formatCurrency(p.pricePaise)}</span>
                <span className="text-xs text-muted-foreground">{p.totalSessions} sessions · {p.validityDays}d · {sold} sold</span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function AppointmentsPage() {
  const { activeBranchId } = useAppStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ customerId: '', serviceId: '', employeeId: '', stationId: '', date: todayISO(), startTime: '11:00' });

  const data = useLiveQuery(async () => {
    const [appointments, customers, employees, services, stations] = await Promise.all([
      db.appointments.toArray(),
      db.customers.toArray(),
      db.employees.toArray(),
      db.services.toArray(),
      db.stations.toArray(),
    ]);
    return { appointments, customers, employees, services, stations };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const cMap = new Map(data.customers.map((c) => [c.id, c.name]));
    const eMap = new Map(data.employees.map((e) => [e.id, e.name]));
    return data.appointments
      .filter((a) => activeBranchId === 'all' || a.branchId === activeBranchId)
      .map((a) => ({
        ...a,
        customerName: cMap.get(a.customerId) || 'Customer',
        staffName: eMap.get(a.employeeId) || 'Staff',
      }));
  }, [data, activeBranchId]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    const cus = data.customers.find((c) => c.id === (form.customerId || data.customers[0]?.id));
    const srv = data.services.find((s) => s.id === (form.serviceId || data.services[0]?.id));
    const emp = data.employees.find((em) => em.id === (form.employeeId || data.employees[0]?.id));
    if (!cus || !srv || !emp) return;

    const endTime = minutesToTime(timeToMinutes(form.startTime) + srv.durationMinutes);
    const conflict = detectAppointmentConflict(data.appointments, {
      employeeId: emp.id,
      stationId: form.stationId || undefined,
      date: form.date,
      startTime: form.startTime,
      endTime,
    });
    if (conflict.staffConflict) {
      toast.error(`${emp.name} already has an overlapping appointment at ${form.startTime}.`);
      return;
    }
    if (conflict.stationConflict) {
      toast.error('Selected station is already reserved during this slot.');
      return;
    }

    const now = new Date().toISOString();
    const refNumber = await nextRef('APT-2026');
    await db.appointments.add({
      id: newId(),
      refNumber,
      branchId: cus.branchId,
      customerId: cus.id,
      serviceId: srv.id,
      serviceName: srv.name,
      employeeId: emp.id,
      stationId: form.stationId || undefined,
      date: form.date,
      startTime: form.startTime,
      endTime,
      durationMinutes: srv.durationMinutes,
      estimatedPricePaise: srv.basePricePaise,
      discountPaise: 0,
      creditsReserved: 0,
      creditsRedeemed: 0,
      billingStatus: 'Unbilled',
      status: 'Confirmed',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Demo Admin',
      updatedBy: 'Demo Admin',
    });
    toast.success(`Appointment ${refNumber} booked`);
    setOpen(false);
  };

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Appt ID', cell: ({ getValue }) => <span className="ref-code text-xs text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'serviceName', header: 'Service' },
    { accessorKey: 'staffName', header: 'Assigned Staff' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'startTime', header: 'Time' },
    { accessorKey: 'estimatedPricePaise', header: 'Charge', cell: ({ getValue }) => <span className="tabular-nums">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="All Appointments"
        description="Conflict-checked service scheduling across staff and salon stations."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Book Appointment</Button>}
      />
      <DataTable data={rows} columns={columns} title="Appointments" exportFilename="poeage-appointments" />

      <Modal open={open} onClose={() => setOpen(false)} title="Create Appointment">
        <form onSubmit={handleBook} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field label="Customer">
            <Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
              {(data?.customers || []).slice(0, 60).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Service">
            <Select value={form.serviceId} onChange={(e) => setForm({ ...form, serviceId: e.target.value })}>
              {(data?.services || []).slice(0, 30).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.durationMinutes}m)</option>)}
            </Select>
          </Field>
          <Field label="Staff">
            <Select value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
              {(data?.employees || []).map((em) => <option key={em.id} value={em.id}>{em.name} — {em.designation}</option>)}
            </Select>
          </Field>
          <Field label="Station">
            <Select value={form.stationId} onChange={(e) => setForm({ ...form, stationId: e.target.value })}>
              <option value="">Auto-assign</option>
              {(data?.stations || []).map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
            </Select>
          </Field>
          <Field label="Date"><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <Field label="Start Time"><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></Field>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Confirm Booking</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AppointmentCalendarPage() {
  const [date, setDate] = useState(todayISO());
  const data = useLiveQuery(async () => {
    const [appointments, employees, customers] = await Promise.all([
      db.appointments.where('date').equals(date).toArray(),
      db.employees.limit(10).toArray(),
      db.customers.toArray(),
    ]);
    return { appointments, employees, customers };
  }, [date]);

  const cMap = new Map((data?.customers || []).map((c) => [c.id, c.name]));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Appointment Calendar & Staff Timeline"
        description="Day view across stylists and treatment stations."
        actions={<Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />}
      />
      <Card className="p-4 space-y-3">
        {(data?.appointments || []).length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No appointments scheduled on {formatDate(date)}.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {(data?.appointments || []).map((a) => (
              <div key={a.id} className="p-3.5 rounded-lg border border-border bg-secondary/30 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 ref-code text-xs font-semibold text-primary">
                    <Clock className="w-3 h-3" /> {a.startTime} – {a.endTime}
                  </span>
                  <StatusBadge status={a.status} />
                </div>
                <div className="font-medium text-sm">{a.serviceName}</div>
                <div className="text-xs text-muted-foreground">{cMap.get(a.customerId) || 'Customer'} · {a.refNumber}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export function WalkInQueuePage() {
  const walkIns = useLiveQuery(() => db.walkInQueue.toArray(), []) || [];
  const updateStatus = async (id: string, status: any) => {
    await db.walkInQueue.update(id, { status });
    toast.success(`Queue item updated to ${status}`);
  };
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'queueNumber', header: 'Token', cell: ({ getValue }) => <span className="font-mono font-semibold text-primary">#{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'membershipStatus', header: 'Membership' },
    { accessorKey: 'requestedService', header: 'Requested Service' },
    { accessorKey: 'arrivalTime', header: 'Arrival' },
    { accessorKey: 'estimatedWaitMin', header: 'Est. Wait', cell: ({ getValue }) => `${String(getValue())} min` },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status === 'Waiting' ? (
          <Button size="sm" variant="outline" onClick={() => updateStatus(row.original.id, 'In Service')}>Start</Button>
        ) : row.original.status === 'In Service' ? (
          <Button size="sm" variant="outline" onClick={() => updateStatus(row.original.id, 'Completed')}>Finish</Button>
        ) : null,
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Walk-In Queue" description="Track arrivals, estimated wait times, and member priority assignments." />
      <DataTable data={walkIns} columns={columns} title="Walk-In Queue" exportFilename="poeage-walkins" />
    </div>
  );
}

export function ResourceAvailabilityPage() {
  const stations = useLiveQuery(() => db.stations.toArray(), []) || [];
  return (
    <div className="space-y-4">
      <PageHeader title="Resource Availability" description="Live availability of salon chairs, treatment rooms, and grooming stations." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {stations.map((s) => (
          <Card key={s.id} className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Armchair className="w-4 h-4 text-primary" />
                <span className="font-medium text-sm">{s.name}</span>
              </div>
              <StatusBadge status={s.status} />
            </div>
            <div className="text-xs text-muted-foreground">{s.category} · Buffer: {s.prepBufferMin}m prep / {s.cleanupBufferMin}m clean</div>
          </Card>
        ))}
      </div>
    </div>
  );
}
