import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Download, IndianRupee, CheckCircle2 } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { recordCustomerPayment } from '@/domain/services/workflowService';
import { exportDocumentToPdf, exportRowsToCsv, exportRowsToExcel } from '@/database/backup/backupService';
import { EntityCrudPage } from '@/features/generic/EntityCrudPage';
import { DataTable } from '@/components/shared/DataTable';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button, KpiCard, PageHeader } from '@/components/shared/UIPrimitives';
import { InputField, inputCls, Modal, selectCls } from '@/components/shared/Modal';
import { formatDate, formatDateTime, formatINR, formatKm, safePercent } from '@/utils/format';
import type { Invoice, PaymentMethod } from '@/types/models';

export const TripProgressPage = ({ exceptionsOnly = false }: { exceptionsOnly?: boolean }) => (
  <EntityCrudPage
    title={exceptionsOnly ? 'Trip Exceptions' : 'Trip Lifecycle & Progress'}
    subtitle="Administrative trip execution log, odometer readings, and recorded deviations (Demo)."
    tableName="trips"
    branchScoped
    allowCreate={false}
    filterFn={exceptionsOnly ? (t: any) => !!t.hasException : undefined}
    exportName={exceptionsOnly ? 'poeage-trip-exceptions' : 'poeage-trips'}
    columns={[
      { accessorKey: 'referenceNumber', header: 'Trip Ref', cell: ({ row }) => <Link to={`/bookings/${row.original.bookingId}`} className="font-semibold text-primary hover:underline tabular-nums">{row.original.referenceNumber}</Link> },
      { accessorKey: 'customerName', header: 'Customer' },
      { id: 'route', header: 'Route', cell: ({ row }) => `${row.original.pickupCity} → ${row.original.dropCity}` },
      { accessorKey: 'driverName', header: 'Driver' },
      { accessorKey: 'vehicleIdentifier', header: 'Vehicle', cell: ({ row }) => <span className="tabular-nums">{row.original.vehicleIdentifier ?? '—'}</span> },
      { accessorKey: 'recordedDistanceKm', header: 'Rec. Km', cell: ({ row }) => <span className="tabular-nums">{formatKm(row.original.recordedDistanceKm)}</span> },
      { accessorKey: 'estimatedFarePaise', header: 'Est. Fare', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.estimatedFarePaise)}</span> },
      { accessorKey: 'progressStatus', header: 'Progress', cell: ({ row }) => <StatusBadge status={row.original.progressStatus} /> },
    ]}
    fields={[
      { key: 'progressStatus', label: 'Progress Status', type: 'select', options: ['Driver Assigned', 'Assignment Accepted — Demo', 'Driver En Route — Demo', 'Driver Arrived — Demo', 'Customer Pickup Recorded', 'Trip Started', 'Trip in Progress — Demo', 'Drop-off Recorded', 'Trip Completed', 'Final Fare Pending', 'Billing Completed'] },
      { key: 'startOdometerKm', label: 'Start Odometer (km)', type: 'number' },
      { key: 'endOdometerKm', label: 'End Odometer (km)', type: 'number' },
      { key: 'waitingMinutes', label: 'Waiting Minutes', type: 'number' },
      { key: 'hasException', label: 'Flag Exception', type: 'checkbox' },
      { key: 'exceptionNote', label: 'Exception Note', type: 'text' },
    ]}
  />
);

export const TripSheetsPage = () => (
  <EntityCrudPage
    title="Trip Sheet Management"
    subtitle="Odometer verification sheets, recorded hours, and trip expenses (Demo)."
    tableName="tripSheets"
    refKey="tripSheet"
    refPrefix="TS"
    branchScoped
    exportName="poeage-trip-sheets"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Sheet No', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'tripRef', header: 'Trip Ref', cell: ({ row }) => <span className="tabular-nums">{row.original.tripRef}</span> },
      { accessorKey: 'routeSummary', header: 'Route' },
      { accessorKey: 'driverName', header: 'Driver' },
      { accessorKey: 'vehicleIdentifier', header: 'Vehicle', cell: ({ row }) => <span className="tabular-nums">{row.original.vehicleIdentifier}</span> },
      { id: 'odo', header: 'Odo (Start–End)', cell: ({ row }: any) => <span className="tabular-nums">{row.original.startOdometerKm} – {row.original.endOdometerKm ?? '—'}</span> },
      { accessorKey: 'recordedDistanceKm', header: 'Distance', cell: ({ row }) => <span className="tabular-nums font-medium">{formatKm(row.original.recordedDistanceKm)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'tripRef', label: 'Trip Ref', type: 'text', required: true },
      { key: 'routeSummary', label: 'Route Summary', type: 'text', required: true },
      { key: 'startOdometerKm', label: 'Start Odometer', type: 'number', required: true },
      { key: 'endOdometerKm', label: 'End Odometer', type: 'number' },
      { key: 'waitingMinutes', label: 'Waiting Minutes', type: 'number', defaultValue: 0 },
      { key: 'tollPaise', label: 'Toll (₹)', type: 'number', isPaise: true, defaultValue: 0 },
      { key: 'parkingPaise', label: 'Parking (₹)', type: 'number', isPaise: true, defaultValue: 0 },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Completed', 'Verified'] },
    ]}
    beforeSave={(p) => ({
      ...p,
      recordedDistanceKm: p.endOdometerKm ? Math.max(0, Number(p.endOdometerKm) - Number(p.startOdometerKm)) : 0,
    })}
  />
);

