import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { calculateProfitMetrics } from '@/domain/calculations/bakeryMath';
import { DataTable } from '@/components/data-table/DataTable';
import { KpiCard, PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { Expense, Invoice, PaymentRecord } from '@/types/models';
import { formatCurrency, formatDate, generateId, roundMoney } from '@/utils/format';

export const InvoicesPage: React.FC<{ onlyOutstanding?: boolean }> = ({ onlyOutstanding = false }) => {
  const invoices = useLiveQuery(() => db.invoices.orderBy('date').reverse().toArray(), []) ?? [];
  const rows = useMemo(
    () => (onlyOutstanding ? invoices.filter((i) => i.outstandingBalance > 0) : invoices),
    [invoices, onlyOutstanding]
  );

  const columns: ColumnDef<Invoice, any>[] = [
    { accessorKey: 'invoiceNumber', header: 'Invoice #' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'saleType', header: 'Type' },
    { accessorKey: 'subtotal', header: 'Subtotal', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'tax', header: 'Tax', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'totalAmount', header: 'Total', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'outstandingBalance', header: 'Outstanding', cell: ({ getValue }) => <span className={`tabular-nums ${getValue() > 0 ? 'font-semibold text-[#c24148]' : ''}`}>{formatCurrency(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div>
      <PageHeader
        title={onlyOutstanding ? 'Outstanding Balances' : 'Sales Invoices'}
        description="Demonstration billing ledger using configurable tax rates (not GST-compliant legal invoices)."
      />
      <DataTable data={rows} columns={columns} exportTitle={onlyOutstanding ? 'Outstanding Balances' : 'Sales Invoices'} />
    </div>
  );
};

export const PaymentsPage: React.FC<{ onlyRefunds?: boolean }> = ({ onlyRefunds = false }) => {
  const payments = useLiveQuery(() => db.payments.orderBy('date').reverse().toArray(), []) ?? [];
  const rows = useMemo(
    () => (onlyRefunds ? payments.filter((p) => p.type === 'Refund') : payments),
    [payments, onlyRefunds]
  );
  const columns: ColumnDef<PaymentRecord, any>[] = [
    { accessorKey: 'paymentRef', header: 'Receipt #' },
    { accessorKey: 'invoiceNumber', header: 'Invoice #' },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'type', header: 'Type' },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
  ];
  return (
    <div>
      <PageHeader
        title={onlyRefunds ? 'Refund Records' : 'Customer Payments & Deposits'}
        description="Simulated customer payment allocations, cake deposits, and advance receipts."
      />
      <DataTable data={rows} columns={columns} exportTitle={onlyRefunds ? 'Refunds' : 'Customer Payments'} emptyMessage="No matching payment records found." />
    </div>
  );
};

export const ExpensesPage: React.FC = () => {
  const expenses = useLiveQuery(() => db.expenses.orderBy('date').reverse().toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    category: 'Electricity' as Expense['category'],
    description: '',
    amount: 3500,
    payee: 'Demo Utility Provider',
  });

  const totalExp = expenses.reduce((a, b) => a + b.amount, 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextRef('EXP', 'EXP', true, 5);
    await db.expenses.add({
      id: generateId(),
      expenseRef: ref,
      branchId: 'br-erode-ck',
      category: form.category,
      date: new Date().toISOString(),
      description: form.description || `${form.category} expense`,
      amount: Number(form.amount),
      payee: form.payee,
      paymentMethod: 'Bank Transfer — Simulated',
      status: 'Approved',
    });
    toast.success(`Recorded expense ${ref}.`);
    setOpen(false);
    setForm({ ...form, description: '' });
  };

  const columns: ColumnDef<Expense, any>[] = [
    { accessorKey: 'expenseRef', header: 'Ref #' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'payee', header: 'Payee' },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Expense Management"
        description="Operating expenses separated from direct production manufacturing costs to avoid double-counting."
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary-bakery px-3.5 py-2 text-sm font-semibold text-white cursor-pointer">
            <Plus className="h-4 w-4" /> Record Expense
          </button>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <KpiCard label="Total Recorded Expenses" value={formatCurrency(totalExp)} tone="danger" />
        <KpiCard label="Expense Entries" value={expenses.length} />
      </div>
      <DataTable data={expenses} columns={columns} exportTitle="Expenses" />

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form onSubmit={handleAdd} className="bakery-card w-full max-w-md p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="font-heading text-lg font-bold text-app">Record Expense</h2>
              <button type="button" onClick={() => setOpen(false)}><X className="h-5 w-5 text-app-muted" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-app-secondary">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Expense['category'] })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app">
                  {['Electricity', 'Water', 'Rent', 'Equipment Maintenance', 'Transportation', 'Delivery Costs', 'Marketing', 'Cleaning Supplies', 'Office Expenses'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="font-medium text-app-secondary">Description</label>
                <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app" />
              </div>
              <div>
                <label className="font-medium text-app-secondary">Amount (₹)</label>
                <input type="number" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm tabular-nums text-app" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-app px-4 py-2 text-xs text-app cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-lg bg-primary-bakery px-4 py-2 text-xs font-semibold text-white cursor-pointer">Save Expense</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const ProfitabilityPage: React.FC = () => {
  const sales = useLiveQuery(() => db.sales.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const wastage = useLiveQuery(() => db.wastageRecords.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const agg = new Map<string, { name: string; qty: number; netSales: number; cogs: number; waste: number }>();
    for (const s of sales) {
      for (const it of s.items) {
        const cur = agg.get(it.productId) ?? { name: it.productName, qty: 0, netSales: 0, cogs: 0, waste: 0 };
        cur.qty += it.quantity;
        cur.netSales = roundMoney(cur.netSales + it.lineTotal - it.taxAmount);
        cur.cogs = roundMoney(cur.cogs + it.unitCost * it.quantity);
        agg.set(it.productId, cur);
      }
    }
    for (const w of wastage) {
      if (w.itemType === 'finished' && agg.has(w.itemId)) {
        agg.get(w.itemId)!.waste = roundMoney(agg.get(w.itemId)!.waste + w.totalCost);
      }
    }
    return Array.from(agg.entries()).map(([id, v]) => {
      const m = calculateProfitMetrics(v.netSales, v.cogs);
      return {
        id,
        product: v.name,
        qty: v.qty,
        netSales: v.netSales,
        cogs: v.cogs,
        waste: v.waste,
        grossProfit: m.grossProfit,
        grossMargin: m.grossMarginPercent,
        hasCost: Boolean(products.find((p) => p.id === id)?.standardCost),
      };
    });
  }, [sales, products, wastage]);

  const totalRev = rows.reduce((a, b) => a + b.netSales, 0);
  const totalCogs = rows.reduce((a, b) => a + b.cogs, 0);
  const totalProfit = totalRev - totalCogs;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Product Profitability Analysis"
        description="Net sales vs recorded cost of goods sold, wastage shown separately to prevent double-counting."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiCard label="Recognized Net Sales" value={formatCurrency(totalRev)} tone="info" />
        <KpiCard label="Recorded COGS" value={formatCurrency(totalCogs)} tone="warning" />
        <KpiCard label="Estimated Gross Profit" value={formatCurrency(totalProfit)} sublabel={`${totalRev > 0 ? ((totalProfit / totalRev) * 100).toFixed(1) : 0}% blended margin`} tone="success" />
      </div>
      <DataTable
        data={rows}
        columns={[
          { accessorKey: 'product', header: 'Product' },
          { accessorKey: 'qty', header: 'Units Sold' },
          { accessorKey: 'netSales', header: 'Net Sales', cell: ({ getValue }) => formatCurrency(getValue()) },
          { accessorKey: 'cogs', header: 'Recorded COGS', cell: ({ getValue }) => formatCurrency(getValue()) },
          { accessorKey: 'waste', header: 'Waste (Sep.)', cell: ({ getValue }) => formatCurrency(getValue()) },
          { accessorKey: 'grossProfit', header: 'Gross Profit', cell: ({ getValue }) => <span className={`font-semibold tabular-nums ${getValue() < 0 ? 'text-[#c24148]' : 'text-[#27805b]'}`}>{formatCurrency(getValue())}</span> },
          { accessorKey: 'grossMargin', header: 'Margin %', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{getValue()}%</span> },
        ]}
        exportTitle="Product Profitability"
      />
    </div>
  );
};
