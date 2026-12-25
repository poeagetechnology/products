import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { IndianRupee, Download, Clock, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { calculateFeeDemandTotals } from '@/services/business.service';
import { generateFeeReceiptPDF } from '@/services/pdf.service';
import { formatDate, formatINRFromPaise, makeId, todayISO } from '@/utils/format';
import type { DaycareEnrollment, ExtendedCareRecord, FeeDemand, PaymentRecord, ExpenseRecord } from '@/types';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, FormField, Modal, PageHeader, StatCard, StatusBadge, inputCls } from '@/components/common/UIPrimitives';

/* ================= FINANCE DASHBOARD ================= */
export function FinanceDashboardPage() {
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];

  const totals = useMemo(() => {
    const netDemand = demands.reduce((s, d) => s + calculateFeeDemandTotals(d).netDemandPaise, 0);
    const collected = payments.filter((p) => p.status === 'completed').reduce((s, p) => s + p.amountPaise, 0);
    const outstanding = demands.reduce((s, d) => s + calculateFeeDemandTotals(d).outstandingPaise, 0);
    const expTotal = expenses.reduce((s, e) => s + e.amountPaise, 0);
    return { netDemand, collected, outstanding, expTotal, surplus: collected - expTotal };
  }, [demands, payments, expenses]);

  const chartData = [
    { name: 'Net Demand', amount: Math.round(totals.netDemand / 100) },
    { name: 'Collected', amount: Math.round(totals.collected / 100) },
    { name: 'Outstanding', amount: Math.round(totals.outstanding / 100) },
    { name: 'Expenses', amount: Math.round(totals.expTotal / 100) },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader title="Finance & Billing Dashboard" description="Integer paise calculations using local demonstration records. No real payment gateway." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Net Fee Demand" value={formatINRFromPaise(totals.netDemand)} icon={<IndianRupee className="w-5 h-5" />} accentColor="teal" />
        <StatCard label="Fees Collected" value={formatINRFromPaise(totals.collected)} icon={<CheckCircle2 className="w-5 h-5" />} accentColor="success" />
        <StatCard label="Outstanding" value={formatINRFromPaise(totals.outstanding)} icon={<Clock className="w-5 h-5" />} accentColor="warning" />
        <StatCard label="Operating Surplus (Demo)" value={formatINRFromPaise(totals.surplus)} icon={<IndianRupee className="w-5 h-5" />} accentColor="info" />
      </div>
      <Card className="p-5">
        <h2 className="text-sm font-bold font-heading mb-4">Financial Summary (INR)</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="amount" fill="#277D76" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

/* ================= FEE COLLECTIONS ================= */
export function FeeCollectionsPage() {
  const { activeUserName } = useAppStore();
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const [selected, setSelected] = useState<FeeDemand | null>(null);
  const [amountRupees, setAmountRupees] = useState('');
  const [method, setMethod] = useState<PaymentRecord['method']>('UPI reference');

  const recordPayment = async () => {
    if (!selected) return;
    const paise = Math.round(Number(amountRupees) * 100);
    if (!Number.isFinite(paise) || paise <= 0) {
      toast.error('Please enter a valid positive payment amount.');
      return;
    }
    const newPaid = selected.paidAmountPaise + paise;
    const calc = calculateFeeDemandTotals({ ...selected, paidAmountPaise: newPaid });
    const now = new Date().toISOString();
    const receipt: PaymentRecord = {
      id: makeId('PAY'),
      receiptNumber: `RCP-26-${Date.now().toString().slice(-4)}`,
      childId: selected.childId,
      feeDemandId: selected.id,
      branchId: selected.branchId,
      amountPaise: paise,
      paymentDate: todayISO(),
      method,
      reference: `DEMO-${Date.now().toString().slice(-6)}`,
      collectedBy: activeUserName,
      notes: 'Local demo payment record.',
      status: 'completed',
      createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
    };

    await db.transaction('rw', [db.feeDemands, db.payments], async () => {
      await db.payments.add(receipt);
      await db.feeDemands.update(selected.id, {
        paidAmountPaise: newPaid,
        status: calc.computedStatus,
        updatedAt: now,
      });
    });

    const ch = children.find((c) => c.id === selected.childId);
    if (ch) generateFeeReceiptPDF(ch, receipt, { ...selected, paidAmountPaise: newPaid });
    toast.success(`Recorded ${formatINRFromPaise(paise)} payment & generated receipt ${receipt.receiptNumber}.`);
    setSelected(null);
    setAmountRupees('');
  };

  const columns: ColumnDef<FeeDemand>[] = [
    { accessorKey: 'invoiceNumber', header: 'Invoice' },
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'grossAmountPaise', header: 'Net Demand', cell: ({ row }) => formatINRFromPaise(calculateFeeDemandTotals(row.original).netDemandPaise) },
    { accessorKey: 'paidAmountPaise', header: 'Paid', cell: ({ row }) => formatINRFromPaise(row.original.paidAmountPaise) },
    { id: 'balance', header: 'Balance', cell: ({ row }) => formatINRFromPaise(calculateFeeDemandTotals(row.original).outstandingPaise) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'act',
      header: 'Action',
      cell: ({ row }) => {
        const bal = calculateFeeDemandTotals(row.original).outstandingPaise;
        return bal > 0 ? (
          <Button size="sm" onClick={() => { setSelected(row.original); setAmountRupees(String(bal / 100)); }}>
            Collect
          </Button>
        ) : null;
      },
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Fee Collection & Child Fee Ledger" description="Supports full and partial payments with instant PDF receipt generation." />
      <DataTable data={demands} columns={columns} searchPlaceholder="Search invoices or child..." exportFilename="fee-demands" />
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Record Demo Fee Payment">
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">Invoice: <strong>{selected?.invoiceNumber}</strong> — {selected?.description}</p>
          <FormField label="Payment Amount (INR)" required>
            <input type="number" className={inputCls} value={amountRupees} onChange={(e) => setAmountRupees(e.target.value)} />
          </FormField>
          <FormField label="Method">
            <select className={inputCls} value={method} onChange={(e) => setMethod(e.target.value as any)}>
              <option>UPI reference</option>
              <option>Cash</option>
              <option>Bank transfer</option>
              <option>Cheque</option>
              <option>Card reference</option>
            </select>
          </FormField>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
          <Button onClick={recordPayment}>Record & Download Receipt</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ================= RECEIPTS ================= */
export function ReceiptsPage() {
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const columns: ColumnDef<PaymentRecord>[] = [
    { accessorKey: 'receiptNumber', header: 'Receipt' },
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => formatDate(row.original.paymentDate) },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => formatINRFromPaise(row.original.amountPaise) },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'pdf',
      header: 'PDF',
      cell: ({ row }) => {
        const ch = children.find((c) => c.id === row.original.childId);
        return ch ? (
          <Button size="sm" variant="outline" onClick={() => generateFeeReceiptPDF(ch, row.original, demands.find((d) => d.id === row.original.feeDemandId))}>
            <Download className="w-3.5 h-3.5" /> PDF
          </Button>
        ) : null;
      },
    },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Invoices & Receipts" description="Download branded demonstration PDF fee receipts." />
      <DataTable data={payments} columns={columns} searchPlaceholder="Search receipts..." exportFilename="fee-receipts" />
    </div>
  );
}

