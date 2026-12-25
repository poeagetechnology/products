import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Coins, Lock, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { getRole } from '@/config/roles';
import { calculateCashReconciliation } from '@/domain/calculations/bakeryMath';
import { DataTable } from '@/components/data-table/DataTable';
import { KpiCard, PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { CashierSession, Sale, SalesReturn } from '@/types/models';
import { formatCurrency, formatDateTime, generateId } from '@/utils/format';

export const AllSalesPage: React.FC = () => {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const sales = useLiveQuery(() => db.sales.orderBy('date').reverse().toArray(), []) ?? [];
  const filtered = useMemo(
    () => (branchId === 'all' ? sales : sales.filter((s) => s.branchId === branchId)),
    [sales, branchId]
  );

  const columns: ColumnDef<Sale, any>[] = [
    { accessorKey: 'saleNumber', header: 'Sale Ref' },
    { accessorKey: 'invoiceNumber', header: 'Invoice' },
    { accessorKey: 'date', header: 'Date & Time', cell: ({ getValue }) => formatDateTime(getValue()) },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'saleType', header: 'Type' },
    { accessorKey: 'paymentMethod', header: 'Payment' },
    {
      accessorKey: 'totalAmount',
      header: 'Total',
      cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span>,
    },
    {
      accessorKey: 'outstandingBalance',
      header: 'Balance',
      cell: ({ getValue }) => <span className="tabular-nums text-app-secondary">{formatCurrency(getValue())}</span>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => <StatusBadge status={getValue()} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="All Sales & Bills"
        description="Complete retail, custom cake, and wholesale transaction ledger."
      />
      <DataTable
        data={filtered}
        columns={columns}
        exportTitle="All Sales"
        exportColumns={[
          { header: 'Sale Ref', accessor: (r) => r.saleNumber },
          { header: 'Invoice', accessor: (r) => r.invoiceNumber },
          { header: 'Date', accessor: (r) => formatDateTime(r.date) },
          { header: 'Customer', accessor: (r) => r.customerName },
          { header: 'Type', accessor: (r) => r.saleType },
          { header: 'Payment', accessor: (r) => r.paymentMethod },
          { header: 'Total', accessor: (r) => r.totalAmount },
          { header: 'Status', accessor: (r) => r.status },
        ]}
      />
    </div>
  );
};

export const SalesReturnsPage: React.FC = () => {
  const returns = useLiveQuery(() => db.salesReturns.toArray(), []) ?? [];
  const sales = useLiveQuery(() => db.sales.orderBy('date').reverse().limit(30).toArray(), []) ?? [];
  const roleDef = getRole(useAppStore((s) => s.activeRole));
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    saleId: '',
    reason: 'Packaging damaged',
    disposition: 'Quarantine' as SalesReturn['disposition'],
    quantity: 1,
    refundAmount: 100,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sale = sales.find((s) => s.id === form.saleId) ?? sales[0];
    if (!sale) return;
    const item = sale.items[0];
    const ref = await nextRef('RET', 'RET', true, 5);
    await db.salesReturns.add({
      id: generateId(),
      returnRef: ref,
      saleId: sale.id,
      saleNumber: sale.saleNumber,
      branchId: sale.branchId,
      productId: item.productId,
      productName: item.productName,
      quantity: form.quantity,
      refundAmount: Math.min(sale.totalAmount, form.refundAmount),
      reason: form.reason,
      condition: 'Returned — awaiting admin review',
      disposition: form.disposition,
      date: new Date().toISOString(),
      approvedBy: roleDef.defaultUser,
    });
    toast.success(`Recorded sales return ${ref} (${form.disposition}).`);
    setOpen(false);
  };

  const columns: ColumnDef<SalesReturn, any>[] = [
    { accessorKey: 'returnRef', header: 'Return Ref' },
    { accessorKey: 'saleNumber', header: 'Original Sale' },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'quantity', header: 'Qty' },
    { accessorKey: 'refundAmount', header: 'Refund', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'disposition', header: 'Disposition', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDateTime(getValue()) },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales Returns"
        description="Returned items require explicit administrative disposition (Quarantine, Write-off, or Review) — never automatically restocked."
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-bakery px-3.5 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Record Return
          </button>
        }
      />
      <DataTable data={returns} columns={columns} exportTitle="Sales Returns" emptyMessage="No sales returns recorded yet." />

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form onSubmit={handleSubmit} className="bakery-card w-full max-w-md p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="font-heading text-lg font-bold text-app">Record Sales Return</h2>
              <button type="button" onClick={() => setOpen(false)}><X className="h-5 w-5 text-app-muted" /></button>
            </div>
            <div className="text-xs space-y-3">
              <div>
                <label className="font-medium text-app-secondary">Original Sale</label>
                <select
                  value={form.saleId}
                  onChange={(e) => setForm({ ...form, saleId: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app"
                >
                  {sales.map((s) => (
                    <option key={s.id} value={s.id}>{s.saleNumber} — {s.customerName} ({formatCurrency(s.totalAmount)})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-app-secondary">Inventory Disposition</label>
                <select
                  value={form.disposition}
                  onChange={(e) => setForm({ ...form, disposition: e.target.value as SalesReturn['disposition'] })}
                  className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app"
                >
                  <option value="Quarantine">Quarantine</option>
                  <option value="Write-off">Write-off</option>
                  <option value="Administrative Review">Administrative Review</option>
                  <option value="Authorized Return to Eligible Demo Stock">Authorized Return to Eligible Demo Stock</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-medium text-app-secondary">Quantity</label>
                  <input type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm tabular-nums text-app" />
                </div>
                <div>
                  <label className="font-medium text-app-secondary">Refund (₹)</label>
                  <input type="number" min={1} value={form.refundAmount} onChange={(e) => setForm({ ...form, refundAmount: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm tabular-nums text-app" />
                </div>
              </div>
              <div>
                <label className="font-medium text-app-secondary">Reason</label>
                <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-app px-4 py-2 text-xs text-app cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-lg bg-primary-bakery px-4 py-2 text-xs font-semibold text-white cursor-pointer">Save Return</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const CashCounterPage: React.FC = () => {
  const sessions = useLiveQuery(() => db.cashierSessions.toArray(), []) ?? [];
  const activeRole = useAppStore((s) => s.activeRole);
  const roleDef = getRole(activeRole);
  const [closingId, setClosingId] = useState<string | null>(null);
  const [countedCash, setCountedCash] = useState(0);

  const openSession = sessions.find((s) => s.status === 'Open');

  const handleCloseShift = async () => {
    if (!closingId) return;
    const ses = sessions.find((s) => s.id === closingId);
    if (!ses) return;
    const calc = calculateCashReconciliation({
      openingBalance: ses.openingBalance,
      cashSales: ses.cashSales,
      cashRefunds: ses.cashRefunds,
      cashExpenses: ses.cashExpenses,
      countedClosingCash: countedCash,
    });
    await db.cashierSessions.update(ses.id, {
      closedAt: new Date().toISOString(),
      expectedClosingCash: calc.expectedClosingCash,
      countedClosingCash: countedCash,
      variance: calc.variance,
      status: 'Closed',
    });
    toast.success(`Shift ${ses.sessionRef} closed. Variance: ${formatCurrency(calc.variance)}.`);
    setClosingId(null);
  };

  const handleOpenShift = async () => {
    const ref = await nextRef('SHF', 'SHF', true, 5);
    await db.cashierSessions.add({
      id: generateId(),
      sessionRef: ref,
      branchId: 'br-erode',
      counterNumber: 'Counter 1',
      cashierName: roleDef.defaultUser,
      openedAt: new Date().toISOString(),
      openingBalance: 5000,
      cashSales: 0,
      cashRefunds: 0,
      cashExpenses: 0,
      expectedClosingCash: 5000,
      status: 'Open',
    });
    toast.success(`Opened cash counter shift ${ref}.`);
  };

  const columns: ColumnDef<CashierSession, any>[] = [
    { accessorKey: 'sessionRef', header: 'Session' },
    { accessorKey: 'counterNumber', header: 'Counter' },
    { accessorKey: 'cashierName', header: 'Cashier' },
    { accessorKey: 'openingBalance', header: 'Opening', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'cashSales', header: 'Cash Sales', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'expectedClosingCash', header: 'Expected', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    {
      accessorKey: 'variance',
      header: 'Variance',
      cell: ({ getValue }) => getValue() === undefined ? '—' : (
        <span className={`font-semibold tabular-nums ${getValue() < 0 ? 'text-[#c24148]' : 'text-[#27805b]'}`}>
          {formatCurrency(getValue())}
        </span>
      ),
    },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    {
      id: 'act',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status === 'Open' ? (
          <button
            type="button"
            onClick={() => {
              setClosingId(row.original.id);
              setCountedCash(row.original.expectedClosingCash);
            }}
            className="inline-flex items-center gap-1 rounded-md bg-primary-bakery px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
          >
            <Lock className="h-3 w-3" /> Close Shift
          </button>
        ) : (
          <span className="text-xs text-app-muted">Finalized</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Cash Counter & Shift Reconciliation"
        description="Track opening floats, demo cash inflows/outflows, expected closing cash, and shift variances."
        actions={
          <button
            type="button"
            onClick={handleOpenShift}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-bakery px-3.5 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Open New Shift
          </button>
        }
      />

      {openSession && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <KpiCard label="Active Opening Float" value={formatCurrency(openSession.openingBalance)} icon={<Coins className="h-4 w-4" />} />
          <KpiCard label="Recorded Cash Sales" value={formatCurrency(openSession.cashSales)} tone="success" />
          <KpiCard label="Cash Expenses / Refunds" value={formatCurrency(openSession.cashExpenses + openSession.cashRefunds)} tone="warning" />
          <KpiCard label="Expected Closing Cash" value={formatCurrency(openSession.expectedClosingCash)} tone="caramel" />
        </div>
      )}

      <DataTable data={sessions} columns={columns} exportTitle="Cash Counter Sessions" />

      {closingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="bakery-card w-full max-w-sm p-5 space-y-4">
            <h2 className="font-heading text-lg font-bold text-app">Close Cashier Shift</h2>
            <div className="text-xs space-y-1">
              <label className="font-medium text-app-secondary">Counted Physical Closing Cash (₹)</label>
              <input
                type="number"
                value={countedCash}
                onChange={(e) => setCountedCash(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-app bg-app px-3 py-2 text-base font-bold tabular-nums text-app"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setClosingId(null)} className="rounded-lg border border-app px-3.5 py-2 text-xs text-app cursor-pointer">Cancel</button>
              <button type="button" onClick={handleCloseShift} className="rounded-lg bg-primary-bakery px-4 py-2 text-xs font-semibold text-white cursor-pointer">Finalize Closure</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