export const MultiCityPage = () => (
  <EntityCrudPage
    title="Multi-City Itineraries"
    subtitle="Multi-day tour plans with cumulative planned distances and overnight stops (Demo)."
    tableName="itineraries"
    refKey="itinerary"
    refPrefix="ITIN"
    branchScoped
    exportName="poeage-multi-city-itineraries"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Itinerary ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'customerName', header: 'Customer' },
      { accessorKey: 'startingCity', header: 'Start City' },
      { accessorKey: 'startDate', header: 'Start Date', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.startDate)}</span> },
      { accessorKey: 'endDate', header: 'End Date', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.endDate)}</span> },
      { accessorKey: 'plannedDays', header: 'Days' },
      { accessorKey: 'totalDistanceKm', header: 'Total Km', cell: ({ row }) => <span className="tabular-nums">{formatKm(row.original.totalDistanceKm)}</span> },
      { accessorKey: 'estimatedFarePaise', header: 'Est. Fare', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.estimatedFarePaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'customerName', label: 'Customer Name', type: 'text', required: true },
      { key: 'startingCity', label: 'Starting City', type: 'text', required: true, defaultValue: 'Erode' },
      { key: 'startDate', label: 'Start Date', type: 'date', required: true },
      { key: 'endDate', label: 'End Date', type: 'date', required: true },
      { key: 'plannedDays', label: 'Planned Days', type: 'number', defaultValue: 3 },
      { key: 'totalDistanceKm', label: 'Cumulative Distance (km)', type: 'number', defaultValue: 500 },
      { key: 'estimatedFarePaise', label: 'Estimated Fare (₹)', type: 'number', isPaise: true, defaultValue: 12000 },
      { key: 'status', label: 'Status', type: 'select', options: ['Draft', 'Confirmed', 'Completed'] },
    ]}
  />
);

