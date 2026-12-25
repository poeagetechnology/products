import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { Card, PageHeader } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { formatDate, formatINR } from '@/utils/format';

interface CashEntry {
  id: string;
  date: string;
  refNo: string;
  sourceType: string;
  description: string;
  method: string;
  inflowPaise: number;
  outflowPaise: number;
  balancePaise: number;
}

export const CashbookPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [payments, deposits, expenses, vendorPayments, staffPayments, refunds] = await Promise.all([
      db.customerPayments.toArray(),
      db.securityDeposits.toArray(),
      db.expenses.toArray(),
      db.vendorPayments.toArray(),
      db.staffPayments.toArray(),
      db.refunds.toArray(),
    ]);
    return { payments, deposits, expenses, vendorPayments, staffPayments, refunds };
  }, []);

  const { rows, totalIn, totalOut } = useMemo(() => {
    if (!data) return { rows: [] as CashEntry[], totalIn: 0, totalOut: 0 };
    const raw: Array<Omit<CashEntry, 'balancePaise'>> = [];

    data.payments
      .filter((p) => p.status !== 'Reversed')
      .forEach((p) =>
        raw.push({
          id: `p-${p.id}`,
          date: p.paymentDate,
          refNo: p.refNo,
          sourceType: p.paymentType,
          description: `${p.customerName} — ${p.purpose}`,
          method: p.method,
          inflowPaise: p.amountPaise,
          outflowPaise: 0,
        })
      );

    data.deposits
      .filter((d) => d.receivedPaise > 0 && d.receiptDate)
      .forEach((d) =>
        raw.push({
          id: `d-${d.id}`,
          date: d.receiptDate!,
          refNo: d.refNo,
          sourceType: 'Security Deposit Received',
          description: `${d.customerName} — Refundable Deposit`,
          method: d.method ?? 'UPI Recorded',
          inflowPaise: d.receivedPaise,
          outflowPaise: 0,
        })
      );

    data.expenses
      .filter((e) => e.status === 'Active' && e.paymentStatus === 'Paid Recorded')
      .forEach((e) =>
        raw.push({
          id: `e-${e.id}`,
          date: e.expenseDate,
          refNo: e.refNo,
          sourceType: 'Expense',
          description: e.description,
          method: e.method,
          inflowPaise: 0,
          outflowPaise: e.amountPaise,
        })
      );

    data.vendorPayments
      .filter((vp) => vp.status === 'Recorded')
      .forEach((vp) =>
        raw.push({
          id: `vp-${vp.id}`,
          date: vp.paymentDate,
          refNo: vp.refNo,
          sourceType: 'Vendor Payment',
          description: `Payment to ${vp.vendorName}`,
          method: vp.method,
          inflowPaise: 0,
          outflowPaise: vp.amountPaise,
        })
      );

    data.staffPayments
      .filter((sp) => sp.paidPaise > 0 && sp.paymentDate)
      .forEach((sp) =>
        raw.push({
          id: `sp-${sp.id}`,
          date: sp.paymentDate!,
          refNo: sp.refNo,
          sourceType: 'Staff Payment',
          description: `${sp.employeeName} — ${sp.periodLabel}`,
          method: sp.paymentMethod ?? 'Bank Transfer Recorded',
          inflowPaise: 0,
          outflowPaise: sp.paidPaise,
        })
      );

    data.refunds
      .filter((r) => r.status === 'Refund Recorded' && r.refundDate)
      .forEach((r) =>
        raw.push({
          id: `rf-${r.id}`,
          date: r.refundDate!,
          refNo: r.refNo,
          sourceType: r.category,
          description: `Refund to ${r.customerName}`,
          method: r.method ?? 'Bank Transfer Recorded',
          inflowPaise: 0,
          outflowPaise: r.approvedPaise,
        })
      );

    raw.sort((a, b) => a.date.localeCompare(b.date));
    let running = 0;
    let totalIn = 0;
    let totalOut = 0;
    const rows: CashEntry[] = raw.map((r) => {
      totalIn += r.inflowPaise;
      totalOut += r.outflowPaise;
      running += r.inflowPaise - r.outflowPaise;
      return { ...r, balancePaise: running };
    });

    return { rows: rows.reverse(), totalIn, totalOut };
  }, [data]);

  const columns: ColumnDef<CashEntry>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'refNo', header: 'Reference', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNo}</span> },
    { accessorKey: 'sourceType', header: 'Source Type' },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'inflowPaise', header: 'Inflow', cell: ({ row }) => row.original.inflowPaise > 0 ? <span className="text-success font-semibold tabular-nums">{formatINR(row.original.inflowPaise)}</span> : '—' },
    { accessorKey: 'outflowPaise', header: 'Outflow', cell: ({ row }) => row.original.outflowPaise > 0 ? <span className="text-danger font-semibold tabular-nums">{formatINR(row.original.outflowPaise)}</span> : '—' },
    { accessorKey: 'balancePaise', header: 'Running Balance', cell: ({ row }) => <span className="font-bold tabular-nums">{formatINR(row.original.balancePaise)}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Recorded Cashbook"
        description="Demonstration cash movement register derived directly from source transactions (not a bank statement)."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4"><div className="text-xs text-muted">Total Recorded Inflows</div><div className="text-xl font-bold text-success tabular-nums mt-1">{formatINR(totalIn)}</div></Card>
        <Card className="p-4"><div className="text-xs text-muted">Total Recorded Outflows</div><div className="text-xl font-bold text-danger tabular-nums mt-1">{formatINR(totalOut)}</div></Card>
        <Card className="p-4"><div className="text-xs text-muted">Net Recorded Cash Movement</div><div className="text-xl font-bold text-primary tabular-nums mt-1">{formatINR(totalIn - totalOut)}</div></Card>
      </div>
      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search cashbook entries..."
        exportTitle="Recorded Cashbook"
        exportFileName="poeage-cashbook"
        exportColumns={[
          { header: 'Date', accessor: (r) => formatDate(r.date) },
          { header: 'Reference', accessor: (r) => r.refNo },
          { header: 'Source', accessor: (r) => r.sourceType },
          { header: 'Description', accessor: (r) => r.description },
          { header: 'Method', accessor: (r) => r.method },
          { header: 'Inflow (INR)', accessor: (r) => r.inflowPaise / 100 },
          { header: 'Outflow (INR)', accessor: (r) => r.outflowPaise / 100 },
          { header: 'Balance (INR)', accessor: (r) => r.balancePaise / 100 },
        ]}
        filters={[{ key: 'sourceType', label: 'Source', options: ['Advance', 'Invoice Payment', 'Security Deposit Received', 'Expense', 'Vendor Payment', 'Staff Payment', 'Security Deposit Refund', 'Advance Refund'], getValue: (r) => r.sourceType }]}
      />
    </div>
  );
};
