import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, RotateCcw, CheckCircle2, ArrowRight, Eye } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { db, logActivity, nextDocNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import {
  hasTestDriveConflict,
  scoreLeadPriority,
  validateLeadStageTransition,
} from '@/domain/calculations';
import { formatDate, formatINR, nowISO, todayISO, toPaise, uid } from '@/lib/utils';
import { PageHeader, KpiCard } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/dialogs/Modal';
import type {
  Customer,
  Enquiry,
  FollowUp,
  LeadSource,
  LeadStage,
  SalesLead,
  TestDrive,
} from '@/types/models';

const PIPELINE_STAGES: LeadStage[] = [
  'New',
  'Contacted',
  'Qualified',
  'Test Drive Scheduled',
  'Test Drive Completed',
  'Quotation Provided',
  'Negotiation',
  'Booking Confirmed',
  'Vehicle Delivered',
];

const LEAD_SOURCES: LeadSource[] = [
  'Showroom Walk-in',
  'Website Enquiry',
  'Telephone Enquiry',
  'Customer Referral',
  'Social Media Campaign',
  'Automobile Exhibition',
  'Corporate Enquiry',
  'Existing Customer',
];

export function EnquiriesPage() {
  const { selectedBranchId, simulatedStaffName, simulatedRole } = useAppStore();
  const [open, setOpen] = useState(false);
  const enquiries = (useLiveQuery(() => db.enquiries.toArray(), []) ?? []).filter(
    (e) => selectedBranchId === 'all' || e.branchId === selectedBranchId
  );
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const variants = useLiveQuery(() => db.variants.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const consultants = staff.filter((s) => s.role === 'sales_consultant');

  const [form, setForm] = useState({
    customerName: '',
    phone: '+91 98400 00000',
    email: '',
    modelId: '',
    source: 'Showroom Walk-in' as LeadSource,
    budgetRupees: '1250000',
    purchaseTimeline: 'Within 1 Month' as Enquiry['purchaseTimeline'],
    consultantId: '',
    branchId: '',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim()) {
      toast.error('Please enter customer name.');
      return;
    }
    const model = models.find((m) => m.id === form.modelId) ?? models[0];
    const variant = variants.find((v) => v.modelId === model?.id) ?? variants[0];
    const branch = form.branchId || (selectedBranchId !== 'all' ? selectedBranchId : branches[0]?.id);
    const consultant = form.consultantId || consultants[0]?.id;
    const ts = nowISO();

    // Check duplicate warning
    const dup = enquiries.find((x) => x.phone === form.phone && form.phone !== '+91 98400 00000');
    if (dup) {
      toast.warning(`Duplicate phone detected (${dup.enquiryNumber}). Record saved separately.`);
    }

    const cusId = uid('cus');
    const cusCode = await nextDocNumber('CUS');
    await db.customers.add({
      id: cusId,
      customerCode: cusCode,
      name: form.customerName.trim(),
      phone: form.phone,
      email: form.email || 'customer@example.demo',
      city: branches.find((b) => b.id === branch)?.city ?? 'Erode',
      address: 'Demo Address',
      category: 'Individual Buyer',
      communicationPreference: 'Phone',
      branchId: branch,
      notes: 'Created from enquiry form.',
      active: true,
      createdAt: ts,
      updatedAt: ts,
    });

    const enqNum = await nextDocNumber('ENQ');
    await db.enquiries.add({
      id: uid('enq'),
      enquiryNumber: enqNum,
      customerId: cusId,
      customerName: form.customerName.trim(),
      phone: form.phone,
      email: form.email || 'customer@example.demo',
      enquiryDate: todayISO(),
      vehicleCategory: model.category,
      brandId: model.brandId,
      modelId: model.id,
      variantId: variant.id,
      preferredColour: variant.colours[0],
      fuelPreference: variant.fuelType,
      transmissionPreference: variant.transmission,
      budgetPaise: toPaise(Number(form.budgetRupees) || 0),
      purchaseTimeline: form.purchaseTimeline,
      paymentPreference: 'Finance',
      exchangeRequired: false,
      testDriveRequested: true,
      source: form.source,
      consultantId: consultant,
      branchId: branch,
      priority: form.purchaseTimeline === 'Immediate' ? 'Hot' : 'Warm',
      status: 'Open',
      notes: '',
      createdAt: ts,
      updatedAt: ts,
    });

    await logActivity({
      userName: simulatedStaffName,
      role: simulatedRole,
      action: 'Enquiry Created',
      module: 'Enquiries',
      reference: enqNum,
      branchId: branch,
    });

    toast.success(`Enquiry ${enqNum} registered.`);
    setOpen(false);
    setForm({ ...form, customerName: '', email: '' });
  };

  const convertToLead = async (enq: Enquiry) => {
    if (enq.linkedLeadId) {
      toast.info('Already converted to a sales lead.');
      return;
    }
    const variant = variants.find((v) => v.id === enq.variantId) ?? variants[0];
    const scoring = scoreLeadPriority({
      purchaseTimeline: enq.purchaseTimeline,
      budgetPaise: enq.budgetPaise,
      vehiclePricePaise: variant.exShowroomPricePaise,
      stage: 'New',
      hasTestDrive: false,
    });
    const leadId = uid('lead');
    const leadRef = await nextDocNumber('LD');
    const ts = nowISO();
    await db.leads.add({
      id: leadId,
      leadRef,
      customerId: enq.customerId,
      customerName: enq.customerName,
      enquiryId: enq.id,
      brandId: enq.brandId,
      modelId: enq.modelId,
      variantId: variant.id,
      preferredColour: enq.preferredColour,
      budgetPaise: enq.budgetPaise,
      purchaseTimeline: enq.purchaseTimeline,
      source: enq.source,
      consultantId: enq.consultantId,
      branchId: enq.branchId,
      priority: scoring.priority,
      priorityScore: scoring.score,
      priorityReasons: scoring.reasons,
      stage: 'New',
      stageChangedAt: ts,
      lastInteractionAt: ts,
      estimatedValuePaise: variant.exShowroomPricePaise,
      probabilityPct: 25,
      notes: `Converted from ${enq.enquiryNumber}`,
      createdAt: ts,
      updatedAt: ts,
    });
    await db.enquiries.update(enq.id, { status: 'Converted to Lead', linkedLeadId: leadId, updatedAt: ts });
    toast.success(`Converted ${enq.enquiryNumber} → ${leadRef}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customer Enquiries"
        subtitle="Capture showroom walk-ins, digital enquiries, and convert qualified prospects into sales leads"
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary hover:bg-primary-hover text-primary-foreground text-[12.5px] font-medium"
          >
            <Plus className="h-4 w-4" />
            New Enquiry
          </button>
        }
      />

      <DataTable<Enquiry>
        data={enquiries}
        exportFilename="customer-enquiries"
        columns={[
          { key: 'enquiryNumber', header: 'Enquiry #', render: (r) => <span className="font-code text-[12px] font-medium">{r.enquiryNumber}</span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'model', header: 'Interested Vehicle', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'budgetPaise', header: 'Budget', align: 'right', render: (r) => formatINR(r.budgetPaise, { compact: true }) },
          { key: 'source', header: 'Source' },
          { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
          { key: 'enquiryDate', header: 'Date', render: (r) => formatDate(r.enquiryDate) },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'actions',
            header: 'Action',
            sortable: false,
            render: (r) =>
              r.linkedLeadId ? (
                <span className="text-[11.5px] text-muted-foreground">Linked</span>
              ) : (
                <button
                  type="button"
                  onClick={() => convertToLead(r)}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
                >
                  Convert <ArrowRight className="h-3 w-3" />
                </button>
              ),
          },
        ]}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Register Customer Enquiry" subtitle="All details stored locally in IndexedDB">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[13px]">
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Customer Name *</label>
            <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background" />
          </div>
          <div>
            <label className="block font-medium mb-1">Phone (Demo)</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background" />
          </div>
          <div>
            <label className="block font-medium mb-1">Email (Demo)</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background" />
          </div>
          <div>
            <label className="block font-medium mb-1">Interested Model</label>
            <select value={form.modelId} onChange={(e) => setForm({ ...form, modelId: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background">
              {models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Lead Source</label>
            <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as LeadSource })} className="w-full h-9 px-3 rounded-md border border-input bg-background">
              {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Budget (₹)</label>
            <input type="number" value={form.budgetRupees} onChange={(e) => setForm({ ...form, budgetRupees: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background" />
          </div>
          <div>
            <label className="block font-medium mb-1">Purchase Timeline</label>
            <select value={form.purchaseTimeline} onChange={(e) => setForm({ ...form, purchaseTimeline: e.target.value as Enquiry['purchaseTimeline'] })} className="w-full h-9 px-3 rounded-md border border-input bg-background">
              {(['Immediate', 'Within 1 Month', '1-3 Months', '3-6 Months', 'Exploring'] as const).map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Assigned Consultant</label>
            <select value={form.consultantId} onChange={(e) => setForm({ ...form, consultantId: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background">
              {consultants.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Branch</label>
            <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background">
              {branches.map((b) => <option key={b.id} value={b.id}>{b.shortName}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="h-9 px-4 rounded-md border border-border hover:bg-surface font-medium">Cancel</button>
            <button type="submit" className="h-9 px-4 rounded-md bg-primary hover:bg-primary-hover text-primary-foreground font-medium">Save Enquiry</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function LeadsPage() {
  const { selectedBranchId, simulatedStaffName, simulatedRole } = useAppStore();
  const [stageFilter, setStageFilter] = useState('all');
  const [selected, setSelected] = useState<SalesLead | null>(null);
  const leads = (useLiveQuery(() => db.leads.toArray(), []) ?? []).filter(
    (l) => (selectedBranchId === 'all' || l.branchId === selectedBranchId) && (stageFilter === 'all' || l.stage === stageFilter)
  );
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales Leads"
        subtitle="Manage qualified automotive opportunities with transparent rule-based priority scoring"
      />
      <DataTable<SalesLead>
        data={leads}
        exportFilename="sales-leads"
        onRowClick={setSelected}
        toolbar={
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="h-9 px-2.5 rounded-md border border-border bg-background text-[12.5px]"
          >
            <option value="all">All Stages</option>
            {[...PIPELINE_STAGES, 'Lost'].map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
        }
        columns={[
          { key: 'leadRef', header: 'Lead Ref', render: (r) => <span className="font-code text-[12px] font-medium">{r.leadRef}</span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'model', header: 'Model', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'stage', header: 'Stage', render: (r) => <StatusBadge status={r.stage} /> },
          { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
          { key: 'priorityScore', header: 'Score', align: 'center', render: (r) => <span className="font-semibold tabular-nums">{r.priorityScore}</span> },
          { key: 'estimatedValuePaise', header: 'Est. Value', align: 'right', render: (r) => formatINR(r.estimatedValuePaise, { compact: true }) },
          { key: 'consultant', header: 'Consultant', accessor: (r) => staff.find((s) => s.id === r.consultantId)?.name ?? '—' },
          { key: 'nextFollowUpDate', header: 'Follow-up', render: (r) => formatDate(r.nextFollowUpDate) },
        ]}
      />

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? `${selected.leadRef} — ${selected.customerName}` : ''} subtitle="Lead scoring & operational details">
        {selected && (
          <div className="space-y-4 text-[13px]">
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge status={selected.stage} />
              <StatusBadge status={selected.priority} />
              <span className="text-muted-foreground">Score: <strong className="text-foreground">{selected.priorityScore}/100</strong></span>
            </div>
            <div className="bg-surface/70 rounded-lg p-3 space-y-1">
              <div className="text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground">Why this priority?</div>
              <ul className="list-disc list-inside text-[12.5px] space-y-0.5">
                {selected.priorityReasons.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><span className="text-muted-foreground">Source:</span> <strong>{selected.source}</strong></div>
              <div><span className="text-muted-foreground">Timeline:</span> <strong>{selected.purchaseTimeline}</strong></div>
              <div><span className="text-muted-foreground">Budget:</span> <strong>{formatINR(selected.budgetPaise)}</strong></div>
              <div><span className="text-muted-foreground">Est. Value:</span> <strong>{formatINR(selected.estimatedValuePaise)}</strong></div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  await db.leads.update(selected.id, { stage: 'Lost', lostDate: todayISO(), lostReason: 'Purchase Postponed', updatedAt: nowISO() });
                  await logActivity({ userName: simulatedStaffName, role: simulatedRole, action: 'Marked Lead Lost', module: 'Leads', reference: selected.leadRef, branchId: selected.branchId });
                  toast.success(`Lead ${selected.leadRef} marked Lost.`);
                  setSelected(null);
                }}
                className="h-9 px-3 rounded-md border border-rose-300 text-rose-700 hover:bg-rose-50 text-[12.5px] font-medium"
              >
                Mark Lost
              </button>
              <button type="button" onClick={() => setSelected(null)} className="h-9 px-4 rounded-md bg-primary text-primary-foreground font-medium">Close</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function PipelinePage() {
  const { selectedBranchId, simulatedStaffName, simulatedRole } = useAppStore();
  const leads = (useLiveQuery(() => db.leads.toArray(), []) ?? []).filter(
    (l) => l.stage !== 'Lost' && (selectedBranchId === 'all' || l.branchId === selectedBranchId)
  );
  const testDrives = useLiveQuery(() => db.testDrives.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const deliveries = useLiveQuery(() => db.deliveries.toArray(), []) ?? [];
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];

  const handleMove = async (lead: SalesLead, toStage: LeadStage) => {
    const check = validateLeadStageTransition(toStage, {
      hasTestDrive: testDrives.some((t) => t.leadId === lead.id),
      hasBooking: bookings.some((b) => b.leadId === lead.id && b.status !== 'Cancelled'),
      hasDelivery: deliveries.some((d) => d.customerId === lead.customerId && d.status === 'Delivered'),
    });
    if (!check.valid) {
      toast.error(check.reason);
      return;
    }
    const ts = nowISO();
    await db.leads.update(lead.id, { stage: toStage, stageChangedAt: ts, updatedAt: ts });
    await db.leadHistory.add({
      id: uid('lh'), leadId: lead.id, fromStage: lead.stage, toStage,
      changedBy: simulatedStaffName, note: 'Updated via Kanban pipeline', createdAt: ts, updatedAt: ts,
    });
    toast.success(`${lead.leadRef} moved to ${toStage}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Visual Sales Pipeline"
        subtitle="Stage transitions enforce linked test-drive, booking, and delivery requirements"
      />
      <div className="flex gap-3 overflow-x-auto pb-4">
        {PIPELINE_STAGES.map((stage) => {
          const cards = leads.filter((l) => l.stage === stage);
          const totalVal = cards.reduce((s, c) => s + c.estimatedValuePaise, 0);
          return (
            <div key={stage} className="w-[270px] shrink-0 bg-surface/60 rounded-xl border border-border flex flex-col max-h-[72vh]">
              <div className="p-3 border-b border-border flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[12.5px] truncate">{stage}</div>
                  <div className="text-[11px] text-muted-foreground tabular-nums">{formatINR(totalVal, { compact: true })}</div>
                </div>
                <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-card border border-border text-[11px] font-semibold flex items-center justify-center tabular-nums">
                  {cards.length}
                </span>
              </div>
              <div className="p-2 space-y-2 overflow-y-auto flex-1">
                {cards.map((lead) => (
                  <div key={lead.id} className="panel-card p-3 space-y-2 text-[12px]">
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="font-semibold leading-tight">{lead.customerName}</span>
                      <StatusBadge status={lead.priority} />
                    </div>
                    <div className="text-[11.5px] text-muted-foreground truncate">
                      {models.find((m) => m.id === lead.modelId)?.name ?? 'Vehicle'}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold tabular-nums">{formatINR(lead.estimatedValuePaise, { compact: true })}</span>
                      <span className="font-code text-[10.5px] text-muted-foreground">{lead.leadRef}</span>
                    </div>
                    <select
                      value={lead.stage}
                      onChange={(e) => handleMove(lead, e.target.value as LeadStage)}
                      aria-label={`Change stage for ${lead.customerName}`}
                      className="w-full h-7 px-2 rounded border border-border bg-background text-[11px]"
                    >
                      {PIPELINE_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function FollowUpsPage() {
  const { selectedBranchId } = useAppStore();
  const [filter, setFilter] = useState('all');
  const followUps = (useLiveQuery(() => db.followUps.toArray(), []) ?? []).filter(
    (f) => (selectedBranchId === 'all' || f.branchId === selectedBranchId) && (filter === 'all' || f.status === filter)
  );
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Customer Follow-ups" subtitle="Track daily calls, showroom visits, and overdue retention tasks" />
      <DataTable<FollowUp>
        data={followUps}
        exportFilename="follow-ups"
        toolbar={
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 px-2.5 rounded-md border border-border bg-background text-[12.5px]">
            <option value="all">All Statuses</option>
            {['Scheduled', 'Due Today', 'Overdue', 'Completed'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        }
        columns={[
          { key: 'customerName', header: 'Customer' },
          { key: 'type', header: 'Type' },
          { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
          { key: 'time', header: 'Time', render: (r) => <span className="font-code text-[12px]">{r.time}</span> },
          { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
          { key: 'consultant', header: 'Consultant', accessor: (r) => staff.find((s) => s.id === r.consultantId)?.name ?? '—' },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            sortable: false,
            render: (r) =>
              r.status === 'Completed' ? (
                <span className="text-[11px] text-emerald-600 inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Done</span>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    await db.followUps.update(r.id, { status: 'Completed', outcome: 'Completed locally', updatedAt: nowISO() });
                    toast.success('Follow-up marked completed.');
                  }}
                  className="text-[11.5px] font-medium text-primary hover:underline"
                >
                  Complete
                </button>
              ),
          },
        ]}
      />
    </div>
  );
}

export function TestDrivesPage() {
  const { selectedBranchId, simulatedStaffName, simulatedRole } = useAppStore();
  const [open, setOpen] = useState(false);
  const testDrives = (useLiveQuery(() => db.testDrives.toArray(), []) ?? []).filter(
    (t) => selectedBranchId === 'all' || t.branchId === selectedBranchId
  );
  const demoVehicles = useLiveQuery(() => db.demoVehicles.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const staff = (useLiveQuery(() => db.staff.toArray(), []) ?? []).filter((s) => s.role === 'sales_consultant');

  const [form, setForm] = useState({
    customerId: '',
    demoVehicleId: '',
    consultantId: '',
    date: todayISO(),
    time: '11:00',
  });

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const customer = customers.find((c) => c.id === form.customerId) ?? customers[0];
    const demo = demoVehicles.find((d) => d.id === form.demoVehicleId) ?? demoVehicles[0];
    const cons = staff.find((s) => s.id === form.consultantId) ?? staff[0];

    const check = hasTestDriveConflict(testDrives, {
      demoVehicleId: demo.id,
      consultantId: cons.id,
      date: form.date,
      time: form.time,
    });
    if (check.conflict) {
      toast.error(check.reason);
      return;
    }

    const ref = await nextDocNumber('TD');
    const ts = nowISO();
    await db.testDrives.add({
      id: uid('td'),
      testDriveRef: ref,
      customerId: customer.id,
      customerName: customer.name,
      modelId: demo.modelId,
      variantId: demo.variantId,
      demoVehicleId: demo.id,
      consultantId: cons.id,
      branchId: demo.branchId,
      date: form.date,
      time: form.time,
      durationMins: 45,
      status: 'Scheduled',
      acknowledgementChecked: true,
      notes: 'Scheduled locally with conflict validation.',
      createdAt: ts,
      updatedAt: ts,
    });
    await logActivity({ userName: simulatedStaffName, role: simulatedRole, action: 'Test Drive Scheduled', module: 'Test Drives', reference: ref, branchId: demo.branchId });
    toast.success(`Test drive ${ref} scheduled.`);
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Test Drive Scheduling"
        subtitle="Demo vehicle & consultant appointment booking with automatic conflict detection"
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary hover:bg-primary-hover text-primary-foreground text-[12.5px] font-medium"
          >
            <Plus className="h-4 w-4" />
            Schedule Test Drive
          </button>
        }
      />

      <DataTable<TestDrive>
        data={testDrives}
        exportFilename="test-drives"
        columns={[
          { key: 'testDriveRef', header: 'Ref', render: (r) => <span className="font-code text-[12px] font-medium">{r.testDriveRef}</span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'model', header: 'Model', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
          { key: 'time', header: 'Time', render: (r) => <span className="font-code text-[12px]">{r.time}</span> },
          { key: 'consultant', header: 'Consultant', accessor: (r) => staff.find((s) => s.id === r.consultantId)?.name ?? '—' },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            sortable: false,
            render: (r) =>
              r.status !== 'Completed' && r.status !== 'Cancelled' ? (
                <button
                  type="button"
                  onClick={async () => {
                    await db.testDrives.update(r.id, { status: 'Completed', feedback: 'Completed via CRM (Demo)', updatedAt: nowISO() });
                    toast.success(`${r.testDriveRef} marked Completed.`);
                  }}
                  className="text-[11.5px] font-medium text-primary hover:underline"
                >
                  Complete
                </button>
              ) : null,
          },
        ]}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Schedule Test Drive" subtitle="Conflict checking prevents double-booking demo vehicles or consultants">
        <form onSubmit={handleSchedule} className="space-y-3.5 text-[13px]">
          <div>
            <label className="block font-medium mb-1">Customer</label>
            <select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background">
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.customerCode})</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Demo Vehicle</label>
            <select value={form.demoVehicleId} onChange={(e) => setForm({ ...form, demoVehicleId: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background">
              {demoVehicles.map((d) => <option key={d.id} value={d.id}>{d.demoRegRef} — {models.find((m) => m.id === d.modelId)?.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Sales Consultant</label>
            <select value={form.consultantId} onChange={(e) => setForm({ ...form, consultantId: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background">
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Date</label>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background" />
            </div>
            <div>
              <label className="block font-medium mb-1">Time Slot</label>
              <select value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background">
                {['09:30', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="h-9 px-4 rounded-md border border-border hover:bg-surface font-medium">Cancel</button>
            <button type="submit" className="h-9 px-4 rounded-md bg-primary hover:bg-primary-hover text-primary-foreground font-medium">Confirm Schedule</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function CustomersPage() {
  const { selectedBranchId } = useAppStore();
  const [selected, setSelected] = useState<Customer | null>(null);
  const customers = (useLiveQuery(() => db.customers.toArray(), []) ?? []).filter(
    (c) => selectedBranchId === 'all' || c.branchId === selectedBranchId
  );
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const warranties = useLiveQuery(() => db.warranties.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Customer Directory" subtitle="360° dealership relationship profiles linked to enquiries, bookings, invoices, and warranties" />
      <DataTable<Customer>
        data={customers}
        exportFilename="customers"
        onRowClick={setSelected}
        columns={[
          { key: 'customerCode', header: 'Code', render: (r) => <span className="font-code text-[12px] font-medium">{r.customerCode}</span> },
          { key: 'name', header: 'Customer Name' },
          { key: 'phone', header: 'Phone (Demo)' },
          { key: 'city', header: 'City' },
          { key: 'category', header: 'Category', render: (r) => <StatusBadge status={r.category} /> },
          { key: 'communicationPreference', header: 'Pref. Contact' },
          {
            key: 'view',
            header: 'Profile',
            sortable: false,
            render: (r) => (
              <button type="button" onClick={() => setSelected(r)} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                <Eye className="h-3.5 w-3.5" /> View
              </button>
            ),
          },
        ]}
      />

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.name ?? ''} subtitle={selected ? `${selected.customerCode} • ${selected.category} • ${selected.city}` : ''} size="lg">
        {selected && (
          <div className="space-y-4 text-[13px]">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-surface/60 rounded-lg p-3">
              <div><div className="text-[11px] text-muted-foreground">Phone</div><div className="font-medium">{selected.phone}</div></div>
              <div><div className="text-[11px] text-muted-foreground">Email</div><div className="font-medium truncate">{selected.email}</div></div>
              <div><div className="text-[11px] text-muted-foreground">City</div><div className="font-medium">{selected.city}</div></div>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="panel-card p-3">
                <div className="text-[11px] text-muted-foreground">Bookings</div>
                <div className="font-display font-semibold text-[20px]">{bookings.filter((b) => b.customerId === selected.id).length}</div>
              </div>
              <div className="panel-card p-3">
                <div className="text-[11px] text-muted-foreground">Invoices</div>
                <div className="font-display font-semibold text-[20px]">{invoices.filter((i) => i.customerId === selected.id).length}</div>
              </div>
              <div className="panel-card p-3">
                <div className="text-[11px] text-muted-foreground">Warranties</div>
                <div className="font-display font-semibold text-[20px]">{warranties.filter((w) => w.customerId === selected.id).length}</div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function LostLeadsPage() {
  const { selectedBranchId } = useAppStore();
  const leads = (useLiveQuery(() => db.leads.toArray(), []) ?? []).filter(
    (l) => l.stage === 'Lost' && (selectedBranchId === 'all' || l.branchId === selectedBranchId)
  );

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    leads.forEach((l) => {
      const k = l.lostReason ?? 'Other Reason';
      map.set(k, (map.get(k) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([reason, count]) => ({ reason, count }));
  }, [leads]);

  return (
    <div className="space-y-4">
      <PageHeader title="Lost Leads Analysis" subtitle="Diagnose lost-opportunity reasons and reopen eligible prospects" />
      <div className="panel-card p-4">
        <h2 className="section-title mb-3">Lost Reasons Distribution</h2>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="reason" tick={{ fontSize: 10.5, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" fill="#C45059" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <DataTable<SalesLead>
        data={leads}
        exportFilename="lost-leads"
        columns={[
          { key: 'leadRef', header: 'Lead Ref', render: (r) => <span className="font-code text-[12px]">{r.leadRef}</span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'lostReason', header: 'Lost Reason', render: (r) => <StatusBadge status={r.lostReason ?? 'Other Reason'} /> },
          { key: 'lostDate', header: 'Lost Date', render: (r) => formatDate(r.lostDate) },
          { key: 'estimatedValuePaise', header: 'Est. Value', align: 'right', render: (r) => formatINR(r.estimatedValuePaise, { compact: true }) },
          {
            key: 'reopen',
            header: 'Action',
            sortable: false,
            render: (r) => (
              <button
                type="button"
                onClick={async () => {
                  await db.leads.update(r.id, { stage: 'Contacted', lostReason: undefined, lostDate: undefined, updatedAt: nowISO() });
                  toast.success(`Reopened ${r.leadRef} to Contacted.`);
                }}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reopen
              </button>
            ),
          },
        ]}
      />
    </div>
  );
}

export function LeadAnalyticsPage() {
  const { selectedBranchId } = useAppStore();
  const leads = (useLiveQuery(() => db.leads.toArray(), []) ?? []).filter(
    (l) => selectedBranchId === 'all' || l.branchId === selectedBranchId
  );

  const bySource = useMemo(() => {
    const map = new Map<string, { source: string; total: number; converted: number }>();
    leads.forEach((l) => {
      const cur = map.get(l.source) ?? { source: l.source, total: 0, converted: 0 };
      cur.total++;
      if (['Booking Confirmed', 'Vehicle Delivered', 'Won'].includes(l.stage)) cur.converted++;
      map.set(l.source, cur);
    });
    return Array.from(map.values());
  }, [leads]);

  return (
    <div className="space-y-4">
      <PageHeader title="Lead Analytics" subtitle="Source effectiveness, conversion rates, and stage velocity" />
      <div className="panel-card p-4">
        <h2 className="section-title mb-3">Lead Source vs Converted Opportunities</h2>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bySource}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="source" tick={{ fontSize: 10.5, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="total" name="Total Leads" fill="#447BD0" radius={[5, 5, 0, 0]} />
              <Bar dataKey="converted" name="Converted" fill="#17834E" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
