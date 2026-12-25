import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { calculateAvailablePartQty } from '@/domain/calculations';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatINR } from '@/utils/currency';
import { formatDate } from '@/utils/dates';
import type {
  GoodsReceipt,
  InventoryBalance,
  MaterialIssue,
  MaterialRequest,
  MechanicStockAssignment,
  Product,
  PurchaseOrder,
  PurchaseReturn,
  StockAdjustment,
  StockTransfer,
  Supplier,
  SupplierPayment,
} from '@/types/erp';

export function SparePartsPage() {
  const rows = useLiveQuery(() => db.products.where('type').equals('spare_part').toArray(), [], []);
  const columns: ColumnDef<Product, any>[] = [
    { accessorKey: 'sku', header: 'SKU', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Part Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'model', header: 'Part #', cell: ({ getValue }) => <span className="font-mono text-[12px]">{String(getValue())}</span> },
    { accessorKey: 'unit', header: 'Unit' },
    { accessorKey: 'purchasePricePaise', header: 'Purchase Cost', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'sellingPricePaise', header: 'Selling Price', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'reorderLevel', header: 'Min Stock', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'active', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue() ? 'Active' : 'Inactive'} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Spare Parts Catalogue" subtitle="Agricultural machinery spare parts with explicitly maintained compatibility references." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search SKU, part name, number…" exportFilename="poeage-agromach-spare-parts" exportTitle="Spare Parts Catalogue" />
    </div>
  );
}

