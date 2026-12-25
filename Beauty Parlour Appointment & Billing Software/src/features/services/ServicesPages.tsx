import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Plus, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select } from '@/components/ui/primitives';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { formatDate, formatDuration, formatINR, generateId, rupeesToPaise } from '@/utils/format';
import { exportTablePDF } from '@/utils/pdfExport';
import type { ServiceItem } from '@/types/models';

export const ServiceCataloguePage: React.FC = () => {
  const { activeUserName } = useAppStore();
  const services = useLiveQuery(() => db.services.toArray(), []) ?? [];
  const categories = useLiveQuery(() => db.serviceCategories.toArray(), []) ?? [];
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('scat-1');
  const [durationMin, setDurationMin] = useState('45');
  const [priceRupees, setPriceRupees] = useState('999');

  const handleCreate = async () => {
    if (!name.trim()) return toast.error('Service name required.');
    const ref = await nextRef('SRV', false);
    const now = new Date().toISOString();
    await db.services.add({
      id: generateId(),
      ref,
      branchId: 'br-erode',
      name: name.trim(),
      categoryId,
      description: 'Demonstration service entry.',
      durationMin: Math.max(10, Number(durationMin || 30)),
      prepBufferMin: 5,
      cleanupBufferMin: 5,
      requiredSkill: 'Grooming',
      staffCount: 1,
      requiredStationType: 'Hair Styling Chair',
      basePricePaise: rupeesToPaise(Number(priceRupees || 0)),
      taxRatePct: 18,
      commissionEligible: true,
      commissionRatePct: 10,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    toast.success(`Service ${ref} added.`);
    setName('');
    setOpen(false);
  };

  const columns: ColumnDef<ServiceItem>[] = [
    { key: 'ref', header: 'Code', exportValue: (s) => s.ref, render: (s) => <span className="font-mono text-xs font-semibold text-primary">{s.ref}</span> },
    { key: 'name', header: 'Service Name', sortValue: (s) => s.name, exportValue: (s) => s.name, render: (s) => <div><p className="font-semibold text-text">{s.name}</p><p className="text-[11px] text-text-muted">{s.requiredStationType} • Skill: {s.requiredSkill}</p></div> },
    { key: 'cat', header: 'Category', exportValue: (s) => catMap.get(s.categoryId)?.name ?? '', render: (s) => <Badge tone="lavender">{catMap.get(s.categoryId)?.name ?? '—'}</Badge> },
    { key: 'dur', header: 'Duration', sortValue: (s) => s.durationMin, exportValue: (s) => s.durationMin, render: (s) => `${formatDuration(s.durationMin)} (+${s.prepBufferMin + s.cleanupBufferMin}m buf)` },
    { key: 'price', header: 'Base Rate (Demo)', sortValue: (s) => s.basePricePaise, exportValue: (s) => s.basePricePaise / 100, render: (s) => <span className="font-bold tabular-nums">{formatINR(s.basePricePaise)}</span> },
    { key: 'comm', header: 'Comm %', render: (s) => `${s.commissionRatePct}%` },
    { key: 'status', header: 'Status', exportValue: (s) => s.status, render: (s) => <Badge>{s.status}</Badge> },
  ];

  const handlePrintList = () => {
    exportTablePDF(
      'Poeage Beauty Studio — Service Price List (Demo)',
      ['Code', 'Service', 'Category', 'Duration', 'Rate (Rs.)'],
      services.filter((s) => s.status === 'Active').map((s) => [s.ref, s.name, catMap.get(s.categoryId)?.name ?? '', `${s.durationMin} min`, (s.basePricePaise / 100).toFixed(2)]),
      'poeage-service-price-list.pdf',
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Service Catalogue"
        description="Complete menu of hair, grooming, facial, nail, makeup, and bridal services (demonstration rates)."
        actions={
          <>
            <Button variant="outline" onClick={handlePrintList}><Download className="h-4 w-4" /> Price List PDF</Button>
            <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Service</Button>
          </>
        }
      />
      <DataTable
        data={services}
        columns={columns}
        searchPlaceholder="Search services..."
        statusOptions={['Active', 'Temporarily Unavailable', 'Seasonal', 'Inactive', 'Archived']}
        getStatus={(s) => s.status}
        exportFilename="poeage-services"
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Add Beauty Service">
        <div className="space-y-4">
          <div><Label>Service Name *</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label>Category</Label><Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
            <div><Label>Duration (min)</Label><Input type="number" value={durationMin} onChange={(e) => setDurationMin(e.target.value)} /></div>
            <div><Label>Rate (₹)</Label><Input type="number" value={priceRupees} onChange={(e) => setPriceRupees(e.target.value)} /></div>
          </div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Save Service</Button></div>
        </div>
      </Modal>
    </div>
  );
};

export const ServiceCategoriesPage: React.FC = () => {
  const categories = useLiveQuery(() => db.serviceCategories.toArray(), []) ?? [];
  const services = useLiveQuery(() => db.services.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Service Categories" description="Organize beauty, grooming, hair, nail, and bridal menus." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <Card key={c.id} className="p-4 flex flex-col justify-between gap-2">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-[11px] font-bold" style={{ color: c.color }}>{c.code}</p>
                <h3 className="text-base font-bold text-text">{c.name}</h3>
              </div>
              <Badge>{services.filter((s) => s.categoryId === c.id).length} services</Badge>
            </div>
            <p className="text-xs text-text-secondary">{c.description}</p>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const ServicePackagesPage: React.FC = () => {
  const packages = useLiveQuery(() => db.servicePackages.toArray(), []) ?? [];
  const custPkgs = useLiveQuery(() => db.customerPackages.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  return (
    <div className="space-y-6">
      <PageHeader title="Service Packages & Redemptions" description="Multi-session beauty bundles and active customer session balances." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {packages.map((p) => (
          <Card key={p.id} className="p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-primary font-semibold">{p.ref}</span>
                  <h3 className="text-base font-bold text-text">{p.name}</h3>
                </div>
                <span className="text-base font-bold text-primary tabular-nums">{formatINR(p.pricePaise)}</span>
              </div>
              <p className="text-xs text-text-secondary mt-1">{p.description}</p>
              <ul className="mt-3 space-y-1 text-xs text-text">
                {p.items.map((it) => (
                  <li key={it.serviceId}>• {it.quantity}× {it.serviceName}</li>
                ))}
              </ul>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-text-muted">
              <span>Valid {p.validityDays} days</span>
              <Badge>{p.status}</Badge>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <h2 className="text-base font-bold mb-3">Purchased Customer Packages ({custPkgs.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface/65 text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Package</th>
                <th className="px-4 py-2.5">Remaining / Total</th>
                <th className="px-4 py-2.5">Expiry</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {custPkgs.slice(0, 15).map((cp) => {
                const total = cp.sessions.reduce((s, x) => s + x.total, 0);
                const used = cp.sessions.reduce((s, x) => s + x.redeemed, 0);
                return (
                  <tr key={cp.id} className="h-12">
                    <td className="px-4 font-semibold">{custMap.get(cp.customerId)?.name ?? 'Customer'}</td>
                    <td className="px-4">{cp.packageName}</td>
                    <td className="px-4 tabular-nums font-semibold text-primary">{total - used} / {total} sessions</td>
                    <td className="px-4 tabular-nums">{formatDate(cp.expiryDate)}</td>
                    <td className="px-4"><Badge>{cp.status}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export const MembershipsPage: React.FC = () => {
  const plans = useLiveQuery(() => db.membershipPlans.toArray(), []) ?? [];
  const members = useLiveQuery(() => db.customerMemberships.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  return (
    <div className="space-y-6">
      <PageHeader title="Memberships" description="Prepaid loyalty tiers with service discounts, priority booking, and renewal alerts." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((pl) => (
          <Card key={pl.id} className="p-4 border-t-4" style={{ borderTopColor: pl.color }}>
            <h3 className="text-base font-bold text-text">{pl.name}</h3>
            <p className="text-2xl font-bold text-primary mt-1 tabular-nums">{formatINR(pl.feePaise)}</p>
            <p className="text-xs text-text-muted">{pl.durationDays} days • {pl.discountPct}% off • {pl.loyaltyMultiplier}x pts</p>
            <ul className="mt-3 space-y-1 text-xs text-text-secondary">
              {pl.benefits.map((b) => <li key={b}>• {b}</li>)}
            </ul>
          </Card>
        ))}
      </div>
      <Card className="p-5">
        <h2 className="text-base font-bold mb-3">Active Customer Memberships ({members.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface/65 text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-2.5">Membership #</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Plan</th>
                <th className="px-4 py-2.5">Discount</th>
                <th className="px-4 py-2.5">Expiry</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {members.map((m) => (
                <tr key={m.id} className="h-12">
                  <td className="px-4 font-mono text-xs font-semibold text-primary">{m.ref}</td>
                  <td className="px-4 font-semibold">{custMap.get(m.customerId)?.name ?? 'Customer'}</td>
                  <td className="px-4">{m.planName}</td>
                  <td className="px-4 tabular-nums">{m.discountPctSnapshot}%</td>
                  <td className="px-4 tabular-nums">{formatDate(m.expiryDate)}</td>
                  <td className="px-4"><Badge>{m.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
