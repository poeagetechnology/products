import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { BarcodeLabel } from '@/components/documents/BarcodeLabel';
import { formatINR } from '@/utils/currency';
import { ageInDays, formatDate } from '@/utils/dates';
import type { MachineryStockUnit } from '@/types/erp';

export function MachineryStockPage() {
  const { activeBranchId } = useUIStore();
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedUnit, setSelectedUnit] = useState<MachineryStockUnit | null>(null);

  const data = useLiveQuery(async () => {
    const [units, products, warehouses] = await Promise.all([
      db.machineryStockUnits.toArray(),
      db.products.toArray(),
      db.warehouses.toArray(),
    ]);
    return { units, products, warehouses };
  }, [], { units: [], products: [], warehouses: [] });

  const prodMap = useMemo(() => new Map(data.products.map((p) => [p.id, p])), [data.products]);
  const whMap = useMemo(() => new Map(data.warehouses.map((w) => [w.id, w.name])), [data.warehouses]);

  const filtered = useMemo(() => {
    return data.units.filter((u) => {
      if (activeBranchId !== 'all' && u.branchId !== activeBranchId) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      return true;
    });
  }, [data.units, activeBranchId, statusFilter]);

  const columns: ColumnDef<MachineryStockUnit, any>[] = [
    { accessorKey: 'unitCode', header: 'Unit ID', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { id: 'product', header: 'Machinery Model', accessorFn: (r) => prodMap.get(r.productId)?.name ?? '—' },
    { id: 'category', header: 'Category', accessorFn: (r) => prodMap.get(r.productId)?.category ?? '—' },
    { accessorKey: 'serialNumber', header: 'Serial #', cell: ({ getValue }) => <span className="font-mono text-[12px]">{String(getValue())}</span> },
    { accessorKey: 'engineNumber', header: 'Engine #', cell: ({ getValue }) => <span className="font-mono text-[11px] text-text-secondary">{String(getValue() ?? 'N/A')}</span> },
    { accessorKey: 'chassisNumber', header: 'Chassis #', cell: ({ getValue }) => <span className="font-mono text-[11px] text-text-secondary">{String(getValue() ?? 'N/A')}</span> },
    { accessorKey: 'warehouseId', header: 'Warehouse', cell: ({ getValue }) => <span className="truncate max-w-[160px] inline-block">{whMap.get(String(getValue())) ?? '—'}</span> },
    { id: 'age', header: 'Stock Age', accessorFn: (r) => ageInDays(r.purchaseDate), cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())} d</span> },
    { accessorKey: 'sellingPricePaise', header: 'Selling Price', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  const statuses = ['Available', 'Reserved', 'Demonstration Unit', 'Inspection Pending', 'Ready for Delivery', 'Sold and Delivered'];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Machinery Stock"
        subtitle="Serialized agricultural machinery inventory across dealership stockyards with individual acquisition cost tracking."
      />
      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search unit ID, serial, engine, chassis…"
        exportFilename="poeage-agromach-machinery-stock"
        exportTitle="Machinery Stock"
        onRowClick={(u) => setSelectedUnit(u)}
        filterSlot={
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-[6px] border border-border bg-surface px-2.5 py-1.5 text-[12px]">
            <option value="all">All Statuses</option>
            {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        }
      />

      <Modal open={Boolean(selectedUnit)} onOpenChange={(o) => !o && setSelectedUnit(null)} title={`Machinery Unit — ${selectedUnit?.unitCode ?? ''}`} size="md">
        {selectedUnit && (
          <div className="space-y-4 text-[13px]">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <div className="font-heading text-lg font-bold">{prodMap.get(selectedUnit.productId)?.name}</div>
                <div className="text-text-secondary">{whMap.get(selectedUnit.warehouseId)}</div>
              </div>
              <StatusBadge status={selectedUnit.status} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><span className="text-text-muted block text-[11px]">Serial Number</span><span className="font-mono font-semibold">{selectedUnit.serialNumber}</span></div>
              <div><span className="text-text-muted block text-[11px]">Condition</span><span>{selectedUnit.condition}</span></div>
              <div><span className="text-text-muted block text-[11px]">Engine Number</span><span className="font-mono">{selectedUnit.engineNumber ?? 'Not Applicable'}</span></div>
              <div><span className="text-text-muted block text-[11px]">Chassis Number</span><span className="font-mono">{selectedUnit.chassisNumber ?? 'Not Applicable'}</span></div>
              <div><span className="text-text-muted block text-[11px]">Acquisition Cost</span><span className="tabular-nums font-semibold">{formatINR(selectedUnit.purchaseCostPaise)}</span></div>
              <div><span className="text-text-muted block text-[11px]">Selling Price</span><span className="tabular-nums font-semibold">{formatINR(selectedUnit.sellingPricePaise)}</span></div>
              <div><span className="text-text-muted block text-[11px]">Purchase Date</span><span>{formatDate(selectedUnit.purchaseDate)}</span></div>
              <div><span className="text-text-muted block text-[11px]">Stock Age</span><span className="tabular-nums">{ageInDays(selectedUnit.purchaseDate)} days</span></div>
            </div>
            <div className="pt-2 border-t border-border">
              <div className="text-[11px] uppercase text-text-muted font-semibold mb-1.5">Barcode Label</div>
              <BarcodeLabel value={selectedUnit.serialNumber} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
