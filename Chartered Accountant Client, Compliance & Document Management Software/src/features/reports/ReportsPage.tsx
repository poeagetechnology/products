import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DataTable } from '@/components/tables/DataTable';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { db } from '@/database/db';
import { formatCompactINR, formatINR, roundMoney } from '@/utils/format';

export function ReportsPage({ defaultTab = 'overview', title = 'Reports & Analytics' }: { defaultTab?: 'overview' | 'profitability' | 'employees'; title?: string }) {
  const [tab, setTab] = useState(defaultTab);

  const data = useLiveQuery(async () => {
    const [clients, invoices, payments, expenses, timesheets, tasks, employees, compliances] = await Promise.all([
      db.clients.filter((c) => !c.isArchived).toArray(),
      db.invoices.filter((i) => !i.isArchived && i.status !== 'Cancelled').toArray(),
      db.payments.filter((p) => !p.isArchived && p.status === 'Received').toArray(),
      db.expenses.filter((e) => !e.isArchived).toArray(),
      db.timesheets.filter((t) => !t.isArchived).toArray(),
      db.tasks.filter((t) => !t.isArchived).toArray(),
      db.employees.filter((e) => !e.isArchived).toArray(),
      db.complianceInstances.filter((c) => !c.isArchived).toArray(),
    ]);
    return { clients, invoices, payments, expenses, timesheets, tasks, employees, compliances };
  }, []);

  const summary = useMemo(() => {
    if (!data) return null;
    const billed = data.invoices.reduce((s, i) => s + i.invoiceTotal, 0);
    const collected = data.payments.reduce((s, p) => s + p.amount, 0);
    const expenseTotal = data.expenses.reduce((s, e) => s + e.amount, 0);
    const receivable = data.invoices.reduce((s, i) => s + i.outstandingBalance, 0);

    // Client profitability: Billed Demo Fees - Allocated Labour Cost - Direct Expenses
    const profRows = data.clients.slice(0, 40).map((c) => {
      const cBilled = data.invoices.filter((i) => i.clientId === c.id).reduce((s, i) => s + i.invoiceTotal, 0);
      const cCollected = data.payments.filter((p) => p.clientId === c.id).reduce((s, p) => s + p.amount, 0);
      const cLabour = data.timesheets.filter((t) => t.clientId === c.id).reduce((s, t) => s + roundMoney((t.durationMinutes / 60) * t.hourlyCost), 0);
      const cExp = data.expenses.filter((e) => e.clientId === c.id).reduce((s, e) => s + e.amount, 0);
      const contribution = roundMoney(cBilled - cLabour - cExp);
      return {
        clientCode: c.clientCode,
        clientName: c.legalBusinessName,
        billed: cBilled,
        collected: cCollected,
        labourCost: cLabour,
        directExpenses: cExp,
        contribution,
      };
    });

    const empRows = data.employees.map((e) => {
      const eTasks = data.tasks.filter((t) => t.assignedEmployeeId === e.id);
      const done = eTasks.filter((t) => t.status === 'Completed' || t.status === 'Approved').length;
      const hrs = roundMoney(data.timesheets.filter((t) => t.employeeId === e.id).reduce((s, t) => s + t.durationMinutes, 0) / 60);
      const billHrs = roundMoney(data.timesheets.filter((t) => t.employeeId === e.id && t.billable).reduce((s, t) => s + t.durationMinutes, 0) / 60);
      return {
        name: e.fullName,
        department: e.department,
        assignedTasks: eTasks.length,
        completedTasks: done,
        completionRate: eTasks.length > 0 ? Math.round((done / eTasks.length) * 100) : 0,
        totalHours: hrs,
        billableHours: billHrs,
      };
    });

    return { billed, collected, expenseTotal, receivable, profRows, empRows };
  }, [data]);

  if (!data || !summary) return <div className="p-8 text-sm text-muted-foreground">Computing reports from IndexedDB...</div>;

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description="Dynamic practice reports. Engagement contribution = recognized demo fees − allocated labour cost − direct expenses (distinct from statutory accounting profit)."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Billed Revenue" value={formatCompactINR(summary.billed)} />
        <KpiCard label="Collected Cash" value={formatCompactINR(summary.collected)} tone="success" />
        <KpiCard label="Receivables" value={formatCompactINR(summary.receivable)} tone="danger" />
        <KpiCard label="Recorded Expenses" value={formatCompactINR(summary.expenseTotal)} tone="warning" />
      </div>

      <div className="flex gap-1 border-b border-border pb-2">
        {([
          ['overview', 'Practice Overview'],
          ['profitability', 'Client Profitability'],
          ['employees', 'Employee Performance'],
        ] as const).map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={`rounded-md px-3 py-1.5 text-xs font-medium ${tab === key ? 'bg-navy text-white' : 'text-muted-foreground hover:bg-muted'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
          <h3 className="mb-3 font-heading text-sm font-bold">Top Client Billed vs Contribution (INR)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.profRows.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="clientCode" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Bar dataKey="billed" name="Billed Fees" fill="#142B45" radius={[3, 3, 0, 0]} />
                <Bar dataKey="contribution" name="Est. Contribution" fill="#16876B" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {tab === 'profitability' && (
        <DataTable
          data={summary.profRows}
          exportTitle="Client Profitability Analysis"
          exportFilename="poeage-ca-client-profitability"
          columns={[
            { accessorKey: 'clientCode', header: 'ID' },
            { accessorKey: 'clientName', header: 'Client' },
            { accessorKey: 'billed', header: 'Billed Fees', cell: ({ row }) => formatINR(row.original.billed) },
            { accessorKey: 'collected', header: 'Collected', cell: ({ row }) => formatINR(row.original.collected) },
            { accessorKey: 'labourCost', header: 'Labour Cost', cell: ({ row }) => formatINR(row.original.labourCost) },
            { accessorKey: 'directExpenses', header: 'Direct Exp', cell: ({ row }) => formatINR(row.original.directExpenses) },
            { accessorKey: 'contribution', header: 'Contribution', cell: ({ row }) => <span className={`font-semibold tabular-nums ${row.original.contribution >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatINR(row.original.contribution)}</span> },
          ]}
        />
      )}

      {tab === 'employees' && (
        <DataTable
          data={summary.empRows}
          exportTitle="Employee Performance Report"
          exportFilename="poeage-ca-employee-performance"
          columns={[
            { accessorKey: 'name', header: 'Employee' },
            { accessorKey: 'department', header: 'Department' },
            { accessorKey: 'assignedTasks', header: 'Tasks Assigned' },
            { accessorKey: 'completedTasks', header: 'Completed' },
            { accessorKey: 'completionRate', header: 'Completion %', cell: ({ row }) => `${row.original.completionRate}%` },
            { accessorKey: 'totalHours', header: 'Total Hrs' },
            { accessorKey: 'billableHours', header: 'Billable Hrs' },
          ]}
        />
      )}
    </div>
  );
}
