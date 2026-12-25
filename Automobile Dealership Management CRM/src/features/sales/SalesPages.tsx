import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Download, Plus, Printer, Undo2, X } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextDocNumber } from '@/database/db';
import { cancelBookingTransactional } from '@/database/transactions';
import { useAppStore } from '@/stores/appStore';
import { BRAND } from '@/config/brand';
import { calculateOnRoadPrice } from '@/domain/calculations';
import { formatDate, formatINR, nowISO, todayISO, toPaise, uid } from '@/lib/utils';
import { exportReportPdf } from '@/lib/exporters';
import { PageHeader } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/dialogs/Modal';
import type { Booking, DiscountApproval, Quotation, SalesInvoice } from '@/types/models';

export function QuotationsPage() {
  const { selectedBranchId, simulatedStaffName } = useAppStore();
  const [open, setOpen] = useState(false);
  const quotations = (useLiveQuery(() => db.quotations.toArray(), []) ?? []).filter(
    (q) => selectedBranchId === 'all' || q.branchId === selectedBranchId
  );
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const variants = useLiveQuery(() => db.variants.toArray(), []) ?? [];
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  const [form, setForm] = useState({
    customerId: '',
    variantId: '',
    discountRupees: '0',
    accessoriesRupees: '15000',
    warrantyRupees: '12000',
    exchangeRupees: '0',
  });

  const selVariant = variants.find((v) => v.id === form.variantId) ?? variants[0];
  const calc = selVariant
    ? calculateOnRoadPrice({
        exShowroomPaise: selVariant.exShowroomPricePaise,
        dealerDiscountPaise: toPaise(Number(form.discountRupees) || 0),
        registrationChargePaise: Math.round(selVariant.exShowroomPricePaise * 0.1),
        insuranceEstimatePaise: Math.round(selVariant.exShowroomPricePaise * 0.032),
        accessoriesPaise: toPaise(Number(form.accessoriesRupees) || 0),
        extendedWarrantyPaise: toPaise(Number(form.warrantyRupees) || 0),
        additionalChargesPaise: 0,
        taxRatePct: 28,
        exchangeCreditEstimatePaise: toPaise(Number(form.exchangeRupees) || 0),
      })
    : null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selVariant || !calc) return;
    const customer = customers.find((c) => c.id === form.customerId) ?? customers[0];
    const num = await nextDocNumber('QT');
    const ts = nowISO();
    await db.quotations.add({
      id: uid('quo'), quotationNumber: num, revision: 1,
      customerId: customer.id, customerName: customer.name,
      brandId: selVariant.brandId, modelId: selVariant.modelId, variantId: selVariant.id,
      colour: selVariant.colours[0],
      branchId: selectedBranchId !== 'all' ? selectedBranchId : branches[0]?.id,
      consultantId: 'stf_7',
      exShowroomPaise: selVariant.exShowroomPricePaise,
      dealerDiscountPaise: toPaise(Number(form.discountRupees) || 0),
      registrationChargePaise: Math.round(selVariant.exShowroomPricePaise * 0.1),
      insuranceEstimatePaise: Math.round(selVariant.exShowroomPricePaise * 0.032),
      accessoriesPaise: toPaise(Number(form.accessoriesRupees) || 0),
      extendedWarrantyPaise: toPaise(Number(form.warrantyRupees) || 0),
      additionalChargesPaise: 0, taxPaise: calc.taxPaise,
      exchangeCreditEstimatePaise: toPaise(Number(form.exchangeRupees) || 0),
      onRoadPricePaise: calc.grossOnRoadPaise,
      validUntil: todayISO(), estimatedDeliveryDays: 14,
      paymentPreference: 'Finance', status: 'Issued', accessoryIds: [],
      terms: 'Demonstration pricing. Not a statutory offer.', notes: `Prepared by ${simulatedStaffName}`,
      createdAt: ts, updatedAt: ts,
    });
    toast.success(`Quotation ${num} created.`);
    setOpen(false);
  };

  const downloadQuote = async (q: Quotation) => {
    const m = models.find((md) => md.id === q.modelId);
    const v = variants.find((vr) => vr.id === q.variantId);
    await exportReportPdf({
      title: `Customer Quotation ${q.quotationNumber}`,
      subtitle: `${q.customerName} • ${m?.name ?? ''} ${v?.name ?? ''}`,
      headers: ['Component', 'Amount (INR)'],
      rows: [
        ['Ex-Showroom Price (Demo)', formatINR(q.exShowroomPaise)],
        ['Dealer Discount', `- ${formatINR(q.dealerDiscountPaise)}`],
        ['Configured Tax (Demo)', formatINR(q.taxPaise)],
        ['Registration Estimate', formatINR(q.registrationChargePaise)],
        ['Insurance Estimate', formatINR(q.insuranceEstimatePaise)],
        ['Accessories', formatINR(q.accessoriesPaise)],
        ['Extended Warranty', formatINR(q.extendedWarrantyPaise)],
        ['Estimated On-Road Price', formatINR(q.onRoadPricePaise)],
      ],
      filename: `${q.quotationNumber}.pdf`,
      disclaimer: 'DEMONSTRATION QUOTATION — ILLUSTRATIVE PRICING ONLY',
    });
    toast.success(`Downloaded ${q.quotationNumber}.pdf`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Quotations & Estimates"
        subtitle="On-road pricing engine with integer-paise precision and printable PDF quotations"
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-[12.5px] font-medium hover:bg-primary-hover">
            <Plus className="h-4 w-4" /> New Quotation
          </button>
        }
      />
      <DataTable<Quotation>
        data={quotations}
        exportFilename="quotations"
        columns={[
          { key: 'quotationNumber', header: 'Quote #', render: (r) => <span className="font-code text-[12px] font-semibold">{r.quotationNumber}</span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'model', header: 'Model', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'exShowroomPaise', header: 'Ex-Showroom', align: 'right', render: (r) => formatINR(r.exShowroomPaise) },
          { key: 'dealerDiscountPaise', header: 'Discount', align: 'right', render: (r) => formatINR(r.dealerDiscountPaise) },
          { key: 'onRoadPricePaise', header: 'Est. On-Road', align: 'right', render: (r) => <strong>{formatINR(r.onRoadPricePaise)}</strong> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'pdf',
            header: 'PDF',
            sortable: false,
            render: (r) => (
              <button type="button" onClick={() => downloadQuote(r)} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                <Download className="h-3.5 w-3.5" /> PDF
              </button>
            ),
          },
        ]}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Create On-Road Quotation" subtitle="Prices calculated deterministically in integer paise">
        <form onSubmit={handleSave} className="space-y-3.5 text-[13px]">
          <div>
            <label className="block font-medium mb-1">Customer</label>
            <select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background">
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Model & Variant</label>
            <select value={form.variantId} onChange={(e) => setForm({ ...form, variantId: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background">
              {variants.map((v) => <option key={v.id} value={v.id}>{models.find((m) => m.id === v.modelId)?.name} — {v.name} ({formatINR(v.exShowroomPricePaise)})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-medium mb-1">Dealer Discount (₹)</label><input type="number" value={form.discountRupees} onChange={(e) => setForm({ ...form, discountRupees: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background" /></div>
            <div><label className="block font-medium mb-1">Accessories (₹)</label><input type="number" value={form.accessoriesRupees} onChange={(e) => setForm({ ...form, accessoriesRupees: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background" /></div>
            <div><label className="block font-medium mb-1">Extended Warranty (₹)</label><input type="number" value={form.warrantyRupees} onChange={(e) => setForm({ ...form, warrantyRupees: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background" /></div>
            <div><label className="block font-medium mb-1">Exchange Est. (₹)</label><input type="number" value={form.exchangeRupees} onChange={(e) => setForm({ ...form, exchangeRupees: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background" /></div>
          </div>
          {calc && (
            <div className="bg-surface/70 rounded-lg p-3 space-y-1 text-[12.5px]">
              <div className="flex justify-between"><span>Configured Tax (28% Demo)</span><span className="tabular-nums">{formatINR(calc.taxPaise)}</span></div>
              <div className="flex justify-between"><span>Gross On-Road Price</span><strong className="tabular-nums">{formatINR(calc.grossOnRoadPaise)}</strong></div>
              <div className="flex justify-between border-t border-border pt-1 font-semibold text-primary"><span>Net Payable (after exchange)</span><span className="tabular-nums">{formatINR(calc.netPayablePaise)}</span></div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="h-9 px-4 rounded-md border border-border">Cancel</button>
            <button type="submit" className="h-9 px-4 rounded-md bg-primary text-primary-foreground font-medium">Generate Quotation</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function DiscountApprovalsPage() {
  const { simulatedStaffName } = useAppStore();
  const approvals = useLiveQuery(() => db.discountApprovals.toArray(), []) ?? [];

  const decide = async (a: DiscountApproval, status: 'Approved' | 'Rejected') => {
    await db.discountApprovals.update(a.id, { status, approverName: simulatedStaffName, updatedAt: nowISO() });
    toast.success(`${a.approvalRef} ${status.toLowerCase()}.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Discount & Deal Approvals" subtitle="Controlled approval workflow for dealer discounts and special pricing" />
      <DataTable<DiscountApproval>
        data={approvals}
        exportFilename="discount-approvals"
        columns={[
          { key: 'approvalRef', header: 'Ref', render: (r) => <span className="font-code text-[12px] font-medium">{r.approvalRef}</span> },
          { key: 'quotationNumber', header: 'Quote #', render: (r) => <span className="font-code text-[12px]">{r.quotationNumber}</span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'type', header: 'Type' },
          { key: 'requestedAmountPaise', header: 'Requested', align: 'right', render: (r) => formatINR(r.requestedAmountPaise) },
          { key: 'estimatedMarginImpactPct', header: 'Margin Impact', align: 'center', render: (r) => `${r.estimatedMarginImpactPct.toFixed(1)}%` },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Decision',
            sortable: false,
            render: (r) =>
              r.status === 'Pending' ? (
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => decide(r, 'Approved')} className="p-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100" title="Approve"><Check className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => decide(r, 'Rejected')} className="p-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-100" title="Reject"><X className="h-3.5 w-3.5" /></button>
                </div>
              ) : (
                <span className="text-[11px] text-muted-foreground">{r.approverName ?? '—'}</span>
              ),
          },
        ]}
      />
    </div>
  );
}

export function BookingsPage() {
  const { selectedBranchId, simulatedStaffName, simulatedRole } = useAppStore();
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const bookings = (useLiveQuery(() => db.bookings.toArray(), []) ?? []).filter(
    (b) => selectedBranchId === 'all' || b.branchId === selectedBranchId
  );
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelBookingTransactional(
        {
          bookingId: cancelTarget.id,
          reason: 'Customer requested cancellation (Demo)',
          policyDeductionPaise: 0,
          refundMethod: 'Bank Transfer',
        },
        { userName: simulatedStaffName, role: simulatedRole }
      );
      toast.success(`Booking ${cancelTarget.bookingNumber} cancelled & stock released.`);
      setCancelTarget(null);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Bookings" subtitle="Customer bookings, advance tracking, and controlled stock-releasing cancellations" />
      <DataTable<Booking>
        data={bookings}
        exportFilename="vehicle-bookings"
        columns={[
          { key: 'bookingNumber', header: 'Booking #', render: (r) => <span className="font-code text-[12px] font-semibold">{r.bookingNumber}</span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'model', header: 'Model', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'bookingDate', header: 'Booked On', render: (r) => formatDate(r.bookingDate) },
          { key: 'advancePaidPaise', header: 'Advance', align: 'right', render: (r) => formatINR(r.advancePaidPaise) },
          { key: 'agreedOnRoadPaise', header: 'On-Road', align: 'right', render: (r) => formatINR(r.agreedOnRoadPaise) },
          { key: 'allocatedDemoVin', header: 'Allocated VIN', render: (r) => r.allocatedDemoVin ? <span className="font-code text-[11px]">{r.allocatedDemoVin}</span> : '—' },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            sortable: false,
            render: (r) =>
              r.status !== 'Cancelled' && r.status !== 'Delivered' ? (
                <button type="button" onClick={() => setCancelTarget(r)} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-rose-600 hover:underline">
                  <Undo2 className="h-3.5 w-3.5" /> Cancel
                </button>
              ) : null,
          },
        ]}
      />

      <Modal open={!!cancelTarget} onClose={() => setCancelTarget(null)} title={`Cancel Booking ${cancelTarget?.bookingNumber ?? ''}`}>
        {cancelTarget && (
          <div className="space-y-4 text-[13px]">
            <p className="text-muted-foreground">
              Cancelling this booking will automatically release any allocated physical vehicle back to <strong className="text-foreground">Available</strong> stock and record a full refund of{' '}
              <strong className="text-foreground">{formatINR(cancelTarget.advancePaidPaise)}</strong> (demo policy: 0% deduction).
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCancelTarget(null)} className="h-9 px-4 rounded-md border border-border">Keep Booking</button>
              <button type="button" onClick={handleCancel} className="h-9 px-4 rounded-md bg-destructive text-destructive-foreground font-medium">Confirm Cancellation</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function InvoicesPage() {
  const { selectedBranchId } = useAppStore();
  const invoices = (useLiveQuery(() => db.invoices.toArray(), []) ?? []).filter(
    (i) => selectedBranchId === 'all' || i.branchId === selectedBranchId
  );
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];

  const downloadInv = async (inv: SalesInvoice) => {
    await exportReportPdf({
      title: `Sales Invoice ${inv.invoiceNumber}`,
      subtitle: `${inv.customerName} • VIN: ${inv.demoVin}`,
      headers: ['Line Item', 'Amount (INR)'],
      rows: [
        ['Ex-Showroom Price', formatINR(inv.exShowroomPaise)],
        ['Dealer Discount', `- ${formatINR(inv.discountPaise)}`],
        ['Accessories', formatINR(inv.accessoriesPaise)],
        ['Extended Warranty', formatINR(inv.warrantyPaise)],
        ['Net Sales (Excl. Tax)', formatINR(inv.netSalesPaise)],
        ['Configured Tax (Demo)', formatINR(inv.taxPaise)],
        ['Invoice Total', formatINR(inv.totalPaise)],
        ['Booking Advance Adjusted', formatINR(inv.advanceAllocatedPaise)],
        ['Exchange Credit Adjusted', formatINR(inv.exchangeCreditAllocatedPaise)],
        ['Amount Paid', formatINR(inv.amountPaidPaise)],
        ['Outstanding Balance', formatINR(inv.outstandingPaise)],
      ],
      filename: `${inv.invoiceNumber}.pdf`,
      disclaimer: BRAND.invoiceDisclaimer,
    });
    toast.success(`Downloaded ${inv.invoiceNumber}.pdf`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Sales Invoices" subtitle="Posted transaction snapshots • All invoices marked DEMONSTRATION — NOT A VALID TAX INVOICE" />
      <DataTable<SalesInvoice>
        data={invoices}
        exportFilename="sales-invoices"
        columns={[
          { key: 'invoiceNumber', header: 'Invoice #', render: (r) => <span className="font-code text-[12px] font-semibold">{r.invoiceNumber}</span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'model', header: 'Vehicle', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'demoVin', header: 'Demo VIN', render: (r) => <span className="font-code text-[11px]">{r.demoVin}</span> },
          { key: 'invoiceDate', header: 'Date', render: (r) => formatDate(r.invoiceDate) },
          { key: 'totalPaise', header: 'Total', align: 'right', render: (r) => <strong>{formatINR(r.totalPaise)}</strong> },
          { key: 'outstandingPaise', header: 'Balance', align: 'right', render: (r) => <span className={r.outstandingPaise > 0 ? 'text-rose-600 font-semibold' : 'text-emerald-600'}>{formatINR(r.outstandingPaise)}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'pdf',
            header: 'Print / PDF',
            sortable: false,
            render: (r) => (
              <button type="button" onClick={() => downloadInv(r)} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                <Printer className="h-3.5 w-3.5" /> PDF
              </button>
            ),
          },
        ]}
      />
    </div>
  );
}

export function SimpleTablePage({
  title,
  subtitle,
  table,
  exportName,
  columns,
}: {
  title: string;
  subtitle: string;
  table: () => Promise<any[]>;
  exportName: string;
  columns: any[];
}) {
  const rows = useLiveQuery(table, []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title={title} subtitle={subtitle} />
      <DataTable data={rows} exportFilename={exportName} columns={columns} />
    </div>
  );
}
