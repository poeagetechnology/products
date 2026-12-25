import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { ArrowLeftRight, PackagePlus, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { formatDateDisplay, nowISO, todayISO } from '@/utils/date';
import { formatINR, rupeesToPaise } from '@/utils/money';
import { generateId } from '@/utils/id';
import { adjustInventoryStockSafe, receivePurchaseOrderItems } from '@/domain/services';
import { DataTable } from '@/components/data-table/DataTable';
import {
  Badge, Button, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle,
  Input, Label, NativeSelect, PageHeader, StatCard, StatusBadge,
} from '@/components/ui/primitives';
import { toast } from 'sonner';
import type { InventoryCategory, PurchaseOrder } from '@/types/models';

export const InventoryPage: React.FC = () => {
  const [params] = useSearchParams();
  const initialTab = params.get('tab') === 'movements' ? 'movements' : params.get('tab') === 'batches' ? 'batches' : params.get('tab') === 'alerts' ? 'alerts' : 'items';
  const [tab, setTab] = useState<'items' | 'batches' | 'movements' | 'alerts'>(initialTab);
  const [adjustItem, setAdjustItem] = useState<{ id: string; name: string; availableQuantity: number } | null>(null);
  const [delta, setDelta] = useState('5');
  const [reason, setReason] = useState('Manual stock adjustment — demo');

  const data = useLiveQuery(async () => {
    const [items, batches, movements] = await Promise.all([
      db.inventoryItems.filter((i) => !i.isMedicine).toArray(),
      db.inventoryBatches.toArray(),
      db.stockMovements.orderBy('date').reverse().toArray(),
    ]);
    return { items, batches, movements };
  }, []);

  const itemMap = useMemo(() => new Map((data?.items || []).map((i) => [i.id, i.name])), [data]);
  const lowStock = useMemo(() => (data?.items || []).filter((i) => i.availableQuantity <= i.reorderLevel), [data]);
  const totalValue = useMemo(() => (data?.items || []).reduce((s, i) => s + i.availableQuantity * i.unitCostPaise, 0), [data]);

  const handleAdjust = async () => {
    if (!adjustItem) return;
    const res = await adjustInventoryStockSafe({
      itemId: adjustItem.id,
      type: 'Adjustment',
      quantityDelta: Number(delta),
      reason,
    });
    if (res.ok) {
      toast.success(`Stock updated. New balance: ${res.balanceAfter}`);
      setAdjustItem(null);
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Dental Materials & Stock Management"
        description="Immutable movement ledger, batch tracking, negative-stock prevention, and expiry monitoring."
        actions={
          <div className="flex rounded-lg border border-border bg-surface p-0.5">
            {(['items', 'batches', 'movements', 'alerts'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`rounded-md px-3 py-1 text-xs font-semibold capitalize ${tab === t ? 'bg-primary text-white' : 'text-text-secondary'}`}>{t}</button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard label="Material SKUs" value={data?.items.length || 0} tone="primary" />
        <StatCard label="Total Stock Value" value={formatINR(totalValue, { compact: true })} tone="success" />
        <StatCard label="Low Stock Alerts" value={lowStock.length} tone={lowStock.length > 0 ? 'warning' : 'success'} />
        <StatCard label="Stock Movements" value={data?.movements.length || 0} tone="info" />
      </div>

      {(tab === 'items' || tab === 'alerts') && (
        <DataTable
          data={(tab === 'alerts' ? lowStock : data?.items || []) as unknown as Record<string, unknown>[]}
          columns={[
            { accessorKey: 'sku', header: 'SKU', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.sku)}</span> },
            { accessorKey: 'name', header: 'Item Name' },
            { accessorKey: 'category', header: 'Category' },
            { accessorKey: 'stockLocation', header: 'Location' },
            {
              accessorKey: 'availableQuantity',
              header: 'Qty / Reorder',
              cell: ({ row }) => {
                const qty = Number(row.original.availableQuantity);
                const rl = Number(row.original.reorderLevel);
                return <span className={`tabular-nums text-xs font-bold ${qty <= rl ? 'text-danger' : 'text-text-primary'}`}>{qty} / {rl}</span>;
              },
            },
            { accessorKey: 'unitCostPaise', header: 'Unit Cost', cell: ({ row }) => <span className="tabular-nums text-xs">{formatINR(Number(row.original.unitCostPaise))}</span> },
            {
              id: 'adj',
              header: 'Adjust',
              cell: ({ row }) => (
                <Button size="xs" variant="outline" onClick={() => setAdjustItem({ id: String(row.original.id), name: String(row.original.name), availableQuantity: Number(row.original.availableQuantity) })}>
                  <ArrowLeftRight className="h-3 w-3" /> Adjust
                </Button>
              ),
            },
          ]}
          exportTitle="Dental Materials — Demo"
          exportFilename="poeage-dental-materials"
        />
      )}

      {tab === 'batches' && (
        <DataTable
          data={(data?.batches || []).map((b) => ({ ...b, itemName: itemMap.get(b.itemId) || b.itemId })) as Record<string, unknown>[]}
          columns={[
            { accessorKey: 'batchNumber', header: 'Batch #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.batchNumber)}</span> },
            { accessorKey: 'itemName', header: 'Item' },
            { accessorKey: 'quantity', header: 'Qty', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold">{String(row.original.quantity)}</span> },
            { accessorKey: 'expiryDate', header: 'Expiry Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.expiryDate || ''))}</span> },
            { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
          ]}
          exportTitle="Inventory Batches — Demo"
          exportFilename="poeage-dental-batches"
        />
      )}

      {tab === 'movements' && (
        <DataTable
          data={(data?.movements || []).map((m) => ({ ...m, itemName: itemMap.get(m.itemId) || m.itemId })) as Record<string, unknown>[]}
          columns={[
            { accessorKey: 'date', header: 'Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.date))}</span> },
            { accessorKey: 'itemName', header: 'Item' },
            { accessorKey: 'type', header: 'Movement Type' },
            { accessorKey: 'quantityDelta', header: 'Delta', cell: ({ row }) => { const d = Number(row.original.quantityDelta); return <Badge tone={d >= 0 ? 'success' : 'danger'} className="tabular-nums">{d >= 0 ? `+${d}` : d}</Badge>; } },
            { accessorKey: 'balanceAfter', header: 'Balance', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold">{String(row.original.balanceAfter)}</span> },
            { accessorKey: 'reason', header: 'Reason' },
          ]}
          exportTitle="Stock Movements — Demo"
          exportFilename="poeage-dental-stock-movements"
        />
      )}

      <Dialog open={!!adjustItem} onOpenChange={(o) => !o && setAdjustItem(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adjust Stock — {adjustItem?.name}</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="text-xs text-text-secondary">Current Available: <strong>{adjustItem?.availableQuantity}</strong></div>
            <div><Label>Quantity Delta (negative to deduct)</Label><Input type="number" value={delta} onChange={(e) => setDelta(e.target.value)} /></div>
            <div><Label>Reason (required)</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          </DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setAdjustItem(null)}>Cancel</Button><Button onClick={handleAdjust}>Apply Adjustment</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export const MedicinesPage: React.FC = () => {
  const meds = useLiveQuery(() => db.inventoryItems.filter((i) => i.isMedicine).toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Medicine Inventory (Fictional Demo)" description="Strictly fictional medicine identities for clinic stock tracking. No dosage guidance or auto-dispensing." />
      <DataTable
        data={meds as unknown as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'sku', header: 'SKU', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.sku)}</span> },
          { accessorKey: 'name', header: 'Fictional Medicine Name' },
          { accessorKey: 'productForm', header: 'Form' },
          { accessorKey: 'availableQuantity', header: 'Qty', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold">{String(row.original.availableQuantity)}</span> },
          { accessorKey: 'reorderLevel', header: 'Reorder' },
          { accessorKey: 'unitCostPaise', header: 'Cost', cell: ({ row }) => <span className="tabular-nums text-xs">{formatINR(Number(row.original.unitCostPaise))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Medicine Inventory — Demo"
        exportFilename="poeage-dental-medicines"
      />
    </div>
  );
};

export const SuppliersPage: React.FC = () => {
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Supplier Directory" description="Fictional dental supply vendors and payment terms." />
      <DataTable
        data={suppliers as unknown as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Supplier ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'name', header: 'Company Name' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'city', header: 'City' },
          { accessorKey: 'phone', header: 'Contact (Demo)' },
          { accessorKey: 'outstandingPaise', header: 'Outstanding', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold text-warning">{formatINR(Number(row.original.outstandingPaise))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Suppliers — Demo"
        exportFilename="poeage-dental-suppliers"
      />
    </div>
  );
};

export const ProcurementPage: React.FC = () => {
  const [receivePo, setReceivePo] = useState<PurchaseOrder | null>(null);
  const [recvQty, setRecvQty] = useState('1');
  const data = useLiveQuery(async () => {
    const [pos, suppliers] = await Promise.all([db.purchaseOrders.toArray(), db.suppliers.toArray()]);
    const sm = new Map(suppliers.map((s) => [s.id, s.name]));
    return pos.map((p) => ({
      ...p,
      supplierName: sm.get(p.supplierId) || 'Unknown',
      orderedTotal: p.items.reduce((s, i) => s + i.orderedQty, 0),
      receivedTotal: p.items.reduce((s, i) => s + i.receivedQty, 0),
    }));
  }, []) ?? [];

  const handleReceive = async () => {
    if (!receivePo || !receivePo.items[0]) return;
    const res = await receivePurchaseOrderItems(receivePo.id, [{ itemId: receivePo.items[0].id, qtyToReceive: Number(recvQty) }]);
    if (res.ok) {
      toast.success(`Goods receipt recorded on ${receivePo.referenceNumber}.`);
      setReceivePo(null);
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Orders & Goods Receipt" description="Stock increases strictly upon confirmed goods receipt. Over-receipt is prevented." />
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'PO ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'supplierName', header: 'Supplier' },
          { accessorKey: 'orderDate', header: 'Order Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.orderDate))}</span> },
          { accessorKey: 'receivedTotal', header: 'Recv / Ord', cell: ({ row }) => <span className="tabular-nums text-xs">{String(row.original.receivedTotal)} / {String(row.original.orderedTotal)}</span> },
          { accessorKey: 'totalAmountPaise', header: 'Total', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold">{formatINR(Number(row.original.totalAmountPaise))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
          {
            id: 'rcv',
            header: 'Receipt',
            cell: ({ row }) => {
              const ord = Number(row.original.orderedTotal);
              const rcv = Number(row.original.receivedTotal);
              if (rcv >= ord || row.original.status === 'Cancelled') return null;
              return (
                <Button size="xs" variant="outline" onClick={() => { setReceivePo(row.original as unknown as PurchaseOrder); setRecvQty(String(Math.max(1, ord - rcv))); }}>
                  <PackagePlus className="h-3 w-3" /> Receive
                </Button>
              );
            },
          },
        ]}
        exportTitle="Purchase Orders — Demo"
        exportFilename="poeage-dental-purchase-orders"
      />
      <Dialog open={!!receivePo} onOpenChange={(o) => !o && setReceivePo(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Receive Goods — {receivePo?.referenceNumber}</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3 text-xs">
            <div>Item: <strong>{receivePo?.items[0]?.itemName}</strong></div>
            <div>Ordered: <strong>{receivePo?.items[0]?.orderedQty}</strong> • Already Received: <strong>{receivePo?.items[0]?.receivedQty}</strong></div>
            <div><Label>Quantity to Receive Now</Label><Input type="number" min={1} value={recvQty} onChange={(e) => setRecvQty(e.target.value)} /></div>
          </DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setReceivePo(null)}>Cancel</Button><Button onClick={handleReceive}>Confirm Receipt</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
