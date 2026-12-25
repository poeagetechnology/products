import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, PageHeader } from '@/components/ui/primitives';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { formatDate, formatINR } from '@/utils/format';
import { exportInvoicePDF } from '@/utils/pdfExport';
import type { CustomerPayment, GiftVoucher, Invoice, Promotion, RefundRecord } from '@/types/models';

export const InvoicesPage: React.FC<{ filterType?: 'All' | 'Retail' }> = ({ filterType = 'All' }) => {
  const { selectedBranchId } = useAppStore();
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const brMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);

  const data = useMemo(
    () =>
      invoices
        .filter((i) => (selectedBranchId === 'all' ? true : i.branchId === selectedBranchId))
        .filter((i) => filterType === 'All' || i.invoiceType === 'Retail Product' || i.productSubtotalPaise > 0)
        .sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate)),
    [invoices, selectedBranchId, filterType],
  );

  const columns: ColumnDef<Invoice>[] = [
    { key: 'ref', header: 'Invoice #', exportValue: (i) => i.ref, render: (i) => <span className="font-mono text-xs font-semibold text-primary">{i.ref}</span> },
    { key: 'cust', header: 'Customer', exportValue: (i) => custMap.get(i.customerId)?.name ?? '', render: (i) => custMap.get(i.customerId)?.name ?? 'Customer' },
    { key: 'type', header: 'Type', render: (i) => i.invoiceType },
    { key: 'date', header: 'Date', sortValue: (i) => i.invoiceDate, render: (i) => formatDate(i.invoiceDate) },
    { key: 'total', header: 'Grand Total', sortValue: (i) => i.grandTotalPaise, render: (i) => <span className="font-bold tabular-nums">{formatINR(i.grandTotalPaise)}</span> },
    { key: 'bal', header: 'Balance', render: (i) => <span className={`tabular-nums font-semibold ${i.balancePaise > 0 ? 'text-warning' : 'text-success'}`}>{formatINR(i.balancePaise)}</span> },
    { key: 'status', header: 'Status', render: (i) => <Badge>{i.status}</Badge> },
    {
      key: 'pdf',
      header: 'PDF',
      render: (i) => (
        <Button size="sm" variant="outline" onClick={() => exportInvoicePDF(i, custMap.get(i.customerId)?.name ?? 'Customer', brMap.get(i.branchId)?.name ?? 'Poeage Studio')}>
          <Download className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title={filterType === 'Retail' ? 'Retail Product Sales' : 'Sales Invoices'} description="Immutable demonstration invoice snapshots with PDF download." />
      <DataTable data={data} columns={columns} statusOptions={['Issued', 'Partially Paid', 'Paid', 'Overdue', 'Void']} getStatus={(i) => i.status} exportFilename="poeage-invoices" />
    </div>
  );
};

export const PaymentsPage: React.FC<{ kindFilter?: 'All' | 'Deposit' | 'Package' }> = ({ kindFilter = 'All' }) => {
  const payments = useLiveQuery(() => db.customerPayments.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  const data = useMemo(
    () =>
      payments.filter((p) => {
        if (kindFilter === 'Deposit') return p.paymentKind === 'Appointment Deposit' || p.paymentKind === 'Bridal Advance';
        if (kindFilter === 'Package') return p.paymentKind === 'Package Payment' || p.paymentKind === 'Membership Payment';
        return true;
      }),
    [payments, kindFilter],
  );

  const columns: ColumnDef<CustomerPayment>[] = [
    { key: 'ref', header: 'Receipt #', render: (p) => <span className="font-mono text-xs font-semibold text-primary">{p.ref}</span> },
    { key: 'cust', header: 'Customer', render: (p) => custMap.get(p.customerId)?.name ?? 'Customer' },
    { key: 'kind', header: 'Kind', render: (p) => p.paymentKind },
    { key: 'method', header: 'Method', render: (p) => p.method },
    { key: 'date', header: 'Date', render: (p) => formatDate(p.date) },
    { key: 'amt', header: 'Amount', render: (p) => <span className="font-bold tabular-nums text-success">{formatINR(p.amountPaise)}</span> },
    { key: 'status', header: 'Status', render: (p) => <Badge>{p.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title={kindFilter === 'Deposit' ? 'Appointment & Bridal Deposits' : kindFilter === 'Package' ? 'Package & Membership Payments' : 'Customer Payments'} description="Local recorded payment ledger — no actual money collection." />
      <DataTable data={data} columns={columns} exportFilename="poeage-customer-payments" />
    </div>
  );
};

export const GiftVouchersPage: React.FC = () => {
  const vouchers = useLiveQuery(() => db.giftVouchers.toArray(), []) ?? [];
  const columns: ColumnDef<GiftVoucher>[] = [
    { key: 'code', header: 'Code', render: (v) => <span className="font-mono text-xs font-bold text-primary">{v.code}</span> },
    { key: 'recip', header: 'Recipient (Demo)', render: (v) => v.recipientName },
    { key: 'type', header: 'Type', render: (v) => v.voucherType },
    { key: 'init', header: 'Initial Value', render: (v) => formatINR(v.initialValuePaise) },
    { key: 'rem', header: 'Remaining', render: (v) => <span className="font-bold tabular-nums">{formatINR(v.remainingValuePaise)}</span> },
    { key: 'exp', header: 'Expiry', render: (v) => formatDate(v.expiryDate) },
    { key: 'status', header: 'Status', render: (v) => <Badge>{v.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Gift Vouchers" description="Fictional printable demonstration vouchers — not redeemable real instruments." />
      <DataTable data={vouchers} columns={columns} statusOptions={['Active', 'Partially Redeemed', 'Redeemed', 'Expired']} getStatus={(v) => v.status} />
    </div>
  );
};

export const PromotionsPage: React.FC = () => {
  const promos = useLiveQuery(() => db.promotions.toArray(), []) ?? [];
  const columns: ColumnDef<Promotion>[] = [
    { key: 'code', header: 'Coupon', render: (p) => <span className="font-mono text-xs font-bold text-primary">{p.couponCode}</span> },
    { key: 'name', header: 'Promotion', render: (p) => p.name },
    { key: 'val', header: 'Discount', render: (p) => p.discountType === 'Percentage' ? `${p.discountValue}%` : formatINR(p.discountValue) },
    { key: 'dates', header: 'Validity', render: (p) => `${formatDate(p.startDate)} – ${formatDate(p.endDate)}` },
    { key: 'used', header: 'Usage', render: (p) => `${p.usedCount} / ${p.usageLimit}` },
    { key: 'status', header: 'Status', render: (p) => <Badge>{p.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Discounts & Promotions" description="Coupon codes validated automatically at POS billing." />
      <DataTable data={promos} columns={columns} statusOptions={['Active', 'Scheduled', 'Expired', 'Disabled']} getStatus={(p) => p.status} />
    </div>
  );
};

export const RefundsPage: React.FC = () => {
  const refunds = useLiveQuery(() => db.refunds.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const columns: ColumnDef<RefundRecord>[] = [
    { key: 'ref', header: 'Ref', render: (r) => <span className="font-mono text-xs font-semibold text-primary">{r.ref}</span> },
    { key: 'cust', header: 'Customer', render: (r) => custMap.get(r.customerId)?.name ?? 'Customer' },
    { key: 'cat', header: 'Category', render: (r) => r.category },
    { key: 'amt', header: 'Eligible', render: (r) => formatINR(r.eligibleAmountPaise) },
    { key: 'restock', header: 'Restock?', render: (r) => r.restockEligible ? <Badge tone="success">Eligible</Badge> : <Badge tone="neutral">No</Badge> },
    { key: 'status', header: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'act',
      header: 'Action',
      render: (r) => r.status === 'Requested' ? (
        <Button size="sm" variant="outline" onClick={async () => { await db.refunds.update(r.id, { status: 'Refund Recorded', approvedAmountPaise: r.eligibleAmountPaise }); toast.success('Refund recorded (demo).'); }}>
          Approve
        </Button>
      ) : null,
    },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Refunds & Returns" description="Controlled adjustment workflow. Opened/damaged cosmetics are never auto-restocked." />
      <DataTable data={refunds} columns={columns} statusOptions={['Requested', 'Approved', 'Refund Recorded', 'Rejected']} getStatus={(r) => r.status} />
    </div>
  );
};
