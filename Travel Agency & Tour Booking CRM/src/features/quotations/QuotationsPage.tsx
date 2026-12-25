import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, Copy, Printer, ShoppingBag } from 'lucide-react';
import { db } from '@/database/db';
import { convertQuotationToBooking, reviseQuotation } from '@/domain/workflows/travelWorkflows';
import { calculateProfitability } from '@/domain/calculations/tourMath';
import { useAppStore } from '@/stores/useAppStore';
import { DataTable } from '@/components/data-table/DataTable';
import { PrintableDocumentHeader, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { Button, Modal, PageHeader, StatusBadge, Tabs } from '@/components/ui/primitives';
import { formatDate, formatINR, formatPercent } from '@/utils/format';
import type { Quotation } from '@/types/models';
import { toast } from 'sonner';

export const QuotationsPage: React.FC = () => {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [tab, setTab] = useState<'all' | 'draft' | 'approval' | 'accepted' | 'expired'>('all');
  const [preview, setPreview] = useState<Quotation | null>(null);

  const quotations = useLiveQuery(() => db.quotations.toArray(), []) || [];

  const scoped = useMemo(() => {
    const base = branchId === 'all' ? quotations : quotations.filter((q) => q.branchId === branchId);
    if (tab === 'draft') return base.filter((q) => q.status === 'Draft');
    if (tab === 'approval') return base.filter((q) => q.status === 'Approval Required');
    if (tab === 'accepted') return base.filter((q) => q.status === 'Accepted — Demo');
    if (tab === 'expired') return base.filter((q) => q.status === 'Expired');
    return base;
  }, [quotations, branchId, tab]);

  const handleRevise = async (q: Quotation) => {
    try {
      const rev = await reviseQuotation(q.id);
      toast.success(`Created revision ${rev.referenceNumber} (v${rev.version}).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to revise quotation.');
    }
  };

  const handleAccept = async (q: Quotation) => {
    await db.quotations.update(q.id, { status: 'Accepted — Demo', updatedAt: new Date().toISOString() });
    toast.success(`Quotation ${q.referenceNumber} marked Accepted — Demo.`);
  };

  const handleConvert = async (q: Quotation) => {
    try {
      const bk = await convertQuotationToBooking(q.id);
      toast.success(`Converted to Booking ${bk.referenceNumber} with Invoice & Onboarding Task!`);
      navigate('/bookings');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Conversion failed.');
    }
  };

  const columns: ColumnDef<Quotation>[] = [
    {
      accessorKey: 'referenceNumber',
      header: 'Quotation #',
      cell: ({ row }) => (
        <div>
          <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span>
          {row.original.version > 1 && <span className="ml-1.5 text-[10px] font-bold text-accent">v{row.original.version}</span>}
        </div>
      ),
    },
    { accessorKey: 'customerName', header: 'Customer', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
    { accessorKey: 'destinationName', header: 'Destination' },
    { id: 'pax', header: 'Pax', cell: ({ row }) => <span className="tabular-nums">{row.original.adults}A{row.original.children ? `/${row.original.children}C` : ''}</span> },
    { accessorKey: 'estimatedSupplierCost', header: 'Est. Cost', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'totalAmount', header: 'Quoted Total', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    {
      id: 'margin',
      header: 'Est. Margin',
      cell: ({ row }) => {
        const p = calculateProfitability(row.original.subtotal - row.original.discount, row.original.estimatedSupplierCost);
        return <span className="tabular-nums text-success font-medium">{formatPercent(p.grossMarginPercent)}</span>;
      },
    },
    { accessorKey: 'validUntil', header: 'Valid Until', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => {
        const q = row.original;
        return (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Button size="sm" variant="ghost" onClick={() => setPreview(q)} title="Preview & Print">
              <Printer className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void handleRevise(q)} title="Create Revision">
              <Copy className="h-3.5 w-3.5" />
            </Button>
            {q.status !== 'Accepted — Demo' && q.status !== 'Converted to Booking' && (
              <Button size="sm" variant="outline" onClick={() => void handleAccept(q)} title="Mark Accepted">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </Button>
            )}
            {q.status !== 'Converted to Booking' && (
              <Button size="sm" variant="primary" onClick={() => void handleConvert(q)} title="Convert to Booking">
                <ShoppingBag className="h-3.5 w-3.5" /> Book
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Travel Quotations"
        subtitle="Manage quotation revisions, approvals, customer-facing previews, and duplicate-safe conversion into bookings."
      />

      <Tabs
        activeTab={tab}
        onChange={(t) => setTab(t as typeof tab)}
        tabs={[
          { id: 'all', label: 'All Quotations', count: quotations.length },
          { id: 'draft', label: 'Draft', count: quotations.filter((q) => q.status === 'Draft').length },
          { id: 'approval', label: 'Approval Required', count: quotations.filter((q) => q.status === 'Approval Required').length },
          { id: 'accepted', label: 'Accepted — Demo', count: quotations.filter((q) => q.status === 'Accepted — Demo').length },
          { id: 'expired', label: 'Expired', count: quotations.filter((q) => q.status === 'Expired').length },
        ]}
      />

      <DataTable data={scoped} columns={columns} onRowClick={(q) => setPreview(q)} searchPlaceholder="Search quotation #, customer, destination..." />

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview ? `Quotation Preview — ${preview.referenceNumber}` : ''}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setPreview(null)}>Close</Button>
            <Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print / PDF</Button>
          </>
        }
      >
        {preview && (
          <div className="print-document rounded-lg bg-white p-6 text-slate-900">
            <PrintableDocumentHeader
              title="Travel Quotation"
              reference={`${preview.referenceNumber} (v${preview.version})`}
              dateLabel={`Valid Until: ${formatDate(preview.validUntil)}`}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs mb-5">
              <div className="rounded-lg border border-slate-200 p-3">
                <div className="font-bold text-slate-500 uppercase text-[10px]">Prepared For</div>
                <div className="font-semibold text-sm mt-1">{preview.customerName}</div>
                <div className="text-slate-600 mt-0.5">{preview.adults} Adults{preview.children ? `, ${preview.children} Children` : ''}</div>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <div className="font-bold text-slate-500 uppercase text-[10px]">Trip Summary</div>
                <div className="font-semibold text-sm mt-1">{preview.title}</div>
                <div className="text-slate-600 mt-0.5">{preview.destinationName} · {formatDate(preview.travelStartDate)} – {formatDate(preview.travelEndDate)}</div>
              </div>
            </div>
            <table className="w-full text-xs border border-slate-200 mb-4">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="p-2.5 text-left">Description</th>
                  <th className="p-2.5 text-right">Amount (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr><td className="p-2.5">Tour Package Subtotal ({preview.accommodationOption})</td><td className="p-2.5 text-right tabular-nums">{formatINR(preview.subtotal)}</td></tr>
                {preview.discount > 0 && <tr><td className="p-2.5">Discount</td><td className="p-2.5 text-right tabular-nums text-emerald-700">-{formatINR(preview.discount)}</td></tr>}
                <tr><td className="p-2.5">Configured Tax ({preview.taxRate}% Demo)</td><td className="p-2.5 text-right tabular-nums">{formatINR(preview.taxAmount)}</td></tr>
                <tr className="bg-slate-50 font-bold text-sm"><td className="p-2.5">Total Quoted Amount</td><td className="p-2.5 text-right tabular-nums text-[#185A9D]">{formatINR(preview.totalAmount)}</td></tr>
                <tr><td className="p-2.5 text-slate-600">Deposit Required on Confirmation</td><td className="p-2.5 text-right tabular-nums font-semibold">{formatINR(preview.depositRequired)}</td></tr>
              </tbody>
            </table>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div><div className="font-bold text-slate-700 mb-1">Inclusions</div><ul className="list-disc pl-4 space-y-0.5 text-slate-600">{preview.inclusions.map((i) => <li key={i}>{i}</li>)}</ul></div>
              <div><div className="font-bold text-slate-700 mb-1">Exclusions</div><ul className="list-disc pl-4 space-y-0.5 text-slate-600">{preview.exclusions.map((i) => <li key={i}>{i}</li>)}</ul></div>
            </div>
            <div className="mt-5 border-t border-slate-200 pt-3 flex items-center justify-between text-[11px] text-slate-500">
              <span>{preview.paymentTerms}</span>
              <PoweredByPoeage />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