export function InvoicesPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const actor = useAppStore((s) => s.activeUserName);
  const [payInv, setPayInv] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI — Simulated');
  const [payDriverId, setPayDriverId] = useState('');

  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const drivers = useLiveQuery(() => db.drivers.toArray(), []) ?? [];
  const filtered = useMemo(
    () => (branchId === 'all' ? invoices : invoices.filter((i) => i.branchId === branchId)).sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate)),
    [invoices, branchId]
  );

  const openPayModal = (inv: Invoice) => {
    setPayInv(inv);
    setPayAmount(String(inv.outstandingPaise / 100));
    setPayMethod('UPI — Simulated');
    setPayDriverId('');
  };

  const handleRecordPay = async () => {
    if (!payInv) return;
    try {
      await recordCustomerPayment({
        invoiceId: payInv.id,
        amountPaise: Math.round(Number(payAmount) * 100),
        method: payMethod,
        paymentDate: new Date().toISOString().slice(0, 10),
        collectedBy: payDriverId ? drivers.find((d) => d.id === payDriverId)?.name ?? actor : actor,
        collectedByDriverId: payMethod === 'Cash — Demo' && payDriverId ? payDriverId : undefined,
        actor,
      });
      toast.success(`Payment recorded for ${payInv.referenceNumber}.`);
      setPayInv(null);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const downloadInvoicePdf = (inv: Invoice) => {
    exportDocumentToPdf({
      title: 'Customer Invoice — Demo',
      reference: inv.referenceNumber,
      meta: [
        ['Customer', inv.customerName],
        ['Booking Ref', inv.bookingRef ?? '—'],
        ['Invoice Date', formatDate(inv.invoiceDate)],
        ['Due Date', formatDate(inv.dueDate)],
        ['Service Type', inv.serviceTypeName],
        ['Status', inv.status],
      ],
      columns: ['Description', 'Qty', 'Amount (INR)'],
      rows: inv.lines.map((l) => [l.description, l.quantity, (l.amountPaise / 100).toFixed(2)]),
      totals: [
        ['Subtotal', formatINR(inv.subtotalPaise, true)],
        [`Tax (${inv.taxRatePercent}%)`, formatINR(inv.taxPaise, true)],
        ['Invoice Total', formatINR(inv.totalPaise, true)],
        ['Paid', formatINR(inv.paidPaise, true)],
        ['Outstanding', formatINR(inv.outstandingPaise, true)],
      ],
      filename: `${inv.referenceNumber}.pdf`,
    });
  };

  const exportRows = () =>
    filtered.map((i) => ({
      Invoice: i.referenceNumber,
      Customer: i.customerName,
      Booking: i.bookingRef ?? '',
      Date: i.invoiceDate,
      TotalINR: i.totalPaise / 100,
      PaidINR: i.paidPaise / 100,
      OutstandingINR: i.outstandingPaise / 100,
      Status: i.status,
    }));

  return (
    <div className="space-y-4">
      <PageHeader title="Customer Invoices" subtitle="Issued invoices, outstanding balances, partial payment allocations, and PDF generation (Demo)." />
      <DataTable
        data={filtered}
        onExportCsv={() => exportRowsToCsv(exportRows(), 'poeage-invoices.csv')}
        onExportExcel={() => exportRowsToExcel(exportRows(), 'Invoices', 'poeage-invoices.xlsx')}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Invoice No', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
          { accessorKey: 'customerName', header: 'Customer' },
          { accessorKey: 'bookingRef', header: 'Booking Ref', cell: ({ row }) => <span className="tabular-nums">{row.original.bookingRef ?? '—'}</span> },
          { accessorKey: 'invoiceDate', header: 'Date', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.invoiceDate)}</span> },
          { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.totalPaise)}</span> },
          { accessorKey: 'paidPaise', header: 'Paid', cell: ({ row }) => <span className="tabular-nums text-[#16835D]">{formatINR(row.original.paidPaise)}</span> },
          { accessorKey: 'outstandingPaise', header: 'Balance', cell: ({ row }) => <span className="tabular-nums font-semibold text-[#C63D4C]">{formatINR(row.original.outstandingPaise)}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          {
            id: 'actions',
            header: '',
            enableSorting: false,
            cell: ({ row }) => (
              <div className="flex items-center gap-1 justify-end">
                <Button variant="ghost" size="sm" onClick={() => downloadInvoicePdf(row.original)} title="Download PDF" className="h-7 px-2">
                  <Download className="h-3.5 w-3.5" />
                </Button>
                {row.original.outstandingPaise > 0 && row.original.status !== 'Cancelled' && (
                  <Button size="sm" onClick={() => openPayModal(row.original)} className="h-7 px-2 text-[11px]">
                    <IndianRupee className="h-3 w-3" /> Pay
                  </Button>
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={!!payInv}
        onClose={() => setPayInv(null)}
        title={`Record Demo Payment — ${payInv?.referenceNumber}`}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setPayInv(null)}>Cancel</Button>
            <Button size="sm" onClick={handleRecordPay}>Record Payment</Button>
          </>
        }
      >
        {payInv && (
          <div className="space-y-3">
            <p className="text-[13px] text-muted-foreground">
              Customer: <strong className="text-foreground">{payInv.customerName}</strong> · Balance: <strong className="text-[#C63D4C] tabular-nums">{formatINR(payInv.outstandingPaise, true)}</strong>
            </p>
            <InputField label="Payment Amount (₹)" required>
              <input type="number" step="0.01" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className={inputCls} />
            </InputField>
            <InputField label="Payment Method (Simulated)">
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)} className={selectCls}>
                <option>UPI — Simulated</option>
                <option>Cash — Demo</option>
                <option>Card — Simulated</option>
                <option>Bank Transfer — Simulated</option>
                <option>Corporate Credit</option>
              </select>
            </InputField>
            {payMethod === 'Cash — Demo' && (
              <InputField label="Collected By Driver (optional — creates Cash Handover)">
                <select value={payDriverId} onChange={(e) => setPayDriverId(e.target.value)} className={selectCls}>
                  <option value="">— Office Cash Desk —</option>
                  {drivers.slice(0, 25).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </InputField>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

export const PaymentsPage = () => (
  <EntityCrudPage
    title="Customer Payments & Receipts"
    subtitle="Recorded simulated collections linked to invoices and customer accounts."
    tableName="payments"
    branchScoped
    allowCreate={false}
    defaultSortKey="paymentDate"
    exportName="poeage-payments"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Receipt No', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'customerName', header: 'Customer' },
      { accessorKey: 'invoiceRef', header: 'Invoice Ref', cell: ({ row }) => <span className="tabular-nums">{row.original.invoiceRef ?? '—'}</span> },
      { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.paymentDate)}</span> },
      { accessorKey: 'method', header: 'Method' },
      { accessorKey: 'collectedBy', header: 'Collected By' },
      { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums font-semibold text-[#16835D]">{formatINR(row.original.amountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'status', label: 'Status', type: 'select', options: ['Recorded — Demo', 'Allocated', 'Refunded'] },
      { key: 'notes', label: 'Notes', type: 'text' },
    ]}
  />
);

export const RefundsPage = () => (
  <EntityCrudPage
    title="Cancellations & Refunds"
    subtitle="Cancellation fee policy calculations and demonstration refund records."
    tableName="refunds"
    refKey="refund"
    refPrefix="RFD"
    branchScoped
    exportName="poeage-refunds"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Refund Ref', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'bookingRef', header: 'Booking Ref', cell: ({ row }) => <span className="tabular-nums">{row.original.bookingRef}</span> },
      { accessorKey: 'customerName', header: 'Customer' },
      { accessorKey: 'cancellationReason', header: 'Reason' },
      { accessorKey: 'recordedPaymentPaise', header: 'Paid', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.recordedPaymentPaise)}</span> },
      { accessorKey: 'cancellationChargePaise', header: 'Fee', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.cancellationChargePaise)}</span> },
      { accessorKey: 'refundAmountPaise', header: 'Refund', cell: ({ row }) => <span className="tabular-nums font-semibold text-[#C63D4C]">{formatINR(row.original.refundAmountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'bookingRef', label: 'Booking Ref', type: 'text', required: true },
      { key: 'customerName', label: 'Customer Name', type: 'text', required: true },
      { key: 'cancellationReason', label: 'Reason', type: 'text', required: true },
      { key: 'recordedPaymentPaise', label: 'Recorded Payment (₹)', type: 'number', isPaise: true },
      { key: 'cancellationChargePaise', label: 'Cancellation Fee (₹)', type: 'number', isPaise: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Requested', 'Under Review', 'Approved', 'Recorded — Demo', 'Rejected', 'Closed'] },
    ]}
    beforeSave={(p) => ({
      ...p,
      refundAmountPaise: Math.max(0, (Number(p.recordedPaymentPaise) || 0) - (Number(p.cancellationChargePaise) || 0)),
    })}
  />
);

export const DriverSettlementsPage = () => (
  <EntityCrudPage
    title="Driver Earnings & Settlements"
    subtitle="Trip-based driver earnings, reimbursements, advances, and payouts (Demo)."
    tableName="driverSettlements"
    refKey="driverSettlement"
    refPrefix="DS"
    branchScoped
    exportName="poeage-driver-settlements"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Settlement ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'driverName', header: 'Driver' },
      { accessorKey: 'tripRef', header: 'Trip Ref', cell: ({ row }) => <span className="tabular-nums">{row.original.tripRef ?? '—'}</span> },
      { accessorKey: 'earningsPaise', header: 'Earnings', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.earningsPaise)}</span> },
      { accessorKey: 'advancesAllocatedPaise', header: 'Advances', cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{formatINR(row.original.advancesAllocatedPaise)}</span> },
      { accessorKey: 'netPayablePaise', header: 'Net Payable', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.netPayablePaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'driverName', label: 'Driver Name', type: 'text', required: true },
      { key: 'tripRef', label: 'Trip Ref', type: 'text' },
      { key: 'earningsPaise', label: 'Earnings (₹)', type: 'number', isPaise: true },
      { key: 'reimbursementsPaise', label: 'Reimbursements (₹)', type: 'number', isPaise: true },
      { key: 'advancesAllocatedPaise', label: 'Advances Allocated (₹)', type: 'number', isPaise: true },
      { key: 'deductionsPaise', label: 'Deductions (₹)', type: 'number', isPaise: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Estimated', 'Pending Review', 'Approved', 'Partially Paid', 'Recorded Paid — Demo', 'Cancelled'] },
    ]}
    beforeSave={(p) => ({
      ...p,
      netPayablePaise: Math.max(0, (p.earningsPaise || 0) + (p.reimbursementsPaise || 0) - (p.advancesAllocatedPaise || 0) - (p.deductionsPaise || 0)),
    })}
  />
);

