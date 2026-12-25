import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { DataTable } from '@/components/ui/DataTable';
import { Button, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate } from '@/utils/format';

export function ProductsPage({ filterUsage }: { filterUsage?: 'Retail' | 'Professional' }) {
  const { activeBranchId } = useAppStore();
  const products = useLiveQuery(() => db.products.toArray(), []) || [];
  const rows = products
    .filter((p) => activeBranchId === 'all' || p.branchId === activeBranchId)
    .filter((p) => {
      if (filterUsage === 'Retail') return p.usageType === 'Retail Only' || p.usageType === 'Dual Use';
      if (filterUsage === 'Professional') return p.usageType === 'Professional Use Only' || p.usageType === 'Dual Use' || p.usageType === 'Consumable';
      return true;
    });

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'sku', header: 'SKU', cell: ({ getValue }) => <span className="ref-code text-xs text-primary">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Product Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'usageType', header: 'Usage' },
    { accessorKey: 'availableStock', header: 'Stock', cell: ({ row }) => <span className={`font-semibold tabular-nums ${row.original.availableStock < row.original.minStock ? 'text-warning' : ''}`}>{row.original.availableStock} {row.original.unit}</span> },
    { accessorKey: 'costPricePaise', header: 'Cost', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'retailPricePaise', header: 'Retail Price', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'earliestExpiry', header: 'Earliest Expiry', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  const title = filterUsage === 'Retail' ? 'Retail Inventory' : filterUsage === 'Professional' ? 'Professional-Use Inventory' : 'Products Catalogue';
  return (
    <div className="space-y-4">
      <PageHeader title={title} description="Prevents negative inventory quantities and tracks reorder thresholds." />
      <DataTable data={rows} columns={columns} title={title} exportFilename="poeage-products" />
    </div>
  );
}

export function BatchesPage() {
  const batches = useLiveQuery(() => db.productBatches.toArray(), []) || [];
  const products = useLiveQuery(() => db.products.toArray(), []) || [];
  const pMap = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);
  const rows = batches.map((b) => ({ ...b, productName: pMap.get(b.productId) || 'Product' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'batchNumber', header: 'Batch #', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'receivedQty', header: 'Received' },
    { accessorKey: 'remainingQty', header: 'Remaining', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'condition', header: 'Condition' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Batch & Expiry Tracking" description="Expired and quarantined batches are excluded from retail sales and service use." />
      <DataTable data={rows} columns={columns} title="Inventory Batches" exportFilename="poeage-batches" />
    </div>
  );
}

export function ConsumptionPage() {
  const consumption = useLiveQuery(() => db.productConsumption.toArray(), []) || [];
  const products = useLiveQuery(() => db.products.toArray(), []) || [];
  const services = useLiveQuery(() => db.services.toArray(), []) || [];
  const pMap = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);
  const sMap = useMemo(() => new Map(services.map((s) => [s.id, s.name])), [services]);
  const rows = consumption.map((c) => ({ ...c, productName: pMap.get(c.productId) || 'Product', serviceName: sMap.get(c.serviceId) || 'Service' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'serviceName', header: 'Service' },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'qty', header: 'Qty' },
    { accessorKey: 'totalCostPaise', header: 'Material Cost', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Product Consumption" description="Demonstration material usage estimates linked to completed services." />
      <DataTable data={rows} columns={columns} title="Product Consumption" exportFilename="poeage-consumption" />
    </div>
  );
}

export function StockTransfersPage() {
  const transfers = useLiveQuery(() => db.stockTransfers.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const products = useLiveQuery(() => db.products.toArray(), []) || [];
  const bMap = useMemo(() => new Map(branches.map((b) => [b.id, b.city])), [branches]);
  const pMap = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);
  const rows = transfers.map((t) => ({
    ...t,
    fromCity: bMap.get(t.fromBranchId) || '—',
    toCity: bMap.get(t.toBranchId) || '—',
    productName: pMap.get(t.productId) || 'Product',
  }));
  const receive = async (row: any) => {
    await db.stockTransfers.update(row.id, { status: 'Received', receivedQty: row.qty });
    toast.success(`Transfer ${row.refNumber} marked received`);
  };
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'fromCity', header: 'From' },
    { accessorKey: 'toCity', header: 'To' },
    { accessorKey: 'qty', header: 'Qty' },
    { accessorKey: 'transferDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status === 'In Transit' ? (
          <Button size="sm" variant="outline" onClick={() => receive(row.original)}>Receive</Button>
        ) : null,
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Multi-Branch Stock Transfers" description="Conserves total physical quantities across source, in-transit, and destination branches." />
      <DataTable data={rows} columns={columns} title="Stock Transfers" exportFilename="poeage-transfers" />
    </div>
  );
}

export function SuppliersPage() {
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) || [];
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs text-primary">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Supplier Name' },
    { accessorKey: 'contactPerson', header: 'Contact Person' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'paymentTerms', header: 'Terms' },
    { accessorKey: 'rating', header: 'Rating', cell: ({ getValue }) => `${String(getValue())}/5` },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Suppliers" description="Fictional supplier directory for beauty, grooming, and consumable replenishment." />
      <DataTable data={suppliers} columns={columns} title="Suppliers" exportFilename="poeage-suppliers" />
    </div>
  );
}

export function PurchaseOrdersPage() {
  const orders = useLiveQuery(() => db.purchaseOrders.toArray(), []) || [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) || [];
  const sMap = useMemo(() => new Map(suppliers.map((s) => [s.id, s.name])), [suppliers]);
  const rows = orders.map((o) => ({ ...o, supplierName: sMap.get(o.supplierId) || 'Supplier' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'PO #', cell: ({ getValue }) => <span className="ref-code text-xs text-primary">{String(getValue())}</span> },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'orderDate', header: 'Order Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'expectedDelivery', header: 'Expected', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'totalAmountPaise', header: 'Total', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Orders" description="Inventory balances increase only upon accepted goods receipt — never on PO creation." />
      <DataTable data={rows} columns={columns} title="Purchase Orders" exportFilename="poeage-purchase-orders" />
    </div>
  );
}

export function GoodsReceiptsPage() {
  const receipts = useLiveQuery(() => db.goodsReceipts.toArray(), []) || [];
  const products = useLiveQuery(() => db.products.toArray(), []) || [];
  const pMap = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);
  const rows = receipts.map((g) => ({ ...g, productName: pMap.get(g.productId) || 'Product' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'GRN #', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'batchNumber', header: 'Batch', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'acceptedQty', header: 'Accepted' },
    { accessorKey: 'rejectedQty', header: 'Rejected' },
    { accessorKey: 'receiptDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Goods Receipts" description="Accepted stock updates batch quantities; rejected goods remain outside available stock." />
      <DataTable data={rows} columns={columns} title="Goods Receipts" exportFilename="poeage-goods-receipts" />
    </div>
  );
}