/* ================= EXPENSES ================= */
export function ExpensesPage() {
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const columns: ColumnDef<ExpenseRecord>[] = [
    { accessorKey: 'voucherNumber', header: 'Voucher' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'vendor', header: 'Vendor' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => formatINRFromPaise(row.original.amountPaise) },
    { accessorKey: 'approvalStatus', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.approvalStatus} /> },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Expenses & Cashbook" description="Operational expenditure vouchers separated from fee collections." />
      <DataTable data={expenses} columns={columns} searchPlaceholder="Search expenses..." exportFilename="expenses" />
    </div>
  );
}

/* ================= DAYCARE ================= */
export function DaycarePage() {
  const enrollments = useLiveQuery(() => db.daycareEnrollments.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const columns: ColumnDef<DaycareEnrollment>[] = [
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'planName', header: 'Plan' },
    { accessorKey: 'scheduledArrival', header: 'Arrival' },
    { accessorKey: 'scheduledDeparture', header: 'Departure' },
    { accessorKey: 'gracePeriodMins', header: 'Grace (mins)' },
    { accessorKey: 'monthlyFeePaise', header: 'Monthly Fee', cell: ({ row }) => formatINRFromPaise(row.original.monthlyFeePaise) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Daycare Enrollments" description="Manage full-day, extended-day, and after-school care plans." />
      <DataTable data={enrollments} columns={columns} searchPlaceholder="Search daycare enrollments..." />
    </div>
  );
}

/* ================= EXTENDED CARE BILLING ================= */
export function DaycareBillingPage() {
  const records = useLiveQuery(() => db.extendedCareRecords.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const columns: ColumnDef<ExtendedCareRecord>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'rawExtensionMins', header: 'Raw (mins)' },
    { accessorKey: 'gracePeriodMins', header: 'Grace (mins)' },
    { accessorKey: 'billableMins', header: 'Billable (mins)' },
    { accessorKey: 'calculatedAmountPaise', header: 'Amount', cell: ({ row }) => formatINRFromPaise(row.original.calculatedAmountPaise) },
    { accessorKey: 'approvalStatus', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.approvalStatus} /> },
    {
      id: 'act',
      header: 'Review',
      cell: ({ row }) =>
        row.original.approvalStatus === 'pending_review' ? (
          <Button size="sm" variant="outline" onClick={async () => { await db.extendedCareRecords.update(row.original.id, { approvalStatus: 'approved' }); toast.success('Extended care billing approved.'); }}>
            Approve
          </Button>
        ) : null,
    },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Extended Care & Hourly Billing" description="Billable extensions subtract configured grace period. Unresolved sessions are never auto-billed." />
      <DataTable data={records} columns={columns} searchPlaceholder="Search extended care..." exportFilename="extended-care-billing" />
    </div>
  );
}
