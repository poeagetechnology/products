import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { calculateConsignmentSettlement } from '@/domain/costing/profitabilityEngine';
import { DataTable } from '@/components/tables/DataTable';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';
import { Button, Card, DemoNotice, GradeBadge, KpiCard, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatCurrency, formatDate, formatOdometer } from '@/utils/format';
import { Printer, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import type { SalesInvoice } from '@/types/models';

/* ---------- Helper Generic Builder ---------- */
function useBranchTable<T>(queryFn: () => Promise<T[]>) {
  return useLiveQuery(queryFn, []) || [];
}

/* ---------- Operational Calendar ---------- */
export function CalendarPage() {
  const inspections = useBranchTable(() => db.inspectionAppointments.toArray());
  const testDrives = useBranchTable(() => db.testDrives.toArray());
  const deliveries = useBranchTable(() => db.deliveries.toArray());

  const events = useMemo(() => {
    return [
      ...inspections.map((i) => ({ id: i.id, date: i.date, slot: i.timeSlot, type: 'Inspection', title: i.vehicleLabel, party: i.sellerName, status: i.status })),
      ...testDrives.map((t) => ({ id: t.id, date: t.date, slot: t.timeSlot, type: 'Test Drive', title: t.vehicleLabel, party: t.buyerName, status: t.status })),
      ...deliveries.map((d) => ({ id: d.id, date: d.deliveryDate, slot: d.timeSlot, type: 'Delivery', title: d.vehicleLabel, party: d.buyerName, status: d.status })),
    ].sort((a, b) => a.date.localeCompare(b.date));
  }, [inspections, testDrives, deliveries]);

  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'slot', header: 'Time Slot' },
    { accessorKey: 'type', header: 'Type', cell: ({ getValue }) => <StatusBadge status={getValue() === 'Inspection' ? 'Under Inspection' : getValue() === 'Delivery' ? 'Ready for Sale' : 'Scheduled'} /> },
    { accessorKey: 'title', header: 'Vehicle' },
    { accessorKey: 'party', header: 'Customer / Seller' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Operational Calendar" description="Unified schedule of vehicle inspections, buyer test drives, and showroom deliveries." />
      <DataTable data={events} columns={cols} exportFilename="poeage-operational-calendar" exportTitle="Operational Calendar" exportColumns={[
        { header: 'Date', accessor: (r) => r.date },
        { header: 'Slot', accessor: (r) => r.slot },
        { header: 'Type', accessor: (r) => r.type },
        { header: 'Vehicle', accessor: (r) => r.title },
        { header: 'Party', accessor: (r) => r.party },
        { header: 'Status', accessor: (r) => r.status },
      ]} />
    </div>
  );
}

export function SellersPage() {
  const sellers = useBranchTable(() => db.sellers.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'name', header: 'Seller Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'phone', header: 'Contact (Demo)' },
    { accessorKey: 'preferredPaymentMode', header: 'Payment Pref' },
    { accessorKey: 'createdAt', header: 'Added', cell: ({ getValue }) => formatDate(getValue()) },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Sellers Directory" description="Individual owners, fleet sellers, brokers, dealers, and consignment owners." />
      <DataTable data={sellers} columns={cols} exportFilename="poeage-sellers" exportTitle="Sellers Directory" exportColumns={[
        { header: 'Code', accessor: (r) => r.code }, { header: 'Name', accessor: (r) => r.name },
        { header: 'Category', accessor: (r) => r.category }, { header: 'City', accessor: (r) => r.city },
      ]} />
    </div>
  );
}

export function VehicleSourcingPage() {
  const enquiries = useBranchTable(() => db.sellerEnquiries.toArray());
  const summary = useMemo(() => {
    const map: Record<string, { source: string; total: number; acquired: number; avgExpected: number; sumExp: number }> = {};
    enquiries.forEach((e) => {
      if (!map[e.source]) map[e.source] = { source: e.source, total: 0, acquired: 0, avgExpected: 0, sumExp: 0 };
      map[e.source].total++;
      map[e.source].sumExp += e.expectedPrice;
      if (e.status === 'Acquired') map[e.source].acquired++;
    });
    return Object.values(map).map((r) => ({
      ...r,
      avgExpected: r.total ? Math.round(r.sumExp / r.total) : 0,
      conversion: r.total ? ((r.acquired / r.total) * 100).toFixed(1) + '%' : '0%',
    }));
  }, [enquiries]);

  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'source', header: 'Sourcing Channel' },
    { accessorKey: 'total', header: 'Enquiries' },
    { accessorKey: 'acquired', header: 'Acquired' },
    { accessorKey: 'conversion', header: 'Conversion %' },
    { accessorKey: 'avgExpected', header: 'Avg Seller Ask', cell: ({ getValue }) => formatCurrency(getValue()) },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Sourcing Performance" description="Conversion and average asking metrics computed directly from linked seller enquiries." />
      <DataTable data={summary} columns={cols} />
    </div>
  );
}

