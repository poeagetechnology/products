import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowRightLeft, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { getRole } from '@/config/roles';
import {
  receiveStockTransferAtomic,
  recordWastageAtomic,
} from '@/domain/workflows/bakeryWorkflows';
import { DataTable } from '@/components/data-table/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type {
  Ingredient,
  InventoryBatch,
  PackagingMaterial,
  StockCountSession,
  StockMovement,
  StockTransfer,
  WastageRecord,
} from '@/types/models';
import { formatCurrency, formatDate, formatDateTime, roundMoney } from '@/utils/format';

export const IngredientsPage: React.FC = () => {
  const ingredients = useLiveQuery(() => db.ingredients.toArray(), []) ?? [];
  const columns: ColumnDef<Ingredient, any>[] = [
    { accessorKey: 'code', header: 'Code' },
    {
      accessorKey: 'name',
      header: 'Ingredient',
      cell: ({ row }) => (
        <div>
          <div className="font-semibold text-app">{row.original.name}</div>
          <div className="text-[11px] text-app-muted">{row.original.storageLocation}</div>
        </div>
      ),
    },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'baseUnit', header: 'Unit' },
    {
      accessorKey: 'availableQty',
      header: 'Available',
      cell: ({ row }) => (
        <span className={`font-semibold tabular-nums ${row.original.availableQty <= row.original.reorderLevel ? 'text-[#c24148]' : 'text-app'}`}>
          {row.original.availableQty} {row.original.baseUnit}
        </span>
      ),
    },
    { accessorKey: 'reservedQty', header: 'Reserved', cell: ({ getValue }) => <span className="tabular-nums">{getValue()}</span> },
    { accessorKey: 'reorderLevel', header: 'Reorder At', cell: ({ getValue }) => <span className="tabular-nums">{getValue()}</span> },
    { accessorKey: 'unitCost', header: 'Unit Cost', cell: ({ getValue }) => formatCurrency(getValue()) },
    {
      id: 'value',
      header: 'Stock Value',
      accessorFn: (r) => roundMoney(r.availableQty * r.unitCost),
      cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <StatusBadge status={row.original.availableQty <= row.original.reorderLevel ? 'Low Stock' : 'Available'} />
      ),
    },
  ];
  return (
    <div>
      <PageHeader title="Raw Materials & Ingredients" description="Master ingredient stock with base units, reserved quantities, reorder thresholds, and weighted-average valuation." />
      <DataTable data={ingredients} columns={columns} exportTitle="Raw Materials" />
    </div>
  );
};

export const PackagingPage: React.FC = () => {
  const packaging = useLiveQuery(() => db.packaging.toArray(), []) ?? [];
  const columns: ColumnDef<PackagingMaterial, any>[] = [
    { accessorKey: 'code', header: 'Code' },
    { accessorKey: 'name', header: 'Packaging Item' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'dimensions', header: 'Dimensions' },
    { accessorKey: 'availableQty', header: 'Available', cell: ({ row }) => <span className="font-semibold tabular-nums">{row.original.availableQty} {row.original.unit}</span> },
    { accessorKey: 'reorderLevel', header: 'Reorder At' },
    { accessorKey: 'unitCost', header: 'Unit Cost', cell: ({ getValue }) => formatCurrency(getValue()) },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.availableQty <= row.original.reorderLevel ? 'Low Stock' : 'Available'} />,
    },
  ];
  return (
    <div>
      <PageHeader title="Packaging Materials" description="Dedicated stock control for cake boxes, pastry boxes, bread bags, cookie pouches, cake boards, ribbons, and labels." />
      <DataTable data={packaging} columns={columns} exportTitle="Packaging Materials" />
    </div>
  );
};

export const InventoryBatchesPage: React.FC<{ mode?: 'finished' | 'all' | 'expiry' }> = ({ mode = 'finished' }) => {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const batches = useLiveQuery(() => db.inventoryBatches.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b.name])), [branches]);

  const rows = useMemo(
    () =>
      batches.filter((b) => {
        if (branchId !== 'all' && b.branchId !== branchId) return false;
        if (mode === 'finished') return b.itemType === 'finished';
        if (mode === 'expiry') return b.status === 'Approaching Recorded Expiry' || b.status === 'Recorded Expired' || b.status === 'Quarantined';
        return true;
      }),
    [batches, branchId, mode]
  );

  const columns: ColumnDef<InventoryBatch, any>[] = [
    { accessorKey: 'batchNumber', header: 'Batch #' },
    { accessorKey: 'itemName', header: 'Item' },
    { accessorKey: 'itemType', header: 'Type' },
    { id: 'branch', header: 'Branch', accessorFn: (r) => branchMap.get(r.branchId) ?? r.branchId },
    { accessorKey: 'availableQty', header: 'Available', cell: ({ row }) => <span className="font-semibold tabular-nums">{row.original.availableQty} {row.original.unit}</span> },
    { accessorKey: 'expiryDate', header: 'Recorded Expiry', cell: ({ getValue }) => formatDate(getValue()) },
    {
      id: 'value',
      header: 'Value',
      accessorFn: (r) => roundMoney(r.availableQty * r.unitCost),
      cell: ({ getValue }) => formatCurrency(getValue()),
    },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  const title =
    mode === 'expiry'
      ? 'Expiry Monitoring'
      : mode === 'all'
        ? 'All Stock Batches'
        : 'Finished Product Inventory';
  const desc =
    mode === 'expiry'
      ? 'Batches approaching recorded expiry or marked expired/quarantined. Date alerts are administrative reminders only.'
      : 'Batch-level stock traceability across central kitchen and retail outlets.';

  return (
    <div>
      <PageHeader title={title} description={desc} />
      <DataTable data={rows} columns={columns} exportTitle={title} />
    </div>
  );
};

