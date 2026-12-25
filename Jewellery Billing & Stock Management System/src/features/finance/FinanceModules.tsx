import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db, nextDocNumber } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { rupeesToPaise } from '@/domain/pricing';
import { formatINR, formatDate, formatDateTime } from '@/utils/format';
import { createId } from '@/utils/id';
import type { CashCounterSession, Expense, ExpenseCategory, PaymentRecord, SalesInvoice, PurchaseInvoice } from '@/types';
import { PageHeader, Card, CardHeader, CardTitle, CardContent, Badge, Button, StatCard, statusToBadgeTone, Modal, Label, Input, Select } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { toast } from 'sonner';

export const CashCounterPage: React.FC = () => {
  const sessions = useLiveQuery(() => db.cashCounterSessions.toArray(), [], []);
  const openSession = sessions.find((s) => s.status === 'OPEN');

  return (
    <div className="space-y-5">
      <PageHeader title="Cash Counter" subtitle="Daily showroom cash reconciliation separating physical cash from UPI, card, and bank receipts." />
      {openSession && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <StatCard label="Opening Cash" value={formatINR(openSession.openingCashPaise)} tone="default" />
          <StatCard label="Cash Sales Today" value={formatINR(openSession.cashSalesPaise)} tone="success" />
          <StatCard label="Expected Closing Cash" value={formatINR(openSession.expectedClosingCashPaise)} tone="primary" />
          <StatCard label="Digital Receipts (Separate)" value={formatINR(openSession.digitalReceiptsPaise)} tone="gold" />
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sessions.map((s) => (
          <Card key={s.id}>
            <CardHeader className="py-3">
              <CardTitle className="text-sm">{s.sessionNumber} — {s.counterName}</CardTitle>
              <Badge tone={statusToBadgeTone(s.status)}>{s.status}</Badge>
            </CardHeader>
            <CardContent className="text-xs space-y-1.5 tabular-nums">
              <div className="flex justify-between"><span className="text-muted-foreground">Cashier</span><span>{s.cashierName}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Opened</span><span>{formatDateTime(s.openedAt)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Cash Sales + Advances</span><span>{formatINR(s.cashSalesPaise + s.cashAdvancesPaise)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Cash Expenses + Refunds</span><span className="text-[var(--poeage-danger)]">-{formatINR(s.cashExpensesPaise + s.cashRefundsPaise)}</span></div>
              <div className="flex justify-between font-bold border-t border-border pt-1.5"><span>Expected Closing Cash</span><span>{formatINR(s.expectedClosingCashPaise)}</span></div>
              {s.countedCashPaise !== undefined && (
                <div className="flex justify-between"><span className="text-muted-foreground">Counted / Variance</span><span>{formatINR(s.countedCashPaise)} ({formatINR(s.variancePaise ?? 0)})</span></div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const DailyDaybookPage: React.FC = () => {
  const payments = useLiveQuery(() => db.payments.toArray(), [], []);
  const expenses = useLiveQuery(() => db.expenses.toArray(), [], []);
  const rows = useMemo(() => {
    const pRows = payments.map((p) => ({
      id: p.id,
      date: p.paymentDate,
      ref: p.receiptNumber,
      type: p.direction === 'IN' ? 'Customer Receipt' : 'Refund / Outflow',
      party: p.partyName,
      mode: p.method,
      amount: p.amountPaise,
      classification: p.direction === 'IN' ? 'Inflow' : 'Outflow',
    }));
    const eRows = expenses.map((e) => ({
      id: e.id,
      date: e.expenseDate,
      ref: e.expenseNumber,
      type: 'Operating Expense',
      party: e.payee,
      mode: e.paymentMethod,
      amount: e.amountPaise,
      classification: 'Expense',
    }));
    return [...pRows, ...eRows].sort((a, b) => b.date.localeCompare(a.date));
  }, [payments, expenses]);

  const columns = useMemo<ColumnDef<typeof rows[number]>[]>(
    () => [
      { header: 'Date', accessorKey: 'date', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Ref #', accessorKey: 'ref', cell: ({ getValue }) => <span className="font-mono text-xs font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Type', accessorKey: 'type' },
      { header: 'Party', accessorKey: 'party' },
      { header: 'Mode', accessorKey: 'mode', cell: ({ getValue }) => <Badge tone="info">{getValue<string>().replace('_', ' ')}</Badge> },
      { header: 'Amount', accessorKey: 'amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Class', accessorKey: 'classification', cell: ({ getValue }) => <Badge tone={getValue<string>() === 'Inflow' ? 'success' : 'warning'}>{getValue<string>()}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Daily Daybook" subtitle="Chronological ledger separating cash/digital inflows from expenses." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search daybook…" />
    </div>
  );
};

export const ExpensesPage: React.FC = () => {
  const { selectedBranchId, activeUserName } = useUIStore();
  const expenses = useLiveQuery(() => db.expenses.toArray(), [], []);
  const [addOpen, setAddOpen] = useState(false);
  const [category, setCategory] = useState<ExpenseCategory>('Showroom Maintenance');
  const [desc, setDesc] = useState('');
  const [payee, setPayee] = useState('');
  const [amtRupees, setAmtRupees] = useState('');

  const scoped = useMemo(() => expenses.filter((e) => selectedBranchId === 'ALL' || e.branchId === selectedBranchId), [expenses, selectedBranchId]);
  const totalExp = scoped.reduce((s, e) => s + e.amountPaise, 0);

  const columns = useMemo<ColumnDef<Expense>[]>(
    () => [
      { header: 'Expense #', accessorKey: 'expenseNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Date', accessorKey: 'expenseDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Category', accessorKey: 'category' },
      { header: 'Payee', accessorKey: 'payee' },
      { header: 'Description', accessorKey: 'description' },
      { header: 'Amount', accessorKey: 'amountPaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>()}</Badge> },
    ],
    []
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = await nextDocNumber('EXPENSE', 'POEAGE-EXP', 5);
    const now = new Date().toISOString();
    await db.expenses.add({
      id: createId(),
      expenseNumber: num,
      expenseDate: now,
      branchId: selectedBranchId === 'ALL' ? 'br-erode' : selectedBranchId,
      category,
      description: desc,
      amountPaise: rupeesToPaise(Number(amtRupees) || 0),
      paymentMethod: 'CASH',
      payee,
      status: 'PAID',
      capitalised: false,
      createdBy: activeUserName,
      createdAt: now,
    });
    setAddOpen(false);
    setDesc('');
    setPayee('');
    setAmtRupees('');
    toast.success(`Expense ${num} recorded.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Expenses"
        subtitle={`Operating expenses tracked separately from capitalised jewellery cost • Total: ${formatINR(totalExp)}`}
        actions={<Button size="sm" onClick={() => setAddOpen(true)}><Plus className="h-3.5 w-3.5" /> Record Expense</Button>}
      />
      <DataTable data={scoped} columns={columns} searchPlaceholder="Search expense…" exportTitle="Expenses Register" exportHeaders={['Expense #', 'Date', 'Category', 'Payee', 'Amount (₹)', 'Status']} exportRowMapper={(e) => [e.expenseNumber, formatDate(e.expenseDate), e.category, e.payee, (e.amountPaise / 100).toFixed(2), e.status]} />
      <Modal open={addOpen} onOpenChange={setAddOpen} title="Record Operating Expense">
        <form onSubmit={handleAdd} className="space-y-3">
          <div>
            <Label required>Category</Label>
            <Select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
              {['Rent', 'Salaries', 'Electricity', 'Showroom Maintenance', 'Packaging', 'Security Services', 'Marketing', 'Office Expenses', 'Transportation', 'Miscellaneous'].map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <div><Label required>Payee</Label><Input value={payee} onChange={(e) => setPayee(e.target.value)} required /></div>
          <div><Label required>Description</Label><Input value={desc} onChange={(e) => setDesc(e.target.value)} required /></div>
          <div><Label required>Amount (₹)</Label><Input type="number" min="1" value={amtRupees} onChange={(e) => setAmtRupees(e.target.value)} required /></div>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button><Button type="submit">Save Expense</Button></div>
        </form>
      </Modal>
    </div>
  );
};

export const ReceivablesPage: React.FC = () => {
  const invoices = useLiveQuery(() => db.salesInvoices.filter((i) => i.outstandingPaise > 0).toArray(), [], []);
  const totalDue = invoices.reduce((s, i) => s + i.outstandingPaise, 0);
  const columns = useMemo<ColumnDef<SalesInvoice>[]>(
    () => [
      { header: 'Invoice #', accessorKey: 'invoiceNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Customer', accessorKey: 'customerName' },
      { header: 'Invoice Date', accessorKey: 'billingDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Due Date', accessorKey: 'dueDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Total', accessorKey: 'invoiceTotalPaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Outstanding', accessorKey: 'outstandingPaise', cell: ({ getValue }) => <span className="font-bold tabular-nums text-[var(--poeage-danger)]">{formatINR(getValue<number>())}</span> },
      { header: 'Status', accessorKey: 'paymentStatus', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Customer Receivables" subtitle={`Total outstanding customer dues: ${formatINR(totalDue)}`} />
      <DataTable data={invoices} columns={columns} searchPlaceholder="Search invoice or customer…" />
    </div>
  );
};

export const PayablesPage: React.FC = () => {
  const invoices = useLiveQuery(() => db.purchaseInvoices.filter((p) => p.outstandingPaise > 0).toArray(), [], []);
  const totalDue = invoices.reduce((s, i) => s + i.outstandingPaise, 0);
  const columns = useMemo<ColumnDef<PurchaseInvoice>[]>(
    () => [
      { header: 'Purchase #', accessorKey: 'purchaseNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Supplier', accessorKey: 'supplierName' },
      { header: 'Date', accessorKey: 'invoiceDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Due Date', accessorKey: 'dueDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Total', accessorKey: 'totalAmountPaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Outstanding', accessorKey: 'outstandingPaise', cell: ({ getValue }) => <span className="font-bold tabular-nums text-[var(--poeage-danger)]">{formatINR(getValue<number>())}</span> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Supplier Payables" subtitle={`Total outstanding supplier balances: ${formatINR(totalDue)}`} />
      <DataTable data={invoices} columns={columns} searchPlaceholder="Search purchase # or supplier…" />
    </div>
  );
};

export const PaymentSummariesPage: React.FC = () => {
  const payments = useLiveQuery(() => db.payments.toArray(), [], []);
  const summary = useMemo(() => {
    const m = new Map<string, { method: string; count: number; total: number }>();
    payments
      .filter((p) => p.direction === 'IN')
      .forEach((p) => {
        const cur = m.get(p.method) ?? { method: p.method, count: 0, total: 0 };
        cur.count += 1;
        cur.total += p.amountPaise;
        m.set(p.method, cur);
      });
    return Array.from(m.values());
  }, [payments]);
  return (
    <div className="space-y-5">
      <PageHeader title="Cash & Payment Summaries" subtitle="Breakdown of simulated local customer receipts by payment mode." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {summary.map((s) => (
          <StatCard
            key={s.method}
            label={s.method.replace('_', ' ')}
            value={formatINR(s.total)}
            sublabel={`${s.count} receipt transaction(s)`}
            tone="gold"
          />
        ))}
      </div>
    </div>
  );
};