export function ComparablesPage() {
  const rows = useBranchTable(() => db.comparables.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'brand', header: 'Brand' },
    { accessorKey: 'model', header: 'Model' },
    { accessorKey: 'manufacturingYear', header: 'Year' },
    { accessorKey: 'odometerRange', header: 'Odometer Range' },
    { accessorKey: 'fuelType', header: 'Fuel' },
    { accessorKey: 'conditionGrade', header: 'Grade', cell: ({ getValue }) => <GradeBadge grade={getValue()} /> },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'askingPrice', header: 'Asking (Demo)', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'completedSalePrice', header: 'Completed Sale', cell: ({ getValue }) => (getValue() ? formatCurrency(getValue()) : '—') },
    { accessorKey: 'sourceDescription', header: 'Source' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Local Comparable Vehicle Records" description="Fictional local market observation records distinguishing asking prices from completed sales." />
      <DataTable data={rows} columns={cols} exportFilename="poeage-comparables" exportTitle="Local Comparables" exportColumns={[
        { header: 'Brand', accessor: (r) => r.brand }, { header: 'Model', accessor: (r) => r.model },
        { header: 'Year', accessor: (r) => r.manufacturingYear }, { header: 'Asking', accessor: (r) => r.askingPrice },
        { header: 'Completed', accessor: (r) => r.completedSalePrice ?? '' },
      ]} />
    </div>
  );
}