export const LowStockAlertsPage: React.FC = () => {
  const ingredients = useLiveQuery(() => db.ingredients.toArray(), []) ?? [];
  const packaging = useLiveQuery(() => db.packaging.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const lowIng = ingredients
      .filter((i) => i.availableQty <= i.reorderLevel)
      .map((i) => ({ code: i.code, name: i.name, type: 'Raw Material', available: i.availableQty, reorder: i.reorderLevel, unit: i.baseUnit, estReorderCost: roundMoney((i.reorderLevel * 2 - i.availableQty) * i.unitCost) }));
    const lowPkg = packaging
      .filter((p) => p.availableQty <= p.reorderLevel)
      .map((p) => ({ code: p.code, name: p.name, type: 'Packaging', available: p.availableQty, reorder: p.reorderLevel, unit: p.unit, estReorderCost: roundMoney((p.reorderLevel * 2 - p.availableQty) * p.unitCost) }));
    return [...lowIng, ...lowPkg];
  }, [ingredients, packaging]);

  return (
    <div>
      <PageHeader title="Low Stock Alerts" description="Items at or below configured reorder thresholds requiring replenishment planning." />
      <DataTable
        data={rows}
        columns={[
          { accessorKey: 'code', header: 'Code' },
          { accessorKey: 'name', header: 'Item Name' },
          { accessorKey: 'type', header: 'Type' },
          { accessorKey: 'available', header: 'Available', cell: ({ row }) => <span className="font-bold text-[#c24148] tabular-nums">{row.original.available} {row.original.unit}</span> },
          { accessorKey: 'reorder', header: 'Reorder Level', cell: ({ row }) => <span className="tabular-nums">{row.original.reorder} {row.original.unit}</span> },
          { accessorKey: 'estReorderCost', header: 'Est. Replenishment', cell: ({ getValue }) => formatCurrency(getValue()) },
          { id: 'st', header: 'Alert', cell: () => <StatusBadge status="Low Stock" /> },
        ]}
        exportTitle="Low Stock Alerts"
      />
    </div>
  );
};

export const StockMovementsPage: React.FC = () => {
  const movements = useLiveQuery(() => db.stockMovements.orderBy('date').reverse().toArray(), []) ?? [];
  const columns: ColumnDef<StockMovement, any>[] = [
    { accessorKey: 'movementRef', header: 'Ref' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDateTime(getValue()) },
    { accessorKey: 'itemName', header: 'Item' },
    { accessorKey: 'type', header: 'Movement Type' },
    {
      accessorKey: 'quantity',
      header: 'Qty',
      cell: ({ row }) => (
        <span className={`font-bold tabular-nums ${row.original.quantity < 0 ? 'text-[#c24148]' : 'text-[#27805b]'}`}>
          {row.original.quantity > 0 ? '+' : ''}{row.original.quantity} {row.original.unit}
        </span>
      ),
    },
    { accessorKey: 'sourceRef', header: 'Source' },
    { accessorKey: 'userName', header: 'User' },
  ];
  return (
    <div>
      <PageHeader title="Stock Movements Ledger" description="Immutable audit trail of all inventory inflows, outflows, transfers, production receipts, and sales deductions." />
      <DataTable data={movements} columns={columns} exportTitle="Stock Movements" />
    </div>
  );
};

