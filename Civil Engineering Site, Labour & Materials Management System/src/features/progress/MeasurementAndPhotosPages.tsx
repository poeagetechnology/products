import { type ColumnDef } from '@tanstack/react-table';
import { useLiveQuery } from 'dexie-react-hooks';
import { Camera, Plus, Upload } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { DataTable } from '../../components/tables/DataTable';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getRole } from '../../config/permissions';
import { db, nextRefNumber } from '../../database/db';
import { calcMeasurementQuantities } from '../../services/business/calculations';
import { useAppStore } from '../../stores/appStore';
import type { MeasurementRecord, SitePhoto } from '../../types/models';
import { formatDate, generateId, todayISO } from '../../utils/format';

export function MeasurementBookPage() {
  const activeSiteId = useAppStore((s) => s.activeSiteId);
  const activeRole = useAppStore((s) => s.activeRole);
  const role = getRole(activeRole);

  const measurements = useLiveQuery(() => db.measurements.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const activities = useLiveQuery(() => db.workActivities.toArray(), []) ?? [];

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    siteId: activeSiteId !== 'all' ? activeSiteId : 'site-1',
    activityId: activities[0]?.id ?? 'act-1-1',
    description: '',
    method: 'volume' as MeasurementRecord['method'],
    count: 1,
    length: 5,
    breadth: 3,
    height: 0.45,
    deductions: 0,
    unit: 'm³',
    drawingRef: '',
  });

  const liveCalc = calcMeasurementQuantities(
    form.method,
    form.count,
    form.length,
    form.breadth,
    form.height,
    form.deductions,
  );

  const filtered = measurements.filter((m) => activeSiteId === 'all' || m.siteId === activeSiteId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.description.trim()) {
      toast.error('Description is required');
      return;
    }
    const code = await nextRefNumber('MB');
    const now = new Date().toISOString();
    await db.measurements.add({
      id: generateId(),
      code,
      measurementDate: todayISO(),
      ...form,
      grossQty: liveCalc.grossQty,
      netQty: liveCalc.netQty,
      recordedBy: role.userName,
      status: 'submitted',
      createdAt: now,
      updatedAt: now,
      createdBy: role.userName,
      updatedBy: role.userName,
    });
    toast.success(`Measurement ${code} saved (${liveCalc.netQty} ${form.unit})`);
    setOpen(false);
  };

  const columns: ColumnDef<MeasurementRecord, unknown>[] = [
    { accessorKey: 'code', header: 'MB No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'measurementDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'method', header: 'Method', cell: ({ getValue }) => <span className="capitalize">{String(getValue())}</span> },
    {
      id: 'dims',
      header: 'N × L × B × H',
      cell: ({ row }) => (
        <span className="font-mono-tech text-[11px] text-text-secondary">
          {row.original.count} × {row.original.length} × {row.original.breadth} × {row.original.height}
        </span>
      ),
    },
    { accessorKey: 'deductions', header: 'Ded.', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}</span> },
    { accessorKey: 'netQty', header: 'Net Qty', cell: ({ row }) => <span className="font-mono-tech font-bold text-text">{row.original.netQty} {row.original.unit}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Civil Measurement Book (MB)"
        description="Structured civil engineering measurements with live Count × Length × Breadth × Height − Deductions calculations."
        badge={`${filtered.length} entries`}
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark dark:text-slate-950"
          >
            <Plus className="h-3.5 w-3.5" /> Add Measurement
          </button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        title="Measurement Book"
        exportColumns={[
          { header: 'MB No', key: 'code' },
          { header: 'Date', key: 'date' },
          { header: 'Description', key: 'desc' },
          { header: 'Method', key: 'method' },
          { header: 'Gross', key: 'gross' },
          { header: 'Deductions', key: 'ded' },
          { header: 'Net Qty', key: 'net' },
          { header: 'Unit', key: 'unit' },
          { header: 'Status', key: 'status' },
        ]}
        getExportRow={(r) => ({
          code: r.code,
          date: r.measurementDate,
          desc: r.description,
          method: r.method,
          gross: r.grossQty,
          ded: r.deductions,
          net: r.netQty,
          unit: r.unit,
          status: r.status,
        })}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New Measurement Book Entry"
        subtitle="Net Quantity computes live from your selected civil measurement method."
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-border px-3 py-1.5 text-xs">Cancel</button>
            <button type="submit" form="mb-form" className="rounded-md bg-primary px-4 py-1.5 text-xs font-semibold text-white dark:text-slate-950">Save MB Entry</button>
          </>
        }
      >
        <form id="mb-form" onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Site</label>
            <select value={form.siteId} onChange={(e) => setForm((s) => ({ ...s, siteId: e.target.value }))} className="w-full rounded border border-border bg-surface px-2.5 py-2">
              {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Method</label>
            <select value={form.method} onChange={(e) => setForm((s) => ({ ...s, method: e.target.value as MeasurementRecord['method'] }))} className="w-full rounded border border-border bg-surface px-2.5 py-2">
              <option value="volume">Volume (N × L × B × H)</option>
              <option value="area">Area (N × L × B)</option>
              <option value="linear">Linear (N × L)</option>
              <option value="count">Count (N)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Work Description *</label>
            <input value={form.description} onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))} placeholder="e.g., Block A Ground Floor Beam B4 Concreting" className="w-full rounded border border-border bg-surface px-2.5 py-2" />
          </div>
          <div>
            <label className="block font-medium mb-1">Count (N)</label>
            <input type="number" step="1" min={0} value={form.count} onChange={(e) => setForm((s) => ({ ...s, count: Number(e.target.value) }))} className="w-full rounded border border-border bg-surface px-2.5 py-2" />
          </div>
          <div>
            <label className="block font-medium mb-1">Length (m)</label>
            <input type="number" step="0.01" min={0} value={form.length} onChange={(e) => setForm((s) => ({ ...s, length: Number(e.target.value) }))} className="w-full rounded border border-border bg-surface px-2.5 py-2" />
          </div>
          <div>
            <label className="block font-medium mb-1">Breadth (m)</label>
            <input type="number" step="0.01" min={0} value={form.breadth} onChange={(e) => setForm((s) => ({ ...s, breadth: Number(e.target.value) }))} className="w-full rounded border border-border bg-surface px-2.5 py-2" />
          </div>
          <div>
            <label className="block font-medium mb-1">Height / Depth (m)</label>
            <input type="number" step="0.01" min={0} value={form.height} onChange={(e) => setForm((s) => ({ ...s, height: Number(e.target.value) }))} className="w-full rounded border border-border bg-surface px-2.5 py-2" />
          </div>
          <div>
            <label className="block font-medium mb-1">Deductions</label>
            <input type="number" step="0.01" min={0} value={form.deductions} onChange={(e) => setForm((s) => ({ ...s, deductions: Number(e.target.value) }))} className="w-full rounded border border-border bg-surface px-2.5 py-2" />
          </div>
          <div>
            <label className="block font-medium mb-1">Unit</label>
            <select value={form.unit} onChange={(e) => setForm((s) => ({ ...s, unit: e.target.value }))} className="w-full rounded border border-border bg-surface px-2.5 py-2">
              {['m³', 'm²', 'm', 'Nos', 'MT', 'Cu.ft', 'Sq.ft'].map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2 rounded-lg border border-primary/25 bg-primary/5 p-3 flex items-center justify-between">
            <span className="text-xs text-text-secondary">Gross Qty: <strong className="font-mono-tech text-text">{liveCalc.grossQty}</strong></span>
            <span className="text-sm font-bold text-primary font-mono-tech">Net Qty: {liveCalc.netQty} {form.unit}</span>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function SitePhotosPage() {
  const activeSiteId = useAppStore((s) => s.activeSiteId);
  const activeRole = useAppStore((s) => s.activeRole);
  const role = getRole(activeRole);
  const photos = useLiveQuery(() => db.sitePhotos.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const [preview, setPreview] = useState<SitePhoto | null>(null);

  const filtered = photos.filter((p) => activeSiteId === 'all' || p.siteId === activeSiteId);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const code = await nextRefNumber('PHO', false);
      const now = new Date().toISOString();
      await db.sitePhotos.add({
        id: generateId(),
        code,
        photoDate: todayISO(),
        siteId: activeSiteId !== 'all' ? activeSiteId : 'site-1',
        zoneLabel: 'Site Field Upload',
        category: 'Progress',
        caption: file.name.replace(/\.[^.]+$/, ''),
        uploadedBy: role.userName,
        imageUrl: String(reader.result),
        approvedForClient: false,
        createdAt: now,
        updatedAt: now,
        createdBy: role.userName,
        updatedBy: role.userName,
      });
      toast.success('Photograph saved locally to IndexedDB');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Site Progress Photographs"
        description="Visual site documentation gallery stored locally with client-approval tagging."
        badge={`${filtered.length} photos`}
        actions={
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark dark:text-slate-950">
            <Upload className="h-3.5 w-3.5" /> Upload Photo
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((p) => {
          const site = sites.find((s) => s.id === p.siteId);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreview(p)}
              className="group overflow-hidden rounded-lg border border-border bg-surface text-left hover:border-primary/50 hover:shadow-md transition-all"
            >
              <div className="aspect-[16/10] overflow-hidden bg-surface-muted relative">
                <img src={p.imageUrl} alt={p.caption} className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform" loading="lazy" />
                <span className="absolute right-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">{p.category}</span>
              </div>
              <div className="p-3">
                <p className="text-xs font-semibold text-text truncate">{p.caption}</p>
                <p className="text-[11px] text-text-secondary truncate mt-0.5">{site?.name ?? 'Site'} · {formatDate(p.photoDate)}</p>
                <div className="mt-2 flex items-center justify-between text-[10px]">
                  <span className="font-mono-tech text-primary">{p.code}</span>
                  <span className={p.approvedForClient ? 'text-emerald-600 font-medium' : 'text-text-secondary'}>
                    {p.approvedForClient ? 'Client Approved' : 'Internal'}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview?.caption ?? 'Site Photo'} subtitle={preview ? `${preview.code} · ${preview.zoneLabel} · ${formatDate(preview.photoDate)}` : ''} size="xl">
        {preview && (
          <div className="space-y-3">
            <img src={preview.imageUrl} alt={preview.caption} className="w-full rounded-lg border border-border" />
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span className="flex items-center gap-1"><Camera className="h-3.5 w-3.5" /> Uploaded by {preview.uploadedBy}</span>
              <span>Category: <strong className="text-text">{preview.category}</strong></span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
