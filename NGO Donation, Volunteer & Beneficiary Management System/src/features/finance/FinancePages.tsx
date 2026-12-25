import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { CheckCircle2 } from 'lucide-react';
import { db } from '@/database/db';
import { calcFundBalance, validateJournalLines } from '@/services/business.service';
import { formatINR } from '@/utils/currency';
import { formatDate } from '@/utils/format';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, PageHeader, StatusBadge } from '@/components/common/ui';

export function FundsPage() {
  const funds = useLiveQuery(() => db.funds.filter((f) => !f.archived).toArray(), [], []);
  const txs = useLiveQuery(() => db.fundTransactions.toArray(), [], []);

  const rows = useMemo(
    () =>
      funds.map((f) => ({
        ...f,
        bal: calcFundBalance(f, txs),
      })),
    [funds, txs]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Fund Management"
        subtitle="Separates opening balance, confirmed receipts, refunds, expenses, and restricted availability"
      />
      <DataTable
        data={rows}
        exportTitle="Funds Balance Summary"
        exportHeaders={['Ref', 'Fund Name', 'Type', 'Opening', 'Receipts', 'Expenses', 'Available', 'Status']}
        exportRow={(r) => [
          r.ref,
          r.name,
          r.type,
          formatINR(r.bal.openingPaise),
          formatINR(r.bal.receiptsPaise),
          formatINR(r.bal.expensesPaise),
          formatINR(r.bal.availablePaise),
          r.status,
        ]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'name', header: 'Fund Name' },
          { accessorKey: 'type', header: 'Type' },
          { id: 'rec', header: 'Receipts', accessorFn: (r) => r.bal.receiptsPaise, cell: ({ getValue }) => <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">{formatINR(Number(getValue()))}</span> },
          { id: 'exp', header: 'Expenses', accessorFn: (r) => r.bal.expensesPaise, cell: ({ getValue }) => <span className="text-amber-700 dark:text-amber-400 tabular-nums">{formatINR(Number(getValue()))}</span> },
          { id: 'avail', header: 'Available', accessorFn: (r) => r.bal.availablePaise, cell: ({ getValue }) => <span className="font-bold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function FundAllocationsPage() {
  const rows = useLiveQuery(() => db.fundAllocations.filter((a) => !a.archived).toArray(), [], []);
  const funds = useLiveQuery(() => db.funds.toArray(), [], []);
  const fundMap = useMemo(() => new Map(funds.map((f) => [f.id, f.name])), [funds]);
  return (
    <div className="space-y-4">
      <PageHeader title="Fund Allocations" subtitle="Allocations are distinct from actual posted expenditures" />
      <DataTable
        data={rows}
        exportTitle="Fund Allocations"
        exportHeaders={['Ref', 'Fund', 'Purpose', 'Amount', 'Date', 'Status']}
        exportRow={(a) => [a.ref, fundMap.get(a.fundId) ?? '', a.purpose, formatINR(a.amountPaise), a.allocationDate, a.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { id: 'fund', header: 'Fund', accessorFn: (a) => fundMap.get(a.fundId) ?? '' },
          { accessorKey: 'purpose', header: 'Purpose' },
          { accessorKey: 'amountPaise', header: 'Allocated', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'allocationDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function BudgetsPage() {
  const rows = useLiveQuery(() => db.budgets.filter((b) => !b.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Budgets" subtitle="Organizational, program, and project budgets with committed amounts" />
      <DataTable
        data={rows}
        exportTitle="Budgets"
        exportHeaders={['Ref', 'Name', 'Category', 'FY', 'Planned', 'Approved', 'Committed', 'Status']}
        exportRow={(b) => [b.ref, b.name, b.category, b.financialYear, formatINR(b.plannedAmountPaise), formatINR(b.approvedAmountPaise), formatINR(b.committedAmountPaise), b.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'name', header: 'Budget Name' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'financialYear', header: 'FY' },
          { accessorKey: 'approvedAmountPaise', header: 'Approved', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'committedAmountPaise', header: 'Committed', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function ExpensesPage() {
  const rows = useLiveQuery(() => db.expenses.orderBy('date').reverse().toArray(), [], []);
  const approve = async (id: string, ref: string) => {
    await db.expenses.update(id, { status: 'Approved', approvedById: 'emp-006', updatedAt: new Date().toISOString() });
    toast.success(`Expense ${ref} approved.`);
  };
  return (
    <div className="space-y-4">
      <PageHeader title="Expenses" subtitle="Only posted/payment-recorded expenses reduce available fund balances" />
      <DataTable
        data={rows.filter((e) => !e.archived)}
        exportTitle="Expenses"
        exportHeaders={['Ref', 'Date', 'Category', 'Description', 'Amount', 'Method', 'Status']}
        exportRow={(e) => [e.ref, e.date, e.category, e.description, formatINR(e.amountPaise), e.paymentMethod, e.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'description', header: 'Description', cell: ({ getValue }) => <span className="block max-w-[240px] truncate">{String(getValue())}</span> },
          { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          {
            id: 'act',
            header: 'Action',
            enableSorting: false,
            cell: ({ row }) =>
              ['Submitted', 'Under Review'].includes(row.original.status) ? (
                <Button variant="outline" size="sm" onClick={() => approve(row.original.id, row.original.ref)}>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Approve
                </Button>
              ) : null,
          },
        ]}
      />
    </div>
  );
}

export function ReimbursementsPage() {
  const rows = useLiveQuery(() => db.reimbursements.filter((r) => !r.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Reimbursements" subtitle="Employee and volunteer out-of-pocket claims" />
      <DataTable
        data={rows}
        exportTitle="Reimbursements"
        exportHeaders={['Ref', 'Type', 'Description', 'Claimed', 'Approved', 'Date', 'Status']}
        exportRow={(r) => [r.ref, r.claimantType, r.description, formatINR(r.claimedAmountPaise), formatINR(r.approvedAmountPaise), r.date, r.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'claimantType', header: 'Claimant' },
          { accessorKey: 'description', header: 'Description' },
          { accessorKey: 'claimedAmountPaise', header: 'Claimed', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function AccountingPage() {
  const accounts = useLiveQuery(() => db.ledgerAccounts.toArray(), [], []);
  const entries = useLiveQuery(() => db.journalEntries.orderBy('date').reverse().toArray(), [], []);
  return (
    <div className="space-y-5">
      <PageHeader
        title="Accounting & Journal Entries"
        subtitle="Demonstration double-entry ledger — total debit strictly equals total credit"
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-1">
          <h2 className="mb-3 font-heading text-sm font-bold">Chart of Accounts ({accounts.length})</h2>
          <div className="max-h-96 space-y-1.5 overflow-y-auto text-xs">
            {accounts.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded border border-[var(--border)] px-2.5 py-1.5">
                <div>
                  <span className="font-mono font-semibold text-[#166534] dark:text-emerald-400">{a.code}</span>{' '}
                  <span>{a.name}</span>
                </div>
                <span className="text-[10px] text-[var(--text-secondary)]">{a.category}</span>
              </div>
            ))}
          </div>
        </Card>
        <div className="lg:col-span-2">
          <DataTable
            data={entries}
            exportTitle="Journal Entries"
            exportHeaders={['Voucher', 'Date', 'Narration', 'Debit', 'Credit', 'Balanced', 'Status']}
            exportRow={(j) => {
              const v = validateJournalLines(j.lines);
              return [j.voucherNumber, j.date, j.narration, formatINR(v.totalDebit), formatINR(v.totalCredit), v.valid ? 'Yes' : 'No', j.status];
            }}
            columns={[
              { accessorKey: 'voucherNumber', header: 'Voucher', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
              { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
              { accessorKey: 'narration', header: 'Narration' },
              {
                id: 'amt',
                header: 'Debit = Credit',
                accessorFn: (j) => validateJournalLines(j.lines).totalDebit,
                cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span>,
              },
              { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

export function BankReconciliationPage() {
  const rows = useLiveQuery(() => db.bankTransactions.orderBy('date').reverse().toArray(), [], []);
  const toggleRec = async (id: string, cur: boolean) => {
    await db.bankTransactions.update(id, { reconciled: !cur });
    toast.success(!cur ? 'Marked reconciled.' : 'Unmatched.');
  };
  return (
    <div className="space-y-4">
      <PageHeader title="Bank Reconciliation" subtitle="Demo bank statement matching (no live bank feeds)" />
      <DataTable
        data={rows}
        exportTitle="Bank Reconciliation"
        exportHeaders={['Ref', 'Date', 'Description', 'Type', 'Amount', 'Reconciled']}
        exportRow={(b) => [b.reference, b.date, b.description, b.type, formatINR(b.amountPaise), b.reconciled ? 'Yes' : 'No']}
        columns={[
          { accessorKey: 'reference', header: 'Reference', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'description', header: 'Description' },
          { accessorKey: 'type', header: 'Type', cell: ({ getValue }) => <StatusBadge status={String(getValue()) === 'Credit' ? 'Confirmed' : 'Pending'} /> },
          { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          {
            id: 'rec',
            header: 'Status',
            accessorFn: (b) => (b.reconciled ? 'Completed' : 'Pending'),
            cell: ({ row }) => (
              <Button variant="outline" size="sm" onClick={() => toggleRec(row.original.id, row.original.reconciled)}>
                {row.original.reconciled ? 'Reconciled' : 'Match'}
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}

export function FinancialStatementsPage() {
  const donations = useLiveQuery(() => db.donations.filter((d) => !d.archived && d.status === 'Confirmed').toArray(), [], []);
  const expenses = useLiveQuery(() => db.expenses.filter((e) => !e.archived && e.status === 'Payment Recorded').toArray(), [], []);
  const accounts = useLiveQuery(() => db.ledgerAccounts.toArray(), [], []);

  const totalIncome = donations.reduce((a, d) => a + d.amountPaise, 0);
  const totalExpense = expenses.reduce((a, e) => a + e.amountPaise, 0);
  const surplus = totalIncome - totalExpense;
  const assets = accounts.filter((a) => a.category === 'Assets').reduce((a, x) => a + x.openingBalancePaise, 0);
  const liabilities = accounts.filter((a) => a.category === 'Liabilities').reduce((a, x) => a + x.openingBalancePaise, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Financial Statements (Demo)"
        subtitle="Derived from confirmed donations, posted expenses, and chart of accounts — not certified statutory statements"
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs text-[var(--text-secondary)]">Confirmed Income</div>
          <div className="mt-1 font-heading text-2xl font-bold text-[#166534] dark:text-emerald-400 tabular-nums">{formatINR(totalIncome)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--text-secondary)]">Posted Expenditure</div>
          <div className="mt-1 font-heading text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">{formatINR(totalExpense)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--text-secondary)]">Net Surplus / (Deficit)</div>
          <div className="mt-1 font-heading text-2xl font-bold tabular-nums">{formatINR(surplus)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--text-secondary)]">Opening Net Assets</div>
          <div className="mt-1 font-heading text-2xl font-bold tabular-nums">{formatINR(assets - liabilities)}</div>
        </Card>
      </div>
      <Card className="p-4">
        <h2 className="mb-3 font-heading text-sm font-bold">Income & Expenditure Summary</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between border-b border-[var(--border)] py-2">
            <span>Confirmed Donations ({donations.length} transactions)</span>
            <span className="font-semibold tabular-nums">{formatINR(totalIncome)}</span>
          </div>
          <div className="flex justify-between border-b border-[var(--border)] py-2">
            <span>Recorded Program & Admin Expenses ({expenses.length} entries)</span>
            <span className="font-semibold tabular-nums">({formatINR(totalExpense)})</span>
          </div>
          <div className="flex justify-between py-2 font-bold">
            <span>Excess of Income over Expenditure</span>
            <span className="tabular-nums text-[#166534] dark:text-emerald-400">{formatINR(surplus)}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
