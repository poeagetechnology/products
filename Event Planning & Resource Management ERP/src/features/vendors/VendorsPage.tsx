import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate, formatINR } from '@/utils/format';
import type { Vendor, VendorQuote, VendorBooking, PurchaseOrder, GoodsReceipt } from '@/types/erp';

export function VendorsPage({
  mode,
}: {
  mode: 'vendors' | 'quotes' | 'bookings' | 'purchase_orders' | 'receipts';
}) {
  const vendors = useLiveQuery(() => db.vendors.toArray(), []) ?? [];
  const quotes = useLiveQuery(() => db.vendorQuotes.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.vendorBookings.toArray(), []) ?? [];
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const receipts = useLiveQuery(() => db.goodsReceipts.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];

  const vendorCols = useMemo<ColumnDef<Vendor, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Vendor ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'name', header: 'Vendor Name', cell: ({ row }) => <div><div className="font-medium text-foreground">{row.original.name}</div><div className="text-[11px] text-muted-foreground">{row.original.categories.join(', ')}</div></div> },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'contactPerson', header: 'Contact' },
      { accessorKey: 'paymentTerms', header: 'Terms' },
      { accessorKey: 'internalRating', header: 'Demo Rating', cell: ({ row }) => <span className="tabular-nums font-semibold">★ {row.original.internalRating}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [],
  );

  const quoteCols = useMemo<ColumnDef<VendorQuote, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Quote #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'vendorId', header: 'Vendor', cell: ({ row }) => vendors.find((v) => v.id === row.original.vendorId)?.name || '—' },
      { accessorKey: 'eventId', header: 'Event', cell: ({ row }) => <span className="max-w-[150px] truncate block">{events.find((e) => e.id === row.original.eventId)?.name || '—'}</span> },
      { accessorKey: 'serviceTitle', header: 'Service' },
      { accessorKey: 'grandTotalPaise', header: 'Total Quote', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.grandTotalPaise)}</span> },
      { accessorKey: 'availabilityStatus', header: 'Availability', cell: ({ row }) => <StatusBadge status={row.original.availabilityStatus} showIcon={false} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'select',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) =>
          !row.original.selected ? (
            <button
              type="button"
              onClick={async () => {
                await db.vendorQuotes.update(row.original.id, { selected: true, status: 'Selected' });
                toast.success(`Selected quote ${row.original.refNumber}`);
              }}
              className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
            >
              <CheckCircle2 className="h-3 w-3" /> Select
            </button>
          ) : null,
      },
    ],
    [vendors, events],
  );

  const bookCols = useMemo<ColumnDef<VendorBooking, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Booking #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'vendorId', header: 'Vendor', cell: ({ row }) => vendors.find((v) => v.id === row.original.vendorId)?.name || '—' },
      { accessorKey: 'eventId', header: 'Event', cell: ({ row }) => <span className="max-w-[160px] truncate block">{events.find((e) => e.id === row.original.eventId)?.name || '—'}</span> },
      { accessorKey: 'serviceTitle', header: 'Service' },
      { accessorKey: 'serviceStart', header: 'Start', cell: ({ row }) => formatDate(row.original.serviceStart) },
      { accessorKey: 'agreedAmountPaise', header: 'Commitment', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.agreedAmountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [vendors, events],
  );

  const poCols = useMemo<ColumnDef<PurchaseOrder, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'PO #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'vendorId', header: 'Vendor', cell: ({ row }) => vendors.find((v) => v.id === row.original.vendorId)?.name || '—' },
      { accessorKey: 'eventId', header: 'Event', cell: ({ row }) => <span className="max-w-[150px] truncate block">{events.find((e) => e.id === row.original.eventId)?.name || '—'}</span> },
      { accessorKey: 'purchaseType', header: 'Type' },
      { accessorKey: 'issueDate', header: 'Issued', cell: ({ row }) => formatDate(row.original.issueDate) },
      { accessorKey: 'totalAmountPaise', header: 'Total', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.totalAmountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [vendors, events],
  );

  const grnCols = useMemo<ColumnDef<GoodsReceipt, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'GRN #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'receiptType', header: 'Type' },
      { accessorKey: 'vendorId', header: 'Vendor', cell: ({ row }) => vendors.find((v) => v.id === row.original.vendorId)?.name || '—' },
      { accessorKey: 'itemDescription', header: 'Description', cell: ({ row }) => <span className="max-w-[200px] truncate block">{row.original.itemDescription}</span> },
      { accessorKey: 'receiptDate', header: 'Date', cell: ({ row }) => formatDate(row.original.receiptDate) },
      { accessorKey: 'acceptedQty', header: 'Accepted', cell: ({ row }) => <span className="tabular-nums">{row.original.acceptedQty} / {row.original.orderedQty}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [vendors],
  );

  const titles = {
    vendors: 'Vendors Directory',
    quotes: 'Vendor Quotations & Comparison',
    bookings: 'Vendor Bookings',
    purchase_orders: 'Purchase Orders',
    receipts: 'Goods & Service Receipts',
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={titles[mode]}
        description="Local procurement demonstration records. No external purchase orders or vendor communications are sent."
      />
      {mode === 'vendors' && <DataTable data={vendors} columns={vendorCols} searchPlaceholder="Search vendor name, city…" exportTitle="Vendors" exportHeaders={['ID', 'Vendor', 'City', 'Contact', 'Rating', 'Status']} exportRow={(v) => [v.refNumber, v.name, v.city, v.contactPerson, v.internalRating, v.status]} />}
      {mode === 'quotes' && <DataTable data={quotes} columns={quoteCols} searchPlaceholder="Search quote #, service…" />}
      {mode === 'bookings' && <DataTable data={bookings} columns={bookCols} searchPlaceholder="Search booking #, service…" />}
      {mode === 'purchase_orders' && <DataTable data={pos} columns={poCols} searchPlaceholder="Search PO #, type…" />}
      {mode === 'receipts' && <DataTable data={receipts} columns={grnCols} searchPlaceholder="Search GRN #, item…" />}
    </div>
  );
}
