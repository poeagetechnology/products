import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRightCircle, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ENTITY_TYPES, type EntityType } from '@/constants/branding';
import { db } from '@/database/db';
import type { Client, Lead } from '@/types/models';
import { formatDate, formatINR, generateId, todayISO } from '@/utils/format';

const STAGES: Lead['stage'][] = ['New Enquiry', 'Contacted', 'Consultation Scheduled', 'Proposal Sent', 'Negotiation', 'Converted', 'Lost'];

export function LeadsPage() {
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    prospectName: '',
    businessName: '',
    entityType: 'Private Limited Company' as EntityType,
    mobile: '',
    email: '',
    source: 'Client Referral',
    estimatedFee: 45000,
    nextFollowUpDate: todayISO(),
    notes: '',
  });

  const leads = useLiveQuery(() => db.leads.filter((l) => !l.isArchived).toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  const handleCreate = async () => {
    if (!form.prospectName.trim() || !form.businessName.trim()) {
      toast.error('Prospect and business name are required');
      return;
    }
    const now = new Date().toISOString();
    await db.leads.add({
      id: generateId(),
      leadCode: `LD-${String(leads.length + 1).padStart(4, '0')}`,
      ...form,
      requiredServices: ['GST Compliance', 'Income Tax Return'],
      assignedEmployeeId: employees[0]?.id || 'emp-0001',
      stage: 'New Enquiry',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-0001',
      updatedBy: 'emp-0001',
      isArchived: false,
    });
    toast.success('Lead created');
    setModalOpen(false);
  };

  const convertLead = async (lead: Lead) => {
    if (lead.convertedClientId) {
      toast.info('This lead has already been converted.');
      return;
    }
    const now = new Date().toISOString();
    const clientCount = await db.clients.count();
    const newClient: Client = {
      id: generateId(),
      clientCode: `CL-${String(clientCount + 1).padStart(4, '0')}`,
      name: lead.businessName,
      legalBusinessName: lead.businessName,
      tradeName: lead.businessName,
      entityType: lead.entityType,
      industry: 'General Services',
      category: 'Standard',
      source: lead.source,
      pan: 'DMNEW0000D',
      contactPerson: lead.prospectName,
      mobile: lead.mobile,
      email: lead.email,
      addressLine1: 'Coimbatore',
      city: 'Coimbatore',
      district: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641018',
      country: 'India',
      assignedPartnerId: employees[0]?.id || 'emp-0001',
      assignedManagerId: employees[3]?.id || 'emp-0004',
      assignedExecutiveId: lead.assignedEmployeeId,
      branchId: branches[0]?.id || 'br-0001',
      onboardingDate: todayISO(),
      selectedServices: [],
      billingFrequency: 'Monthly',
      agreedAnnualFee: lead.estimatedFee,
      internalNotes: `Converted from Lead ${lead.leadCode}`,
      status: 'Onboarding',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-0001',
      updatedBy: 'emp-0001',
      isArchived: false,
    };
    await db.transaction('rw', [db.clients, db.leads, db.onboardingChecklists], async () => {
      await db.clients.add(newClient);
      await db.leads.update(lead.id, { stage: 'Converted', convertedClientId: newClient.id, convertedAt: now, updatedAt: now });
      await db.onboardingChecklists.add({
        id: generateId(),
        clientId: newClient.id,
        assignedEmployeeId: newClient.assignedExecutiveId,
        status: 'In Progress',
        items: [
          { id: '1', label: 'Client details collected', completed: true },
          { id: '2', label: 'KYC documents received', completed: false },
          { id: '3', label: 'Tax registrations recorded', completed: false },
          { id: '4', label: 'Engagement terms agreed', completed: false },
          { id: '5', label: 'Initial compliance schedule created', completed: false },
        ],
        createdAt: now,
        updatedAt: now,
        createdBy: 'emp-0001',
        updatedBy: 'emp-0001',
        isArchived: false,
      });
    });
    toast.success(`Lead converted to client ${newClient.clientCode}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Leads & Enquiries"
        description="Manage prospect pipeline and convert qualified leads into onboarding clients without duplication."
        actions={
          <div className="flex gap-2">
            <button type="button" onClick={() => setView(view === 'kanban' ? 'list' : 'kanban')} className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted">
              {view === 'kanban' ? 'Switch to List' : 'Switch to Kanban'}
            </button>
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand">
              <Plus className="h-3.5 w-3.5" /> Add Lead
            </button>
          </div>
        }
      />

      {view === 'kanban' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {STAGES.slice(0, 6).map((stage) => {
            const items = leads.filter((l) => l.stage === stage);
            return (
              <div key={stage} className="rounded-lg border border-border bg-muted/30 p-2.5">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold">{stage}</span>
                  <span className="rounded-full bg-card px-2 py-0.5 text-[10px] font-bold border border-border">{items.length}</span>
                </div>
                <div className="space-y-2">
                  {items.map((l) => (
                    <div key={l.id} className="rounded-md border border-border bg-card p-2.5 shadow-sm text-xs">
                      <div className="font-semibold text-foreground">{l.businessName}</div>
                      <div className="text-muted-foreground">{l.prospectName} • {l.leadCode}</div>
                      <div className="mt-1.5 flex items-center justify-between">
                        <span className="font-medium tabular-nums text-tealbrand">{formatINR(l.estimatedFee)}</span>
                        <span className="text-[10px] text-muted-foreground">FU: {formatDate(l.nextFollowUpDate)}</span>
                      </div>
                      {l.stage !== 'Converted' && (
                        <button type="button" onClick={() => convertLead(l)} className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded border border-tealbrand/30 bg-tealbrand/5 py-1 text-[11px] font-medium text-tealbrand hover:bg-tealbrand hover:text-white transition-colors">
                          <ArrowRightCircle className="h-3 w-3" /> Convert to Client
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <DataTable
          data={leads}
          exportTitle="Leads Pipeline"
          exportFilename="poeage-ca-leads"
          columns={[
            { accessorKey: 'leadCode', header: 'ID' },
            { accessorKey: 'businessName', header: 'Business' },
            { accessorKey: 'prospectName', header: 'Prospect' },
            { accessorKey: 'source', header: 'Source' },
            { accessorKey: 'estimatedFee', header: 'Est. Fee', cell: ({ row }) => formatINR(row.original.estimatedFee) },
            { accessorKey: 'nextFollowUpDate', header: 'Follow-Up', cell: ({ row }) => formatDate(row.original.nextFollowUpDate) },
            { accessorKey: 'stage', header: 'Stage', cell: ({ row }) => <StatusBadge status={row.original.stage} /> },
            {
              id: 'actions',
              header: 'Actions',
              cell: ({ row }) =>
                row.original.stage !== 'Converted' ? (
                  <button type="button" onClick={() => convertLead(row.original)} className="text-xs font-medium text-tealbrand hover:underline">
                    Convert
                  </button>
                ) : (
                  <span className="text-xs text-muted-foreground">Converted</span>
                ),
            },
          ]}
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create New Lead" footer={
        <>
          <button type="button" onClick={() => setModalOpen(false)} className="rounded border border-border px-3 py-1.5 text-xs">Cancel</button>
          <button type="button" onClick={handleCreate} className="rounded bg-navy px-4 py-1.5 text-xs font-semibold text-white">Save Lead</button>
        </>
      }>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div><label className="font-medium">Prospect Name *</label><input value={form.prospectName} onChange={(e) => setForm({ ...form, prospectName: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Business Name *</label><input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Entity Type</label><select value={form.entityType} onChange={(e) => setForm({ ...form, entityType: e.target.value as EntityType })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{ENTITY_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><label className="font-medium">Estimated Fee (INR)</label><input type="number" value={form.estimatedFee} onChange={(e) => setForm({ ...form, estimatedFee: Number(e.target.value) })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Mobile</label><input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Email</label><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
        </div>
      </Modal>
    </div>
  );
}
