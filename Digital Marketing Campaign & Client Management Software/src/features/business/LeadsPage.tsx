import { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import { SERVICE_CATEGORIES } from '@/config/defaults';
import type { Lead } from '@/types/entities';
import { formatINRFromPaise, formatDate, daysFromNowISO } from '@/utils/format';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { FormModal } from '@/components/common/FormModal';

const leadSchema = z.object({
  businessName: z.string().min(2, 'Business name is required'),
  contactPerson: z.string().min(2, 'Contact person is required'),
  phone: z.string().min(6, 'Phone placeholder required'),
  email: z.string().email('Valid email required'),
  industry: z.string().min(2),
  city: z.string().min(2),
  requiredService: z.string().min(2),
  proposedMonthlyBudget: z.coerce.number().min(0),
  source: z.string().min(2),
  nextFollowUpDate: z.string().min(4),
  objectives: z.string().optional(),
  notes: z.string().optional(),
});

type LeadFormValues = z.infer<typeof leadSchema>;

export function LeadsPage() {
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  const leads = useLiveQuery(() => db.leads.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const filtered = useMemo(
    () => (statusFilter === 'all' ? leads : leads.filter((l) => l.status === statusFilter)),
    [leads, statusFilter],
  );

  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      businessName: '',
      contactPerson: '',
      phone: '+91 90000 00000',
      email: 'enquiry@example.com',
      industry: 'Retail Business',
      city: 'Coimbatore',
      requiredService: 'Social Media Marketing',
      proposedMonthlyBudget: 15000,
      source: 'Referral',
      nextFollowUpDate: daysFromNowISO(3),
      objectives: '',
      notes: '',
    },
  });

  const onSubmit = async (values: LeadFormValues) => {
    const now = new Date().toISOString();
    const ref = await nextRef('LD');
    const newLead: Lead = {
      id: crypto.randomUUID(),
      ref,
      businessName: values.businessName,
      contactPerson: values.contactPerson,
      phone: values.phone,
      email: values.email,
      industry: values.industry,
      city: values.city,
      onlinePresence: 'Not yet audited',
      requiredService: values.requiredService,
      proposedMonthlyBudgetPaise: Math.round(values.proposedMonthlyBudget * 100),
      objectives: values.objectives ?? '',
      source: values.source,
      assignedExecutiveId: employees[0]?.id ?? 'emp-1',
      nextFollowUpDate: values.nextFollowUpDate,
      status: 'New',
      stage: 'New Opportunity',
      probability: 25,
      agreementMonths: 6,
      expectedDecisionDate: daysFromNowISO(20),
      notes: values.notes ?? '',
      createdAt: now,
      updatedAt: now,
    };
    await db.leads.add(newLead);
    await logActivity({
      module: 'Leads',
      recordRef: ref,
      action: 'Created',
      description: `Added new agency sales lead: ${values.businessName}.`,
    });
    toast.success(`Lead ${ref} created`);
    setModalOpen(false);
    form.reset();
  };

  const handleConvertToClient = async (lead: Lead) => {
    if (lead.convertedClientId) {
      navigate(`/clients/${lead.convertedClientId}`);
      return;
    }
    const now = new Date().toISOString();
    const cliRef = await nextRef('CLI');
    const cliId = crypto.randomUUID();
    await db.transaction('rw', [db.clients, db.brandProfiles, db.leads, db.activityLogs], async () => {
      await db.clients.add({
        id: cliId,
        ref: cliRef,
        businessName: lead.businessName,
        category: lead.industry,
        contactPerson: lead.contactPerson,
        phone: lead.phone,
        email: lead.email,
        website: `https://${lead.businessName.toLowerCase().replace(/[^a-z0-9]/g, '')}.example.com`,
        city: lead.city,
        billingAddress: `${lead.city}, Tamil Nadu (Demo Address)`,
        taxReference: 'GSTIN-DEMO-PENDING',
        accountManagerId: lead.assignedExecutiveId,
        branchId: 'br-cbe',
        preferredChannels: ['Instagram', 'Facebook'],
        paymentTermsDays: 15,
        status: 'Onboarding',
        notes: `Converted from lead ${lead.ref}.`,
        createdAt: now,
        updatedAt: now,
      });
      await db.brandProfiles.add({
        id: crypto.randomUUID(),
        clientId: cliId,
        displayName: lead.businessName,
        industry: lead.industry,
        description: `Brand workspace initialized for ${lead.businessName}.`,
        targetAudience: `Regional buyers in ${lead.city}`,
        primaryColor: '#6944B3',
        secondaryColor: '#0E998B',
        accentColor: '#FFFFFF',
        typography: 'Urbanist & Manrope',
        brandTone: 'Professional',
        preferredLanguage: 'English',
        ctaWording: 'Contact Us Today',
        campaignMessaging: lead.objectives || 'Quality service and trusted excellence.',
        restrictions: 'Avoid unverified claims.',
        createdAt: now,
        updatedAt: now,
      });
      await db.leads.update(lead.id, {
        status: 'Won',
        stage: 'Won',
        probability: 100,
        convertedClientId: cliId,
        updatedAt: now,
      });
    });
    await logActivity({
      module: 'Leads',
      recordRef: lead.ref,
      action: 'Converted',
      description: `Converted ${lead.businessName} to client ${cliRef}.`,
    });
    toast.success(`Converted to client ${cliRef}`);
    navigate(`/clients/${cliId}`);
  };

  const columns: ColumnDef<Lead, unknown>[] = [
    {
      accessorKey: 'ref',
      header: 'Lead ID',
      cell: ({ row }) => <span className="font-mono text-[12px] font-semibold text-primary">{row.original.ref}</span>,
    },
    {
      accessorKey: 'businessName',
      header: 'Business Name',
      cell: ({ row }) => (
        <div>
          <div className="font-semibold text-foreground">{row.original.businessName}</div>
          <div className="text-[11px] text-muted-foreground">{row.original.contactPerson} • {row.original.city}</div>
        </div>
      ),
    },
    { accessorKey: 'requiredService', header: 'Service Required' },
    {
      accessorKey: 'proposedMonthlyBudgetPaise',
      header: 'Monthly Budget',
      cell: ({ row }) => <span className="font-metric">{formatINRFromPaise(row.original.proposedMonthlyBudgetPaise)}</span>,
    },
    {
      accessorKey: 'nextFollowUpDate',
      header: 'Follow-up',
      cell: ({ row }) => <span className="tabular-nums text-[12px]">{formatDate(row.original.nextFollowUpDate)}</span>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: 'Action',
      enableSorting: false,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void handleConvertToClient(row.original);
          }}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-background px-2 text-[11.5px] font-medium hover:bg-secondary text-foreground"
        >
          <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
          {row.original.convertedClientId ? 'View Client' : 'Convert'}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Leads & Enquiries"
        description="Agency business development leads (separate from client campaign-generated leads). Convert qualified leads directly into Client + Brand Profile records."
        badge={`${leads.length} Total`}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Add Lead
          </button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search leads by business, ref, city..."
        exportFilename="poeage-agency-leads"
        toolbarExtra={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2 text-[12px]"
          >
            <option value="all">All Statuses</option>
            {['New', 'Contacted', 'Qualified', 'Discovery Scheduled', 'Proposal Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        }
      />

      <FormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Add Business Development Lead"
        description="All records are stored locally as fictional demonstration data."
        size="lg"
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-[12px] font-semibold">Business Name *</label>
            <input {...form.register('businessName')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]" />
            {form.formState.errors.businessName && <p className="mt-1 text-[11px] text-rose-600">{form.formState.errors.businessName.message}</p>}
          </div>
          <div>
            <label className="text-[12px] font-semibold">Contact Person *</label>
            <input {...form.register('contactPerson')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]" />
          </div>
          <div>
            <label className="text-[12px] font-semibold">Phone Placeholder *</label>
            <input {...form.register('phone')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]" />
          </div>
          <div>
            <label className="text-[12px] font-semibold">Email *</label>
            <input {...form.register('email')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]" />
          </div>
          <div>
            <label className="text-[12px] font-semibold">Industry</label>
            <input {...form.register('industry')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]" />
          </div>
          <div>
            <label className="text-[12px] font-semibold">City</label>
            <input {...form.register('city')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]" />
          </div>
          <div>
            <label className="text-[12px] font-semibold">Required Service</label>
            <select {...form.register('requiredService')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 text-[13px]">
              {SERVICE_CATEGORIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[12px] font-semibold">Proposed Monthly Budget (₹)</label>
            <input type="number" {...form.register('proposedMonthlyBudget')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]" />
          </div>
          <div>
            <label className="text-[12px] font-semibold">Lead Source</label>
            <input {...form.register('source')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]" />
          </div>
          <div>
            <label className="text-[12px] font-semibold">Next Follow-up Date</label>
            <input type="date" {...form.register('nextFollowUpDate')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[12px] font-semibold">Marketing Objectives</label>
            <textarea rows={2} {...form.register('objectives')} className="mt-1 w-full rounded-md border border-input bg-background p-2.5 text-[13px]" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-border">
            <button type="button" onClick={() => setModalOpen(false)} className="h-9 rounded-md border border-border px-4 text-[13px] font-medium hover:bg-secondary">Cancel</button>
            <button type="submit" className="h-9 rounded-md bg-primary px-4 text-[13px] font-semibold text-primary-foreground hover:opacity-90">Save Lead</button>
          </div>
        </form>
      </FormModal>
    </div>
  );
}