export const VendorSettlementsPage = () => (
  <EntityCrudPage
    title="Vendor Payables & Settlements"
    subtitle="Partnered fleet operator trip payables, commissions, and settlements (Demo)."
    tableName="vendorSettlements"
    refKey="vendorSettlement"
    refPrefix="VS"
    branchScoped
    exportName="poeage-vendor-settlements"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Settlement ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'vendorName', header: 'Vendor' },
      { accessorKey: 'tripRef', header: 'Trip Ref', cell: ({ row }) => <span className="tabular-nums">{row.original.tripRef ?? '—'}</span> },
      { accessorKey: 'agreedFarePaise', header: 'Agreed Fare', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.agreedFarePaise)}</span> },
      { accessorKey: 'commissionDeductionPaise', header: 'Commission', cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{formatINR(row.original.commissionDeductionPaise)}</span> },
      { accessorKey: 'netPayablePaise', header: 'Net Payable', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.netPayablePaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'vendorName', label: 'Vendor Name', type: 'text', required: true },
      { key: 'tripRef', label: 'Trip Ref', type: 'text' },
      { key: 'agreedFarePaise', label: 'Agreed Fare (₹)', type: 'number', isPaise: true },
      { key: 'approvedExtrasPaise', label: 'Approved Extras (₹)', type: 'number', isPaise: true },
      { key: 'commissionDeductionPaise', label: 'Commission Deduction (₹)', type: 'number', isPaise: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Estimated', 'Pending Review', 'Approved', 'Partially Paid', 'Recorded Paid — Demo', 'Cancelled'] },
    ]}
    beforeSave={(p) => ({
      ...p,
      netPayablePaise: Math.max(0, (p.agreedFarePaise || 0) + (p.approvedExtrasPaise || 0) - (p.commissionDeductionPaise || 0)),
    })}
  />
);

