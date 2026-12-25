import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Copy, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { TRAVEL_CATEGORIES, type TravelCategory } from '@/config/constants';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Tabs } from '@/components/ui/primitives';
import { formatINR, formatPercent } from '@/utils/format';
import { uid } from '@/utils/cn';
import type { TourPackage } from '@/types/models';
import { toast } from 'sonner';

export const PackagesPage: React.FC = () => {
  const [scope, setScope] = useState<'all' | 'Domestic' | 'International'>('all');
  const [open, setOpen] = useState(false);

  const packages = useLiveQuery(() => db.packages.toArray(), []) || [];
  const destinations = useLiveQuery(() => db.destinations.toArray(), []) || [];
  const departures = useLiveQuery(() => db.departures.toArray(), []) || [];

  const [form, setForm] = useState({
    name: '',
    destinationId: 'dest-1',
    category: 'Family Holiday' as TravelCategory,
    days: 4,
    nights: 3,
    adultPrice: 14999,
    baseEstimatedCost: 11200,
    mealPlan: 'MAP (Breakfast & Dinner)',
  });

  const filtered = useMemo(
    () => (scope === 'all' ? packages : packages.filter((p) => p.scope === scope)),
    [packages, scope],
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const dest = destinations.find((d) => d.id === form.destinationId) || destinations[0];
    const ref = await nextReference('package');
    const now = new Date().toISOString();
    await db.packages.add({
      id: uid('pkg'),
      referenceNumber: ref,
      branchId: 'br-erode',
      name: form.name,
      destinationId: dest.id,
      destinationName: dest.name,
      scope: dest.scope,
      category: form.category,
      days: form.days,
      nights: form.nights,
      minTravelers: 2,
      maxTravelers: 28,
      accommodationCategory: '3-Star Demo Hotel',
      mealPlan: form.mealPlan,
      transportArrangement: 'AC Vehicle — Demo',
      baseEstimatedCost: form.baseEstimatedCost,
      adultPrice: form.adultPrice,
      childPrice: Math.round(form.adultPrice * 0.7),
      infantPrice: Math.round(form.adultPrice * 0.15),
      singleSupplement: Math.round(form.adultPrice * 0.35),
      inclusions: ['Demo hotel stay', 'Daily breakfast', 'Local sightseeing'],
      exclusions: ['Personal expenses', 'Optional activities'],
      cancellationPolicy: 'Standard demo cancellation policy.',
      imageUrl: dest.imageUrl,
      itineraryHighlights: [`Highlights of ${dest.name}`],
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Package ${ref} created.`);
    setOpen(false);
    setForm({ ...form, name: '' });
  };

  const handleDuplicate = async (pkg: TourPackage) => {
    const ref = await nextReference('package');
    const now = new Date().toISOString();
    await db.packages.add({
      ...pkg,
      id: uid('pkg'),
      referenceNumber: ref,
      name: `${pkg.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Duplicated as ${ref}`);
  };

  const columns: ColumnDef<TourPackage>[] = [
    { accessorKey: 'referenceNumber', header: 'Code', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    {
      accessorKey: 'name',
      header: 'Tour Package',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">{row.original.name}</div>
          <div className="text-[11px] text-muted-foreground">{row.original.scope} · {row.original.category}</div>
        </div>
      ),
    },
    { accessorKey: 'destinationName', header: 'Destination' },
    { id: 'duration', header: 'Duration', cell: ({ row }) => `${row.original.days}D / ${row.original.nights}N` },
    { accessorKey: 'baseEstimatedCost', header: 'Est. Cost', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'adultPrice', header: 'Demo Price (Adult)', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    {
      id: 'margin',
      header: 'Est. Margin',
      cell: ({ row }) => {
        const gp = row.original.adultPrice - row.original.baseEstimatedCost;
        const pct = row.original.adultPrice > 0 ? (gp / row.original.adultPrice) * 100 : 0;
        return <span className="tabular-nums font-medium text-success">{formatPercent(pct)}</span>;
      },
    },
    {
      id: 'deps',
      header: 'Departures',
      cell: ({ row }) => <span className="tabular-nums">{departures.filter((d) => d.packageId === row.original.id).length}</span>,
    },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); void handleDuplicate(row.original); }} title="Duplicate package">
          <Copy className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tour Package Catalogue"
        subtitle="Fictional reusable tour packages with illustrative pricing and estimated margins. Historical booking snapshots are preserved on edits."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Create Package</Button>}
      />

      <Tabs
        activeTab={scope}
        onChange={(t) => setScope(t as typeof scope)}
        tabs={[
          { id: 'all', label: 'All Packages', count: packages.length },
          { id: 'Domestic', label: 'Domestic', count: packages.filter((p) => p.scope === 'Domestic').length },
          { id: 'International', label: 'International', count: packages.filter((p) => p.scope === 'International').length },
        ]}
      />

      <DataTable data={filtered} columns={columns} searchPlaceholder="Search packages..." />

      <Modal open={open} onClose={() => setOpen(false)} title="Create Tour Package">
        <form onSubmit={handleSave} className="space-y-3">
          <div><Label>Package Name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Destination</Label>
              <Select value={form.destinationId} onChange={(e) => setForm({ ...form, destinationId: e.target.value })}>
                {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Category</Label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as TravelCategory })}>
                {TRAVEL_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div><Label>Days</Label><Input type="number" min={1} value={form.days} onChange={(e) => setForm({ ...form, days: Number(e.target.value), nights: Math.max(0, Number(e.target.value) - 1) })} /></div>
            <div><Label>Nights</Label><Input type="number" min={0} value={form.nights} onChange={(e) => setForm({ ...form, nights: Number(e.target.value) })} /></div>
            <div><Label>Est. Supplier Cost (INR)</Label><Input type="number" min={0} value={form.baseEstimatedCost} onChange={(e) => setForm({ ...form, baseEstimatedCost: Number(e.target.value) })} /></div>
            <div><Label>Demo Adult Selling Price</Label><Input type="number" min={0} value={form.adultPrice} onChange={(e) => setForm({ ...form, adultPrice: Number(e.target.value) })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Package</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
