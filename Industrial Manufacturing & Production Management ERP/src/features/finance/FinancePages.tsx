import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { IndianRupee, TrendingUp, Wallet, Receipt } from 'lucide-react';
import { db } from '@/database/db';
import { calculateProductionOrderCosting, getInvoiceAgingBucket } from '@/domain/finance/financeEngine';
import type { CustomerPayment, DeliveryChallan, DispatchSchedule, Expense, Invoice, ProductionOrder } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader, KpiCard } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR, formatINRCompact, formatPercent } from '@/utils/format';

export function DispatchPage() {
  const rows = useLiveQuery(() => db.dispatchSchedules.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const custMap = new Map(customers.map((c) => [c.id, c.companyName]));
  const prodMap = new Map(products.map((p) => [p.id, p.name]));

  const columns: ColumnDef<DispatchSchedule, unknown>[] = [
    { accessorKey: 'dispatchNumber', header: 'Dispatch #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'customer', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) ?? '—' },
    { id: 'product', header: 'Product', accessorFn: (r) => prodMap.get(r.productId) ?? '—' },
    { accessorKey: 'requiredQty', header: 'Required', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'allocatedQty', header: 'Allocated', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'batchNumber', header: 'Batch', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'scheduledDate', header: 'Scheduled', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Dispatch Planning" subtitle="Allocate quality-released finished goods to customer delivery commitments." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-dispatch" exportTitle="Dispatch Planning" />
    </div>
  );
}

export function DeliveryChallansPage() {
  const rows = useLiveQuery(() => db.deliveryChallans.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = new Map(customers.map((c) => [c.id, c.companyName]));

  const columns: ColumnDef<DeliveryChallan, unknown>[] = [
    { accessorKey: 'challanNumber', header: 'Challan #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'customer', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) ?? '—' },
    { accessorKey: 'dispatchDate', header: 'Dispatch Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'totalCogsPaise', header: 'COGS Snapshot', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'transportRef', header: 'Transport Ref', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Delivery Challans" subtitle="Posted dispatch documents preserving batch traceability and cost of goods sold snapshots." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-delivery-challans" exportTitle="Delivery Challans" />
    </div>
  );
}

export function InvoicesPage() {
  const rows = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = new Map(customers.map((c) => [c.id, c.companyName]));

  const columns: ColumnDef<Invoice, unknown>[] = [
    { accessorKey: 'invoiceNumber', header: 'Invoice #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'customer', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) ?? '—' },
    { accessorKey: 'invoiceDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'totalPaise', header: 'Total (INR)', cell: ({ getValue }) => <span className="font-tabular font-medium">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'paidPaise', header: 'Paid', cell: ({ getValue }) => <span className="font-tabular text-emerald-700 dark:text-emerald-400">{formatINR(getValue() as number, true)}</span> },
    { id: 'balance', header: 'Balance', accessorFn: (r) => Math.max(0, r.totalPaise - r.paidPaise - r.creditPaise), cell: ({ getValue }) => <span className="font-tabular font-semibold">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Invoices" subtitle="Simulated commercial invoices calculated in integer paise with deterministic rounding." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-invoices" exportTitle="Invoices" statusFilterKey="status" statusOptions={['Draft', 'Issued', 'Unpaid', 'Partially Paid', 'Paid', 'Overdue', 'Voided']} />
    </div>
  );
}

export function PaymentsPage() {
  const rows = useLiveQuery(() => db.customerPayments.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = new Map(customers.map((c) => [c.id, c.companyName]));

  const columns: ColumnDef<CustomerPayment, unknown>[] = [
    { accessorKey: 'paymentNumber', header: 'Payment #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'customer', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) ?? '—' },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-tabular font-medium">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'refPlaceholder', header: 'Reference', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Customer Payments" subtitle="Recorded customer receipts — kept strictly separate from invoiced revenue." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-payments" exportTitle="Customer Payments" />
    </div>
  );
}

export function CollectionsPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = new Map(customers.map((c) => [c.id, c.companyName]));

  const agingRows = invoices
    .map((inv) => {
      const a = getInvoiceAgingBucket(inv);
      return {
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        customer: custMap.get(inv.customerId) ?? '—',
        dueDate: inv.dueDate,
        totalPaise: inv.totalPaise,
        paidPaise: inv.paidPaise,
        outstandingPaise: a.outstandingPaise,
        overdueDays: a.overdueDays,
        bucket: a.bucket,
      };
    })
    .filter((r) => r.outstandingPaise > 0);

  const columns: ColumnDef<(typeof agingRows)[number], unknown>[] = [
    { accessorKey: 'invoiceNumber', header: 'Invoice #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'customer', header: 'Customer' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'outstandingPaise', header: 'Outstanding', cell: ({ getValue }) => <span className="font-tabular font-semibold">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'overdueDays', header: 'Overdue (d)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'bucket', header: 'Aging Bucket', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Outstanding Collections & Aging" subtitle="Receivable aging across Not Due, 1–30, 31–60, 61–90, and 90+ days buckets." />
      <DataTable data={agingRows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-collections-aging" exportTitle="Outstanding Collections" />
    </div>
  );
}

export function ExpensesPage() {
  const rows = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const columns: ColumnDef<Expense, unknown>[] = [
    { accessorKey: 'expenseNumber', header: 'Exp #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'category', header: 'Category' },
    { id: 'type', header: 'Cost Class', accessorFn: (r) => (r.isDirectProductionCost ? 'Direct Production' : 'Operating Overhead') },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-tabular font-medium">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'approvalStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Expenses" subtitle="Direct production expenses separated from general operating overheads." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-expenses" exportTitle="Expenses" />
    </div>
  );
}

export function ProductionCostingPage() {
  const orders = useLiveQuery(() => db.productionOrders.toArray(), []) ?? [];
  const rows = orders.map((po) => {
    const c = calculateProductionOrderCosting(po);
    return {
      id: po.id,
      orderNumber: po.orderNumber,
      plannedQty: po.plannedQty,
      acceptedQty: po.acceptedQty,
      plannedCostPaise: po.plannedCostPaise,
      totalActualPaise: c.totalActualPaise,
      unitCostPaise: c.unitCostPaise,
      variancePercent: c.variancePercent,
      status: po.status,
    };
  });
  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'orderNumber', header: 'Order #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'plannedQty', header: 'Planned', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'acceptedQty', header: 'Accepted', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'plannedCostPaise', header: 'Planned Cost', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'totalActualPaise', header: 'Recorded Cost', cell: ({ getValue }) => <span className="font-tabular font-medium">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'unitCostPaise', header: 'Unit Cost', cell: ({ getValue }) => <span className="font-tabular">{(getValue() as number) > 0 ? formatINR(getValue() as number) : '—'}</span> },
    { accessorKey: 'variancePercent', header: 'Variance', cell: ({ getValue }) => <span className="font-tabular">{formatPercent(getValue() as number)}</span> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Production Costing" subtitle="Planned vs. recorded material, labour, machine, subcontract, overhead, rework, and scrap cost breakdown." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-production-costing" exportTitle="Production Costing" />
    </div>
  );
}

export function ProfitabilityPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.customerPayments.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];

  const revenue = invoices.reduce((s, i) => s + i.totalPaise, 0);
  const cogs = invoices.reduce((s, i) => s + i.totalCogsPaise, 0);
  const grossContribution = revenue - cogs;
  const opEx = expenses.filter((e) => !e.isDirectProductionCost && e.approvalStatus === 'Posted').reduce((s, e) => s + e.amountPaise, 0);
  const collections = payments.filter((p) => p.status === 'Posted').reduce((s, p) => s + p.amountPaise, 0);
  const receivables = invoices.reduce((s, i) => s + Math.max(0, i.totalPaise - i.paidPaise - i.creditPaise), 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Manufacturing Profitability"
        subtitle="Demonstration management accounts — clearly separates invoiced revenue, COGS, collections, and operating overheads. Not audited statements."
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard label="Invoiced Revenue" value={formatINRCompact(revenue)} icon={<IndianRupee className="h-4 w-4" />} tone="blue" />
        <KpiCard label="Cost of Delivered Goods" value={formatINRCompact(cogs)} icon={<Receipt className="h-4 w-4" />} tone="orange" />
        <KpiCard label="Gross Contribution" value={formatINRCompact(grossContribution)} subtext={revenue > 0 ? `${((grossContribution / revenue) * 100).toFixed(1)}% margin` : undefined} icon={<TrendingUp className="h-4 w-4" />} tone="green" />
        <KpiCard label="Operating Expenses" value={formatINRCompact(opEx)} icon={<Receipt className="h-4 w-4" />} tone="slate" />
        <KpiCard label="Cash Collections" value={formatINRCompact(collections)} subtext="Posted receipts (separate)" icon={<Wallet className="h-4 w-4" />} tone="green" />
        <KpiCard label="Outstanding Receivables" value={formatINRCompact(receivables)} icon={<Wallet className="h-4 w-4" />} tone="red" />
      </div>
    </div>
  );
}