export const CashHandoverPage = () => (
  <EntityCrudPage
    title="Driver Cash Collection & Reconciliation"
    subtitle="Track driver-collected customer cash without creating duplicate customer payments."
    tableName="cashHandovers"
    refKey="cashHandover"
    refPrefix="CH"
    branchScoped
    exportName="poeage-cash-handover"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Handover ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'driverName', header: 'Driver' },
      { accessorKey: 'paymentRef', header: 'Receipt Ref', cell: ({ row }) => <span className="tabular-nums">{row.original.paymentRef ?? '—'}</span> },
      { accessorKey: 'collectedAmountPaise', header: 'Collected', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.collectedAmountPaise)}</span> },
      { accessorKey: 'expectedHandoverPaise', header: 'Expected', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.expectedHandoverPaise)}</span> },
      { accessorKey: 'handedOverPaise', header: 'Handed Over', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.handedOverPaise)}</span> },
      { accessorKey: 'variancePaise', header: 'Variance', cell: ({ row }) => <span className={`tabular-nums font-semibold ${row.original.variancePaise < 0 ? 'text-[#C63D4C]' : 'text-[#16835D]'}`}>{formatINR(row.original.variancePaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'driverName', label: 'Driver Name', type: 'text', required: true },
      { key: 'collectedAmountPaise', label: 'Collected Cash (₹)', type: 'number', isPaise: true },
      { key: 'approvedExpenseAdjPaise', label: 'Approved Expense Adj. (₹)', type: 'number', isPaise: true },
      { key: 'handedOverPaise', label: 'Handed Over (₹)', type: 'number', isPaise: true },
      { key: 'handoverDate', label: 'Handover Date', type: 'date' },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'Partially Reconciled', 'Reconciled'] },
    ]}
    beforeSave={(p) => {
      const expected = Math.max(0, (p.collectedAmountPaise || 0) - (p.approvedExpenseAdjPaise || 0));
      return { ...p, expectedHandoverPaise: expected, variancePaise: (p.handedOverPaise || 0) - expected };
    }}
  />
);