export function PurchaseOffersPage() {
  const rows = useBranchTable(() => db.purchaseOffers.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Offer Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'sellerName', header: 'Seller' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'sellerExpectedPrice', header: 'Seller Ask', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'revisedOfferAmount', header: 'Current Offer', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'estimatedMargin', header: 'Est. Margin', cell: ({ getValue }) => <span className="text-[#16834D] tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    {
      id: 'act',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status === 'Awaiting Approval' || row.original.status === 'Negotiation' ? (
          <Button size="xs" variant="outline" onClick={async () => {
            await db.purchaseOffers.update(row.original.id, { status: 'Accepted' });
            toast.success(`Offer ${row.original.reference} marked Accepted.`);
          }}>
            <CheckCircle2 className="h-3 w-3" /> Accept
          </Button>
        ) : '—',
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Offers & Negotiations" description="Controlled seller offer revisions and margin-checked approvals." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function PurchaseAgreementsPage() {
  const rows = useBranchTable(() => db.purchaseAgreements.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Agreement Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'sellerName', header: 'Seller' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'agreedAmount', header: 'Agreed Amount', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'handoverDate', header: 'Handover', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Agreements" description="Demonstration seller purchase agreements without legal validity." />
      <DemoNotice text="Printable purchase agreements are fictional demonstration records with no legal validity." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function AcquisitionsPage() {
  const rows = useBranchTable(() => db.acquisitions.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Acq Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'sellerName', header: 'Seller' },
    { accessorKey: 'acquisitionDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'agreedAmount', header: 'Agreed', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'amountPaid', header: 'Paid', cell: ({ getValue }) => formatCurrency(getValue()) },
    { id: 'balance', header: 'Balance Due', accessorFn: (r) => Math.max(0, r.agreedAmount - r.amountPaid), cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatCurrency(getValue())}</span> },
    { accessorKey: 'conditionGrade', header: 'Grade', cell: ({ getValue }) => <GradeBadge grade={getValue()} /> },
    { accessorKey: 'source', header: 'Source' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Acquisitions Register" description="Completed dealership vehicle purchases registered into unique inventory stock." />
      <DataTable data={rows} columns={cols} exportFilename="poeage-acquisitions" exportTitle="Vehicle Acquisitions" exportColumns={[
        { header: 'Acq Ref', accessor: (r) => r.reference }, { header: 'Seller', accessor: (r) => r.sellerName },
        { header: 'Agreed', accessor: (r) => r.agreedAmount }, { header: 'Paid', accessor: (r) => r.amountPaid },
      ]} />
    </div>
  );
}

export function SellerPaymentsPage() {
  const rows = useBranchTable(() => db.sellerPayments.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'voucherRef', header: 'Voucher', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'sellerName', header: 'Seller' },
    { accessorKey: 'acquisitionRef', header: 'Acquisition Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatCurrency(getValue())}</span> },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'paymentMethod', header: 'Method' },
    { accessorKey: 'demoTransactionRef', header: 'Demo Txn Ref', cell: ({ getValue }) => <span className="font-mono-id text-muted-foreground">{getValue()}</span> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Seller Payment Register" description="Recorded demonstration payments allocated against vehicle acquisitions." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function VehicleMastersPage() {
  const rows = useBranchTable(() => db.vehicleMasters.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'brand', header: 'Brand' },
    { accessorKey: 'model', header: 'Model' },
    { accessorKey: 'variant', header: 'Variant' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'fuelType', header: 'Fuel' },
    { accessorKey: 'transmission', header: 'Transmission' },
    { accessorKey: 'engineSpec', header: 'Engine / Motor' },
    { accessorKey: 'seatingCapacity', header: 'Seats' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Brands, Models & Variants" description="Illustrative vehicle master catalogue covering hatchbacks, sedans, SUVs, EVs, two-wheelers, and commercial vehicles." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function IdRegistryPage() {
  const rows = useBranchTable(() => db.vehicles.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'demoRegRef', header: 'Demo Reg Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
    { accessorKey: 'demoVinRef', header: 'Demo VIN / Chassis', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
    { id: 'vehicle', header: 'Vehicle', accessorFn: (r) => `${r.brand} ${r.model} ${r.manufacturingYear}` },
    { accessorKey: 'ownershipClass', header: 'Ownership' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Identification Registry" description="Enforces unique fictional registration and VIN/chassis references across the entire stock." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function StockTransfersPage() {
  const rows = useBranchTable(() => db.stockTransfers.toArray());
  const branches = useBranchTable(() => db.branches.toArray());
  const bName = (id: string) => branches.find((b) => b.id === id)?.city || id;
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Transfer Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { id: 'from', header: 'From', accessorFn: (r) => bName(r.sourceBranchId) },
    { id: 'to', header: 'To', accessorFn: (r) => bName(r.destinationBranchId) },
    { accessorKey: 'transferExpense', header: 'Expense', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Multi-Branch Stock Transfers" description="Track inter-branch movements without creating duplicate availability or sales revenue." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function StockAuditsPage() {
  const rows = useBranchTable(() => db.stockAudits.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Audit Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'auditDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'auditorName', header: 'Auditor' },
    { accessorKey: 'expectedCount', header: 'Expected' },
    { accessorKey: 'verifiedCount', header: 'Verified' },
    { accessorKey: 'missingCount', header: 'Missing' },
    { accessorKey: 'discrepancyCount', header: 'Discrepancies' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Stock Audits" description="Physical stockyard verification records preserving original audit findings." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function WorkshopPartnersPage() {
  const rows = useBranchTable(() => db.workshopPartners.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'name', header: 'Partner Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'contactName', header: 'Contact' },
    { accessorKey: 'paymentTerms', header: 'Terms' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Workshop & Service Partners" description="Directory of bodywork, detailing, electrical, upholstery, and tyre service partners." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function RefurbExpensesPage() {
  const rows = useBranchTable(() => db.costEntries.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'classification', header: 'Class' },
    { accessorKey: 'supplierName', header: 'Supplier / Workshop' },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatCurrency(getValue())}</span> },
    { accessorKey: 'paymentStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Refurbishment & Capitalised Cost Entries" description="Authoritative per-vehicle direct cost entries posted without double-counting estimates." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function QualityReviewPage() {
  const vehicles = useBranchTable(() => db.vehicles.toArray());
  const rows = useMemo(() => vehicles.filter((v) => v.status === 'Awaiting Quality Review' || v.status === 'Ready for Photography' || v.status === 'Ready for Sale').slice(0, 25), [vehicles]);
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { id: 'vehicle', header: 'Vehicle', accessorFn: (r) => `${r.brand} ${r.model} ${r.manufacturingYear}` },
    { accessorKey: 'conditionGrade', header: 'Grade', cell: ({ getValue }) => <GradeBadge grade={getValue()} /> },
    { accessorKey: 'documentationStatus', header: 'Docs Status' },
    { accessorKey: 'status', header: 'Review Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Final Vehicle Quality Review" description="Pre-listing appearance, photography, pricing, and disclosure readiness checklist (not a roadworthiness certificate)." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function PricingPage() {
  const vehicles = useBranchTable(() => db.vehicles.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { id: 'vehicle', header: 'Vehicle', accessorFn: (r) => `${r.brand} ${r.model} ${r.manufacturingYear}` },
    { accessorKey: 'askingPrice', header: 'Asking Price', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'minApprovedPrice', header: 'Min Approved', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'conditionGrade', header: 'Grade', cell: ({ getValue }) => <GradeBadge grade={getValue()} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Pricing Management" description="Manage asking prices and minimum approved selling thresholds. Revisions apply to future quotations only." />
      <DataTable data={vehicles.filter((v) => v.status !== 'Sold')} columns={cols} />
    </div>
  );
}

export function PriceHistoryPage() {
  const rows = useBranchTable(() => db.priceRevisions.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'previousPrice', header: 'Previous', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'newPrice', header: 'Revised', cell: ({ getValue }) => <span className="font-semibold">{formatCurrency(getValue())}</span> },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Price Revision History" description="Audit trail of asking-price adjustments and approval statuses." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function ListingsPage() {
  const rows = useBranchTable(() => db.listings.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'demoListingRef', header: 'Listing Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'channel', header: 'Channel' },
    { accessorKey: 'enquiryCount', header: 'Enquiries' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Listing Preparation & Channel Tracker" description="Local tracking of showroom, website, marketplace, and broker listings (no external publishing)." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function BuyerEnquiriesPage() {
  const rows = useBranchTable(() => db.buyerEnquiries.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'buyerName', header: 'Buyer' },
    { id: 'pref', header: 'Preference', accessorFn: (r) => `${r.preferredBrand} ${r.preferredModel || ''} (${r.category})` },
    { id: 'budget', header: 'Budget', accessorFn: (r) => r.budgetMax, cell: ({ row }) => `${formatCurrency(row.original.budgetMin, true)} – ${formatCurrency(row.original.budgetMax, true)}` },
    { accessorKey: 'purchaseTimeline', header: 'Timeline' },
    { accessorKey: 'assignedConsultantName', header: 'Consultant' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Buyer Enquiries CRM" description="Track buyer preferences, budgets, finance needs, and sales consultant ownership." />
      <DataTable data={rows} columns={cols} exportFilename="poeage-buyer-enquiries" exportTitle="Buyer Enquiries" exportColumns={[
        { header: 'Ref', accessor: (r) => r.reference }, { header: 'Buyer', accessor: (r) => r.buyerName },
        { header: 'Preference', accessor: (r) => `${r.preferredBrand} ${r.preferredModel}` },
        { header: 'Max Budget', accessor: (r) => r.budgetMax }, { header: 'Status', accessor: (r) => r.status },
      ]} />
    </div>
  );
}

export function BuyersPage() {
  const rows = useBranchTable(() => db.buyers.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'name', header: 'Buyer Name' },
    { accessorKey: 'city', header: 'City' },
    { id: 'budget', header: 'Budget Range', accessorFn: (r) => r.budgetMax, cell: ({ row }) => `${formatCurrency(row.original.budgetMin, true)} – ${formatCurrency(row.original.budgetMax, true)}` },
    { id: 'cats', header: 'Categories', accessorFn: (r) => r.preferredCategories.join(', ') },
    { accessorKey: 'phone', header: 'Contact (Demo)' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Buyer Relationship Database" description="Directory of fictional buyer profiles with preferences and finance/exchange flags." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function SalesPipelinePage() {
  const rows = useBranchTable(() => db.buyerEnquiries.toArray());
  const stages = ['New', 'Contacted', 'Qualified', 'Vehicles Suggested', 'Test Drive Scheduled', 'Negotiation', 'Quotation Issued', 'Reserved', 'Booked'];
  return (
    <div className="space-y-4">
      <PageHeader title="Sales Pipeline" description="Buyer-focused CRM stage board from initial enquiry through reservation and booking." />
      <div className="flex gap-3 overflow-x-auto pb-4">
        {stages.map((st) => {
          const items = rows.filter((r) => r.status === st);
          return (
            <div key={st} className="w-[240px] shrink-0 rounded-lg border border-border bg-surface-secondary/40 p-2.5 space-y-2 max-h-[70vh] overflow-y-auto">
              <div className="flex justify-between text-xs font-heading font-bold pb-1 border-b border-border">
                <span className="truncate">{st}</span>
                <span>{items.length}</span>
              </div>
              {items.map((b) => (
                <Card key={b.id} className="p-2.5 text-xs space-y-1">
                  <div className="font-semibold truncate">{b.buyerName}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{b.preferredBrand} {b.preferredModel}</div>
                  <div className="text-[11px] font-mono-id">{formatCurrency(b.budgetMax, true)}</div>
                </Card>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function FollowUpsPage() {
  const rows = useBranchTable(() => db.followUps.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'entityName', header: 'Customer' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'type', header: 'Type' },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: 'consultantName', header: 'Consultant' },
    {
      accessorKey: 'completed',
      header: 'Status',
      cell: ({ row }) =>
        row.original.completed ? (
          <StatusBadge status="Completed" />
        ) : (
          <Button size="xs" variant="outline" onClick={async () => {
            await db.followUps.update(row.original.id, { completed: true });
            toast.success('Follow-up marked done.');
          }}>
            Mark Done
          </Button>
        ),
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Follow-ups & Daily Tasks" description="Record local communication outcomes without sending external messages." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function TestDrivesPage() {
  const rows = useBranchTable(() => db.testDrives.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'timeSlot', header: 'Time' },
    { accessorKey: 'buyerName', header: 'Buyer' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'consultantName', header: 'Consultant' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Test Drive Management" description="Track scheduled and completed showroom test drives with conflict prevention." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function QuotationsPage() {
  const rows = useBranchTable(() => db.quotations.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Quote Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'buyerName', header: 'Customer' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'askingPrice', header: 'Asking', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'discount', header: 'Discount', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'finalQuotedAmount', header: 'Final Quote', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Quotations & Sales Negotiation" description="Historical prices are preserved; approvals are required for discounts exceeding thresholds." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function ReservationsPage() {
  const rows = useBranchTable(() => db.reservations.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Res Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'buyerName', header: 'Customer' },
    { accessorKey: 'reservationAmount', header: 'Hold Amount', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Reservations" description="Temporary physical vehicle holds preventing duplicate allocation or sale." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function BookingsPage() {
  const rows = useBranchTable(() => db.bookings.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Booking Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'buyerName', header: 'Customer' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'agreedSellingPrice', header: 'Agreed Price', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'bookingAdvance', header: 'Advance', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'financePreference', header: 'Finance' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Sales Bookings" description="Confirmed customer bookings. Booking advances remain liabilities until allocated to final invoices." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function InvoicesPage() {
  const rows = useBranchTable(() => db.invoices.toArray());
  const [preview, setPreview] = useState<SalesInvoice | null>(null);

  const cols: ColumnDef<SalesInvoice, any>[] = [
    { accessorKey: 'invoiceNumber', header: 'Invoice #', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'buyerName', header: 'Customer' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'invoiceDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'invoiceTotal', header: 'Total', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'outstandingBalance', header: 'Balance', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    {
      id: 'print',
      header: 'Print',
      cell: ({ row }) => (
        <Button size="xs" variant="outline" onClick={(e) => { e.stopPropagation(); setPreview(row.original); }}>
          <Printer className="h-3 w-3" /> View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Sales Invoices" description="Immutable finalised invoice snapshots with printable A4 demonstration view." />
      <DataTable data={rows} columns={cols} exportFilename="poeage-sales-invoices" exportTitle="Sales Invoices" exportColumns={[
        { header: 'Invoice #', accessor: (r) => r.invoiceNumber }, { header: 'Customer', accessor: (r) => r.buyerName },
        { header: 'Vehicle', accessor: (r) => r.vehicleLabel }, { header: 'Total', accessor: (r) => r.invoiceTotal },
        { header: 'Balance', accessor: (r) => r.outstandingBalance }, { header: 'Status', accessor: (r) => r.status },
      ]} />

      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title="Printable Used Vehicle Invoice (Demo)" maxWidth="max-w-3xl">
        {preview && (
          <div className="space-y-4 print-container">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <BrandLogo size="md" showText subtitle="Used Vehicle Inventory & Sales CRM" />
              <div className="text-right text-xs">
                <div className="font-mono-id font-bold text-sm">{preview.invoiceNumber}</div>
                <div className="text-muted-foreground">Date: {formatDate(preview.invoiceDate)}</div>
                <div className="mt-1 inline-block px-2 py-0.5 rounded bg-[#C84242]/10 text-[#C84242] font-bold text-[10px]">
                  DEMONSTRATION — NOT A VALID TAX INVOICE
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div><div className="text-muted-foreground">Billed To</div><div className="font-semibold text-sm">{preview.buyerName}</div></div>
              <div><div className="text-muted-foreground">Vehicle</div><div className="font-semibold text-sm">{preview.vehicleLabel} ({preview.stockRef})</div></div>
            </div>
            <table className="w-full text-xs border-t border-b border-border">
              <tbody className="divide-y divide-border/50">
                <tr><td className="py-2">Vehicle Selling Amount</td><td className="py-2 text-right tabular-nums">{formatCurrency(preview.sellingAmount)}</td></tr>
                <tr><td className="py-2">Approved Discount</td><td className="py-2 text-right tabular-nums">− {formatCurrency(preview.discount)}</td></tr>
                <tr><td className="py-2">Demonstration Tax</td><td className="py-2 text-right tabular-nums">{formatCurrency(preview.demoTaxAmount)}</td></tr>
                <tr className="font-bold text-sm"><td className="py-2.5">Invoice Total</td><td className="py-2.5 text-right tabular-nums">{formatCurrency(preview.invoiceTotal)}</td></tr>
                <tr><td className="py-2 text-muted-foreground">Allocated Advance / Credits</td><td className="py-2 text-right tabular-nums">− {formatCurrency(preview.allocatedCredits)}</td></tr>
                <tr><td className="py-2 text-muted-foreground">Amount Paid</td><td className="py-2 text-right tabular-nums">− {formatCurrency(preview.amountPaid)}</td></tr>
                <tr className="font-bold"><td className="py-2">Outstanding Balance</td><td className="py-2 text-right tabular-nums">{formatCurrency(preview.outstandingBalance)}</td></tr>
              </tbody>
            </table>
            <div className="text-[11px] text-muted-foreground">
              <strong>Condition Disclosure:</strong> {preview.conditionDisclosureSnapshot}
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <DeveloperCredit />
              <Button size="sm" onClick={() => window.print()} className="no-print"><Printer className="h-3.5 w-3.5" /> Print A4</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function CancellationsPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Booking Cancellations & Returns" description="Controlled cancellation and sales reversal workflow releasing vehicle stock only after inspection review." />
      <Card className="p-6 text-xs text-muted-foreground">
        No active booking cancellations or sales returns pending approval in this demonstration snapshot. Returned vehicles automatically enter condition review before becoming available for resale.
      </Card>
    </div>
  );
}

export function FinanceRequestsPage() {
  const rows = useBranchTable(() => db.financeRequests.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'buyerName', header: 'Buyer' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'partnerName', header: 'Demo Partner' },
    { accessorKey: 'requestedAmount', header: 'Loan Amount', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'estimatedEmi', header: 'Est. EMI', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Finance Coordination" description="Local tracking of fictional financing requests. No credit checks or real loan applications occur." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function InsurancePage() {
  const rows = useBranchTable(() => db.insuranceRecords.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'buyerName', header: 'Customer' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'providerName', header: 'Demo Provider' },
    { accessorKey: 'policyCategory', header: 'Category' },
    { accessorKey: 'premium', header: 'Premium', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Insurance Coordination" description="Demonstration insurance policy tracking without live underwriting or policy issuance." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function DocumentationPage() {
  const rows = useBranchTable(() => db.vehicles.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { id: 'vehicle', header: 'Vehicle', accessorFn: (r) => `${r.brand} ${r.model} ${r.manufacturingYear}` },
    { accessorKey: 'demoRegRef', header: 'Demo Reg Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
    { accessorKey: 'documentationStatus', header: 'Checklist Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: 'status', header: 'Stock Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Documentation Checklists" description="Fictional ownership, registration, insurance, and key handover checklists (no legal verification)." />
      <DemoNotice text="Do not enter real Aadhaar, PAN, banking credentials, or genuine government documents." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function OwnershipTransferPage() {
  const rows = useBranchTable(() => db.ownershipTransfers.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'originalSellerName', header: 'Seller' },
    { accessorKey: 'buyerName', header: 'Buyer' },
    { accessorKey: 'expectedCompletionDate', header: 'Expected', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Ownership Transfer Tracking" description="Administrative progress tracker for post-sale transfer documentation. Not proof of legal ownership transfer." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function ConsignmentPage() {
  const rows = useBranchTable(() => db.consignments.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Agreement Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
    { accessorKey: 'ownerName', header: 'Vehicle Owner' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'approvedListingPrice', header: 'Listing Price', cell: ({ getValue }) => formatCurrency(getValue()) },
    {
      id: 'commission',
      header: 'Dealer Commission',
      accessorFn: (r) => calculateConsignmentSettlement(r, r.approvedListingPrice).dealerCommissionRevenue,
      cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{formatCurrency(getValue())}</span>,
    },
    {
      id: 'ownerSettle',
      header: 'Owner Settlement',
      accessorFn: (r) => calculateConsignmentSettlement(r, r.approvedListingPrice).ownerSettlementAmount,
      cell: ({ getValue }) => <span className="tabular-nums">{formatCurrency(getValue())}</span>,
    },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Consignment Agreements & Owner Settlements" description="Agency accounting policy: consignment vehicles are excluded from owned inventory valuation and only dealer commission is recognised as revenue." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function BrokersPage() {
  const rows = useBranchTable(() => db.brokers.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'name', header: 'Broker Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'city', header: 'City' },
    { id: 'comm', header: 'Default Comm', accessorFn: (r) => r.defaultCommissionType === 'Percentage' ? `${r.defaultCommissionValue}%` : formatCurrency(r.defaultCommissionValue) },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Broker Management" description="Sourcing, buyer referral, consignment, and dealer network brokers." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function CommissionsPage() {
  const rows = useBranchTable(() => db.commissions.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'recipientName', header: 'Recipient' },
    { accessorKey: 'recipientType', header: 'Type' },
    { accessorKey: 'relatedRef', header: 'Related Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
    { accessorKey: 'commissionAmount', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'approvalStatus', header: 'Approval', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: 'paymentStatus', header: 'Payment', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Commission Records" description="Acquisition, sales, and consignment commissions with approval and settlement tracking." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function DeliveriesPage() {
  const rows = useBranchTable(() => db.deliveries.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Del Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'deliveryDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'timeSlot', header: 'Slot' },
    { accessorKey: 'buyerName', header: 'Customer' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'odometerAtHandover', header: 'Odometer', cell: ({ getValue }) => formatOdometer(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Deliveries & Handovers" description="Track scheduled and completed customer vehicle handovers with accessory and key checklists." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function WarrantiesPage() {
  const rows = useBranchTable(() => db.warranties.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Warranty Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'buyerName', header: 'Customer' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'category', header: 'Plan (Demo)' },
    { accessorKey: 'durationMonths', header: 'Months' },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Limited Warranty Records" description="Fictional business warranty plans without mechanical safety guarantees." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function ServiceRequestsPage() {
  const rows = useBranchTable(() => db.serviceRequests.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'reportedConcern', header: 'Concern' },
    { accessorKey: 'requestDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="After-Sales Service Requests" description="Customer service requests linked to delivered vehicles and demo warranty records." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function ComplaintsPage() {
  const rows = useBranchTable(() => db.complaints.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'vehicleLabel', header: 'Vehicle' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: 'resolutionDeadline', header: 'Deadline', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Customer Complaints & Retention" description="After-sales issue resolution and post-delivery follow-up tracking (demo content)." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function ReceivablesPayablesPage() {
  const invoices = useBranchTable(() => db.invoices.toArray());
  const acquisitions = useBranchTable(() => db.acquisitions.toArray());
  const recvTotal = invoices.reduce((s, i) => s + i.outstandingBalance, 0);
  const payTotal = acquisitions.reduce((s, a) => s + Math.max(0, a.agreedAmount - a.amountPaid), 0);

  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'invoiceNumber', header: 'Invoice', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'buyerName', header: 'Customer' },
    { accessorKey: 'invoiceTotal', header: 'Total', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'allocatedCredits', header: 'Credits', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'amountPaid', header: 'Paid', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'outstandingBalance', header: 'Balance Due', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Customer Receivables & Seller Payables" description="Dynamically calculated balances separating customer collections from seller payables." />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <KpiCard label="Customer Receivables Outstanding" value={formatCurrency(recvTotal)} sublabel="Across active sales invoices" accentColor="#3268A8" />
        <KpiCard label="Seller Payables Outstanding" value={formatCurrency(payTotal)} sublabel="Across completed vehicle acquisitions" accentColor="#A97018" />
      </div>
      <DataTable data={invoices} columns={cols} />
    </div>
  );
}

export function ExpensesPage() {
  const rows = useBranchTable(() => db.expenses.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'reference', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'classification', header: 'Class' },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'payee', header: 'Payee' },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'approvalStatus', header: 'Approval', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Operating & Direct Expenses" description="Distinguishes capitalised vehicle costs from direct selling and operating expenses." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function CashCounterPage() {
  const rows = useBranchTable(() => db.cashCounters.toArray());
  const branches = useBranchTable(() => db.branches.toArray());
  const cols: ColumnDef<any, any>[] = [
    { id: 'branch', header: 'Branch', accessorFn: (r) => branches.find((b) => b.id === r.branchId)?.city || r.branchId },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'cashierName', header: 'Cashier' },
    { accessorKey: 'openingCash', header: 'Opening', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'cashCollections', header: 'Collections', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'cashAdvances', header: 'Advances', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'expectedClosingCash', header: 'Expected Closing', cell: ({ getValue }) => <span className="font-bold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Daily Cash Counter" description="Physical cash drawer reconciliation excluding bank transfers, finance settlements, and exchange credits." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function DaybookPage() {
  const rows = useBranchTable(() => db.payments.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'reference', header: 'Voucher', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'direction', header: 'Flow', cell: ({ getValue }) => <StatusBadge status={getValue() === 'Incoming' ? 'Paid' : 'Pending'} /> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'partyName', header: 'Party' },
    { accessorKey: 'relatedRef', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Daily Daybook" description="Chronological register of payment inflows and outflows without duplicating invoice revenue." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function BranchesPage() {
  const rows = useBranchTable(() => db.branches.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'name', header: 'Branch Name' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'managerName', header: 'Manager' },
    { accessorKey: 'businessHours', header: 'Hours' },
    { accessorKey: 'invoicePrefix', header: 'Inv Prefix' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Branch Management" description="Multi-branch network powering inventory, acquisition, sales, and financial filtering." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function StockyardsPage() {
  const rows = useBranchTable(() => db.stockyards.toArray());
  const vehicles = useBranchTable(() => db.vehicles.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'name', header: 'Stockyard Name' },
    { accessorKey: 'type', header: 'Type' },
    { id: 'current', header: 'Current Units', accessorFn: (r) => vehicles.filter((v) => v.stockyardId === r.id && v.status !== 'Sold').length },
    { accessorKey: 'capacity', header: 'Capacity' },
    { accessorKey: 'responsibleStaffName', header: 'Supervisor' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Stockyard Management" description="Showroom bays, refurbishment yards, and parking capacity estimates." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function StaffPage() {
  const rows = useBranchTable(() => db.staff.toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'employeeId', header: 'Emp ID', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'role', header: 'Simulated Role' },
    { accessorKey: 'specialisation', header: 'Specialisation' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Staff Directory & Simulated Roles" description="Frontend role permissions simulate workflow restrictions only and do not provide real security isolation." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}

export function ActivityHistoryPage() {
  const rows = useBranchTable(() => db.activityLogs.orderBy('timestamp').reverse().toArray());
  const cols: ColumnDef<any, any>[] = [
    { accessorKey: 'timestamp', header: 'Timestamp', cell: ({ getValue }) => formatDate(getValue(), 'dd MMM yyyy HH:mm') },
    { accessorKey: 'module', header: 'Module' },
    { accessorKey: 'action', header: 'Action' },
    { accessorKey: 'entityRef', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue() || '—'}</span> },
    { accessorKey: 'actorRole', header: 'Role' },
    { accessorKey: 'details', header: 'Details' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Activity History" description="Read-only operational audit trail persisted locally in IndexedDB (not tamper-proof)." />
      <DataTable data={rows} columns={cols} />
    </div>
  );
}
