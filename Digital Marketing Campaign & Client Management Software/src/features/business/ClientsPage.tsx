import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import { CLIENT_CATEGORIES } from '@/config/defaults';
import type { Client } from '@/types/entities';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { FormModal } from '@/components/common/FormModal';

const clientSchema = z.object({
  businessName: z.string().min(2),
  category: z.string().min(2),
  contactPerson: z.string().min(2),
  phone: z.string().min(6),
  email: z.string().email(),
  city: z.string().min(2),
  paymentTermsDays: z.coerce.number().min(0).max(90),
});

type ClientFormValues = z.infer<typeof clientSchema>;

export function ClientsPage() {
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(false);

  const clients = useLiveQuery(() => db.clients.orderBy('businessName').toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      businessName: '',
      category: 'Retail Business',
      contactPerson: '',
      phone: '+91 98400 00000',
      email: 'client@example.com',
      city: 'Coimbatore',
      paymentTermsDays: 15,
    },
  });

  const onSubmit = async (values: ClientFormValues) => {
    const now = new Date().toISOString();
    const ref = await nextRef('CLI');
    const id = crypto.randomUUID();
    await db.transaction('rw', [db.clients, db.brandProfiles], async () => {
      await db.clients.add({
        id,
        ref,
        businessName: values.businessName,
        category: values.category,
        contactPerson: values.contactPerson,
        phone: values.phone,
        email: values.email,
        website: `https://${values.businessName.toLowerCase().replace(/[^a-z0-9]/g, '')}.example.com`,
        city: values.city,
        billingAddress: `${values.city}, Tamil Nadu (Demo)`,
        taxReference: 'GSTIN-DEMO-PENDING',
        accountManagerId: employees[0]?.id ?? 'emp-1',
        branchId: branches[0]?.id ?? 'br-cbe',
        preferredChannels: ['Instagram', 'Facebook'],
        paymentTermsDays: values.paymentTermsDays,
        status: 'Active',
        notes: 'Fictional client account.',
        createdAt: now,
        updatedAt: now,
      });
      await db.brandProfiles.add({
        id: crypto.randomUUID(),
        clientId: id,
        displayName: values.businessName,
        industry: values.category,
        description: `Brand kit for ${values.businessName}.`,
        targetAudience: `Local customers in ${values.city}.`,
        primaryColor: '#6944B3',
        secondaryColor: '#0E998B',
        accentColor: '#FFFFFF',
        typography: 'Urbanist & Manrope',
        brandTone: 'Professional',
        preferredLanguage: 'English',
        ctaWording: 'Get Started Today',
        campaignMessaging: 'Trusted quality and service.',
        restrictions: 'Avoid unverified claims.',
        createdAt: now,
        updatedAt: now,
      });
    });
    await logActivity({
      module: 'Clients',
      recordRef: ref,
      action: 'Created',
      description: `Registered client ${values.businessName}.`,
    });
    toast.success(`Client ${ref} created`);
    setModalOpen(false);
    form.reset();
    navigate(`/clients/${id}`);
  };

  const columns: ColumnDef<Client, unknown>[] = [
    {
      accessorKey: 'ref',
      header: 'Client ID',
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
    { accessorKey: 'category', header: 'Category' },
    {
      accessorKey: 'accountManagerId',
      header: 'Account Manager',
      cell: ({ row }) => employees.find((e) => e.id === row.original.accountManagerId)?.name ?? '—',
    },
    {
      accessorKey: 'preferredChannels',
      header: 'Channels',
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {row.original.preferredChannels.slice(0, 3).map((ch) => (
            <span key={ch} className="rounded bg-secondary px-1.5 py-0.5 text-[10.5px] font-medium">
              {ch}
            </span>
          ))}
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Clients"
        description="Manage agency client portfolio. Click any row to open the full client workspace with brand kit, agreements, campaigns, deliverables and financials."
        badge={`${clients.length} Accounts`}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Register Client
          </button>
        }
      />

      <DataTable
        data={clients}
        columns={columns}
        searchPlaceholder="Search clients by name, ID, category, city..."
        exportFilename="poeage-clients"
        onRowClick={(c) => navigate(`/clients/${c.id}`)}
      />

      <FormModal open={modalOpen} onOpenChange={setModalOpen} title="Register New Client" size="md">
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label className="text-[12px] font-semibold">Business Name *</label>
            <input {...form.register('businessName')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]" />
          </div>
          <div>
            <label className="text-[12px] font-semibold">Category</label>
            <select {...form.register('category')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 text-[13px]">
              {CLIENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[12px] font-semibold">City</label>
            <input {...form.register('city')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]" />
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
            <label className="text-[12px] font-semibold">Payment Terms (Days)</label>
            <input type="number" {...form.register('paymentTermsDays')} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-border">
            <button type="button" onClick={() => setModalOpen(false)} className="h-9 rounded-md border border-border px-4 text-[13px]">Cancel</button>
            <button type="submit" className="h-9 rounded-md bg-primary px-4 text-[13px] font-semibold text-primary-foreground">Save Client</button>
          </div>
        </form>
      </FormModal>
    </div>
  );
}