export const ExpensesPage = () => (
  <EntityCrudPage
    title="Expense Management"
    subtitle="Separate direct trip expenses from general company operating expenses (Demo)."
    tableName="expenses"
    refKey="expense"
    refPrefix="EXP"
    branchScoped
    defaultSortKey="expenseDate"
    exportName="poeage-expenses"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Expense Ref', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'scope', header: 'Scope' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'expenseDate', header: 'Date', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.expenseDate)}</span> },
      { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.amountPaise)}</span> },
      { accessorKey: 'paymentMethod', header: 'Method' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'scope', label: 'Scope', type: 'select', options: ['Trip', 'General'] },
      { key: 'category', label: 'Category', type: 'select', options: ['Fuel', 'Toll', 'Parking', 'Permit', 'Driver Allowance', 'Vehicle Maintenance', 'Office Rent', 'Salaries', 'Marketing', 'Communication', 'Other Operating Expenses'] },
      { key: 'expenseDate', label: 'Date', type: 'date', required: true },
      { key: 'amountPaise', label: 'Amount (₹)', type: 'number', isPaise: true, required: true },
      { key: 'paymentMethod', label: 'Payment Method', type: 'select', options: ['Cash — Demo', 'UPI — Simulated', 'Bank Transfer — Simulated'] },
      { key: 'receiptRef', label: 'Receipt Ref', type: 'text', defaultValue: 'EXP-DEMO' },
      { key: 'status', label: 'Status', type: 'select', options: ['Draft', 'Pending Approval', 'Approved', 'Rejected', 'Paid', 'Cancelled'] },
    ]}
  />
);

export function ProfitabilityPage() {
  const trips = useLiveQuery(() => db.trips.toArray(), []) ?? [];
  const driverSettlements = useLiveQuery(() => db.driverSettlements.toArray(), []) ?? [];
  const vendorSettlements = useLiveQuery(() => db.vendorSettlements.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const done = trips.filter((t) => t.finalNetFarePaise > 0);
    return done.map((t) => {
      const isVendor = !!t.vendorId;
      const vCost = vendorSettlements.filter((v) => v.tripId === t.id).reduce((s, x) => s + x.netPayablePaise, 0);
      const dCost = isVendor ? 0 : driverSettlements.filter((d) => d.tripId === t.id).reduce((s, x) => s + x.netPayablePaise, 0);
      const directExp = expenses.filter((e) => e.tripId === t.id).reduce((s, x) => s + x.amountPaise, 0);
      const totalCost = vCost + dCost + directExp;
      const profit = t.finalNetFarePaise - totalCost;
      return {
        id: t.id,
        ref: t.referenceNumber,
        route: `${t.pickupCity} → ${t.dropCity}`,
        service: t.serviceTypeName,
        type: isVendor ? 'Vendor' : 'Company',
        revenue: t.finalNetFarePaise,
        driverCost: dCost,
        vendorCost: vCost,
        profit,
        margin: safePercent(profit, t.finalNetFarePaise),
      };
    });
  }, [trips, driverSettlements, vendorSettlements, expenses]);

  const totals = useMemo(() => {
    const rev = rows.reduce((s, r) => s + r.revenue, 0);
    const prof = rows.reduce((s, r) => s + r.profit, 0);
    return { rev, prof, margin: safePercent(prof, rev) };
  }, [rows]);

  return (
    <div className="space-y-4">
      <PageHeader title="Trip & Fleet Profitability" subtitle="Separates company driver costs from vendor payables to prevent double-counting (Demo)." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <KpiCard label="Recognized Net Revenue" value={formatINR(totals.rev)} icon={IndianRupee} accent="blue" />
        <KpiCard label="Recorded Gross Profit" value={formatINR(totals.prof)} icon={CheckCircle2} accent="green" />
        <KpiCard label="Gross Margin" value={`${totals.margin}%`} icon={CheckCircle2} accent="amber" />
      </div>
      <DataTable
        data={rows}
        onExportCsv={() => exportRowsToCsv(rows, 'poeage-profitability.csv')}
        columns={[
          { accessorKey: 'ref', header: 'Trip Ref', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.ref}</span> },
          { accessorKey: 'route', header: 'Route' },
          { accessorKey: 'type', header: 'Fleet Type' },
          { accessorKey: 'revenue', header: 'Net Fare', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.revenue)}</span> },
          { accessorKey: 'driverCost', header: 'Driver Cost', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.driverCost)}</span> },
          { accessorKey: 'vendorCost', header: 'Vendor Cost', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.vendorCost)}</span> },
          { accessorKey: 'profit', header: 'Gross Profit', cell: ({ row }) => <span className={`tabular-nums font-semibold ${row.original.profit < 0 ? 'text-[#C63D4C]' : 'text-[#16835D]'}`}>{formatINR(row.original.profit)}</span> },
          { accessorKey: 'margin', header: 'Margin %', cell: ({ row }) => <span className="tabular-nums font-medium">{row.original.margin}%</span> },
        ]}
      />
    </div>
  );
}

