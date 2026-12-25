import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Download, GitBranch, Plus, Scale } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextDocNumber } from '@/database/db';
import { allocateVehicleToBooking } from '@/database/transactions';
import { useAppStore } from '@/stores/appStore';
import { getStockAgeBucket } from '@/domain/calculations';
import { daysSince, formatDate, formatINR, nowISO, todayISO, uid } from '@/lib/utils';
import { exportReportPdf } from '@/lib/exporters';
import { PageHeader, KpiCard } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { VehicleImage } from '@/components/ui/VehicleImage';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/dialogs/Modal';
import type { VehicleStock, VehicleTransfer } from '@/types/models';

export function VehicleCataloguePage() {
  const navigate = useNavigate();
  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const brands = useLiveQuery(() => db.brands.toArray(), []) ?? [];
  const variants = useLiveQuery(() => db.variants.toArray(), []) ?? [];
  const stock = useLiveQuery(() => db.vehicleStock.toArray(), []) ?? [];

  const categories = Array.from(new Set(models.map((m) => m.category)));
  const filtered = models.filter(
    (m) =>
      (catFilter === 'all' || m.category === catFilter) &&
      (!search.trim() || m.name.toLowerCase().includes(search.toLowerCase()) || m.category.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vehicle Catalogue"
        subtitle="Internal showroom reference catalogue • Fictional demonstration models & indicative pricing"
        actions={
          <button
            type="button"
            onClick={() => navigate('/compare')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-border bg-card hover:bg-surface text-[12.5px] font-medium"
          >
            <Scale className="h-4 w-4" />
            Compare Vehicles
          </button>
        }
      />

      <div className="panel-card p-3 flex flex-wrap items-center gap-2.5">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search model or category…"
          className="h-9 px-3 rounded-md border border-input bg-background text-[13px] w-64"
        />
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="h-9 px-2.5 rounded-md border border-border bg-background text-[12.5px]">
          <option value="all">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((m) => {
          const brand = brands.find((b) => b.id === m.brandId);
          const mVariants = variants.filter((v) => v.modelId === m.id);
          const minPrice = mVariants.length ? Math.min(...mVariants.map((v) => v.exShowroomPricePaise)) : 0;
          const avail = stock.filter((s) => s.modelId === m.id && s.status === 'Available').length;
          return (
            <div key={m.id} className="panel-card overflow-hidden flex flex-col">
              <div className="relative h-44 bg-surface">
                <VehicleImage src={m.imageUrl} alt={m.name} className="w-full h-full" />
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-black/65 text-white">
                  {m.category}
                </span>
                <span className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${avail > 0 ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'}`}>
                  {avail} In Stock
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{brand?.name}</div>
                <h3 className="font-display font-semibold text-[15.5px] leading-snug mt-0.5">{m.name}</h3>
                <div className="text-[12px] text-muted-foreground mt-1">
                  {m.fuelTypes.join(', ')} • {m.seatingCapacity} Seater • {mVariants.length} variants
                </div>
                <div className="mt-3 pt-3 border-t border-border flex items-end justify-between">
                  <div>
                    <div className="text-[10.5px] text-muted-foreground">Ex-Showroom (Demo)</div>
                    <div className="font-display font-semibold text-[16px] tabular-nums">{formatINR(minPrice)}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate('/quotations')}
                      className="h-8 px-2.5 rounded-md bg-primary text-primary-foreground text-[11.5px] font-medium hover:bg-primary-hover"
                    >
                      Quote
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function VehicleBrandsPage() {
  const brands = useLiveQuery(() => db.brands.toArray(), []) ?? [];
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Brands" subtitle="Manufacturer reference master • Poeage is a fictional demonstration dealership" />
      <DataTable
        data={brands}
        exportFilename="vehicle-brands"
        columns={[
          { key: 'code', header: 'Code', render: (r) => <span className="font-code text-[12px] font-semibold">{r.code}</span> },
          { key: 'name', header: 'Brand Name' },
          { key: 'categories', header: 'Categories', accessor: (r) => r.categories.join(', ') },
          { key: 'modelsCount', header: 'Models', align: 'center', accessor: (r) => models.filter((m) => m.brandId === r.id).length },
          { key: 'defaultWarrantyMonths', header: 'Warranty (Mo)', align: 'center' },
          { key: 'manufacturerRef', header: 'Ref', render: (r) => <span className="font-code text-[11.5px] text-muted-foreground">{r.manufacturerRef}</span> },
        ]}
      />
    </div>
  );
}

export function ModelsVariantsPage() {
  const variants = useLiveQuery(() => db.variants.toArray(), []) ?? [];
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const brands = useLiveQuery(() => db.brands.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Models & Variants" subtitle="Technical specifications and illustrative ex-showroom pricing matrix" />
      <DataTable
        data={variants}
        exportFilename="models-variants"
        columns={[
          { key: 'code', header: 'Variant Code', render: (r) => <span className="font-code text-[12px] font-medium">{r.code}</span> },
          { key: 'brand', header: 'Brand', accessor: (r) => brands.find((b) => b.id === r.brandId)?.name ?? '—' },
          { key: 'model', header: 'Model', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'name', header: 'Variant' },
          { key: 'fuelType', header: 'Fuel' },
          { key: 'transmission', header: 'Transmission' },
          { key: 'exShowroomPricePaise', header: 'Ex-Showroom', align: 'right', render: (r) => formatINR(r.exShowroomPricePaise) },
          { key: 'acquisitionCostPaise', header: 'Acq. Cost', align: 'right', render: (r) => formatINR(r.acquisitionCostPaise) },
        ]}
      />
    </div>
  );
}

export function VehicleComparisonPage() {
  const variants = useLiveQuery(() => db.variants.toArray(), []) ?? [];
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const brands = useLiveQuery(() => db.brands.toArray(), []) ?? [];
  const stock = useLiveQuery(() => db.vehicleStock.toArray(), []) ?? [];
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const activeIds = selectedIds.length ? selectedIds : variants.slice(0, 3).map((v) => v.id);
  const chosen = activeIds.map((id) => variants.find((v) => v.id === id)).filter(Boolean);

  const exportPdf = async () => {
    await exportReportPdf({
      title: 'Vehicle Comparison Sheet',
      headers: ['Specification', ...chosen.map((v) => `${models.find((m) => m.id === v!.modelId)?.name} ${v!.name}`)],
      rows: [
        ['Ex-Showroom (Demo)', ...chosen.map((v) => formatINR(v!.exShowroomPricePaise))],
        ['Fuel Type', ...chosen.map((v) => v!.fuelType)],
        ['Transmission', ...chosen.map((v) => v!.transmission)],
        ['Engine / Motor', ...chosen.map((v) => v!.engineSpec)],
        ['Seating Capacity', ...chosen.map((v) => v!.seatingCapacity)],
        ['Warranty', ...chosen.map((v) => `${v!.warrantyMonths} months`)],
      ],
      filename: 'poeage-vehicle-comparison.pdf',
      disclaimer: 'DEMONSTRATION SPECIFICATIONS — NOT OFFICIAL RATINGS',
    });
    toast.success('Comparison PDF downloaded.');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vehicle Comparison"
        subtitle="Compare up to 4 vehicle variants side-by-side"
        actions={
          <button type="button" onClick={exportPdf} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-[12.5px] font-medium">
            <Download className="h-4 w-4" /> Export PDF
          </button>
        }
      />

      <div className="panel-card p-3 flex flex-wrap gap-2">
        {[0, 1, 2, 3].map((slot) => (
          <select
            key={slot}
            value={activeIds[slot] ?? ''}
            onChange={(e) => {
              const next = [...activeIds];
              next[slot] = e.target.value;
              setSelectedIds(next.filter(Boolean));
            }}
            className="h-9 px-2.5 rounded-md border border-border bg-background text-[12.5px] max-w-[230px]"
          >
            <option value="">Select Slot {slot + 1}…</option>
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {models.find((m) => m.id === v.modelId)?.name} — {v.name}
              </option>
            ))}
          </select>
        ))}
      </div>

      <div className="panel-card overflow-x-auto">
        <table className="w-full text-[13px] border-collapse">
          <thead className="bg-surface/70 border-b border-border">
            <tr>
              <th className="p-3.5 text-left font-semibold text-muted-foreground w-44">Specification</th>
              {chosen.map((v) => {
                const m = models.find((md) => md.id === v!.modelId);
                return (
                  <th key={v!.id} className="p-3.5 text-left min-w-[200px]">
                    <div className="text-[11px] font-medium text-muted-foreground">{brands.find((b) => b.id === v!.brandId)?.name}</div>
                    <div className="font-display font-semibold text-[14px]">{m?.name}</div>
                    <div className="text-[12px] text-primary font-medium">{v!.name}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {[
              { label: 'Ex-Showroom (Demo)', fn: (v: typeof variants[0]) => <strong className="tabular-nums">{formatINR(v.exShowroomPricePaise)}</strong> },
              { label: 'Fuel Type', fn: (v: typeof variants[0]) => v.fuelType },
              { label: 'Transmission', fn: (v: typeof variants[0]) => v.transmission },
              { label: 'Engine / Motor', fn: (v: typeof variants[0]) => v.engineSpec },
              { label: 'Battery (EV)', fn: (v: typeof variants[0]) => v.batteryCapacity ?? 'N/A' },
              { label: 'Seating Capacity', fn: (v: typeof variants[0]) => `${v.seatingCapacity} Seater` },
              { label: 'Dimensions', fn: (v: typeof variants[0]) => v.dimensions },
              { label: 'Boot Space', fn: (v: typeof variants[0]) => v.bootSpace },
              { label: 'Warranty (Demo)', fn: (v: typeof variants[0]) => `${v.warrantyMonths} Months` },
              { label: 'Available Stock', fn: (v: typeof variants[0]) => stock.filter((s) => s.variantId === v.id && s.status === 'Available').length },
            ].map((row) => (
              <tr key={row.label} className="hover:bg-surface/40">
                <td className="p-3.5 font-medium text-muted-foreground">{row.label}</td>
                {chosen.map((v) => <td key={v!.id} className="p-3.5">{row.fn(v!)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function VehicleStockPage({ title = 'Vehicle Stock Register' }: { title?: string }) {
  const { selectedBranchId } = useAppStore();
  const [statusFilter, setStatusFilter] = useState('all');
  const stock = (useLiveQuery(() => db.vehicleStock.toArray(), []) ?? []).filter(
    (s) => (selectedBranchId === 'all' || s.branchId === selectedBranchId) && (statusFilter === 'all' || s.status === statusFilter)
  );
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const variants = useLiveQuery(() => db.variants.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title={title} subtitle="Individually tracked physical vehicles with unique demonstration VIN/chassis identifiers" />
      <DataTable<VehicleStock>
        data={stock}
        exportFilename="vehicle-stock"
        toolbar={
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 px-2.5 rounded-md border border-border bg-background text-[12.5px]">
            <option value="all">All Statuses</option>
            {['Available', 'Reserved', 'Allocated', 'Ready for Delivery', 'Delivered', 'Awaiting Inspection', 'In Transit', 'Quarantined'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        }
        columns={[
          { key: 'stockNumber', header: 'Stock #', render: (r) => <span className="font-code text-[12px] font-semibold">{r.stockNumber}</span> },
          { key: 'demoVin', header: 'Demo VIN', render: (r) => <span className="font-code text-[11.5px]">{r.demoVin}</span> },
          { key: 'model', header: 'Model', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'variant', header: 'Variant', accessor: (r) => variants.find((v) => v.id === r.variantId)?.name ?? '—' },
          { key: 'colour', header: 'Colour' },
          { key: 'branch', header: 'Branch', accessor: (r) => branches.find((b) => b.id === r.branchId)?.shortName ?? '—' },
          { key: 'acquisitionCostPaise', header: 'Acq. Cost', align: 'right', render: (r) => formatINR(r.acquisitionCostPaise) },
          { key: 'age', header: 'Age', align: 'center', accessor: (r) => `${daysSince(r.receivingDate)}d` },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
}

export function DemoVehiclesPage() {
  const { selectedBranchId } = useAppStore();
  const demos = (useLiveQuery(() => db.demoVehicles.toArray(), []) ?? []).filter(
    (d) => selectedBranchId === 'all' || d.branchId === selectedBranchId
  );
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Demo Vehicles Fleet" subtitle="Dedicated test-drive vehicles excluded from normal sellable inventory" />
      <DataTable
        data={demos}
        exportFilename="demo-vehicles"
        columns={[
          { key: 'demoRegRef', header: 'Demo Reg #', render: (r) => <span className="font-code text-[12px] font-semibold">{r.demoRegRef}</span> },
          { key: 'model', header: 'Model', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'colour', header: 'Colour' },
          { key: 'branch', header: 'Branch', accessor: (r) => branches.find((b) => b.id === r.branchId)?.shortName ?? '—' },
          { key: 'odometerKm', header: 'Odometer', align: 'right', render: (r) => `${r.odometerKm.toLocaleString('en-IN')} km` },
          { key: 'serviceStatus', header: 'Service', render: (r) => <StatusBadge status={r.serviceStatus} /> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
}

export function IncomingVehiclesPage() {
  const { selectedBranchId } = useAppStore();
  const incoming = (useLiveQuery(() => db.incomingVehicles.toArray(), []) ?? []).filter(
    (i) => selectedBranchId === 'all' || i.branchId === selectedBranchId
  );
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Incoming Vehicles" subtitle="Ordered & in-transit vehicles tracked separately until physically received" />
      <DataTable
        data={incoming}
        exportFilename="incoming-vehicles"
        columns={[
          { key: 'poNumber', header: 'PO #', render: (r) => <span className="font-code text-[12px] font-medium">{r.poNumber}</span> },
          { key: 'allocationRef', header: 'Alloc. Ref', render: (r) => <span className="font-code text-[11.5px]">{r.allocationRef}</span> },
          { key: 'model', header: 'Model', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'colour', header: 'Colour' },
          { key: 'orderedQty', header: 'Ordered', align: 'center' },
          { key: 'receivedQty', header: 'Received', align: 'center' },
          { key: 'branch', header: 'Branch', accessor: (r) => branches.find((b) => b.id === r.branchId)?.shortName ?? '—' },
          { key: 'expectedArrivalDate', header: 'ETA', render: (r) => formatDate(r.expectedArrivalDate) },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
}

export function VehicleAllocationsPage() {
  const { selectedBranchId, simulatedStaffName, simulatedRole } = useAppStore();
  const bookings = (useLiveQuery(() => db.bookings.toArray(), []) ?? []).filter(
    (b) => (selectedBranchId === 'all' || b.branchId === selectedBranchId) && !['Cancelled', 'Delivered'].includes(b.status)
  );
  const stock = useLiveQuery(() => db.vehicleStock.toArray(), []) ?? [];
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const [allocModal, setAllocModal] = useState<string | null>(null);
  const [chosenStock, setChosenStock] = useState('');

  const targetBooking = bookings.find((b) => b.id === allocModal);
  const eligible = targetBooking
    ? stock.filter((s) => s.branchId === targetBooking.branchId && (s.status === 'Available' || s.status === 'Reserved') && !s.allocatedBookingId)
    : [];

  const handleAllocate = async () => {
    if (!targetBooking || !chosenStock) return;
    try {
      await allocateVehicleToBooking(targetBooking.id, chosenStock, { userName: simulatedStaffName, role: simulatedRole });
      toast.success(`Vehicle allocated to ${targetBooking.bookingNumber}.`);
      setAllocModal(null);
      setChosenStock('');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Allocations" subtitle="Transactional VIN-to-booking assignment preventing double allocation" />
      <DataTable
        data={bookings}
        exportFilename="vehicle-allocations"
        columns={[
          { key: 'bookingNumber', header: 'Booking #', render: (r) => <span className="font-code text-[12px] font-medium">{r.bookingNumber}</span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'model', header: 'Model', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'colour', header: 'Colour' },
          { key: 'allocatedDemoVin', header: 'Allocated VIN', render: (r) => r.allocatedDemoVin ? <span className="font-code text-[11.5px]">{r.allocatedDemoVin}</span> : <span className="text-muted-foreground">Unallocated</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            sortable: false,
            render: (r) => (
              <button
                type="button"
                onClick={() => { setAllocModal(r.id); setChosenStock(''); }}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
              >
                <GitBranch className="h-3.5 w-3.5" /> {r.allocatedStockId ? 'Reallocate' : 'Allocate VIN'}
              </button>
            ),
          },
        ]}
      />

      <Modal open={!!targetBooking} onClose={() => setAllocModal(null)} title={`Allocate Vehicle — ${targetBooking?.bookingNumber ?? ''}`}>
        <div className="space-y-4 text-[13px]">
          <p className="text-muted-foreground">
            Customer: <strong className="text-foreground">{targetBooking?.customerName}</strong> • Showing eligible unallocated stock at the same branch.
          </p>
          <select value={chosenStock} onChange={(e) => setChosenStock(e.target.value)} className="w-full h-10 px-3 rounded-md border border-input bg-background">
            <option value="">Select physical vehicle (VIN)…</option>
            {eligible.map((s) => (
              <option key={s.id} value={s.id}>
                {s.demoVin} — {models.find((m) => m.id === s.modelId)?.name} ({s.colour})
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAllocModal(null)} className="h-9 px-4 rounded-md border border-border">Cancel</button>
            <button type="button" disabled={!chosenStock} onClick={handleAllocate} className="h-9 px-4 rounded-md bg-primary text-primary-foreground font-medium disabled:opacity-50">Confirm Allocation</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function StockTransfersPage() {
  const transfers = useLiveQuery(() => db.transfers.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  const receiveTransfer = async (t: VehicleTransfer) => {
    const ts = nowISO();
    await db.transaction('rw', [db.transfers, db.vehicleStock], async () => {
      await db.transfers.update(t.id, { status: 'Received', updatedAt: ts });
      await db.vehicleStock.update(t.stockId, { branchId: t.destinationBranchId, status: 'Available', updatedAt: ts });
    });
    toast.success(`Transfer ${t.transferRef} received at destination branch.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Inter-Branch Stock Transfers" subtitle="Track vehicle movement between showrooms without duplicating availability" />
      <DataTable<VehicleTransfer>
        data={transfers}
        exportFilename="stock-transfers"
        columns={[
          { key: 'transferRef', header: 'Transfer #', render: (r) => <span className="font-code text-[12px] font-medium">{r.transferRef}</span> },
          { key: 'demoVin', header: 'Demo VIN', render: (r) => <span className="font-code text-[11.5px]">{r.demoVin}</span> },
          { key: 'src', header: 'From', accessor: (r) => branches.find((b) => b.id === r.sourceBranchId)?.shortName ?? '—' },
          { key: 'dst', header: 'To', accessor: (r) => branches.find((b) => b.id === r.destinationBranchId)?.shortName ?? '—' },
          { key: 'transferDate', header: 'Date', render: (r) => formatDate(r.transferDate) },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            sortable: false,
            render: (r) =>
              r.status !== 'Received' && r.status !== 'Cancelled' ? (
                <button type="button" onClick={() => receiveTransfer(r)} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                  Receive <ArrowRight className="h-3 w-3" />
                </button>
              ) : null,
          },
        ]}
      />
    </div>
  );
}

export function StockAuditsPage() {
  const audits = useLiveQuery(() => db.audits.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Stock Audits" subtitle="Physical stockyard verification records and discrepancy tracking" />
      <DataTable
        data={audits}
        exportFilename="stock-audits"
        columns={[
          { key: 'auditNumber', header: 'Audit #', render: (r) => <span className="font-code text-[12px] font-medium">{r.auditNumber}</span> },
          { key: 'branch', header: 'Branch', accessor: (r) => branches.find((b) => b.id === r.branchId)?.shortName ?? '—' },
          { key: 'stockyard', header: 'Stockyard' },
          { key: 'auditDate', header: 'Date', render: (r) => formatDate(r.auditDate) },
          { key: 'expectedCount', header: 'Expected', align: 'center' },
          { key: 'verifiedCount', header: 'Verified', align: 'center' },
          { key: 'missingCount', header: 'Missing', align: 'center' },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
}

export function StockAgeingPage() {
  const { selectedBranchId } = useAppStore();
  const stock = (useLiveQuery(() => db.vehicleStock.toArray(), []) ?? []).filter(
    (s) => s.status !== 'Delivered' && s.status !== 'Returned to Supplier' && (selectedBranchId === 'all' || s.branchId === selectedBranchId)
  );
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];

  const buckets = useMemo(() => {
    const counts: Record<string, number> = {
      '0–30 Days': 0,
      '31–60 Days': 0,
      '61–90 Days': 0,
      '91–180 Days': 0,
      'Over 180 Days': 0,
    };
    stock.forEach((s) => { counts[getStockAgeBucket(s.receivingDate)]++; });
    return counts;
  }, [stock]);

  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Stock Ageing" subtitle="Monitor slow-moving high-value vehicle inventory and review holding costs" />
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {Object.entries(buckets).map(([k, v]) => (
          <div key={k} className="panel-card p-3.5">
            <div className="text-[11px] font-medium text-muted-foreground">{k}</div>
            <div className="font-display font-semibold text-[22px] tabular-nums mt-0.5">{v}</div>
          </div>
        ))}
      </div>
      <DataTable
        data={stock.map((s) => ({ ...s, ageDays: daysSince(s.receivingDate), bucket: getStockAgeBucket(s.receivingDate) }))}
        exportFilename="stock-ageing"
        columns={[
          { key: 'stockNumber', header: 'Stock #', render: (r) => <span className="font-code text-[12px]">{r.stockNumber}</span> },
          { key: 'model', header: 'Model', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'colour', header: 'Colour' },
          { key: 'receivingDate', header: 'Received', render: (r) => formatDate(r.receivingDate) },
          { key: 'ageDays', header: 'Days', align: 'center', render: (r) => <strong className={r.ageDays > 90 ? 'text-rose-600' : ''}>{r.ageDays}d</strong> },
          { key: 'bucket', header: 'Age Bucket', render: (r) => <span className={`text-[11.5px] font-medium ${r.ageDays > 90 ? 'text-rose-600' : 'text-muted-foreground'}`}>{r.bucket}</span> },
          { key: 'acquisitionCostPaise', header: 'Acq. Cost', align: 'right', render: (r) => formatINR(r.acquisitionCostPaise) },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
}