export const StockTransfersPage: React.FC = () => {
  const transfers = useLiveQuery(() => db.stockTransfers.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b.name])), [branches]);
  const roleDef = getRole(useAppStore((s) => s.activeRole));

  const handleReceive = async (t: StockTransfer) => {
    try {
      await receiveStockTransferAtomic(t.id, roleDef.defaultUser);
      toast.success(`Transfer ${t.transferNumber} received at destination branch.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Transfer receipt failed.');
    }
  };

  const columns: ColumnDef<StockTransfer, any>[] = [
    { accessorKey: 'transferNumber', header: 'Transfer #' },
    { accessorKey: 'itemName', header: 'Item' },
    { id: 'from', header: 'Source', accessorFn: (r) => branchMap.get(r.sourceBranchId) ?? r.sourceBranchId },
    { id: 'to', header: 'Destination', accessorFn: (r) => branchMap.get(r.destinationBranchId) ?? r.destinationBranchId },
    { accessorKey: 'requestedQty', header: 'Qty', cell: ({ row }) => `${row.original.requestedQty} ${row.original.unit}` },
    { accessorKey: 'expectedDate', header: 'Expected', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    {
      id: 'act',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status !== 'Received' && row.original.status !== 'Cancelled' ? (
          <button
            type="button"
            onClick={() => handleReceive(row.original)}
            className="inline-flex items-center gap-1 rounded-md bg-primary-bakery px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
          >
            <ArrowRightLeft className="h-3 w-3" /> Receive
          </button>
        ) : (
          <span className="text-xs text-app-muted">Completed</span>
        ),
    },
  ];
  return (
    <div>
      <PageHeader title="Multi-Branch Stock Transfers" description="Central kitchen replenishment and branch-to-branch stock dispatch/receipt workflow." />
      <DataTable data={transfers} columns={columns} exportTitle="Stock Transfers" />
    </div>
  );
};

export const StockCountsPage: React.FC = () => {
  const counts = useLiveQuery(() => db.stockCounts.toArray(), []) ?? [];
  const columns: ColumnDef<StockCountSession, any>[] = [
    { accessorKey: 'countRef', header: 'Count Ref' },
    { accessorKey: 'countDate', header: 'Count Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'reviewer', header: 'Reviewer' },
    { id: 'items', header: 'Items Counted', accessorFn: (r) => r.items.length },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div>
      <PageHeader title="Stock Adjustments & Reconciliation" description="Physical stock count sessions comparing recorded system quantities against counted demo balances." />
      <DataTable data={counts} columns={columns} exportTitle="Stock Counts" />
    </div>
  );
};

export const WastagePage: React.FC = () => {
  const wastage = useLiveQuery(() => db.wastageRecords.toArray(), []) ?? [];
  const ingredients = useLiveQuery(() => db.ingredients.toArray(), []) ?? [];
  const roleDef = getRole(useAppStore((s) => s.activeRole));
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    itemId: '',
    category: 'Recorded Ingredient Loss' as WastageRecord['category'],
    quantity: 1,
    reason: 'Spillage during prep',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ing = ingredients.find((i) => i.id === form.itemId) ?? ingredients[0];
    if (!ing) return;
    await recordWastageAtomic({
      branchId: 'br-erode-ck',
      itemType: 'ingredient',
      itemId: ing.id,
      itemName: ing.name,
      category: form.category,
      quantity: form.quantity,
      unit: ing.baseUnit,
      unitCost: ing.unitCost,
      reason: form.reason,
      recordedBy: roleDef.defaultUser,
      deductStock: true,
    });
    toast.success(`Recorded wastage for ${ing.name}.`);
    setOpen(false);
  };

  const columns: ColumnDef<WastageRecord, any>[] = [
    { accessorKey: 'wastageNumber', header: 'Ref #' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'itemName', header: 'Item' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'quantity', header: 'Qty', cell: ({ row }) => `${row.original.quantity} ${row.original.unit}` },
    { accessorKey: 'totalCost', header: 'Est. Cost', cell: ({ getValue }) => <span className="font-semibold tabular-nums text-[#c24148]">{formatCurrency(getValue())}</span> },
    { accessorKey: 'approvalStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Production & Retail Wastage"
        description="Log production rejections, spillage, damaged goods, and expired items without double-counting stock deductions."
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-bakery px-3.5 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Record Wastage
          </button>
        }
      />
      <DataTable data={wastage} columns={columns} exportTitle="Wastage Report" />

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form onSubmit={handleSubmit} className="bakery-card w-full max-w-md p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="font-heading text-lg font-bold text-app">Record Wastage</h2>
              <button type="button" onClick={() => setOpen(false)}><X className="h-5 w-5 text-app-muted" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-app-secondary">Ingredient</label>
                <select value={form.itemId} onChange={(e) => setForm({ ...form, itemId: e.target.value })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app">
                  {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.availableQty} {i.baseUnit})</option>)}
                </select>
              </div>
              <div>
                <label className="font-medium text-app-secondary">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as WastageRecord['category'] })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app">
                  <option value="Recorded Ingredient Loss">Recorded Ingredient Loss</option>
                  <option value="Spillage">Spillage</option>
                  <option value="Production Rejection">Production Rejection</option>
                  <option value="Recorded Expired Product">Recorded Expired Product</option>
                </select>
              </div>
              <div>
                <label className="font-medium text-app-secondary">Quantity</label>
                <input type="number" min={0.1} step="0.1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm tabular-nums text-app" />
              </div>
              <div>
                <label className="font-medium text-app-secondary">Reason</label>
                <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-app px-4 py-2 text-xs text-app cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-lg bg-primary-bakery px-4 py-2 text-xs font-semibold text-white cursor-pointer">Log &amp; Deduct</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
