import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, LayoutGrid, List, MapPin, Users, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { PageHeader } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal, FormField, inputCls, textareaCls, btnPrimary, btnSecondary } from '@/components/ui/Modal';
import { calculateEventReadiness } from '@/domain/calculations/scheduling';
import { DEFAULT_READINESS_CHECKLIST, EVENT_CATEGORIES } from '@/domain/calculations/operations';
import { formatDate, formatINR, toPaise, uuid } from '@/utils/format';
import type { EventCategory, EventRecord, EventStatus } from '@/types/erp';

export function EventsPage() {
  const navigate = useNavigate();
  const { activeBranchId, activeUserId, activeUserName } = useAppStore();
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [open, setOpen] = useState(false);

  const eventsAll = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const venues = useLiveQuery(() => db.venues.toArray(), []) ?? [];
  const users = useLiveQuery(() => db.demoUsers.toArray(), []) ?? [];

  const events = useMemo(
    () =>
      eventsAll
        .filter((e) => e.status !== 'Archived')
        .filter((e) => activeBranchId === 'ALL' || e.branchId === activeBranchId)
        .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()),
    [eventsAll, activeBranchId],
  );

  const [form, setForm] = useState({
    name: '',
    clientId: 'cli-01',
    category: 'Corporate Conference' as EventCategory,
    startDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    venueId: 'ven-01',
    city: 'Coimbatore',
    expectedGuests: 300,
    contractValueRupees: 850000,
    approvedBudgetRupees: 580000,
    status: 'Planning' as EventStatus,
    description: '',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Event name is required');
      return;
    }
    if (form.endDate < form.startDate) {
      toast.error('End date must be on or after start date');
      return;
    }
    const id = uuid();
    const refNumber = await nextRef('EVT');
    const now = new Date().toISOString();
    const startISO = new Date(form.startDate + 'T09:00:00').toISOString();
    const endISO = new Date(form.endDate + 'T18:00:00').toISOString();
    await db.events.add({
      id,
      refNumber,
      name: form.name,
      clientId: form.clientId || (clients[0]?.id ?? 'cli-01'),
      category: form.category,
      description: form.description || `${form.category} demonstration event.`,
      startDate: startISO,
      endDate: endISO,
      setupStart: new Date(new Date(startISO).getTime() - 86400000).toISOString(),
      setupEnd: new Date(new Date(startISO).getTime() - 3600000).toISOString(),
      dismantleStart: new Date(new Date(endISO).getTime() + 3600000).toISOString(),
      dismantleEnd: new Date(new Date(endISO).getTime() + 43200000).toISOString(),
      venueId: form.venueId,
      city: form.city,
      expectedGuests: Number(form.expectedGuests) || 100,
      eventManagerId: 'usr-03',
      productionManagerId: 'usr-06',
      coordinatorId: 'usr-09',
      requiredServices: ['Stage production', 'Audio equipment', 'Lighting equipment'],
      contractValuePaise: toPaise(Number(form.contractValueRupees) || 0),
      approvedBudgetPaise: toPaise(Number(form.approvedBudgetRupees) || 0),
      depositRequiredPaise: toPaise(Math.round((Number(form.contractValueRupees) || 0) * 0.3)),
      status: form.status,
      readinessChecklist: DEFAULT_READINESS_CHECKLIST.map((i) => ({ ...i })),
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
      branchId: activeBranchId === 'ALL' ? 'br-cbe' : activeBranchId,
    });
    await logActivity({ userId: activeUserId, userName: activeUserName, module: 'Events', recordRef: refNumber, actionType: 'Create', summary: `Created event ${form.name}` });
    toast.success(`Event ${refNumber} created`);
    setOpen(false);
    navigate(`/events/${id}`);
  };

  const columns = useMemo<ColumnDef<EventRecord, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Event ID', cell: ({ row }) => <span className="font-mono text-xs font-semibold text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'name', header: 'Event Name', cell: ({ row }) => <div><div className="font-semibold text-foreground max-w-[220px] truncate">{row.original.name}</div><div className="text-[11px] text-muted-foreground">{row.original.category}</div></div> },
      { accessorKey: 'clientId', header: 'Client', cell: ({ row }) => clients.find((c) => c.id === row.original.clientId)?.companyName || '—' },
      { accessorKey: 'startDate', header: 'Event Date', cell: ({ row }) => formatDate(row.original.startDate) },
      { accessorKey: 'venueId', header: 'Venue', cell: ({ row }) => <span className="max-w-[160px] truncate block">{venues.find((v) => v.id === row.original.venueId)?.name || row.original.city}</span> },
      { accessorKey: 'expectedGuests', header: 'Guests', cell: ({ row }) => <span className="tabular-nums">{row.original.expectedGuests.toLocaleString('en-IN')}</span> },
      { accessorKey: 'approvedBudgetPaise', header: 'Approved Budget', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.approvedBudgetPaise)}</span> },
      {
        id: 'readiness',
        header: 'Readiness',
        cell: ({ row }) => {
          const pct = calculateEventReadiness(row.original);
          return (
            <div className="flex items-center gap-2 min-w-[85px]">
              <div className="h-1.5 flex-1 rounded-full bg-secondary overflow-hidden">
                <div className={`h-full rounded-full ${pct >= 85 ? 'bg-emerald-600' : pct >= 50 ? 'bg-indigo-600' : 'bg-amber-500'}`} style={{ width: `${pct}%` }} />
              </div>
              <span className="text-xs font-semibold tabular-nums">{pct}%</span>
            </div>
          );
        },
      },
      { accessorKey: 'eventManagerId', header: 'Manager', cell: ({ row }) => users.find((u) => u.id === row.original.eventManagerId)?.name.split(' ')[0] || '—' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [clients, venues, users],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="All Events"
        description="Central event lifecycle management from tentative enquiry through live execution and closure."
        actions={
          <>
            <div className="inline-flex rounded-btn border border-border bg-card p-0.5">
              <button type="button" onClick={() => setViewMode('table')} className={`rounded p-1.5 ${viewMode === 'table' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`} aria-label="Table view">
                <List className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setViewMode('cards')} className={`rounded p-1.5 ${viewMode === 'cards' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`} aria-label="Card view">
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
            <button type="button" onClick={() => setOpen(true)} className={btnPrimary}>
              <Plus className="h-4 w-4" /> New Event
            </button>
          </>
        }
      />

      {viewMode === 'table' ? (
        <DataTable
          data={events}
          columns={columns}
          searchPlaceholder="Search event ID, name, city…"
          onRowClick={(evt) => navigate(`/events/${evt.id}`)}
          exportTitle="Events Master List"
          exportHeaders={['ID', 'Event Name', 'Category', 'Date', 'City', 'Guests', 'Contract Value', 'Budget', 'Readiness %', 'Status']}
          exportRow={(e) => [e.refNumber, e.name, e.category, formatDate(e.startDate), e.city, e.expectedGuests, e.contractValuePaise / 100, e.approvedBudgetPaise / 100, calculateEventReadiness(e), e.status]}
          filters={[
            { key: 'status', label: 'Status', options: ['Draft', 'Tentative', 'Awaiting Approval', 'Confirmed', 'Planning', 'Setup in Progress', 'Ready', 'Live', 'Completed', 'Cancelled'].map((s) => ({ label: s, value: s })) },
            { key: 'category', label: 'Category', options: EVENT_CATEGORIES.map((c) => ({ label: c, value: c })) },
          ]}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((evt) => {
            const pct = calculateEventReadiness(evt);
            return (
              <button
                key={evt.id}
                type="button"
                onClick={() => navigate(`/events/${evt.id}`)}
                className="flex flex-col justify-between rounded-card border border-border bg-card p-4 text-left shadow-card hover:border-primary/50 hover:shadow-elevated transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-primary font-semibold">{evt.refNumber}</span>
                    <StatusBadge status={evt.status} />
                  </div>
                  <h3 className="mt-2 font-heading text-base font-semibold text-foreground">{evt.name}</h3>
                  <p className="text-xs text-muted-foreground">{evt.category}</p>
                  <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {formatDate(evt.startDate)} – {formatDate(evt.endDate)}</div>
                    <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {venues.find((v) => v.id === evt.venueId)?.name || evt.city}</div>
                    <div className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> {evt.expectedGuests.toLocaleString('en-IN')} expected guests</div>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
                  <span className="font-semibold tabular-nums">{formatINR(evt.contractValuePaise)}</span>
                  <span className="font-semibold text-primary tabular-nums">{pct}% Ready</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create New Event"
        description="Initialize an event workspace with schedule, venue and financial baseline."
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnSecondary}>Cancel</button>
            <button type="submit" form="event-form" className={btnPrimary}>Create Event</button>
          </>
        }
      >
        <form id="event-form" onSubmit={handleCreate} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField label="Event Name" required className="sm:col-span-2">
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </FormField>
          <FormField label="Client">
            <select className={inputCls} value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.companyName}</option>)}
            </select>
          </FormField>
          <FormField label="Category">
            <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as EventCategory })}>
              {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </FormField>
          <FormField label="Start Date" required>
            <input type="date" className={inputCls} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
          </FormField>
          <FormField label="End Date" required>
            <input type="date" className={inputCls} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required />
          </FormField>
          <FormField label="Venue">
            <select className={inputCls} value={form.venueId} onChange={(e) => setForm({ ...form, venueId: e.target.value })}>
              {venues.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.city})</option>)}
            </select>
          </FormField>
          <FormField label="Expected Guests">
            <input type="number" min={1} className={inputCls} value={form.expectedGuests} onChange={(e) => setForm({ ...form, expectedGuests: Number(e.target.value) })} />
          </FormField>
          <FormField label="Contract Value (₹)">
            <input type="number" min={0} className={inputCls} value={form.contractValueRupees} onChange={(e) => setForm({ ...form, contractValueRupees: Number(e.target.value) })} />
          </FormField>
          <FormField label="Approved Internal Budget (₹)">
            <input type="number" min={0} className={inputCls} value={form.approvedBudgetRupees} onChange={(e) => setForm({ ...form, approvedBudgetRupees: Number(e.target.value) })} />
          </FormField>
          <FormField label="Description" className="sm:col-span-2">
            <textarea rows={2} className={textareaCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}
