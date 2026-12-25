import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Receipt } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { createId, nextReferenceCode } from '@/database/numbering';
import { useUIStore } from '@/stores/uiStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatINR } from '@/utils/currency';
import { daysFromNowISO, formatDate, todayISO } from '@/utils/dates';
import type { SalesOrder } from '@/types/erp';

export function SalesOrdersPage() {
  const { activeBranchId } = useUIStore();
  const data = useLiveQuery(async () => {
    const [orders, customers, invoices] = await Promise.all([
      db.salesOrders.toArray(),
      db.customers.toArray(),
      db.invoices.toArray(),
    ]);
    return { orders, customers, invoices };
  }, [], { orders: [], customers: [], invoices: [] });

  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);
  const invoicedOrderIds = useMemo(() => new Set(data.invoices.filter((i) => i.sourceType === 'SalesOrder' && i.sourceId).map((i) => i.sourceId!)), [data.invoices]);

  const filtered = useMemo(
    () => data.orders.filter((o) => activeBranchId === 'all' || o.branchId === activeBranchId).sort((a, b) => b.orderDate.localeCompare(a.orderDate)),
    [data.orders, activeBranchId],
  );

  const handleGenerateInvoice = async (so: SalesOrder) => {
    if (invoicedOrderIds.has(so.id)) {
      toast.info('An invoice has already been generated for this sales order.');
      return;
    }
    const invoiceCode = await nextReferenceCode('POEAGE-INV');
    const now = new Date().toISOString();
    await db.invoices.add({
      id: createId(),
      invoiceCode,
      type: 'Machinery Sale',
      customerId: so.customerId,
      branchId: so.branchId,
      sourceType: 'SalesOrder',
      sourceId: so.id,
      sourceCode: so.orderCode,
      invoiceDate: todayISO(),
      dueDate: daysFromNowISO(15),
      items: so.items,
      subtotalPaise: so.subtotalPaise,
      discountPaise: so.discountPaise,
      taxPaise: so.taxPaise,
      exchangeCreditPaise: so.exchangeCreditPaise,
      roundOffPaise: 0,
      totalPaise: so.totalPaise,
      paidPaise: 0,
      creditNotePaise: 0,
      paymentTerms: so.paymentTerms,
      status: 'Unpaid',
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Generated invoice ${invoiceCode} from ${so.orderCode}`);
  };

  const columns: ColumnDef<SalesOrder, any>[] = [
    { accessorKey: 'orderCode', header: 'Order #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'orderDate', header: 'Order Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'expectedDeliveryDate', header: 'Expected Delivery', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'totalPaise', header: 'Order Total', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Billing',
      enableHiding: false,
      cell: ({ row }) =>
        invoicedOrderIds.has(row.original.id) ? (
          <span className="text-[11px] text-[#15803D] font-semibold">Invoiced</span>
        ) : (
          <button
            type="button"
            onClick={() => handleGenerateInvoice(row.original)}
            className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-surface px-2 py-1 text-[11px] font-semibold hover:bg-surface-secondary"
          >
            <Receipt className="h-3 w-3" /> Invoice
          </button>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Sales Orders" subtitle="Track confirmed machinery orders, fulfilment status, and one-click invoice generation." />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search order #, customer…" exportFilename="poeage-agromach-sales-orders" exportTitle="Sales Orders" />
    </div>
  );
}
