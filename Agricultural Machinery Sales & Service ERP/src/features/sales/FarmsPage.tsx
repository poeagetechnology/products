import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { createId, nextReferenceCode } from '@/database/numbering';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { CROP_TAGS, LOCATIONS_TN } from '@/config/defaults';
import type { FarmProfile } from '@/types/erp';

export function FarmsPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    customerId: '',
    farmName: '',
    village: 'Gobichettipalayam',
    landArea: 5,
    areaUnit: 'Acres' as 'Acres' | 'Hectares',
    crop: 'Paddy',
    irrigationType: 'Canal' as FarmProfile['irrigationType'],
    seasonalPeriods: 'June–Sept (Kharif)',
  });

  const data = useLiveQuery(async () => {
    const [farms, customers] = await Promise.all([db.farmProfiles.toArray(), db.customers.toArray()]);
    return { farms, customers };
  }, [], { farms: [], customers: [] });

  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cid = form.customerId || data.customers[0]?.id;
    if (!cid || !form.farmName.trim()) {
      toast.error('Customer and farm name are required');
      return;
    }
    const loc = LOCATIONS_TN.find((l) => l.village === form.village) ?? LOCATIONS_TN[0];
    const farmRef = await nextReferenceCode('POEAGE-FARM');
    const now = new Date().toISOString();
    await db.farmProfiles.add({
      id: createId(),
      farmRef,
      customerId: cid,
      farmName: form.farmName.trim(),
      village: loc.village,
      district: loc.district,
      landArea: Number(form.landArea) || 1,
      areaUnit: form.areaUnit,
      crops: [form.crop],
      irrigationType: form.irrigationType,
      seasonalPeriods: form.seasonalPeriods,
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Farm profile ${farmRef} saved`);
    setOpen(false);
    setForm({ ...form, farmName: '' });
  };

  const columns: ColumnDef<FarmProfile, any>[] = [
    { accessorKey: 'farmRef', header: 'Farm Ref', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'farmName', header: 'Farm Name' },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'village', header: 'Village' },
    { accessorKey: 'district', header: 'District' },
    { id: 'area', header: 'Reported Area', accessorFn: (r) => `${r.landArea} ${r.areaUnit}`, cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { id: 'crops', header: 'Crops', accessorFn: (r) => r.crops.join(', ') },
    { accessorKey: 'irrigationType', header: 'Irrigation' },
    { accessorKey: 'seasonalPeriods', header: 'Seasonal Window' },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Farm Profiles"
        subtitle="Customer-reported land area, crop tags, and seasonal windows for relationship management only."
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-[6px] bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground hover:opacity-90">
            <Plus className="h-4 w-4" /> Add Farm Profile
          </button>
        }
      />
      <DataTable data={data.farms} columns={columns} searchPlaceholder="Search farm, village, crop…" exportFilename="poeage-agromach-farms" exportTitle="Farm Profiles" />
      <Modal open={open} onOpenChange={setOpen} title="Add Farm Profile" size="md">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Customer</label>
            <select value={form.customerId || data.customers[0]?.id || ''} onChange={(e) => setForm({ ...form, customerId: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {data.customers.map((c) => <option key={c.id} value={c.id}>{c.customerCode} — {c.name}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Farm Name *</label>
            <input required value={form.farmName} onChange={(e) => setForm({ ...form, farmName: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" placeholder="e.g., West Canal Plot" />
          </div>
          <div>
            <label className="block font-medium mb-1">Land Area</label>
            <input type="number" step="0.1" min="0.1" value={form.landArea} onChange={(e) => setForm({ ...form, landArea: Number(e.target.value) })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Unit</label>
            <select value={form.areaUnit} onChange={(e) => setForm({ ...form, areaUnit: e.target.value as 'Acres' | 'Hectares' })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              <option value="Acres">Acres</option>
              <option value="Hectares">Hectares</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Village</label>
            <select value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {LOCATIONS_TN.map((l) => <option key={l.village} value={l.village}>{l.village}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Primary Crop Tag</label>
            <select value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {CROP_TAGS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-[6px] border border-border px-3.5 py-1.5">Cancel</button>
            <button type="submit" className="rounded-[6px] bg-primary px-4 py-1.5 font-semibold text-primary-foreground">Save Farm</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
