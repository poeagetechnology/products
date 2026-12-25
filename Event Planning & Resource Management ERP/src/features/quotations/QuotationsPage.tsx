import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { FileDown, CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { generateBrandedPdf } from '@/utils/export';
import { formatDate, formatINR, formatPdfINR } from '@/utils/format';
import type { Quotation } from '@/types/erp';

export function QuotationsPage() {
  const quotations = useLiveQuery(() => db.quotations.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];

  const approveQuote = async (q: Quotation) => {
    await db.quotations.update(q.id, { status: 'Approved', approvedAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    toast.success(`Quotation ${q.refNumber} marked as Approved (Demo)`);
  };

  const downloadPdf = async (q: Quotation) => {
    const cli = clients.find((c) => c.id === q.clientId);
    await generateBrandedPdf({
      title: 'Event Quotation & Proposal',
      subtitle: q.eventTitle,
      refNumber: `${q.refNumber} (v${q.version})`,
      metaPairs: [
        { label: 'Client', value: cli?.companyName || '—' },
        { label: 'Event Type', value: q.eventType },
        { label: 'Issue Date', value: formatDate(q.issueDate) },
        { label: 'Valid Until', value: formatDate(q.validUntil) },
        { label: 'Guests', value: String(q.expectedGuests) },
        { label: 'Payment Terms', value: q.paymentTerms },
      ],
      headers: ['Category', 'Description', 'Qty', 'Unit', 'Rate', 'Tax %', 'Total'],
      rows: q.items.map((it) => [
        it.category,
        it.description,
        it.quantity,
        it.unit,
        formatPdfINR(it.unitRatePaise),
        `${it.taxRatePercent}%`,
        formatPdfINR(it.lineTotalPaise),
      ]),
      totals: [
        { label: 'Subtotal:', value: formatPdfINR(q.subtotalPaise) },
        { label: 'Discount:', value: formatPdfINR(q.discountTotalPaise) },
        { label: 'Illustrative Tax:', value: formatPdfINR(q.taxTotalPaise) },
        { label: 'Grand Total:', value: formatPdfINR(q.grandTotalPaise) },
      ],
      filename: `${q.refNumber.toLowerCase()}.pdf`,
    });
    toast.success('Quotation PDF downloaded');
  };

  const columns = useMemo<ColumnDef<Quotation, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Quote #', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.refNumber} v{row.original.version}</span> },
      { accessorKey: 'clientId', header: 'Client', cell: ({ row }) => clients.find((c) => c.id === row.original.clientId)?.companyName || '—' },
      { accessorKey: 'eventTitle', header: 'Event', cell: ({ row }) => <div className="max-w-[190px] truncate font-medium">{row.original.eventTitle}</div> },
      { accessorKey: 'issueDate', header: 'Issue Date', cell: ({ row }) => formatDate(row.original.issueDate) },
      { accessorKey: 'validUntil', header: 'Valid Until', cell: ({ row }) => formatDate(row.original.validUntil) },
      { accessorKey: 'subtotalPaise', header: 'Subtotal', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.subtotalPaise)}</span> },
      { accessorKey: 'taxTotalPaise', header: 'Demo Tax', cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{formatINR(row.original.taxTotalPaise)}</span> },
      { accessorKey: 'grandTotalPaise', header: 'Grand Total', cell: ({ row }) => <span className="tabular-nums font-bold">{formatINR(row.original.grandTotalPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => downloadPdf(row.original)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-secondary">
              <FileDown className="h-3 w-3" /> PDF
            </button>
            {row.original.status !== 'Approved' && row.original.status !== 'Converted' && (
              <button type="button" onClick={() => approveQuote(row.original)} className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" /> Approve
              </button>
            )}
          </div>
        ),
      },
    ],
    [clients],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quotations & Proposals"
        description="Versioned event quotations calculated in integer paise. Tax configurations are illustrative demonstration settings."
      />
      <DataTable
        data={quotations}
        columns={columns}
        searchPlaceholder="Search quote #, event title…"
        exportTitle="Event Quotations"
        exportHeaders={['Quote #', 'Event', 'Issue Date', 'Subtotal', 'Tax', 'Grand Total', 'Status']}
        exportRow={(q) => [q.refNumber, q.eventTitle, q.issueDate, q.subtotalPaise / 100, q.taxTotalPaise / 100, q.grandTotalPaise / 100, q.status]}
        filters={[{ key: 'status', label: 'Status', options: ['Draft', 'Internal Review', 'Ready', 'Shared Manually', 'Under Negotiation', 'Approved', 'Rejected', 'Converted'].map((s) => ({ label: s, value: s })) }]}
      />
    </div>
  );
}
