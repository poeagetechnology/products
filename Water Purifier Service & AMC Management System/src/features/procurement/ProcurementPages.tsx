import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { PackageCheck } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import type { GoodsReceipt, PurchaseOrder, PurchaseReturn, Supplier, SupplierPayment } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { Button, PageHeader, StatusBadge, CurrencyDisplay, DateDisplay } from '@/components/ui/primitives';
import { nowISO, todayISO, uid } from '@/utils/format';

export function SuppliersPage() {
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const columns: ColumnDef<Supplier>[] = [
    { accessorKey: 'supplierCode', header: 'Supplier ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.supplierCode}</span> },
    { accessorKey: 'name', header: 'Supplier Name', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'phone', header: 'Phone', cell: ({ row }) => <span className="font-mono text-xs">{row.original.phone}</span> },
    { accessorKey: 'paymentTerms', header: 'Terms' },
    { accessorKey: 'preferred', header: 'Preferred', cell: ({ row }) => (row.original.preferred ? <StatusBadge status="Active" /> : '—') },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Suppliers" description="Directory of demonstration purifier, filter, membrane and spare parts suppliers." />
      <DataTable data={suppliers} columns={columns} searchPlaceholder="Search suppliers..." exportTitle="Suppliers" />
    </div>
  );
}

export function PurchaseOrdersPage() {
  const orders = useLiveQuery(() => db.purchaseOrders.reverse().toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), []) ?? [];
  const supMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const whMap = new Map(warehouses.map((w) => [w.id, w.name]));

  const receivePO = async (po: PurchaseOrder) => {
    if (po.status === 'Fully Received' || po.status === 'Cancelled') return;
    const ts = nowISO();
    const grnCode = await nextRef('POEAGE-GRN');
    await db.transaction('rw', db.purchaseOrders, db.goodsReceipts, db.inventoryBalances, async () => {
      await db.goodsReceipts.add({
        id: uid(), grnNumber: grnCode, purchaseOrderId: po.id, supplierId: po.supplierId,
        warehouseId: po.warehouseId, receiptDate: todayISO(), supplierInvoiceRef: `SINV-${grnCode.slice(-4)}`,
        items: po.items.map((it) => ({
          productId: it.productId, orderedQty: it.orderedQty, receivedQty: it.orderedQty,
          acceptedQty: it.orderedQty, rejectedQty: 0, unitCostPaise: it.unitPricePaise,
        })),
        totalPaise: po.totalPaise, paidPaise: 0, status: 'Posted', createdAt: ts, updatedAt: ts,
      });
      for (const it of po.items) {
        const bal = await db.inventoryBalances.where('[productId+warehouseId]').equals([it.productId, po.warehouseId]).first();
        if (bal) {
          await db.inventoryBalances.update(bal.id, { onHandQty: bal.onHandQty + it.orderedQty, lastMovementDate: todayISO(), updatedAt: ts });
        }
      }
      await db.purchaseOrders.update(po.id, { status: 'Fully Received', updatedAt: ts });
    });
    await logActivity({ module: 'Goods Receipts', action: 'Posted', recordRef: grnCode, description: `Received PO ${po.poNumber} and updated warehouse stock.` });
    toast.success(`Posted ${grnCode} and updated stock`);
  };

  const columns: ColumnDef<PurchaseOrder>[] = [
    { accessorKey: 'poNumber', header: 'PO #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.poNumber}</span> },
    { id: 'supplier', header: 'Supplier', cell: ({ row }) => supMap.get(row.original.supplierId) || '—' },
    { id: 'wh', header: 'Warehouse', cell: ({ row }) => whMap.get(row.original.warehouseId) || '—' },
    { accessorKey: 'orderDate', header: 'Order Date', cell: ({ row }) => <DateDisplay date={row.original.orderDate} /> },
    { accessorKey: 'expectedDate', header: 'Expected', cell: ({ row }) => <DateDisplay date={row.original.expectedDate} /> },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => <CurrencyDisplay paise={row.original.totalPaise} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: 'actions', header: 'Action', enableSorting: false, cell: ({ row }) => !['Fully Received', 'Cancelled'].includes(row.original.status) && <Button variant="secondary" size="sm" onClick={() => receivePO(row.original)}><PackageCheck className="h-3.5 w-3.5" /> Receive</Button> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Orders" description="Manage supplier purchase orders. Inventory increases only when a Goods Receipt is posted." />
      <DataTable data={orders} columns={columns} searchPlaceholder="Search purchase orders..." exportTitle="Purchase Orders" />
    </div>
  );
}

export function GoodsReceiptsPage() {
  const grns = useLiveQuery(() => db.goodsReceipts.reverse().toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const supMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const columns: ColumnDef<GoodsReceipt>[] = [
    { accessorKey: 'grnNumber', header: 'GRN #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.grnNumber}</span> },
    { id: 'supplier', header: 'Supplier', cell: ({ row }) => supMap.get(row.original.supplierId) || '—' },
    { accessorKey: 'supplierInvoiceRef', header: 'Supplier Inv.' },
    { accessorKey: 'receiptDate', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.receiptDate} /> },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => <CurrencyDisplay paise={row.original.totalPaise} /> },
    { accessorKey: 'paidPaise', header: 'Paid', cell: ({ row }) => <CurrencyDisplay paise={row.original.paidPaise} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Goods Receipts" description="Posted inward goods receipts linked to purchase orders and inventory valuation." />
      <DataTable data={grns} columns={columns} searchPlaceholder="Search GRNs..." exportTitle="Goods Receipts" />
    </div>
  );
}

export function PurchaseReturnsPage() {
  const returns = useLiveQuery(() => db.purchaseReturns.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const supMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const columns: ColumnDef<PurchaseReturn>[] = [
    { accessorKey: 'returnNumber', header: 'Return #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.returnNumber}</span> },
    { id: 'supplier', header: 'Supplier', cell: ({ row }) => supMap.get(row.original.supplierId) || '—' },
    { accessorKey: 'quantity', header: 'Qty' },
    { accessorKey: 'creditAmountPaise', header: 'Credit Amount', cell: ({ row }) => <CurrencyDisplay paise={row.original.creditAmountPaise} /> },
    { accessorKey: 'returnDate', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.returnDate} /> },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Returns" description="Returns of received equipment and spare parts linked to supplier credit records." />
      <DataTable data={returns} columns={columns} searchPlaceholder="Search returns..." exportTitle="Purchase Returns" />
    </div>
  );
}

export function SupplierPaymentsPage() {
  const payments = useLiveQuery(() => db.supplierPayments.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const supMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const columns: ColumnDef<SupplierPayment>[] = [
    { accessorKey: 'paymentRef', header: 'Payment Ref', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.paymentRef}</span> },
    { id: 'supplier', header: 'Supplier', cell: ({ row }) => supMap.get(row.original.supplierId) || '—' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.date} /> },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <CurrencyDisplay paise={row.original.amountPaise} /> },
    { accessorKey: 'transactionRef', header: 'Reference', cell: ({ row }) => <span className="font-mono text-xs">{row.original.transactionRef || '—'}</span> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Supplier Payments" description="Simulated local bookkeeping payments allocated against supplier payables." />
      <DataTable data={payments} columns={columns} searchPlaceholder="Search supplier payments..." exportTitle="Supplier Payments" />
    </div>
  );
}