export function WarehouseInventoryPage() {
  const { activeBranchId } = useUIStore();
  const data = useLiveQuery(async () => {
    const [balances, products, warehouses] = await Promise.all([
      db.inventoryBalances.toArray(),
      db.products.toArray(),
      db.warehouses.toArray(),
    ]);
    return { balances, products, warehouses };
  }, [], { balances: [], products: [], warehouses: [] });

  const prodMap = useMemo(() => new Map(data.products.map((p) => [p.id, p])), [data.products]);
  const whMap = useMemo(() => new Map(data.warehouses.map((w) => [w.id, w.name])), [data.warehouses]);
  const filtered = useMemo(
    () => data.balances.filter((b) => activeBranchId === 'all' || b.branchId === activeBranchId),
    [data.balances, activeBranchId],
  );

  const columns: ColumnDef<InventoryBalance, any>[] = [
    { id: 'sku', header: 'SKU', accessorFn: (r) => prodMap.get(r.productId)?.sku ?? '—', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { id: 'product', header: 'Part Name', accessorFn: (r) => prodMap.get(r.productId)?.name ?? '—' },
    { accessorKey: 'warehouseId', header: 'Warehouse', cell: ({ getValue }) => whMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'onHandQty', header: 'On Hand', cell: ({ getValue }) => <span className="tabular-nums font-medium">{String(getValue())}</span> },
    { accessorKey: 'reservedQty', header: 'Reserved', cell: ({ getValue }) => <span className="tabular-nums text-text-secondary">{String(getValue())}</span> },
    { id: 'available', header: 'Available', accessorFn: (r) => calculateAvailablePartQty(r), cell: ({ getValue, row }) => {
      const val = Number(getValue());
      const min = prodMap.get(row.original.productId)?.reorderLevel ?? 0;
      return <span className={`tabular-nums font-bold ${val < min ? 'text-[#DC2626]' : 'text-[#15803D]'}`}>{val}</span>;
    }},
    { accessorKey: 'avgCostPaise', header: 'Weighted Avg Cost', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { id: 'value', header: 'Stock Value', accessorFn: (r) => r.onHandQty * r.avgCostPaise, cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Warehouse Inventory" subtitle="Multi-warehouse spare parts balances with weighted-average costing and live reorder alerts." />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search SKU, part, warehouse…" exportFilename="poeage-agromach-inventory" exportTitle="Warehouse Inventory" />
    </div>
  );
}

export function MechanicStockPage() {
  const data = useLiveQuery(async () => {
    const [rows, emps, products] = await Promise.all([db.mechanicStock.toArray(), db.employees.toArray(), db.products.toArray()]);
    return { rows, emps, products };
  }, [], { rows: [], emps: [], products: [] });
  const empMap = useMemo(() => new Map(data.emps.map((e) => [e.id, e.name])), [data.emps]);
  const prodMap = useMemo(() => new Map(data.products.map((p) => [p.id, p.name])), [data.products]);
  const columns: ColumnDef<MechanicStockAssignment, any>[] = [
    { accessorKey: 'mechanicId', header: 'Mechanic / Tech', cell: ({ getValue }) => empMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'productId', header: 'Spare Part', cell: ({ getValue }) => prodMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'assignedQty', header: 'Assigned', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'consumedQty', header: 'Consumed', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'returnedQty', header: 'Returned', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { id: 'avail', header: 'Held Available', accessorFn: (r) => Math.max(0, r.assignedQty - r.consumedQty - r.returnedQty - r.reservedQty), cell: ({ getValue }) => <span className="tabular-nums font-bold text-primary">{String(getValue())}</span> },
    { accessorKey: 'lastReplenishmentAt', header: 'Last Replenished', cell: ({ getValue }) => formatDate(String(getValue())) },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Mechanic Stock" subtitle="Technician-held spare parts ledger separating issued stock from actual job consumption." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search mechanic, part…" exportFilename="poeage-agromach-mechanic-stock" exportTitle="Mechanic Stock" />
    </div>
  );
}

export function MaterialRequestsPage() {
  const data = useLiveQuery(async () => {
    const [rows, products] = await Promise.all([db.materialRequests.toArray(), db.products.toArray()]);
    return { rows, products };
  }, [], { rows: [], products: [] });
  const prodMap = useMemo(() => new Map(data.products.map((p) => [p.id, p.name])), [data.products]);
  const columns: ColumnDef<MaterialRequest, any>[] = [
    { accessorKey: 'requestCode', header: 'Request #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'referenceCode', header: 'Job / Ref', cell: ({ getValue }) => <span className="font-mono text-[12px]">{String(getValue() ?? '—')}</span> },
    { accessorKey: 'productId', header: 'Part', cell: ({ getValue }) => prodMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'quantity', header: 'Requested', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'issuedQty', header: 'Issued', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'requiredDate', header: 'Required Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Material Requests" subtitle="Spare parts requisitions from workshop jobs and field technicians." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search request #, part…" exportFilename="poeage-agromach-material-requests" exportTitle="Material Requests" />
    </div>
  );
}

export function MaterialIssuesPage() {
  const data = useLiveQuery(async () => {
    const [rows, products] = await Promise.all([db.materialIssues.toArray(), db.products.toArray()]);
    return { rows, products };
  }, [], { rows: [], products: [] });
  const prodMap = useMemo(() => new Map(data.products.map((p) => [p.id, p.name])), [data.products]);
  const columns: ColumnDef<MaterialIssue, any>[] = [
    { accessorKey: 'issueCode', header: 'Ref #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'type', header: 'Type', cell: ({ getValue }) => <StatusBadge status={getValue() === 'Return' ? 'Received' : 'Issued'} /> },
    { accessorKey: 'targetCode', header: 'Job Card', cell: ({ getValue }) => <span className="font-mono text-[12px]">{String(getValue())}</span> },
    { accessorKey: 'productId', header: 'Part', cell: ({ getValue }) => prodMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'quantity', header: 'Qty', cell: ({ getValue }) => <span className="tabular-nums font-medium">{String(getValue())}</span> },
    { accessorKey: 'issuedDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'byUser', header: 'Recorded By' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Material Issues & Returns" subtitle="Transactional spare parts issues and unused material returns." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search issue #, job, part…" exportFilename="poeage-agromach-material-issues" exportTitle="Material Issues & Returns" />
    </div>
  );
}

export function StockTransfersPage() {
  const data = useLiveQuery(async () => {
    const [rows, whs, products] = await Promise.all([db.stockTransfers.toArray(), db.warehouses.toArray(), db.products.toArray()]);
    return { rows, whs, products };
  }, [], { rows: [], whs: [], products: [] });
  const whMap = useMemo(() => new Map(data.whs.map((w) => [w.id, w.name])), [data.whs]);
  const prodMap = useMemo(() => new Map(data.products.map((p) => [p.id, p.name])), [data.products]);
  const columns: ColumnDef<StockTransfer, any>[] = [
    { accessorKey: 'transferCode', header: 'Transfer #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'fromWarehouseId', header: 'From', cell: ({ getValue }) => whMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'toWarehouseId', header: 'To', cell: ({ getValue }) => whMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'productId', header: 'Product', cell: ({ getValue }) => prodMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'quantity', header: 'Qty', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'dispatchDate', header: 'Dispatch', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Stock Transfers" subtitle="Inter-branch stockyard and warehouse movement tracking." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search transfer #, warehouse…" exportFilename="poeage-agromach-transfers" exportTitle="Stock Transfers" />
    </div>
  );
}

export function StockAdjustmentsPage() {
  const data = useLiveQuery(async () => {
    const [rows, products] = await Promise.all([db.stockAdjustments.toArray(), db.products.toArray()]);
    return { rows, products };
  }, [], { rows: [], products: [] });
  const prodMap = useMemo(() => new Map(data.products.map((p) => [p.id, p.name])), [data.products]);
  const approve = async (adj: StockAdjustment) => {
    await db.stockAdjustments.update(adj.id, { status: 'Approved', approvedBy: 'Demo Admin', updatedAt: new Date().toISOString() });
    toast.success(`${adj.adjustmentCode} approved`);
  };
  const columns: ColumnDef<StockAdjustment, any>[] = [
    { accessorKey: 'adjustmentCode', header: 'Adj #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'productId', header: 'Product', cell: ({ getValue }) => prodMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'quantityDelta', header: 'Delta', cell: ({ getValue }) => <span className={`tabular-nums font-bold ${Number(getValue()) < 0 ? 'text-[#DC2626]' : 'text-[#15803D]'}`}>{Number(getValue()) > 0 ? `+${getValue()}` : String(getValue())}</span> },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'adjustmentDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { id: 'actions', header: 'Action', enableHiding: false, cell: ({ row }) => row.original.status === 'Pending' ? <button type="button" onClick={() => approve(row.original)} className="rounded-[6px] bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary">Approve</button> : null },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Stock Adjustments" subtitle="Controlled discrepancy and damaged-item adjustments requiring approval." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search adjustment #, reason…" exportFilename="poeage-agromach-adjustments" exportTitle="Stock Adjustments" />
    </div>
  );
}

export function SuppliersPage() {
  const rows = useLiveQuery(() => db.suppliers.toArray(), [], []);
  const columns: ColumnDef<Supplier, any>[] = [
    { accessorKey: 'supplierCode', header: 'Code', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Supplier Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'contactPerson', header: 'Contact' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'paymentTerms', header: 'Terms' },
    { accessorKey: 'leadTimeDays', header: 'Lead Time', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())} d</span> },
    { accessorKey: 'preferred', header: 'Tier', cell: ({ getValue }) => <StatusBadge status={getValue() ? 'Active' : 'Inactive'} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Suppliers" subtitle="Agricultural machinery, implements, spare parts, and consumables suppliers." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search supplier, category, city…" exportFilename="poeage-agromach-suppliers" exportTitle="Suppliers" />
    </div>
  );
}

export function PurchaseOrdersPage() {
  const data = useLiveQuery(async () => {
    const [rows, suppliers] = await Promise.all([db.purchaseOrders.toArray(), db.suppliers.toArray()]);
    return { rows, suppliers };
  }, [], { rows: [], suppliers: [] });
  const supMap = useMemo(() => new Map(data.suppliers.map((s) => [s.id, s.name])), [data.suppliers]);
  const columns: ColumnDef<PurchaseOrder, any>[] = [
    { accessorKey: 'poCode', header: 'PO #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'supplierId', header: 'Supplier', cell: ({ getValue }) => supMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'orderDate', header: 'Order Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'expectedDate', header: 'Expected', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'totalPaise', header: 'PO Total', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Orders" subtitle="Procurement orders. Stock increases only when Goods Receipts are posted." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search PO #, supplier…" exportFilename="poeage-agromach-purchase-orders" exportTitle="Purchase Orders" />
    </div>
  );
}

export function GoodsReceiptsPage() {
  const data = useLiveQuery(async () => {
    const [rows, suppliers, pos] = await Promise.all([db.goodsReceipts.toArray(), db.suppliers.toArray(), db.purchaseOrders.toArray()]);
    return { rows, suppliers, pos };
  }, [], { rows: [], suppliers: [], pos: [] });
  const supMap = useMemo(() => new Map(data.suppliers.map((s) => [s.id, s.name])), [data.suppliers]);
  const poMap = useMemo(() => new Map(data.pos.map((p) => [p.id, p.poCode])), [data.pos]);
  const columns: ColumnDef<GoodsReceipt, any>[] = [
    { accessorKey: 'grnCode', header: 'GRN #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'purchaseOrderId', header: 'PO #', cell: ({ getValue }) => <span className="font-mono text-[12px]">{poMap.get(String(getValue())) ?? '—'}</span> },
    { accessorKey: 'supplierId', header: 'Supplier', cell: ({ getValue }) => supMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'supplierInvoiceRef', header: 'Supplier Inv Ref', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue() ?? '—')}</span> },
    { accessorKey: 'receiptDate', header: 'Received Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'totalValuePaise', header: 'Receipt Value', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Goods Receipts" subtitle="Posted warehouse receipts updating inventory valuation and supplier payables." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search GRN #, PO #, supplier…" exportFilename="poeage-agromach-grn" exportTitle="Goods Receipts" />
    </div>
  );
}

export function PurchaseReturnsPage() {
  const data = useLiveQuery(async () => {
    const [rows, suppliers] = await Promise.all([db.purchaseReturns.toArray(), db.suppliers.toArray()]);
    return { rows, suppliers };
  }, [], { rows: [], suppliers: [] });
  const supMap = useMemo(() => new Map(data.suppliers.map((s) => [s.id, s.name])), [data.suppliers]);
  const columns: ColumnDef<PurchaseReturn, any>[] = [
    { accessorKey: 'returnCode', header: 'Return #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'supplierId', header: 'Supplier', cell: ({ getValue }) => supMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'quantity', header: 'Qty', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'creditAmountPaise', header: 'Credit Amount', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Returns" subtitle="Supplier return records and corresponding credit adjustments." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search return #, supplier…" exportFilename="poeage-agromach-purchase-returns" exportTitle="Purchase Returns" />
    </div>
  );
}

export function SupplierPaymentsPage() {
  const data = useLiveQuery(async () => {
    const [rows, suppliers] = await Promise.all([db.supplierPayments.toArray(), db.suppliers.toArray()]);
    return { rows, suppliers };
  }, [], { rows: [], suppliers: [] });
  const supMap = useMemo(() => new Map(data.suppliers.map((s) => [s.id, s.name])), [data.suppliers]);
  const columns: ColumnDef<SupplierPayment, any>[] = [
    { accessorKey: 'paymentCode', header: 'Payment #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'supplierId', header: 'Supplier', cell: ({ getValue }) => supMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'reference', header: 'Reference', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue() ?? '—')}</span> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Supplier Payments" subtitle="Simulated supplier payable settlements (no real bank or payment gateway integration)." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search payment #, supplier…" exportFilename="poeage-agromach-supplier-payments" exportTitle="Supplier Payments" />
    </div>
  );
}
