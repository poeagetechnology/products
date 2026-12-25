import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, ArrowRightCircle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { PageHeader } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal, FormField, inputCls, textareaCls, btnPrimary, btnSecondary } from '@/components/ui/Modal';
import { formatDate, formatINR, toPaise, uuid } from '@/utils/format';
import { DEFAULT_READINESS_CHECKLIST, EVENT_CATEGORIES } from '@/domain/calculations/operations';
import type { Lead, LeadStatus } from '@/types/erp';

export function LeadsPage() {
  const navigate = useNavigate();
  const { activeUserId, activeUserName, activeBranchId } = useAppStore();
  const leads = useLiveQuery(() => db.leads.orderBy('enquiryDate').reverse().toArray(), []) ?? [];
  const users = useLiveQuery(() => db.demoUsers.toArray(), []) ?? [];

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    organization: '',
    clientName: '',
    phone: '+91 98420-XX000',
    email: 'enquiry@example.com',
    eventTitle: '',
    eventType: 'Corporate Conference',
    preferredDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    city: 'Coimbatore',
    expectedGuests: 300,
    estimatedValueRupees: 650000,
    leadSource: 'Referral',
    priority: 'Medium' as Lead['priority'],
    eventBrief: '',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.organization.trim() || !form.eventTitle.trim()) {
      toast.error('Organization and Event Title are required');
      return;
    }
    const refNumber = await nextRef('ENQ');
    const id = uuid();
    const now = new Date().toISOString();
    const estPaise = toPaise(Number(form.estimatedValueRupees) || 0);
    await db.leads.add({
      id,
      refNumber,
      enquiryDate: now.slice(0, 10),
      clientName: form.clientName || form.organization,
      organization: form.organization,
      contactPerson: form.clientName || form.organization,
      phone: form.phone,
      email: form.email,
      eventType: form.eventType,
      eventTitle: form.eventTitle,
      preferredDate: form.preferredDate,
      city: form.city,
      expectedGuests: Number(form.expectedGuests) || 100,
      budgetMinPaise: Math.round(estPaise * 0.85),
      budgetMaxPaise: Math.round(estPaise * 1.15),
      estimatedValuePaise: estPaise,
      requiredServices: ['Event planning', 'Stage production', 'Audio equipment'],
      eventBrief: form.eventBrief,
      leadSource: form.leadSource,
      assignedExecutiveId: activeUserId,
      priority: form.priority,
      pipelineStage: 'New',
      status: 'New',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
      branchId: activeBranchId === 'ALL' ? 'br-cbe' : activeBranchId,
    });
    await logActivity({ userId: activeUserId, userName: activeUserName, module: 'Leads', recordRef: refNumber, actionType: 'Create', summary: `Created enquiry ${form.eventTitle}` });
    toast.success(`Enquiry ${refNumber} created`);
    setOpen(false);
    setForm((f) => ({ ...f, organization: '', clientName: '', eventTitle: '', eventBrief: '' }));
  };

  const convertToEvent = async (lead: Lead) => {
    if (lead.status === 'Converted' && lead.convertedEventId) {
      toast.info('This enquiry is already converted.');
      navigate(`/events/${lead.convertedEventId}`);
      return;
    }
    const now = new Date().toISOString();
    let clientId = lead.convertedClientId;
    if (!clientId) {
      clientId = uuid();
      const cliRef = await nextRef('CLI', false);
      await db.clients.add({
        id: clientId,
        refNumber: cliRef,
        name: lead.organization,
        companyName: lead.organization,
        category: 'Corporate Client',
        contactPerson: lead.contactPerson,
        phone: lead.phone,
        email: lead.email,
        billingAddress: lead.city,
        city: lead.city,
        state: 'Tamil Nadu',
        postalCode: '641001',
        paymentTerms: 'Net 15 Days',
        accountManagerId: lead.assignedExecutiveId,
        status: 'Active',
        createdAt: now,
        updatedAt: now,
        createdBy: activeUserName,
        updatedBy: activeUserName,
        branchId: lead.branchId || 'br-cbe',
      });
    }
    const evtId = uuid();
    const evtRef = await nextRef('EVT');
    const startISO = new Date(lead.preferredDate + 'T09:00:00').toISOString();
    const endISO = new Date(lead.preferredDate + 'T18:00:00').toISOString();
    await db.events.add({
      id: evtId,
      refNumber: evtRef,
      name: lead.eventTitle,
      clientId,
      leadId: lead.id,
      category: (EVENT_CATEGORIES.includes(lead.eventType as any) ? lead.eventType : 'Corporate Conference') as any,
      description: lead.eventBrief || `Converted from ${lead.refNumber}`,
      startDate: startISO,
      endDate: endISO,
      setupStart: new Date(new Date(startISO).getTime() - 86400000).toISOString(),
      setupEnd: new Date(new Date(startISO).getTime() - 3600000).toISOString(),
      dismantleStart: new Date(new Date(endISO).getTime() + 3600000).toISOString(),
      dismantleEnd: new Date(new Date(endISO).getTime() + 43200000).toISOString(),
      city: lead.city,
      expectedGuests: lead.expectedGuests,
      eventManagerId: 'usr-03',
      requiredServices: lead.requiredServices,
      contractValuePaise: lead.estimatedValuePaise,
      approvedBudgetPaise: Math.round(lead.estimatedValuePaise * 0.68),
      depositRequiredPaise: Math.round(lead.estimatedValuePaise * 0.3),
      status: 'Tentative',
      readinessChecklist: DEFAULT_READINESS_CHECKLIST.map((i) => ({ ...i })),
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
      branchId: lead.branchId || 'br-cbe',
    });
    await db.leads.update(lead.id, { status: 'Converted', pipelineStage: 'Won', convertedClientId: clientId, convertedEventId: evtId, updatedAt: now });
    await logActivity({ userId: activeUserId, userName: activeUserName, module: 'Leads', recordRef: lead.refNumber, actionType: 'Convert', summary: `Converted enquiry to event ${evtRef}` });
    toast.success(`Converted to Event ${evtRef}`);
    navigate(`/events/${evtId}`);
  };

  const columns = useMemo<ColumnDef<Lead, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Enquiry ID', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'enquiryDate', header: 'Date', cell: ({ row }) => formatDate(row.original.enquiryDate) },
      { accessorKey: 'organization', header: 'Organization', cell: ({ row }) => <div><div className="font-medium text-foreground">{row.original.organization}</div><div className="text-[11px] text-muted-foreground">{row.original.contactPerson}</div></div> },
      { accessorKey: 'eventTitle', header: 'Event Title', cell: ({ row }) => <div className="max-w-[200px] truncate">{row.original.eventTitle}</div> },
      { accessorKey: 'eventType', header: 'Type' },
      { accessorKey: 'preferredDate', header: 'Proposed Date', cell: ({ row }) => formatDate(row.original.preferredDate) },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'expectedGuests', header: 'Guests', cell: ({ row }) => <span className="tabular-nums">{row.original.expectedGuests.toLocaleString('en-IN')}</span> },
      { accessorKey: 'estimatedValuePaise', header: 'Est. Budget', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.estimatedValuePaise)}</span> },
      { accessorKey: 'assignedExecutiveId', header: 'Executive', cell: ({ row }) => users.find((u) => u.id === row.original.assignedExecutiveId)?.name.split(' ')[0] || '—' },
      { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} showIcon={false} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status === 'Converted' ? (
            <span className="inline-flex items-center gap-1 text-xs text-status-success"><CheckCircle2 className="h-3.5 w-3.5" /> Converted</span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                convertToEvent(row.original);
              }}
              className="inline-flex items-center gap-1 rounded border border-primary/40 bg-primary/5 px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/10"
            >
              <ArrowRightCircle className="h-3 w-3" /> Convert
            </button>
          ),
      },
    ],
    [users],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leads & Enquiries"
        description="Track inbound event enquiries, follow-ups and one-click conversion to client & event records."
        actions={
          <button type="button" onClick={() => setOpen(true)} className={btnPrimary}>
            <Plus className="h-4 w-4" /> New Enquiry
          </button>
        }
      />

      <DataTable
        data={leads}
        columns={columns}
        searchPlaceholder="Search enquiry ID, client, event…"
        exportTitle="Leads and Enquiries"
        exportHeaders={['ID', 'Date', 'Organization', 'Event', 'Type', 'City', 'Guests', 'Est Value', 'Status']}
        exportRow={(l) => [l.refNumber, l.enquiryDate, l.organization, l.eventTitle, l.eventType, l.city, l.expectedGuests, l.estimatedValuePaise / 100, l.status]}
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: (['New', 'Contacted', 'Requirement Collected', 'Proposal Requested', 'Quotation Sent', 'Negotiation', 'Client Approved', 'Converted', 'Lost', 'Archived'] as LeadStatus[]).map((s) => ({ label: s, value: s })),
          },
          {
            key: 'priority',
            label: 'Priority',
            options: ['Low', 'Medium', 'High', 'Urgent'].map((p) => ({ label: p, value: p })),
          },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New Event Enquiry"
        description="Capture client event requirements for sales follow-up."
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnSecondary}>Cancel</button>
            <button type="submit" form="lead-form" className={btnPrimary}>Save Enquiry</button>
          </>
        }
      >
        <form id="lead-form" onSubmit={handleCreate} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField label="Organization Name" required>
            <input className={inputCls} value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} required />
          </FormField>
          <FormField label="Contact Person">
            <input className={inputCls} value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} />
          </FormField>
          <FormField label="Event Title" required className="sm:col-span-2">
            <input className={inputCls} value={form.eventTitle} onChange={(e) => setForm({ ...form, eventTitle: e.target.value })} required />
          </FormField>
          <FormField label="Event Type">
            <select className={inputCls} value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value })}>
              {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </FormField>
          <FormField label="Preferred Event Date">
            <input type="date" className={inputCls} value={form.preferredDate} onChange={(e) => setForm({ ...form, preferredDate: e.target.value })} />
          </FormField>
          <FormField label="City">
            <input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </FormField>
          <FormField label="Expected Guests">
            <input type="number" min={1} className={inputCls} value={form.expectedGuests} onChange={(e) => setForm({ ...form, expectedGuests: Number(e.target.value) })} />
          </FormField>
          <FormField label="Estimated Budget (₹)">
            <input type="number" min={0} className={inputCls} value={form.estimatedValueRupees} onChange={(e) => setForm({ ...form, estimatedValueRupees: Number(e.target.value) })} />
          </FormField>
          <FormField label="Priority">
            <select className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Lead['priority'] })}>
              {['Low', 'Medium', 'High', 'Urgent'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </FormField>
          <FormField label="Event Brief" className="sm:col-span-2">
            <textarea rows={3} className={textareaCls} value={form.eventBrief} onChange={(e) => setForm({ ...form, eventBrief: e.target.value })} />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}
