import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { calculateAvailableInventory } from '@/domain/finance/financeEngine';
import type {
  GoodsReceipt,
  InventoryBalance,
  JobWorkOrder,
  MaterialIssue,
  MaterialRequest,
  MaterialReservation,
  PurchaseOrder,
  PurchaseRequest,
  PurchaseReturn,
  StockAdjustment,
  StockTransfer,
  Supplier,
  SupplierPayment,
} from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR } from '@/utils/format';

export function InventoryPage() {
  const balances = useLiveQuery(() => db.inventoryBalances.toArray(), []) ?? [];
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), []) ?? [];
  const whMap = new Map(warehouses.map((w) => [w.id, w.name]));

  const columns: ColumnDef<InventoryBalance, unknown>[] = [
    { accessorKey: 'itemCode', header: 'Code', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'itemName', header: 'Item Name' },
    { id: 'warehouse', header: 'Location', accessorFn: (r) => whMap.get(r.warehouseId) ?? '—' },
    { accessorKey: 'lotOrBatch', header: 'Lot / Batch', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'onHandQty', header: 'On Hand', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'reservedQty', header: 'Reserved', cell: ({ getValue }) => <span className="font-tabular text-amber-700 dark:text-amber-400">{String(getValue())}</span> },
    { accessorKey: 'qualityHoldQty', header: 'Hold', cell: ({ getValue }) => <span className="font-tabular text-violet-700 dark:text-violet-400">{String(getValue())}</span> },
    { id: 'available', header: 'Available', accessorFn: (r) => calculateAvailableInventory(r), cell: ({ getValue }) => <span className="font-tabular font-bold text-emerald-700 dark:text-emerald-400">{String(getValue())}</span> },
    { id: 'value', header: 'Value (INR)', accessorFn: (r) => Math.round(r.onHandQty * r.avgUnitCostPaise), cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number, true)}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Warehouse Inventory" subtitle="Multi-location balances clearly separating On-Hand, Reserved, Quality Hold, and Eligible Available stock." />
      <DataTable data={balances as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-inventory" exportTitle="Warehouse Inventory" />
    </div>
  );
}

