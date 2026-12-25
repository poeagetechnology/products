import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { db } from '@/database/db';
import { DataTable } from '@/components/ui/DataTable';
import { Card, KpiCard, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate, formatPercent } from '@/utils/format';

const CHART_COLORS = ['#24594D', '#A67C52', '#17463F', '#C6A574', '#2563A6', '#18794E'];

export function ExpensesPage() {
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const bMap = useMemo(() => new Map(branches.map((b) => [b.id, b.city])), [branches]);
  const rows = expenses.map((e) => ({ ...e, branchCity: bMap.get(e.branchId) || '—' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'branchCity', header: 'Branch' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Operating Expenses" description="Track branch-wise rent, utilities, maintenance, and marketing expenses." />
      <DataTable data={rows} columns={columns} title="Operating Expenses" exportFilename="poeage-expenses" />
    </div>
  );
}

export function SupplierBillsPage() {
  const bills = useLiveQuery(() => db.supplierBills.toArray(), []) || [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) || [];
  const sMap = useMemo(() => new Map(suppliers.map((s) => [s.id, s.name])), [suppliers]);
  const rows = bills.map((b) => ({ ...b, supplierName: sMap.get(b.supplierId) || 'Supplier' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Bill #', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'outstandingPaise', header: 'Payable', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Supplier Bills (Accounts Payable)" description="Inventory purchases kept separate from recognized service material consumption." />
      <DataTable data={rows} columns={columns} title="Supplier Bills" exportFilename="poeage-supplier-bills" />
    </div>
  );
}

export function SupplierPaymentsPage() {
  const payments = useLiveQuery(() => db.supplierPayments.toArray(), []) || [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) || [];
  const sMap = useMemo(() => new Map(suppliers.map((s) => [s.id, s.name])), [suppliers]);
  const rows = payments.map((p) => ({ ...p, supplierName: sMap.get(p.supplierId) || 'Supplier' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Supplier Payments" description="Local demonstration payable settlements." />
      <DataTable data={rows} columns={columns} title="Supplier Payments" exportFilename="poeage-supplier-payments" />
    </div>
  );
}

export function CashbookPage() {
  const data = useLiveQuery(async () => {
    const [custPay, supPay, exp] = await Promise.all([
      db.customerPayments.toArray(),
      db.supplierPayments.toArray(),
      db.expenses.toArray(),
    ]);
    const entries = [
      ...custPay.map((p) => ({ id: p.id, ref: p.refNumber, date: p.paymentDate, type: 'Inflow', category: 'Customer Receipt', amountPaise: p.amountPaise, status: p.status })),
      ...supPay.map((p) => ({ id: p.id, ref: p.refNumber, date: p.paymentDate, type: 'Outflow', category: 'Supplier Payment', amountPaise: -p.amountPaise, status: p.status })),
      ...exp.slice(0, 60).map((e) => ({ id: e.id, ref: e.refNumber, date: e.date, type: 'Outflow', category: e.category, amountPaise: -e.amountPaise, status: e.status })),
    ];
    return entries.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, []) || [];

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'type', header: 'Flow', cell: ({ getValue }) => <StatusBadge status={String(getValue()) === 'Inflow' ? 'Active' : 'Pending'} /> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className={`font-semibold tabular-nums ${Number(getValue()) >= 0 ? 'text-success' : 'text-error'}`}>{formatCurrency(Number(getValue()))}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Recorded Cashbook" description="Unified ledger of local customer receipts, supplier payments, and operating expenses." />
      <DataTable data={data} columns={columns} title="Cashbook" exportFilename="poeage-cashbook" />
    </div>
  );
}

export function FinancialOverviewPage() {
  const data = useLiveQuery(async () => {
    const [invoices, payments, expenses, memberships, plans] = await Promise.all([
      db.invoices.toArray(),
      db.customerPayments.toArray(),
      db.expenses.toArray(),
      db.memberships.toArray(),
      db.membershipPlans.toArray(),
    ]);
    return { invoices, payments, expenses, memberships, plans };
  }, []);

  if (!data) return null;
  const issued = data.invoices.reduce((s, i) => s + i.grandTotalPaise, 0);
  const collected = data.payments.reduce((s, p) => s + p.amountPaise, 0);
  const exp = data.expenses.reduce((s, e) => s + e.amountPaise, 0);
  const receivables = data.invoices.reduce((s, i) => s + i.outstandingPaise, 0);
  const normalizedMRR = data.memberships
    .filter((m) => m.status === 'Active')
    .reduce((s, m) => s + Math.round(m.planSnapshotPricePaise / Math.max(1, m.planSnapshotDurationMonths)), 0);

  const econ = data.plans.map((p) => {
    const ms = data.memberships.filter((m) => m.planId === p.id);
    const active = ms.filter((m) => m.status === 'Active').length;
    const val = ms.reduce((s, m) => s + m.paidAmountPaise, 0);
    const creditsUsed = ms.reduce((s, m) => s + m.redeemedCredits, 0);
    return { plan: p.name, active, purchaseValue: val, creditsUsed, valueRupees: Math.round(val / 100) };
  });

  return (
    <div className="space-y-5">
      <PageHeader title="Financial Overview & Membership Economics" description="Illustrative demo economics distinguishing purchase value from prepaid credit redemptions." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Issued Net Sales" value={formatCurrency(issued)} tone="primary" />
        <KpiCard label="Recorded Collections" value={formatCurrency(collected)} tone="success" />
        <KpiCard label="Operating Expenses" value={formatCurrency(exp)} tone="error" />
        <KpiCard label="Illustrative Monthly Eq." value={formatCurrency(normalizedMRR)} sub="Normalized active plan value" tone="bronze" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card className="p-5">
          <h3 className="font-heading text-sm font-semibold mb-3">Membership Plan Contribution (₹)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={econ}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="plan" tick={{ fontSize: 10, fill: 'var(--muted-text)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-text)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="valueRupees" name="Purchase Value (₹)" fill="#24594D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5 overflow-x-auto">
          <h3 className="font-heading text-sm font-semibold mb-3">Plan Economics Summary</h3>
          <table className="w-full text-xs text-left">
            <thead className="bg-secondary/60 border-b border-border uppercase text-muted-foreground">
              <tr><th className="px-3 py-2">Plan</th><th className="px-3 py-2">Active</th><th className="px-3 py-2">Credits Used</th><th className="px-3 py-2 text-right">Collected</th></tr>
            </thead>
            <tbody>
              {econ.map((e) => (
                <tr key={e.plan} className="border-b border-border/60">
                  <td className="px-3 py-2.5 font-medium">{e.plan}</td>
                  <td className="px-3 py-2.5 tabular-nums">{e.active}</td>
                  <td className="px-3 py-2.5 tabular-nums">{e.creditsUsed}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{formatCurrency(e.purchaseValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-muted-foreground mt-3">Receivables Outstanding: {formatCurrency(receivables)}. Note: Normalized monthly value is illustrative, not automatic recurring billing.</p>
        </Card>
      </div>
    </div>
  );
}

export function MembershipAnalyticsPage() {
  const data = useLiveQuery(async () => {
    const [memberships, plans, renewals] = await Promise.all([
      db.memberships.toArray(),
      db.membershipPlans.toArray(),
      db.membershipRenewals.toArray(),
    ]);
    return { memberships, plans, renewals };
  }, []);
  if (!data) return null;

  const active = data.memberships.filter((m) => m.status === 'Active').length;
  const expired = data.memberships.filter((m) => m.status === 'Expired').length;
  const frozen = data.memberships.filter((m) => m.status === 'Frozen').length;
  const totalIssued = data.memberships.reduce((s, m) => s + m.totalCreditsIssued, 0);
  const totalRedeemed = data.memberships.reduce((s, m) => s + m.redeemedCredits, 0);
  const creditUtil = totalIssued > 0 ? (totalRedeemed / totalIssued) * 100 : 0;

  const pieData = [
    { name: 'Active', value: active },
    { name: 'Frozen', value: frozen },
    { name: 'Expired', value: expired },
    { name: 'Other', value: Math.max(0, data.memberships.length - active - frozen - expired) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Membership Analytics" description="Retention, credit utilization, renewal funnels, and lifecycle breakdowns." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Active Members" value={active} tone="success" />
        <KpiCard label="Retention Ratio" value={formatPercent((active / Math.max(1, active + expired)) * 100)} tone="primary" />
        <KpiCard label="Credit Utilization" value={formatPercent(creditUtil)} tone="bronze" />
        <KpiCard label="Renewed Terms" value={data.renewals.filter((r) => r.status === 'Renewed').length} tone="info" />
      </div>
      <Card className="p-5">
        <h3 className="font-heading text-sm font-semibold mb-3">Membership Lifecycle Mix</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={95} label>
                {pieData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

export function WorkforceAnalyticsPage() {
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const deptData = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of employees) map.set(e.department, (map.get(e.department) || 0) + 1);
    return Array.from(map.entries()).map(([dept, count]) => ({ dept, count }));
  }, [employees]);

  return (
    <div className="space-y-5">
      <PageHeader title="Workforce Analytics" description="Department staffing distribution, duty status, and utilization benchmarks." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Total Employees" value={employees.length} tone="primary" />
        <KpiCard label="On Duty Now" value={employees.filter((e) => e.dutyStatus === 'On Duty').length} tone="success" />
        <KpiCard label="On Leave" value={employees.filter((e) => e.dutyStatus === 'On Leave').length} tone="warning" />
        <KpiCard label="Avg Rating" value={(employees.reduce((s, e) => s + e.rating, 0) / Math.max(1, employees.length)).toFixed(2)} tone="bronze" />
      </div>
      <Card className="p-5">
        <h3 className="font-heading text-sm font-semibold mb-3">Headcount by Department</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deptData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="dept" tick={{ fontSize: 11, fill: 'var(--muted-text)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--muted-text)' }} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" name="Staff Count" fill="#A67C52" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
