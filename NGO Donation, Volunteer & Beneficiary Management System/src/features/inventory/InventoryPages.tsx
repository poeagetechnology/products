import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { formatINR } from '@/utils/currency';
import { formatDate } from '@/utils/format';
import { DataTable } from '@/components/tables/DataTable';
import { Card, PageHeader, StatusBadge } from '@/components/common/ui';

export function InventoryItemsPage() {
  const items = useLiveQuery(() => db.inventoryItems.filter((i) => !i.archived).toArray(), [], []);
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), [], []);
  const whMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w.name])), [warehouses]);

  return (
    <div className="space-y-4">
      <PageHeader title="Donation Inventory" subtitle="Real-time warehouse stock levels, low-stock alerts, and expiry monitoring" />
      <DataTable
        data={items}
        exportTitle="Inventory Stock"
        exportHeaders={['SKU', 'Item', 'Category', 'Warehouse', 'Available', 'Reserved', 'Min Stock', 'Status']}
        exportRow={(i) => [
          i.itemCode,
          i.name,
          i.category,
          whMap.get(i.warehouseId) ?? '',
          i.availableStock,
          i.reservedStock,
          i.minimumStock,
          i.availableStock <= i.minimumStock ? 'Low Stock' : 'In Stock',
        ]}
        columns={[
          { accessorKey: 'itemCode', header: 'SKU', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'name', header: 'Item Name' },
          { accessorKey: 'category', header: 'Category' },
          { id: 'wh', header: 'Warehouse', accessorFn: (i) => whMap.get(i.warehouseId) ?? '' },
          {
            accessorKey: 'availableStock',
            header: 'Available',
            cell: ({ row }) => (
              <span className={`font-semibold tabular-nums ${row.original.availableStock <= row.original.minimumStock ? 'text-rose-600' : ''}`}>
                {row.original.availableStock} {row.original.unit}
              </span>
            ),
          },
          { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ getValue }) => (getValue() ? formatDate(String(getValue())) : '—') },
          {
            id: 'stockStatus',
            header: 'Status',
            accessorFn: (i) => (i.availableStock <= i.minimumStock ? 'Overdue' : 'Active'),
            cell: ({ row }) => (
              <StatusBadge status={row.original.availableStock <= row.original.minimumStock ? 'Overdue' : 'Active'} />
            ),
          },
        ]}
      />
    </div>
  );
}

export function WarehousesPage() {
  const warehouses = useLiveQuery(() => db.warehouses.filter((w) => !w.archived).toArray(), [], []);
  const items = useLiveQuery(() => db.inventoryItems.filter((i) => !i.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Warehouses & Relief Depots" subtitle="Storage locations across Tamil Nadu" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {warehouses.map((w) => {
          const whItems = items.filter((i) => i.warehouseId === w.id);
          const low = whItems.filter((i) => i.availableStock <= i.minimumStock).length;
          return (
            <Card key={w.id} className="p-4">
              <div className="flex justify-between">
                <span className="font-mono text-xs text-[var(--text-secondary)]">{w.ref}</span>
                <StatusBadge status={w.status} />
              </div>
              <h3 className="mt-1 font-heading text-base font-bold">{w.name}</h3>
              <p className="text-xs text-[var(--text-secondary)]">{w.address}</p>
              <div className="mt-3 flex gap-4 text-xs">
                <span>SKUs: <strong className="tabular-nums">{whItems.length}</strong></span>
                <span className={low > 0 ? 'text-rose-600 font-semibold' : ''}>Low Stock: {low}</span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function ProcurementPage() {
  const pos = useLiveQuery(() => db.purchaseOrders.filter((p) => !p.archived).toArray(), [], []);
  const vendors = useLiveQuery(() => db.vendors.toArray(), [], []);
  const vendorMap = useMemo(() => new Map(vendors.map((v) => [v.id, v.name])), [vendors]);
  return (
    <div className="space-y-4">
      <PageHeader title="Procurement & Purchase Orders" subtitle="Undelivered PO quantities are never added to available stock" />
      <DataTable
        data={pos}
        exportTitle="Purchase Orders"
        exportHeaders={['PO Number', 'Vendor', 'Item', 'Qty', 'Received', 'Total', 'Status']}
        exportRow={(p) => [p.poNumber, vendorMap.get(p.vendorId) ?? '', p.itemSummary, p.quantity, p.receivedQuantity, formatINR(p.totalAmountPaise), p.status]}
        columns={[
          { accessorKey: 'poNumber', header: 'PO Number', cell: ({ getValue }) => <span className="font-mono text-xs font-semibold">{String(getValue())}</span> },
          { id: 'vendor', header: 'Vendor', accessorFn: (p) => vendorMap.get(p.vendorId) ?? '' },
          { accessorKey: 'itemSummary', header: 'Item' },
          { id: 'qty', header: 'Received / Qty', accessorFn: (p) => `${p.receivedQuantity} / ${p.quantity}` },
          { accessorKey: 'totalAmountPaise', header: 'Total', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function StockMovementsPage() {
  const rows = useLiveQuery(() => db.stockMovements.orderBy('date').reverse().toArray(), [], []);
  const items = useLiveQuery(() => db.inventoryItems.toArray(), [], []);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i.name])), [items]);
  return (
    <div className="space-y-4">
      <PageHeader title="Stock Movements" subtitle="Immutable audit trail of receipts, transfers, and beneficiary distributions" />
      <DataTable
        data={rows}
        exportTitle="Stock Movements"
        exportHeaders={['Ref', 'Date', 'Item', 'Type', 'Direction', 'Qty']}
        exportRow={(m) => [m.ref, m.date, itemMap.get(m.itemId) ?? '', m.type, m.direction, m.quantity]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { id: 'item', header: 'Item', accessorFn: (m) => itemMap.get(m.itemId) ?? '' },
          { accessorKey: 'type', header: 'Movement Type' },
          {
            accessorKey: 'direction',
            header: 'Dir',
            cell: ({ getValue }) => (
              <span className={`font-bold text-xs ${getValue() === 'IN' ? 'text-emerald-600' : 'text-amber-600'}`}>
                {String(getValue())}
              </span>
            ),
          },
          { accessorKey: 'quantity', header: 'Qty', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{String(getValue())}</span> },
        ]}
      />
    </div>
  );
}

export function DistributionPage() {
  const rows = useLiveQuery(() => db.distributions.orderBy('date').reverse().toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Relief & Supply Distribution" subtitle="Bulk community distributions linked to warehouses & assistance records" />
      <DataTable
        data={rows}
        exportTitle="Relief Distributions"
        exportHeaders={['Ref', 'Type', 'Date', 'District', 'Beneficiaries', 'Planned Qty', 'Delivered Qty', 'Status']}
        exportRow={(d) => [d.ref, d.type, d.date, d.district, d.beneficiaryCount, d.totalPlannedQty, d.deliveredQty, d.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'type', header: 'Distribution Type' },
          { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'district', header: 'District' },
          { accessorKey: 'beneficiaryCount', header: 'Beneficiaries', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
          { id: 'qty', header: 'Delivered / Planned', accessorFn: (d) => `${d.deliveredQty} / ${d.totalPlannedQty}` },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}
