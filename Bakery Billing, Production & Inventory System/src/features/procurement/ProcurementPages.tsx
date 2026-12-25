import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { PackageCheck } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { getRole } from '@/config/roles';
import { receivePurchaseOrderGoods } from '@/domain/workflows/bakeryWorkflows';
import { DataTable } from '@/components/data-table/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { GoodsReceipt, PurchaseOrder, Supplier, SupplierPayment } from '@/types/models';
import { formatCurrency, formatDate } from '@/utils/format';

export const SuppliersPage: React.FC = () => {
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const columns: ColumnDef<Supplier, any>[] = [
    { accessorKey: 'code', header: 'Code' },
    { accessorKey: 'name', header: 'Supplier Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'contactPerson', header: 'Contact' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'paymentTerms', header: 'Terms' },
    { accessorKey: 'outstandingBalance', header: 'Payable', cell: ({ getValue }) => <span className={`font-semibold tabular-nums ${getValue() > 0 ? 'text-[#c24148]' : 'text-app-secondary'}`}>{formatCurrency(getValue())}</span> },
    { accessorKey: 'active', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue() ? 'Active' : 'Closed'} /> },
  ];
  return (
    <div>
      <PageHeader title="Supplier Directory" description="Manage flour, dairy, chocolate, ingredient, packaging, and equipment vendor accounts." />
      <DataTable data={suppliers} columns={columns} exportTitle="Suppliers" />
    </div>
  );
};

export const PurchaseOrdersPage: React.FC<{ title?: string }> = ({ title = 'Purchase Orders' }) => {
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const roleDef = getRole(useAppStore((s) => s.activeRole));

  const handleReceive = async (po: PurchaseOrder) => {
    try {
      await receivePurchaseOrderGoods({ poId: po.id, userName: roleDef.defaultUser });
      toast.success(`Received goods for ${po.poNumber} and created inventory batches.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Goods receipt failed.');
    }
  };

  const columns: ColumnDef<PurchaseOrder, any>[] = [
    { accessorKey: 'poNumber', header: 'PO #' },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'orderDate', header: 'Order Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'expectedDate', header: 'Expected', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'totalAmount', header: 'Total', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    {
      id: 'act',
      header: 'Receive',
      cell: ({ row }) =>
        row.original.status !== 'Received' && row.original.status !== 'Cancelled' ? (
          <button
            type="button"
            onClick={() => handleReceive(row.original)}
            className="inline-flex items-center gap-1 rounded-md bg-primary-bakery px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
          >
            <PackageCheck className="h-3 w-3" /> Receive GRN
          </button>
        ) : (
          <span className="text-xs text-[#27805b]">Completed</span>
        ),
    },
  ];
  return (
    <div>
      <PageHeader title={title} description="Purchase commitments only increase available stock upon explicit Goods Receipt (GRN)." />
      <DataTable data={pos} columns={columns} exportTitle={title} />
    </div>
  );
};

export const GoodsReceiptPage: React.FC = () => {
  const grns = useLiveQuery(() => db.goodsReceipts.toArray(), []) ?? [];
  const columns: ColumnDef<GoodsReceipt, any>[] = [
    { accessorKey: 'grnNumber', header: 'GRN #' },
    { accessorKey: 'poNumber', header: 'PO Ref' },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'receivedDate', header: 'Received Date', cell: ({ getValue }) => formatDate(getValue()) },
    { id: 'items', header: 'Lines', accessorFn: (r) => r.items.length },
    { accessorKey: 'totalValue', header: 'Total Value', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
  ];
  return (
    <div>
      <PageHeader title="Goods Receipt Notes (GRN)" description="Traceable incoming supplier receipts linked to created raw material batches." />
      <DataTable data={grns} columns={columns} exportTitle="Goods Receipts" />
    </div>
  );
};

export const SupplierPaymentsPage: React.FC = () => {
  const spays = useLiveQuery(() => db.supplierPayments.toArray(), []) ?? [];
  const columns: ColumnDef<SupplierPayment, any>[] = [
    { accessorKey: 'paymentRef', header: 'Payment Ref' },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'poNumber', header: 'PO Ref' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
  ];
  return (
    <div>
      <PageHeader title="Supplier Payments & Payables" description="Simulated supplier settlements against received bills and purchase orders." />
      <DataTable data={spays} columns={columns} exportTitle="Supplier Payments" />
    </div>
  );
};