export const SupportTicketsPage = () => (
  <EntityCrudPage
    title="Help Desk & Support Tickets"
    subtitle="Customer complaints, booking modifications, and administrative incident logs (Demo)."
    tableName="supportTickets"
    refKey="ticket"
    refPrefix="TKT"
    branchScoped
    exportName="poeage-support-tickets"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Ticket ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'customerName', header: 'Customer' },
      { accessorKey: 'bookingRef', header: 'Booking', cell: ({ row }) => <span className="tabular-nums">{row.original.bookingRef ?? '—'}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} /> },
      { accessorKey: 'dueDate', header: 'Due', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.dueDate)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'customerName', label: 'Customer Name', type: 'text', required: true },
      { key: 'bookingRef', label: 'Booking Ref', type: 'text' },
      { key: 'category', label: 'Category', type: 'select', options: ['Booking Modification', 'Driver Reassignment', 'Vehicle Reassignment', 'Pickup Coordination', 'Fare Clarification', 'Payment Query', 'Cancellation', 'Lost Item', 'General Customer Complaint', 'Administrative Incident Record'] },
      { key: 'description', label: 'Description', type: 'text', required: true },
      { key: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Urgent'] },
      { key: 'dueDate', label: 'Due Date', type: 'date' },
      { key: 'status', label: 'Status', type: 'select', options: ['Open', 'Assigned', 'In Progress', 'Awaiting Information', 'Resolved', 'Closed'] },
    ]}
  />
);

export const EmployeesPage = () => (
  <EntityCrudPage
    title="Employee Directory"
    subtitle="Administrative staff across booking, dispatch, fleet, finance, and operations."
    tableName="employees"
    refKey="employee"
    refPrefix="EMP"
    refIncludeYear={false}
    branchScoped
    exportName="poeage-employees"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Emp ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'designation', header: 'Designation' },
      { accessorKey: 'department', header: 'Department' },
      { accessorKey: 'shift', header: 'Shift' },
      { accessorKey: 'basicSalaryPaise', header: 'Basic Salary', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.basicSalaryPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'name', label: 'Employee Name', type: 'text', required: true },
      { key: 'designation', label: 'Designation', type: 'text', required: true },
      { key: 'department', label: 'Department', type: 'select', options: ['Booking', 'Dispatch', 'Operations', 'Fleet', 'Driver Coordination', 'Vendor Management', 'Finance', 'Customer Support', 'Administration'] },
      { key: 'shift', label: 'Shift', type: 'select', options: ['General', 'Morning', 'Evening', 'Night'] },
      { key: 'basicSalaryPaise', label: 'Basic Salary (₹)', type: 'number', isPaise: true, defaultValue: 22000 },
      { key: 'allowancesPaise', label: 'Allowances (₹)', type: 'number', isPaise: true, defaultValue: 4000 },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive', 'Archived'] },
    ]}
  />
);

export const AttendancePage = ({ personType }: { personType: 'employee' | 'driver' }) => (
  <EntityCrudPage
    title={personType === 'driver' ? 'Driver Attendance' : 'Employee Attendance'}
    subtitle="Daily shift check-in/check-out register (Demo)."
    tableName="attendance"
    branchScoped
    filterFn={(a: any) => a.personType === personType}
    beforeSave={(p) => ({ ...p, personType })}
    defaultSortKey="date"
    exportName={`poeage-${personType}-attendance`}
    columns={[
      { accessorKey: 'date', header: 'Date', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.date)}</span> },
      { accessorKey: 'personName', header: personType === 'driver' ? 'Driver' : 'Employee' },
      { accessorKey: 'shift', header: 'Shift' },
      { accessorKey: 'checkIn', header: 'Check-In' },
      { accessorKey: 'checkOut', header: 'Check-Out' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'personName', label: 'Name', type: 'text', required: true },
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'shift', label: 'Shift', type: 'select', options: ['Morning', 'Evening', 'Night', 'General'] },
      { key: 'checkIn', label: 'Check-In', type: 'text', defaultValue: '09:00' },
      { key: 'checkOut', label: 'Check-Out', type: 'text', defaultValue: '18:00' },
      { key: 'status', label: 'Status', type: 'select', options: ['Present', 'Absent', 'Half Day', 'Approved Leave', 'Weekly Off', 'Holiday'] },
    ]}
  />
);