export function ReservationsPage() {
  const rows = useLiveQuery(() => db.materialReservations.toArray(), []) ?? [];
  const columns: ColumnDef<MaterialReservation, unknown>[] = [
    { accessorKey: 'reservationNumber', header: 'Res. #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'sourceNumber', header: 'Order Ref', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'itemName', header: 'Material / Product' },
    { accessorKey: 'lotOrBatch', header: 'Lot', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'reservedQty', header: 'Reserved', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'consumedQty', header: 'Consumed', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Material Reservations" subtitle="Eligible inventory reserved against production orders and sales requirements." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-reservations" exportTitle="Material Reservations" />
    </div>
  );
}

export function MaterialRequestsPage() {
  const rows = useLiveQuery(() => db.materialRequests.toArray(), []) ?? [];
  const columns: ColumnDef<MaterialRequest, unknown>[] = [
    { accessorKey: 'requestNumber', header: 'MR #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'materialName', header: 'Material' },
    { accessorKey: 'requiredQty', header: 'Required', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'issuedQty', header: 'Issued', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'requiredDate', header: 'Required Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'requestedBy', header: 'Requested By' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Material Requests" subtitle="Shop floor material requisitions linked to production orders." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-material-requests" exportTitle="Material Requests" />
    </div>
  );
}

export function MaterialIssuesPage() {
  const rows = useLiveQuery(() => db.materialIssues.toArray(), []) ?? [];
  const columns: ColumnDef<MaterialIssue, unknown>[] = [
    { accessorKey: 'issueNumber', header: 'Issue #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'type', header: 'Type', cell: ({ getValue }) => <span className="uppercase text-[10px] font-semibold px-1.5 py-0.5 rounded bg-secondary">{String(getValue())}</span> },
    { accessorKey: 'materialName', header: 'Material' },
    { accessorKey: 'lotOrBatch', header: 'Lot', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'quantity', header: 'Qty', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'unitCostPaise', header: 'Unit Cost', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number)}</span> },
    { accessorKey: 'issueDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue() as string) },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Material Issues & Returns" subtitle="Lot-allocated production floor material issues and unconsumed returns." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-material-issues" exportTitle="Material Issues & Returns" />
    </div>
  );
}

export function StockTransfersPage() {
  const rows = useLiveQuery(() => db.stockTransfers.toArray(), []) ?? [];
  const columns: ColumnDef<StockTransfer, unknown>[] = [
    { accessorKey: 'transferNumber', header: 'Transfer #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'itemName', header: 'Item' },
    { accessorKey: 'lotOrBatch', header: 'Lot', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'quantity', header: 'Qty', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'transferDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Stock Transfers" subtitle="Controlled warehouse-to-warehouse and plant-to-plant stock movement log." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-transfers" exportTitle="Stock Transfers" />
    </div>
  );
}

export function StockAdjustmentsPage() {
  const rows = useLiveQuery(() => db.stockAdjustments.toArray(), []) ?? [];
  const columns: ColumnDef<StockAdjustment, unknown>[] = [
    { accessorKey: 'adjustmentNumber', header: 'Adj #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'itemName', header: 'Item' },
    { accessorKey: 'qtyDelta', header: 'Delta', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Stock Adjustments" subtitle="Approved inventory discrepancy corrections with reversal support." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-adjustments" exportTitle="Stock Adjustments" />
    </div>
  );
}

export function SuppliersPage() {
  const rows = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const columns: ColumnDef<Supplier, unknown>[] = [
    { accessorKey: 'supplierCode', header: 'Code', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Supplier Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'leadTimeDays', header: 'Lead (d)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'rating', header: 'Rating', cell: ({ getValue }) => <span className="font-tabular font-medium">{String(getValue())} / 5</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Suppliers" subtitle="Raw material, component, consumable, tooling suppliers and subcontractors." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-suppliers" exportTitle="Suppliers Directory" />
    </div>
  );
}

export function PurchaseRequestsPage() {
  const rows = useLiveQuery(() => db.purchaseRequests.toArray(), []) ?? [];
  const columns: ColumnDef<PurchaseRequest, unknown>[] = [
    { accessorKey: 'prNumber', header: 'PR #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'materialName', header: 'Material' },
    { accessorKey: 'quantity', header: 'Qty', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'sourceDemand', header: 'Source' },
    { accessorKey: 'requiredDate', header: 'Req. Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Requests" subtitle="Generated from MRP recommendations, low-stock alerts, and production needs." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-purchase-requests" exportTitle="Purchase Requests" />
    </div>
  );
}

export function PurchaseOrdersPage() {
  const rows = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const supMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const columns: ColumnDef<PurchaseOrder, unknown>[] = [
    { accessorKey: 'poNumber', header: 'PO #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'supplier', header: 'Supplier', accessorFn: (r) => supMap.get(r.supplierId) ?? '—' },
    { accessorKey: 'orderDate', header: 'Order Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'expectedDeliveryDate', header: 'Expected', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'totalPaise', header: 'Total (INR)', cell: ({ getValue }) => <span className="font-tabular font-medium">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Orders" subtitle="Supplier orders — available stock only increases after Goods Receipts are posted." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-purchase-orders" exportTitle="Purchase Orders" statusFilterKey="status" statusOptions={['Draft', 'Pending Approval', 'Approved', 'Ordered', 'Partially Received', 'Fully Received', 'Cancelled']} />
    </div>
  );
}

export function GoodsReceiptsPage() {
  const rows = useLiveQuery(() => db.goodsReceipts.toArray(), []) ?? [];
  const columns: ColumnDef<GoodsReceipt, unknown>[] = [
    { accessorKey: 'grnNumber', header: 'GRN #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'materialName', header: 'Material' },
    { accessorKey: 'lotNumber', header: 'Lot #', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'receivedQty', header: 'Received', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'totalCostPaise', header: 'Value', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'receiptDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'inspectionStatus', header: 'QC Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Goods Receipts (GRN)" subtitle="Material receipts linked to POs, lot numbers, and incoming quality inspection." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-grn" exportTitle="Goods Receipts" />
    </div>
  );
}

export function PurchaseReturnsPage() {
  const rows = useLiveQuery(() => db.purchaseReturns.toArray(), []) ?? [];
  const columns: ColumnDef<PurchaseReturn, unknown>[] = [
    { accessorKey: 'returnNumber', header: 'Return #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'materialName', header: 'Material' },
    { accessorKey: 'returnQty', header: 'Qty', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'creditAmountPaise', header: 'Credit', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Returns" subtitle="Supplier returns linked to original goods receipts and lot references." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-purchase-returns" exportTitle="Purchase Returns" />
    </div>
  );
}

export function SupplierPaymentsPage() {
  const rows = useLiveQuery(() => db.supplierPayments.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const supMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const columns: ColumnDef<SupplierPayment, unknown>[] = [
    { accessorKey: 'paymentNumber', header: 'Payment #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'supplier', header: 'Supplier', accessorFn: (r) => supMap.get(r.supplierId) ?? '—' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-tabular font-medium">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Supplier Payments" subtitle="Simulated local supplier payment vouchers and payable allocations." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-supplier-payments" exportTitle="Supplier Payments" />
    </div>
  );
}

/* ===================== SUBCONTRACTING ===================== */
export function JobWorkOrdersPage() {
  const rows = useLiveQuery(() => db.jobWorkOrders.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const supMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const columns: ColumnDef<JobWorkOrder, unknown>[] = [
    { accessorKey: 'jwNumber', header: 'JW #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'sub', header: 'Subcontractor', accessorFn: (r) => supMap.get(r.subcontractorId) ?? '—' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'materialSentName', header: 'Material Sent' },
    { accessorKey: 'sentQty', header: 'Sent', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'receivedOutputQty', header: 'Received', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { id: 'held', header: 'Pending Ext.', accessorFn: (r) => Math.max(0, r.sentQty - r.receivedOutputQty - r.returnedUnusedQty - r.recordedLossQty), cell: ({ getValue }) => <span className="font-tabular font-semibold">{String(getValue())}</span> },
    { accessorKey: 'serviceCostPaise', header: 'Service Cost', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Subcontracting & Job Work Orders" subtitle="Track material held externally, processed receipts, unused returns, and balanced quantity reconciliation." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-job-work" exportTitle="Job Work Orders" />
    </div>
  );
}

export const SubcontractMaterialsPage = JobWorkOrdersPage;
export const JobWorkReceiptsPage = JobWorkOrdersPage;
export function SubcontractorsPage() {
  const rows = useLiveQuery(() => db.suppliers.where('category').equals('Subcontractor').toArray(), []) ?? [];
  const columns: ColumnDef<Supplier, unknown>[] = [
    { accessorKey: 'supplierCode', header: 'Code', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Subcontractor' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'leadTimeDays', header: 'Lead (d)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'rating', header: 'Rating' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Subcontractor Directory" subtitle="External machining, surface finishing, fabrication, and assembly partners." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-subcontractors" exportTitle="Subcontractors" />
    </div>
  );
}
