import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select } from '@/components/ui/primitives';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { calculateCashClosing, calculateGrossMarginPct } from '@/domain/calculations';
import { formatDate, formatINR, generateId, rupeesToPaise, todayISO } from '@/utils/format';
import type { CashClosingRecord, Expense } from '@/types/models';

export const ExpensesPage: React.FC = () => {
  const { selectedBranchId, activeUserName } = useAppStore();
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState<Expense['category']>('Cosmetics and Consumables');
  const [amount, setAmount] = useState('1500');

  const data = useMemo(
    () => expenses.filter((e) => (selectedBranchId === 'all' ? true : e.branchId === selectedBranchId)),
    [expenses, selectedBranchId],
  );

  const addExpense = async () => {
    if (!desc.trim()) return toast.error('Description required.');
    const ref = await nextRef('EXP', true);
    const now = new Date().toISOString();
    await db.expenses.add({
      id: generateId(),
      ref,
      branchId: selectedBranchId === 'all' ? 'br-erode' : selectedBranchId,
      date: todayISO(),
      category,
      description: desc.trim(),
      amountPaise: rupeesToPaise(Number(amount || 0)),
      method: 'Cash Recorded',
      approvalStatus: 'Approved',
      paymentStatus: 'Paid Recorded',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    toast.success(`Expense ${ref} recorded.`);
    setDesc('');
    setOpen(false);
  };

  const columns: ColumnDef<Expense>[] = [
    { key: 'ref', header: 'Ref', render: (e) => <span className="font-mono text-xs font-semibold text-primary">{e.ref}</span> },
    { key: 'date', header: 'Date', sortValue: (e) => e.date, render: (e) => formatDate(e.date) },
    { key: 'cat', header: 'Category', render: (e) => <Badge tone="neutral">{e.category}</Badge> },
    { key: 'desc', header: 'Description', render: (e) => e.description },
    { key: 'amt', header: 'Amount', sortValue: (e) => e.amountPaise, render: (e) => <span className="font-bold tabular-nums text-error">{formatINR(e.amountPaise)}</span> },
    { key: 'status', header: 'Approval', render: (e) => <Badge>{e.approvalStatus}</Badge> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Business Expenses" description="Record rent, utilities, consumables, bridal travel, and studio overheads." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Record Expense</Button>} />
      <DataTable data={data} columns={columns} statusOptions={['Draft', 'Submitted', 'Approved', 'Rejected']} getStatus={(e) => e.approvalStatus} exportFilename="poeage-expenses" />
      <Modal open={open} onClose={() => setOpen(false)} title="Record Studio Expense">
        <div className="space-y-4">
          <div><Label>Category</Label><Select value={category} onChange={(e) => setCategory(e.target.value as Expense['category'])}>{['Rent', 'Electricity', 'Water', 'Cosmetics and Consumables', 'Cleaning Supplies', 'Maintenance', 'Advertising', 'Bridal Travel', 'Office Expenses', 'General Expenses'].map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <div><Label>Description *</Label><Input value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
          <div><Label>Amount (₹)</Label><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={addExpense}>Save Expense</Button></div>
        </div>
      </Modal>
    </div>
  );
};

export const CashbookPage: React.FC = () => {
  const payments = useLiveQuery(() => db.customerPayments.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];

  const entries = useMemo(() => {
    const inflows = payments.filter((p) => p.status !== 'Reversed').map((p) => ({
      id: p.id,
      date: p.date,
      ref: p.ref,
      type: p.paymentKind,
      method: p.method,
      inflow: p.amountPaise,
      outflow: 0,
    }));
    const outflows = expenses.filter((e) => e.paymentStatus === 'Paid Recorded').map((e) => ({
      id: e.id,
      date: e.date,
      ref: e.ref,
      type: e.category,
      method: e.method,
      inflow: 0,
      outflow: e.amountPaise,
    }));
    return [...inflows, ...outflows].sort((a, b) => b.date.localeCompare(a.date));
  }, [payments, expenses]);

  return (
    <div className="space-y-5">
      <PageHeader title="Cashbook Ledger" description="Unified recorded inflows and outflows across cash, UPI, card, and bank transfer." />
      <DataTable
        data={entries}
        columns={[
          { key: 'date', header: 'Date', render: (e) => formatDate(e.date) },
          { key: 'ref', header: 'Reference', render: (e) => <span className="font-mono text-xs font-semibold text-primary">{e.ref}</span> },
          { key: 'type', header: 'Type', render: (e) => e.type },
          { key: 'method', header: 'Method', render: (e) => e.method },
          { key: 'in', header: 'Inflow', render: (e) => e.inflow > 0 ? <span className="font-semibold text-success tabular-nums">+{formatINR(e.inflow)}</span> : '—' },
          { key: 'out', header: 'Outflow', render: (e) => e.outflow > 0 ? <span className="font-semibold text-error tabular-nums">-{formatINR(e.outflow)}</span> : '—' },
        ]}
        exportFilename="poeage-cashbook"
      />
    </div>
  );
};

export const DailyClosingPage: React.FC = () => {
  const { activeUserName } = useAppStore();
  const closings = useLiveQuery(() => db.cashClosingRecords.toArray(), []) ?? [];
  const [opening, setOpening] = useState('5000');
  const [collections, setCollections] = useState('14500');
  const [refunds, setRefunds] = useState('0');
  const [expenses, setExpenses] = useState('1200');
  const [counted, setCounted] = useState('18300');

  const calc = calculateCashClosing({
    openingCashPaise: rupeesToPaise(Number(opening || 0)),
    cashCollectionsPaise: rupeesToPaise(Number(collections || 0)),
    cashRefundsPaise: rupeesToPaise(Number(refunds || 0)),
    cashExpensesPaise: rupeesToPaise(Number(expenses || 0)),
    countedCashPaise: rupeesToPaise(Number(counted || 0)),
  });

  const saveClosing = async () => {
    const now = new Date().toISOString();
    await db.cashClosingRecords.add({
      id: generateId(),
      branchId: 'br-erode',
      date: todayISO(),
      cashierId: 'emp-17',
      openingCashPaise: rupeesToPaise(Number(opening || 0)),
      cashCollectionsPaise: rupeesToPaise(Number(collections || 0)),
      cashRefundsPaise: rupeesToPaise(Number(refunds || 0)),
      cashExpensesPaise: rupeesToPaise(Number(expenses || 0)),
      expectedClosingCashPaise: calc.expectedClosingCashPaise,
      countedCashPaise: rupeesToPaise(Number(counted || 0)),
      variancePaise: calc.variancePaise,
      upiTotalPaise: rupeesToPaise(18200),
      cardTotalPaise: rupeesToPaise(7400),
      bankTransferTotalPaise: 0,
      status: 'Closed',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    toast.success('Daily cash closing recorded.');
  };

  const columns: ColumnDef<CashClosingRecord>[] = [
    { key: 'date', header: 'Date', sortValue: (c) => c.date, render: (c) => formatDate(c.date) },
    { key: 'open', header: 'Opening', render: (c) => formatINR(c.openingCashPaise) },
    { key: 'col', header: 'Cash In', render: (c) => formatINR(c.cashCollectionsPaise) },
    { key: 'exp', header: 'Expected', render: (c) => <span className="font-semibold">{formatINR(c.expectedClosingCashPaise)}</span> },
    { key: 'cnt', header: 'Counted', render: (c) => formatINR(c.countedCashPaise) },
    { key: 'var', header: 'Variance', render: (c) => <span className={c.variancePaise === 0 ? 'text-success font-semibold' : 'text-error font-semibold'}>{formatINR(c.variancePaise)}</span> },
    { key: 'status', header: 'Status', render: (c) => <Badge>{c.status}</Badge> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Daily Cash Closing" description="Reconcile expected vs physical counted cash (demo figures)." />
      <Card className="p-5 grid grid-cols-2 gap-4 lg:grid-cols-6 items-end">
        <div><Label>Opening Cash (₹)</Label><Input type="number" value={opening} onChange={(e) => setOpening(e.target.value)} /></div>
        <div><Label>Cash In (₹)</Label><Input type="number" value={collections} onChange={(e) => setCollections(e.target.value)} /></div>
        <div><Label>Cash Refunds (₹)</Label><Input type="number" value={refunds} onChange={(e) => setRefunds(e.target.value)} /></div>
        <div><Label>Cash Expenses (₹)</Label><Input type="number" value={expenses} onChange={(e) => setExpenses(e.target.value)} /></div>
        <div><Label>Counted Cash (₹)</Label><Input type="number" value={counted} onChange={(e) => setCounted(e.target.value)} /></div>
        <Button onClick={saveClosing}>Close Day</Button>
      </Card>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="p-4"><p className="text-xs text-text-muted">Expected Physical Cash</p><p className="text-2xl font-bold tabular-nums mt-1">{formatINR(calc.expectedClosingCashPaise)}</p></Card>
        <Card className="p-4"><p className="text-xs text-text-muted">Cash Variance</p><p className={`text-2xl font-bold tabular-nums mt-1 ${calc.variancePaise === 0 ? 'text-success' : 'text-error'}`}>{formatINR(calc.variancePaise)}</p></Card>
      </div>
      <DataTable data={closings} columns={columns} />
    </div>
  );
};

export const FinancialOverviewPage: React.FC = () => {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.customerPayments.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const commissions = useLiveQuery(() => db.commissionEntries.toArray(), []) ?? [];
  const supplierBills = useLiveQuery(() => db.supplierBills.toArray(), []) ?? [];

  const validInv = invoices.filter((i) => i.status !== 'Void');
  const serviceRev = validInv.reduce((s, i) => s + i.serviceSubtotalPaise, 0);
  const retailRev = validInv.reduce((s, i) => s + i.productSubtotalPaise, 0);
  const totalCollections = payments.filter((p) => p.status !== 'Reversed').reduce((s, p) => s + p.amountPaise, 0);
  const receivables = validInv.reduce((s, i) => s + i.balancePaise, 0);
  const payables = supplierBills.reduce((s, b) => s + Math.max(0, b.totalPaise - b.paidPaise), 0);
  const staffComm = commissions.reduce((s, c) => s + c.commissionPaise, 0);
  const opExp = expenses.filter((e) => e.approvalStatus === 'Approved').reduce((s, e) => s + e.amountPaise, 0);
  const grossResult = serviceRev + retailRev - staffComm - opExp;
  const margin = calculateGrossMarginPct(serviceRev + retailRev, staffComm + opExp);

  const cards = [
    ['Service Invoice Revenue', formatINR(serviceRev), 'text-primary'],
    ['Retail Product Revenue', formatINR(retailRev), 'text-lavender'],
    ['Recorded Collections', formatINR(totalCollections), 'text-success'],
    ['Outstanding Receivables', formatINR(receivables), 'text-warning'],
    ['Supplier Payables', formatINR(payables), 'text-warning'],
    ['Recognized Staff Commissions', formatINR(staffComm), 'text-text'],
    ['Approved Operating Expenses', formatINR(opExp), 'text-error'],
    ['Illustrative Operating Result', `${formatINR(grossResult)} (${margin}%)`, grossResult >= 0 ? 'text-success' : 'text-error'],
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Financial Overview (Illustrative)" description="Consolidated studio profitability summary — demonstration figures, not statutory accounting." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([lbl, val, cls]) => (
          <Card key={lbl} className="p-4">
            <p className="text-xs text-text-secondary">{lbl}</p>
            <p className={`mt-2 text-2xl font-bold tabular-nums ${cls}`}>{val}</p>
          </Card>
        ))}
      </div>
    </div>
  );
};
