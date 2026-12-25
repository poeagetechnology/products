import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus, ArrowRightCircle, MessageSquarePlus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { createId, nextReferenceCode } from '@/database/numbering';
import { logActivity } from '@/database/activity';
import { useUIStore } from '@/stores/uiStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { formatINR, rupeesToPaise } from '@/utils/currency';
import { formatDate, daysFromNowISO } from '@/utils/dates';
import { CUSTOMER_CATEGORIES, LEAD_SOURCES, MACHINERY_CATEGORIES, LOCATIONS_TN } from '@/config/defaults';
import type { Lead, LeadStatus } from '@/types/erp';

const LEAD_STATUSES: LeadStatus[] = [
  'New', 'Contacted', 'Requirement Recorded', 'Demonstration Scheduled',
  'Quotation Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold',
];

export function LeadsPage() {
  const { activeBranchId, activeUserName, activeRole } = useUIStore();
  const [statusFilter, setStatusFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [followUpLead, setFollowUpLead] = useState<Lead | null>(null);
  const [followUpNote, setFollowUpNote] = useState('');

  const [form, setForm] = useState({
    customerName: '',
    phone: '+91 98XXX X',
    village: 'Gobichettipalayam',
    district: 'Erode',
    customerCategory: 'Individual Farmer',
    interestedCategory: 'Tractors',
    preferredModel: '',
    estimatedValue: 650000,
    source: 'Walk-in Showroom',
    exchangeEnquiry: false,
    financingRequired: false,
    nextFollowUp: daysFromNowISO(3),
    notes: '',
  });

  const data = useLiveQuery(async () => {
    const [leads, employees, branches] = await Promise.all([
      db.leads.toArray(),
      db.employees.toArray(),
      db.branches.toArray(),
    ]);
    return { leads, employees, branches };
  }, [], { leads: [], employees: [], branches: [] });

  const empMap = useMemo(() => new Map(data.employees.map((e) => [e.id, e.name])), [data.employees]);

  const filtered = useMemo(() => {
    return data.leads.filter((l) => {
      if (activeBranchId !== 'all' && l.branchId !== activeBranchId) return false;
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      return true;
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [data.leads, activeBranchId, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim()) {
      toast.error('Customer name is required');
      return;
    }
    const leadCode = await nextReferenceCode('POEAGE-ALD');
    const branchId = activeBranchId !== 'all' ? activeBranchId : (data.branches[0]?.id ?? 'br-erode');
    const loc = LOCATIONS_TN.find((l) => l.village === form.village) ?? LOCATIONS_TN[0];
    const now = new Date().toISOString();
    const newLead: Lead = {
      id: createId(),
      leadCode,
      customerName: form.customerName.trim(),
      phone: form.phone.trim(),
      village: form.village,
      taluk: loc.taluk,
      district: form.district || loc.district,
      customerCategory: form.customerCategory,
      interestedCategory: form.interestedCategory,
      preferredModel: form.preferredModel.trim() || undefined,
      estimatedValuePaise: rupeesToPaise(Number(form.estimatedValue) || 0),
      exchangeEnquiry: form.exchangeEnquiry,
      financingRequired: form.financingRequired,
      source: form.source,
      branchId,
      nextFollowUp: form.nextFollowUp,
      status: 'New',
      notes: form.notes.trim() || undefined,
      followUps: [],
      createdAt: now,
      updatedAt: now,
    };
    await db.leads.add(newLead);
    await logActivity({
      user: activeUserName,
      role: activeRole,
      module: 'Leads',
      action: 'Lead Created',
      entityCode: leadCode,
      description: `Created enquiry for ${newLead.customerName} (${newLead.interestedCategory}).`,
      relatedPath: '/leads',
    });
    toast.success(`Lead ${leadCode} created`);
    setCreateOpen(false);
    setForm({ ...form, customerName: '', preferredModel: '', notes: '' });
  };

  const handleConvertToCustomer = async (lead: Lead) => {
    if (lead.customerId) {
      toast.info('Lead is already linked to a customer record.');
      return;
    }
    const cusCode = await nextReferenceCode('POEAGE-CUS');
    const now = new Date().toISOString();
    const cusId = createId();
    await db.transaction('rw', db.customers, db.leads, async () => {
      await db.customers.add({
        id: cusId,
        customerCode: cusCode,
        name: lead.customerName,
        contactPerson: lead.customerName,
        phone: lead.phone,
        email: `${lead.leadCode.toLowerCase()}@example.com`,
        village: lead.village,
        taluk: lead.taluk,
        district: lead.district,
        state: 'Tamil Nadu',
        postalCode: '638001',
        billingAddress: `${lead.village}, ${lead.district}`,
        category: lead.customerCategory,
        paymentTerms: 'Net 15 Days',
        assignedExecutiveId: lead.assignedExecutiveId,
        branchId: lead.branchId,
        notes: `Converted from ${lead.leadCode}`,
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      });
      await db.leads.update(lead.id, { customerId: cusId, status: 'Won', updatedAt: now });
    });
    await logActivity({
      user: activeUserName,
      role: activeRole,
      module: 'Leads',
      action: 'Lead Converted',
      entityCode: lead.leadCode,
      description: `Converted lead ${lead.leadCode} into customer ${cusCode}.`,
      relatedPath: `/customers/${cusId}`,
    });
    toast.success(`Converted ${lead.leadCode} → ${cusCode}`);
  };

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpLead || !followUpNote.trim()) return;
    const updated = [
      ...followUpLead.followUps,
      { id: createId(), date: new Date().toISOString(), note: followUpNote.trim(), by: activeUserName },
    ];
    await db.leads.update(followUpLead.id, {
      followUps: updated,
      status: followUpLead.status === 'New' ? 'Contacted' : followUpLead.status,
      updatedAt: new Date().toISOString(),
    });
    toast.success('Follow-up logged');
    setFollowUpLead(null);
    setFollowUpNote('');
  };

  const columns: ColumnDef<Lead, any>[] = [
    {
      accessorKey: 'leadCode',
      header: 'Lead ID',
      cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span>,
    },
    { accessorKey: 'customerName', header: 'Customer / Farmer' },
    { accessorKey: 'village', header: 'Village / City' },
    { accessorKey: 'customerCategory', header: 'Category' },
    { accessorKey: 'interestedCategory', header: 'Machinery Req.' },
    {
      accessorKey: 'estimatedValuePaise',
      header: 'Est. Value',
      cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatINR(Number(getValue()))}</span>,
    },
    { accessorKey: 'source', header: 'Source' },
    {
      accessorKey: 'assignedExecutiveId',
      header: 'Executive',
      cell: ({ getValue }) => <span className="text-text-secondary">{empMap.get(String(getValue())) ?? 'Unassigned'}</span>,
    },
    {
      accessorKey: 'nextFollowUp',
      header: 'Follow-up',
      cell: ({ getValue }) => <span className="tabular-nums">{formatDate(getValue() as string)}</span>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => <StatusBadge status={String(getValue())} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      enableHiding: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            title="Log follow-up"
            onClick={() => setFollowUpLead(row.original)}
            className="rounded-[6px] p-1.5 text-text-secondary hover:bg-surface-secondary hover:text-primary"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
          </button>
          {!row.original.customerId && (
            <button
              type="button"
              title="Convert to Customer"
              onClick={() => handleConvertToCustomer(row.original)}
              className="rounded-[6px] p-1.5 text-text-secondary hover:bg-surface-secondary hover:text-[#15803D]"
            >
              <ArrowRightCircle className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const pipelineCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of LEAD_STATUSES) map.set(s, 0);
    for (const l of filtered) map.set(l.status, (map.get(l.status) ?? 0) + 1);
    return map;
  }, [filtered]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Leads & Enquiries"
        subtitle="Manage farmer enquiries, dealership pipeline stages, follow-ups, and customer conversions."
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Add Farmer Enquiry
          </button>
        }
      />

      {/* Compact Pipeline Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`shrink-0 rounded-[6px] border px-2.5 py-1 text-[12px] font-medium ${statusFilter === 'all' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface text-text-secondary hover:bg-surface-secondary'}`}
        >
          All ({data.leads.length})
        </button>
        {LEAD_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`shrink-0 rounded-[6px] border px-2.5 py-1 text-[12px] font-medium tabular-nums ${statusFilter === s ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface text-text-secondary hover:bg-surface-secondary'}`}
          >
            {s} ({pipelineCounts.get(s) ?? 0})
          </button>
        ))}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search lead ID, farmer, village…"
        exportFilename="poeage-agromach-leads"
        exportTitle="Leads & Enquiries"
      />

      {/* Create Lead Modal */}
      <Modal open={createOpen} onOpenChange={setCreateOpen} title="Add Farmer Enquiry" description="Record a new fictional enquiry into the dealership sales pipeline." size="lg">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[13px]">
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Customer / Farmer Name *</label>
            <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" placeholder="e.g., Sri Velan Agro Farm" />
          </div>
          <div>
            <label className="block font-medium mb-1">Contact Placeholder</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
          </div>
          <div>
            <label className="block font-medium mb-1">Customer Category</label>
            <select value={form.customerCategory} onChange={(e) => setForm({ ...form, customerCategory: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {CUSTOMER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Village / City</label>
            <select value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {LOCATIONS_TN.map((l) => <option key={l.village} value={l.village}>{l.village} ({l.district})</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Interested Machinery</label>
            <select value={form.interestedCategory} onChange={(e) => setForm({ ...form, interestedCategory: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {MACHINERY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Preferred Model</label>
            <input value={form.preferredModel} onChange={(e) => setForm({ ...form, preferredModel: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" placeholder="e.g., 45 HP Agricultural Tractor" />
          </div>
          <div>
            <label className="block font-medium mb-1">Estimated Value (₹)</label>
            <input type="number" min={0} value={form.estimatedValue} onChange={(e) => setForm({ ...form, estimatedValue: Number(e.target.value) })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Lead Source</label>
            <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Next Follow-up</label>
            <input type="date" value={form.nextFollowUp} onChange={(e) => setForm({ ...form, nextFollowUp: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
          </div>
          <div className="flex items-center gap-5 sm:col-span-2 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.exchangeEnquiry} onChange={(e) => setForm({ ...form, exchangeEnquiry: e.target.checked })} className="accent-primary" />
              <span>Exchange enquiry</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.financingRequired} onChange={(e) => setForm({ ...form, financingRequired: e.target.checked })} className="accent-primary" />
              <span>Financing docs required</span>
            </label>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-[6px] border border-border px-3.5 py-1.5 font-medium hover:bg-surface-secondary">Cancel</button>
            <button type="submit" className="rounded-[6px] bg-primary px-4 py-1.5 font-semibold text-primary-foreground hover:opacity-90">Save Enquiry</button>
          </div>
        </form>
      </Modal>

      {/* Follow-up Modal */}
      <Modal open={Boolean(followUpLead)} onOpenChange={(o) => !o && setFollowUpLead(null)} title={`Follow-up — ${followUpLead?.leadCode ?? ''}`} size="sm">
        <form onSubmit={handleSaveFollowUp} className="space-y-3 text-[13px]">
          <div className="max-h-36 overflow-y-auto space-y-2">
            {followUpLead?.followUps.map((f) => (
              <div key={f.id} className="rounded-[6px] border border-border bg-background p-2">
                <div className="text-[12px]">{f.note}</div>
                <div className="text-[10px] text-text-muted mt-0.5">{f.by} · {formatDate(f.date, 'dd MMM yyyy, HH:mm')}</div>
              </div>
            ))}
          </div>
          <textarea required rows={3} value={followUpNote} onChange={(e) => setFollowUpNote(e.target.value)} placeholder="Record customer discussion summary…" className="w-full rounded-[6px] border border-border bg-background px-3 py-2" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFollowUpLead(null)} className="rounded-[6px] border border-border px-3 py-1.5">Cancel</button>
            <button type="submit" className="rounded-[6px] bg-primary px-4 py-1.5 font-semibold text-primary-foreground">Log Follow-up</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
