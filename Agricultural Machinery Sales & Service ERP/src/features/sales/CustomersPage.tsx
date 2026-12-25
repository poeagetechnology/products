import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { createId, nextReferenceCode } from '@/database/numbering';
import { logActivity } from '@/database/activity';
import { useUIStore } from '@/stores/uiStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { CUSTOMER_CATEGORIES, LOCATIONS_TN } from '@/config/defaults';
import type { Customer } from '@/types/erp';

export function CustomersPage() {
  const navigate = useNavigate();
  const { activeBranchId, activeUserName, activeRole } = useUIStore();
  const [catFilter, setCatFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    contactPerson: '',
    phone: '+91 98XXX X',
    email: 'customer@example.com',
    village: 'Erode',
    category: 'Individual Farmer',
    paymentTerms: 'Net 15 Days',
    notes: '',
  });

  const data = useLiveQuery(async () => {
    const [customers, assets, farms, branches] = await Promise.all([
      db.customers.toArray(),
      db.customerEquipment.toArray(),
      db.farmProfiles.toArray(),
      db.branches.toArray(),
    ]);
    return { customers, assets, farms, branches };
  }, [], { customers: [], assets: [], farms: [], branches: [] });

  const filtered = useMemo(() => {
    return data.customers.filter((c) => {
      if (activeBranchId !== 'all' && c.branchId !== activeBranchId) return false;
      if (catFilter !== 'all' && c.category !== catFilter) return false;
      return true;
    }).sort((a, b) => a.customerCode.localeCompare(b.customerCode));
  }, [data.customers, activeBranchId, catFilter]);

  const assetCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of data.assets) m.set(a.customerId, (m.get(a.customerId) ?? 0) + 1);
    return m;
  }, [data.assets]);

  const farmCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of data.farms) m.set(f.customerId, (m.get(f.customerId) ?? 0) + 1);
    return m;
  }, [data.farms]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const customerCode = await nextReferenceCode('POEAGE-CUS');
    const loc = LOCATIONS_TN.find((l) => l.village === form.village) ?? LOCATIONS_TN[0];
    const now = new Date().toISOString();
    const id = createId();
    await db.customers.add({
      id,
      customerCode,
      name: form.name.trim(),
      contactPerson: form.contactPerson.trim() || form.name.trim(),
      phone: form.phone,
      email: form.email,
      village: loc.village,
      taluk: loc.taluk,
      district: loc.district,
      state: 'Tamil Nadu',
      postalCode: '638001',
      billingAddress: `${loc.village}, ${loc.district}`,
      category: form.category,
      paymentTerms: form.paymentTerms,
      branchId: activeBranchId !== 'all' ? activeBranchId : (data.branches[0]?.id ?? 'br-erode'),
      notes: form.notes || undefined,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({
      user: activeUserName,
      role: activeRole,
      module: 'Customers',
      action: 'Customer Registered',
      entityCode: customerCode,
      description: `Registered fictional customer ${form.name.trim()}.`,
      relatedPath: `/customers/${id}`,
    });
    toast.success(`Customer ${customerCode} registered`);
    setCreateOpen(false);
    setForm({ ...form, name: '', contactPerson: '', notes: '' });
  };

  const columns: ColumnDef<Customer, any>[] = [
    {
      accessorKey: 'customerCode',
      header: 'Code',
      cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span>,
    },
    { accessorKey: 'name', header: 'Customer / Farm Name' },
    { accessorKey: 'contactPerson', header: 'Contact Person' },
    { accessorKey: 'village', header: 'Village' },
    { accessorKey: 'district', header: 'District' },
    { accessorKey: 'category', header: 'Category' },
    {
      id: 'farms',
      header: 'Farms',
      accessorFn: (r) => farmCounts.get(r.id) ?? 0,
      cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span>,
    },
    {
      id: 'equipment',
      header: 'Machines',
      accessorFn: (r) => assetCounts.get(r.id) ?? 0,
      cell: ({ getValue }) => <span className="tabular-nums font-semibold">{String(getValue())}</span>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => <StatusBadge status={String(getValue())} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Farmers & Customers"
        subtitle="Centralized directory of fictional farmers, contractors, FPOs, cooperatives, and commercial estates."
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Register Customer
          </button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search customer name, code, village…"
        exportFilename="poeage-agromach-customers"
        exportTitle="Farmers & Customers"
        onRowClick={(row) => navigate(`/customers/${row.id}`)}
        filterSlot={
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-[6px] border border-border bg-surface px-2.5 py-1.5 text-[12px]"
          >
            <option value="all">All Categories</option>
            {CUSTOMER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        }
      />

      <Modal open={createOpen} onOpenChange={setCreateOpen} title="Register Customer" size="md">
        <form onSubmit={handleCreate} className="space-y-3 text-[13px]">
          <div>
            <label className="block font-medium mb-1">Customer / Business Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Contact Person</label>
              <input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
            </div>
            <div>
              <label className="block font-medium mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
                {CUSTOMER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Masked Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
            </div>
            <div>
              <label className="block font-medium mb-1">Email (example.com)</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
            </div>
            <div>
              <label className="block font-medium mb-1">Village / City</label>
              <select value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
                {LOCATIONS_TN.map((l) => <option key={l.village} value={l.village}>{l.village} ({l.district})</option>)}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Payment Terms</label>
              <select value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
                <option>Net 15 Days</option>
                <option>Net 30 Days</option>
                <option>Due on Delivery</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-[6px] border border-border px-3.5 py-1.5">Cancel</button>
            <button type="submit" className="rounded-[6px] bg-primary px-4 py-1.5 font-semibold text-primary-foreground">Register</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
