import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, CheckCircle2, ClipboardCheck, AlertTriangle, Calendar, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { addDays } from 'date-fns';
import { db, nextRef, logActivity } from '@/database/db';
import type { PriorityLevel, ServiceRequest, WorkOrder } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/forms/ModalDrawer';
import { Button, Card, Input, Label, Select, Textarea, PageHeader, StatusBadge, PriorityBadge, DateDisplay, CurrencyDisplay } from '@/components/ui/primitives';
import { nowISO, todayISO, uid } from '@/utils/format';
import { hasAppointmentConflict } from '@/domain/calculations';

const SR_CATEGORIES = [
  'Water Flow Complaint', 'Water Leakage Reported', 'Purifier Not Operating',
  'Unusual Sound Reported', 'Taste Concern Reported', 'Odour Concern Reported',
  'Filter Replacement Request', 'Membrane Replacement Request', 'Pump Complaint',
  'Storage Tank Concern', 'General Maintenance', 'Warranty Service', 'Equipment Replacement',
];

export function ServiceRequestsPage() {
  const [searchParams] = useSearchParams();
  const requests = useLiveQuery(() => db.serviceRequests.reverse().toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const purifiers = useLiveQuery(() => db.installedPurifiers.toArray(), []) ?? [];
  const techs = useLiveQuery(() => db.staff.filter((s) => s.isTechnician).toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const techMap = new Map(techs.map((t) => [t.id, t.name]));

  const [statusFilter, setStatusFilter] = useState('all');
  const [open, setOpen] = useState(searchParams.get('new') === '1');
  const [form, setForm] = useState({ customerId: '', purifierId: '', category: 'Water Flow Complaint', complaint: '', priority: 'Normal' as PriorityLevel, technicianId: '' });

  const filtered = useMemo(
    () => (statusFilter === 'all' ? requests : requests.filter((r) => r.status === statusFilter)),
    [requests, statusFilter]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cus = customers.find((c) => c.id === form.customerId);
    if (!cus || !form.complaint.trim()) {
      toast.error('Customer and reported complaint are required.');
      return;
    }
    const pur = purifiers.find((p) => p.id === form.purifierId);
    const ts = nowISO();
    const ticket = await nextRef('POEAGE-SRV');
    const srId = uid();
    await db.serviceRequests.add({
      id: srId, ticketNumber: ticket, customerId: cus.id, locationId: pur?.locationId || '',
      purifierId: pur?.id, branchId: cus.branchId, category: form.category,
      reportedComplaint: form.complaint.trim(), priority: form.priority, receivedAt: todayISO(),
      technicianId: form.technicianId || undefined, amcContractId: pur?.amcContractId,
      estimatedChargePaise: pur?.amcContractId ? 0 : 45000,
      status: form.technicianId ? 'Scheduled' : 'Awaiting Assignment', createdAt: ts, updatedAt: ts,
    });
    await logActivity({ module: 'Service Requests', action: 'Created', recordRef: ticket, description: `${form.category} for ${cus.name}` });
    toast.success(`Service Ticket ${ticket} created`);
    setOpen(false);
  };

  const createWorkOrder = async (sr: ServiceRequest) => {
    if (sr.workOrderId) {
      toast.info('Work order already exists for this ticket.');
      return;
    }
    const ts = nowISO();
    const woCode = await nextRef('POEAGE-WO');
    const woId = uid();
    await db.transaction('rw', db.workOrders, db.serviceRequests, async () => {
      await db.workOrders.add({
        id: woId, workOrderNumber: woCode, type: sr.category.includes('Filter') ? 'Filter Replacement' : sr.amcContractId ? 'AMC Service' : 'General Service',
        sourceType: 'ServiceRequest', sourceId: sr.id, customerId: sr.customerId, locationId: sr.locationId,
        purifierId: sr.purifierId, branchId: sr.branchId, technicianId: sr.technicianId,
        amcContractId: sr.amcContractId, scheduledDate: todayISO(), startTime: '10:00', endTime: '11:30',
        workScope: sr.reportedComplaint, labourChargePaise: 35000, visitChargePaise: 45000,
        labourCovered: Boolean(sr.amcContractId), materials: [], status: sr.technicianId ? 'Assigned' : 'Created',
        priority: sr.priority, createdAt: ts, updatedAt: ts,
      });
      await db.serviceRequests.update(sr.id, { workOrderId: woId, status: 'Scheduled', updatedAt: ts });
    });
    await logActivity({ module: 'Work Orders', action: 'Created', recordRef: woCode, description: `Generated from ticket ${sr.ticketNumber}` });
    toast.success(`Work Order ${woCode} created`);
  };

  const columns: ColumnDef<ServiceRequest>[] = [
    { accessorKey: 'ticketNumber', header: 'Ticket #', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.ticketNumber}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { id: 'tech', header: 'Technician', cell: ({ row }) => (row.original.technicianId ? techMap.get(row.original.technicianId) : 'Unassigned') },
    { accessorKey: 'receivedAt', header: 'Received', cell: ({ row }) => <DateDisplay date={row.original.receivedAt} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => !row.original.workOrderId && !['Resolved', 'Closed', 'Cancelled'].includes(row.original.status) && (
        <Button variant="secondary" size="sm" onClick={() => createWorkOrder(row.original)}>
          <ClipboardCheck className="h-3.5 w-3.5" /> Work Order
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Service Requests" description="Manage customer complaints and service tickets. Categories represent customer reports, not automated diagnoses."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New Service Request</Button>}
      />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search tickets..." exportTitle="Service Requests"
        filters={
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
            <option value="all">All Statuses</option>
            {['Open', 'Awaiting Assignment', 'Scheduled', 'In Progress', 'Awaiting Spare Parts', 'Resolved', 'Closed'].map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        }
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Service Request"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Create Ticket</Button></>}
      >
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2"><Label>Customer *</Label><Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value, purifierId: '' })} required><option value="">Select customer...</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
          <div className="sm:col-span-2"><Label>Installed Purifier (optional)</Label><Select value={form.purifierId} onChange={(e) => setForm({ ...form, purifierId: e.target.value })}><option value="">Select purifier...</option>{purifiers.filter((p) => !form.customerId || p.customerId === form.customerId).map((p) => <option key={p.id} value={p.id}>{p.assetCode} — {p.brand} {p.model}</option>)}</Select></div>
          <div><Label>Request Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{SR_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <div><Label>Priority</Label><Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}><option value="Low">Low</option><option value="Normal">Normal</option><option value="High">High</option><option value="Urgent">Urgent</option></Select></div>
          <div className="sm:col-span-2"><Label>Assign Technician</Label><Select value={form.technicianId} onChange={(e) => setForm({ ...form, technicianId: e.target.value })}><option value="">Unassigned</option>{techs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></div>
          <div className="sm:col-span-2"><Label>Customer-Reported Complaint *</Label><Textarea value={form.complaint} onChange={(e) => setForm({ ...form, complaint: e.target.value })} required /></div>
        </form>
      </Modal>
    </div>
  );
}

export function WorkOrdersPage() {
  const orders = useLiveQuery(() => db.workOrders.reverse().toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const techs = useLiveQuery(() => db.staff.filter((s) => s.isTechnician).toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const techMap = new Map(techs.map((t) => [t.id, t.name]));

  const [selected, setSelected] = useState<WorkOrder | null>(null);
  const [summary, setSummary] = useState('');

  const completeWorkOrder = async (wo: WorkOrder) => {
    const ts = nowISO();
    await db.transaction('rw', db.workOrders, db.serviceRequests, db.amcContracts, db.invoices, async () => {
      let deductVisit = false;
      if (wo.amcContractId && !wo.entitlementDeducted) {
        const amc = await db.amcContracts.get(wo.amcContractId);
        if (amc && amc.completedVisits < amc.includedVisits) {
          await db.amcContracts.update(amc.id, { completedVisits: amc.completedVisits + 1, updatedAt: ts });
          deductVisit = true;
        }
      }
      await db.workOrders.update(wo.id, {
        status: 'Completed',
        completedAt: todayISO(),
        completionSummary: summary || 'Service visit completed and documented (demo).',
        entitlementDeducted: wo.entitlementDeducted || deductVisit,
        updatedAt: ts,
      });
      if (wo.sourceType === 'ServiceRequest' && wo.sourceId) {
        await db.serviceRequests.update(wo.sourceId, { status: 'Resolved', resolvedAt: todayISO(), resolutionNotes: summary || 'Work order completed.', updatedAt: ts });
      }
    });
    await logActivity({ module: 'Work Orders', action: 'Completed', recordRef: wo.workOrderNumber, description: `Completed ${wo.type}` });
    toast.success(`Work Order ${wo.workOrderNumber} completed`);
    setSelected(null);
    setSummary('');
  };

  const columns: ColumnDef<WorkOrder>[] = [
    { accessorKey: 'workOrderNumber', header: 'WO #', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.workOrderNumber}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'type', header: 'Job Type' },
    { id: 'tech', header: 'Technician', cell: ({ row }) => (row.original.technicianId ? techMap.get(row.original.technicianId) : 'Unassigned') },
    { accessorKey: 'scheduledDate', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.scheduledDate} /> },
    { id: 'window', header: 'Window', cell: ({ row }) => <span className="font-mono text-xs">{row.original.startTime}-{row.original.endTime}</span> },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => !['Completed', 'Reviewed', 'Cancelled'].includes(row.original.status) && (
        <Button variant="secondary" size="sm" onClick={() => setSelected(row.original)}>
          <CheckCircle2 className="h-3.5 w-3.5" /> Complete
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Work Orders & Job Cards" description="Track field service job cards, completion checklists and AMC visit entitlement usage." />
      <DataTable data={orders} columns={columns} searchPlaceholder="Search work orders..." exportTitle="Work Orders" />
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Complete ${selected?.workOrderNumber || ''}`}
        footer={<><Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button><Button onClick={() => selected && completeWorkOrder(selected)}>Confirm Completion</Button></>}
      >
        <div className="space-y-3 text-sm">
          <div className="rounded-[8px] bg-secondary/50 p-3 text-xs space-y-1">
            <div><span className="font-semibold">Scope:</span> {selected?.workScope}</div>
            <div><span className="font-semibold">Labour Coverage:</span> {selected?.labourCovered ? 'Covered by AMC (visit deducted if allowance remains)' : <CurrencyDisplay paise={selected?.labourChargePaise} />}</div>
          </div>
          <div>
            <Label>Technician Completion Summary</Label>
            <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Record work summary, observations and handover notes..." />
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function DispatchPage() {
  const techs = useLiveQuery(() => db.staff.filter((s) => s.isTechnician).toArray(), []) ?? [];
  const workOrders = useLiveQuery(() => db.workOrders.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const unassigned = workOrders.filter((w) => !w.technicianId && !['Completed', 'Cancelled'].includes(w.status));

  const assignTech = async (woId: string, techId: string) => {
    await db.workOrders.update(woId, { technicianId: techId, status: 'Assigned', updatedAt: nowISO() });
    toast.success('Technician assigned');
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Technician Dispatch" description="Plan field service assignments using manually configured service localities and daily workloads. No live GPS tracking is used." />

      {unassigned.length > 0 && (
        <Card className="p-4 border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#B45309] mb-2">
            <AlertTriangle className="h-4 w-4" /> Unassigned Work Orders ({unassigned.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {unassigned.map((w) => (
              <div key={w.id} className="rounded-[8px] border border-border bg-card p-3 text-xs space-y-2">
                <div className="flex justify-between"><span className="font-mono font-medium text-primary">{w.workOrderNumber}</span><PriorityBadge priority={w.priority} /></div>
                <div className="font-medium">{cusMap.get(w.customerId)}</div>
                <Select onChange={(e) => e.target.value && assignTech(w.id, e.target.value)} defaultValue="" className="h-8 text-xs">
                  <option value="">Assign technician...</option>
                  {techs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {techs.map((t) => {
          const jobs = workOrders.filter((w) => w.technicianId === t.id && !['Completed', 'Reviewed', 'Cancelled'].includes(w.status));
          return (
            <Card key={t.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{(t.localities || []).join(', ')}</div>
                </div>
                <StatusBadge status={t.availabilityStatus || 'Available'} />
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground border-y border-border py-1.5">
                <span>Working: {t.workingHours}</span>
                <span className="font-medium text-foreground">{jobs.length} open job(s)</span>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {jobs.length === 0 ? (
                  <div className="text-xs text-muted-foreground py-2">No active assignments.</div>
                ) : jobs.map((j) => (
                  <div key={j.id} className="rounded-[6px] bg-secondary/60 p-2 text-xs flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{j.type} — {cusMap.get(j.customerId)}</div>
                      <div className="font-mono text-[10px] text-muted-foreground">{j.scheduledDate} • {j.startTime}-{j.endTime}</div>
                    </div>
                    <StatusBadge status={j.status} />
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function ServiceCalendarPage({ title = 'Service Calendar', categoryFilter }: { title?: string; categoryFilter?: string }) {
  const appointments = useLiveQuery(() => db.appointments.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const techs = useLiveQuery(() => db.staff.filter((s) => s.isTechnician).toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const techMap = new Map(techs.map((t) => [t.id, t.name]));

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', category: categoryFilter || 'Service Visit', customerId: '', technicianId: '', date: todayISO(), startTime: '10:00', endTime: '11:30' });

  const items = categoryFilter ? appointments.filter((a) => a.category === categoryFilter) : appointments;
  const sorted = [...items].sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerId || !form.technicianId) {
      toast.error('Select customer and technician.');
      return;
    }
    const conflict = hasAppointmentConflict(appointments, form.technicianId, form.date, form.startTime, form.endTime);
    if (conflict) {
      toast.error(`Scheduling conflict detected with "${conflict.title}" (${conflict.startTime}-${conflict.endTime}).`);
      return;
    }
    const ts = nowISO();
    await db.appointments.add({
      id: uid(), title: form.title || form.category,
      category: form.category as typeof appointments[number]['category'],
      customerId: form.customerId, locationId: '', technicianId: form.technicianId,
      branchId: 'br-erode', date: form.date, startTime: form.startTime, endTime: form.endTime,
      priority: 'Normal', status: 'Scheduled', createdAt: ts, updatedAt: ts,
    });
    toast.success('Appointment scheduled');
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader title={title} description="Shared appointment schedule with automatic technician overlap conflict detection."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Schedule Visit</Button>}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {sorted.map((a) => (
          <Card key={a.id} className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-primary"><Calendar className="h-3.5 w-3.5" /> {formatShort(a.date)}</span>
              <StatusBadge status={a.status} />
            </div>
            <div className="font-semibold text-sm">{a.title}</div>
            <div className="text-xs text-muted-foreground">{cusMap.get(a.customerId) || 'Customer'} • {a.category}</div>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-border">
              <span className="font-medium">{techMap.get(a.technicianId) || 'Tech'}</span>
              <span className="inline-flex items-center gap-1 font-mono text-muted-foreground"><Clock className="h-3 w-3" /> {a.startTime}-{a.endTime}</span>
            </div>
          </Card>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Schedule Appointment"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSchedule}>Save Appointment</Button></>}
      >
        <form onSubmit={handleSchedule} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2"><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Routine RO Check" /></div>
          <div><Label>Customer *</Label><Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} required><option value="">Select customer...</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
          <div><Label>Technician *</Label><Select value={form.technicianId} onChange={(e) => setForm({ ...form, technicianId: e.target.value })} required><option value="">Select technician...</option>{techs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></div>
          <div><Label>Date</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="Service Visit">Service Visit</option><option value="Installation">Installation</option><option value="Filter Replacement">Filter Replacement</option><option value="Preventive Maintenance">Preventive Maintenance</option><option value="AMC Visit">AMC Visit</option></Select></div>
          <div><Label>Start Time</Label><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
          <div><Label>End Time</Label><Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
        </form>
      </Modal>
    </div>
  );
}

function formatShort(d: string) {
  return d || addDays(new Date(), 0).toISOString().slice(0, 10);
}