export const LeaveManagementPage = () => (
  <EntityCrudPage
    title="Leave Management"
    subtitle="Approved driver leave automatically affects dispatch conflict validation."
    tableName="leaveRequests"
    refKey="leave"
    refPrefix="LV"
    branchScoped
    exportName="poeage-leave-requests"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Ref', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'personName', header: 'Staff / Driver' },
      { accessorKey: 'personType', header: 'Type' },
      { accessorKey: 'leaveType', header: 'Leave Category' },
      { accessorKey: 'startDate', header: 'From', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.startDate)}</span> },
      { accessorKey: 'endDate', header: 'To', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.endDate)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'personType', label: 'Person Type', type: 'select', options: ['employee', 'driver'] },
      { key: 'personName', label: 'Name', type: 'text', required: true },
      { key: 'leaveType', label: 'Leave Type', type: 'select', options: ['Casual Leave', 'Sick Leave', 'Planned Leave', 'Emergency Leave'] },
      { key: 'startDate', label: 'Start Date', type: 'date', required: true },
      { key: 'endDate', label: 'End Date', type: 'date', required: true },
      { key: 'reason', label: 'Reason', type: 'text', required: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'Approved', 'Rejected', 'Cancelled'] },
    ]}
  />
);

export const PayrollPage = () => (
  <EntityCrudPage
    title="Demonstration Payroll"
    subtitle="Salaried employee payroll records separated from trip-based driver settlements."
    tableName="payrollRecords"
    refKey="payroll"
    refPrefix="PAY"
    branchScoped
    exportName="poeage-payroll"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Payslip Ref', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'employeeName', header: 'Employee' },
      { accessorKey: 'department', header: 'Department' },
      { accessorKey: 'month', header: 'Month' },
      { accessorKey: 'grossPayPaise', header: 'Gross Pay', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.grossPayPaise)}</span> },
      { accessorKey: 'deductionsPaise', header: 'Deductions', cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{formatINR(row.original.deductionsPaise)}</span> },
      { accessorKey: 'netPayPaise', header: 'Net Pay', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.netPayPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'employeeName', label: 'Employee Name', type: 'text', required: true },
      { key: 'department', label: 'Department', type: 'text', defaultValue: 'Operations' },
      { key: 'month', label: 'Month (YYYY-MM)', type: 'text', defaultValue: new Date().toISOString().slice(0, 7) },
      { key: 'basicSalaryPaise', label: 'Basic Salary (₹)', type: 'number', isPaise: true },
      { key: 'allowancesPaise', label: 'Allowances (₹)', type: 'number', isPaise: true },
      { key: 'incentivesPaise', label: 'Incentives (₹)', type: 'number', isPaise: true },
      { key: 'deductionsPaise', label: 'Deductions (₹)', type: 'number', isPaise: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Draft', 'Approved', 'Recorded Paid — Demo'] },
    ]}
    beforeSave={(p) => {
      const gross = (p.basicSalaryPaise || 0) + (p.allowancesPaise || 0) + (p.incentivesPaise || 0);
      return { ...p, grossPayPaise: gross, netPayPaise: Math.max(0, gross - (p.deductionsPaise || 0)) };
    }}
  />
);

export const FeedbackPage = () => (
  <EntityCrudPage
    title="Customer Feedback & Driver Ratings"
    subtitle="Fictional demonstration reviews and service quality ratings."
    tableName="feedback"
    refKey="feedback"
    refPrefix="FB"
    branchScoped
    exportName="poeage-feedback"
    columns={[
      { accessorKey: 'referenceNumber', header: 'ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'customerName', header: 'Customer' },
      { accessorKey: 'driverName', header: 'Driver' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'rating', header: 'Rating (Demo)', cell: ({ row }) => <span className="text-[#D97706] font-semibold tabular-nums">{'★'.repeat(row.original.rating)} ({row.original.rating})</span> },
      { accessorKey: 'feedbackText', header: 'Comment' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'customerName', label: 'Customer Name', type: 'text', required: true },
      { key: 'driverName', label: 'Driver Name', type: 'text' },
      { key: 'category', label: 'Category', type: 'select', options: ['Booking Experience', 'Pickup Coordination', 'Vehicle Comfort', 'Driver Communication', 'Trip Experience', 'Fare Transparency', 'Customer Support', 'Overall Service'] },
      { key: 'rating', label: 'Rating (1-5)', type: 'number', defaultValue: 5 },
      { key: 'feedbackText', label: 'Feedback', type: 'text', required: true },
      { key: 'status', label: 'Status', type: 'select', options: ['New', 'Reviewed', 'Follow-up Required', 'Closed'] },
    ]}
  />
);
