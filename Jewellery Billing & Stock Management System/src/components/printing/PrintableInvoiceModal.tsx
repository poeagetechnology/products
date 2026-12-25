import React from 'react';
import { Printer, Download } from 'lucide-react';
import type { SalesInvoice, AppSettings, Branch } from '@/types';
import { BRAND } from '@/config/brand';
import { formatINR, formatGrams, formatDateTime } from '@/utils/format';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';
import { Modal, Button, Badge } from '@/components/ui/primitives';

interface PrintableInvoiceModalProps {
  invoice: SalesInvoice | null;
  settings?: AppSettings;
  branch?: Branch;
  onClose: () => void;
}

export const PrintableInvoiceModal: React.FC<PrintableInvoiceModalProps> = ({
  invoice,
  settings,
  branch,
  onClose,
}) => {
  if (!invoice) return null;

  const handleDownloadPDF = async () => {
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.setTextColor(101, 29, 50);
    doc.text(settings?.businessName ?? BRAND.shortName, 14, 16);

    doc.setFontSize(8.5);
    doc.setTextColor(80, 75, 85);
    doc.text(branch?.address ?? settings?.address ?? '', 14, 22);
    doc.text(`Invoice: ${invoice.invoiceNumber}  |  Date: ${formatDateTime(invoice.billingDate)}`, 14, 28);
    doc.text(`Customer: ${invoice.customerName}  |  Salesperson: ${invoice.salespersonName}`, 14, 33);

    doc.setTextColor(190, 57, 69);
    doc.setFontSize(8);
    doc.text(BRAND.demoInvoiceNotice, 14, 39);

    autoTable(doc, {
      startY: 44,
      head: [['Item', 'Purity', 'Gross g', 'Net g', 'Rate/g', 'Wastage', 'Making', 'Stone', 'Total']],
      body: invoice.lines.map((l) => [
        `${l.name}\n(${l.sku})`,
        l.purityLabel,
        formatGrams(l.grossWeightMg, false),
        formatGrams(l.netWeightMg, false),
        formatINR(l.appliedMetalRatePaise, false),
        formatINR(l.wastageAmountPaise),
        formatINR(l.makingChargeAmountPaise),
        formatINR(l.stoneAmountPaise),
        formatINR(l.lineTotalPaise),
      ]),
      headStyles: { fillColor: [101, 29, 50], fontSize: 7.5 },
      bodyStyles: { fontSize: 7.5 },
    });

    const finalY = (doc as any).lastAutoTable?.finalY ?? 120;
    doc.setFontSize(9);
    doc.setTextColor(36, 33, 39);
    doc.text(`Taxable Amount: ${formatINR(invoice.taxableAmountPaise)}`, 130, finalY + 10);
    doc.text(`${invoice.taxLabel}: ${formatINR(invoice.taxAmountPaise)}`, 130, finalY + 16);
    doc.setFontSize(11);
    doc.text(`Invoice Total: ${formatINR(invoice.invoiceTotalPaise)}`, 130, finalY + 23);
    doc.setFontSize(8.5);
    doc.text(`Paid: ${formatINR(invoice.paymentReceivedPaise)}  |  Balance: ${formatINR(invoice.outstandingPaise)}`, 130, finalY + 30);

    doc.setFontSize(7.5);
    doc.setTextColor(120, 115, 125);
    doc.text(`Powered by ${BRAND.developer} (${BRAND.websiteUrl})`, 14, 285);
    doc.save(`${invoice.invoiceNumber}.pdf`);
  };

  return (
    <Modal
      open={Boolean(invoice)}
      onOpenChange={(open) => !open && onClose()}
      title={`Invoice Preview — ${invoice.invoiceNumber}`}
      description={BRAND.demoInvoiceNotice}
      size="xl"
    >
      <div className="flex justify-end gap-2 mb-4 no-print">
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="h-3.5 w-3.5" /> Print A4
        </Button>
        <Button size="sm" onClick={handleDownloadPDF}>
          <Download className="h-3.5 w-3.5" /> Download PDF
        </Button>
      </div>

      {/* Printable A4 Sheet */}
      <div className="rounded-lg border border-border bg-white text-[#242127] p-6 sm:p-8 space-y-5">
        {/* Notice Banner */}
        <div className="rounded border border-[#BE3945]/40 bg-[#BE3945]/5 px-3 py-1.5 text-center text-[11px] font-bold tracking-wider text-[#BE3945]">
          {BRAND.demoInvoiceNotice}
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#E5E0D8] pb-4">
          <div className="space-y-1.5">
            <BrandLogo size="md" />
            <div className="text-xs text-[#625D66] max-w-sm">
              {branch?.address ?? settings?.address}
            </div>
            <div className="text-[11px] text-[#77717B]">
              Demo Reg: {settings?.registrationNote} • Tax Ref: {settings?.taxIdPlaceholder}
            </div>
          </div>
          <div className="sm:text-right space-y-1 text-xs">
            <div className="font-display text-xl font-bold text-[#651D32]">TAX INVOICE (DEMO)</div>
            <div className="font-semibold tabular-nums">{invoice.invoiceNumber}</div>
            <div className="text-[#625D66]">Date: {formatDateTime(invoice.billingDate)}</div>
            <div className="text-[#625D66]">Branch: {branch?.shortName ?? invoice.branchId}</div>
            <div>
              <Badge tone={invoice.paymentStatus === 'PAID' ? 'success' : 'warning'}>
                {invoice.paymentStatus.replace('_', ' ')}
              </Badge>
            </div>
          </div>
        </div>

        {/* Customer Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#F9F8F5] rounded-lg p-3.5 border border-[#E5E0D8]">
          <div>
            <div className="text-[10px] uppercase font-semibold text-[#77717B]">Billed To</div>
            <div className="font-semibold text-sm mt-0.5">{invoice.customerName}</div>
            {invoice.customerPhone && <div className="text-[#625D66]">{invoice.customerPhone}</div>}
          </div>
          <div className="sm:text-right">
            <div className="text-[10px] uppercase font-semibold text-[#77717B]">Salesperson</div>
            <div className="font-medium mt-0.5">{invoice.salespersonName}</div>
            <div className="text-[#625D66]">Status: {invoice.invoiceStatus.replace('_', ' ')}</div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-y border-[#651D32]/30 bg-[#F7F5F0] text-[#242127]">
                <th className="py-2 px-2 text-left">Item Description</th>
                <th className="py-2 px-2 text-left">Purity</th>
                <th className="py-2 px-2 text-right">Gross (g)</th>
                <th className="py-2 px-2 text-right">Net (g)</th>
                <th className="py-2 px-2 text-right">Rate/g</th>
                <th className="py-2 px-2 text-right">Wastage</th>
                <th className="py-2 px-2 text-right">Making</th>
                <th className="py-2 px-2 text-right">Stone</th>
                <th className="py-2 px-2 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]">
              {invoice.lines.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 px-2">
                    <div className="font-semibold">{l.name}</div>
                    <div className="text-[10px] text-[#77717B]">{l.sku} • {l.barcode}</div>
                  </td>
                  <td className="py-2.5 px-2 whitespace-nowrap">{l.purityLabel}</td>
                  <td className="py-2.5 px-2 text-right tabular-nums">{formatGrams(l.grossWeightMg, false)}</td>
                  <td className="py-2.5 px-2 text-right tabular-nums font-medium">{formatGrams(l.netWeightMg, false)}</td>
                  <td className="py-2.5 px-2 text-right tabular-nums">{formatINR(l.appliedMetalRatePaise, false)}</td>
                  <td className="py-2.5 px-2 text-right tabular-nums">{formatINR(l.wastageAmountPaise)}</td>
                  <td className="py-2.5 px-2 text-right tabular-nums">{formatINR(l.makingChargeAmountPaise)}</td>
                  <td className="py-2.5 px-2 text-right tabular-nums">{formatINR(l.stoneAmountPaise)}</td>
                  <td className="py-2.5 px-2 text-right tabular-nums font-semibold">{formatINR(l.lineTotalPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex flex-col sm:flex-row justify-between gap-6 border-t border-[#E5E0D8] pt-4 text-xs">
          <div className="max-w-sm space-y-2 text-[#625D66]">
            <div className="font-semibold text-[#242127]">Terms &amp; Demo Notes</div>
            <p className="text-[11px] leading-relaxed">{settings?.invoiceNotes}</p>
          </div>
          <div className="w-full sm:w-72 space-y-1.5 tabular-nums">
            <div className="flex justify-between"><span>Metal Value</span><span>{formatINR(invoice.metalValuePaise)}</span></div>
            <div className="flex justify-between"><span>Wastage Charges</span><span>{formatINR(invoice.wastageValuePaise)}</span></div>
            <div className="flex justify-between"><span>Making Charges</span><span>{formatINR(invoice.makingChargeValuePaise)}</span></div>
            <div className="flex justify-between"><span>Stone &amp; Other</span><span>{formatINR(invoice.stoneValuePaise + invoice.additionalChargePaise)}</span></div>
            {(invoice.lineDiscountTotalPaise + invoice.invoiceDiscountPaise) > 0 && (
              <div className="flex justify-between text-[#16734A]">
                <span>Discounts</span>
                <span>-{formatINR(invoice.lineDiscountTotalPaise + invoice.invoiceDiscountPaise)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#E5E0D8] pt-1.5"><span>Taxable Amount</span><span>{formatINR(invoice.taxableAmountPaise)}</span></div>
            <div className="flex justify-between"><span>{invoice.taxLabel} ({invoice.taxRatePercent}%)</span><span>{formatINR(invoice.taxAmountPaise)}</span></div>
            <div className="flex justify-between font-bold text-sm text-[#651D32] border-t border-[#651D32]/30 pt-2">
              <span>Invoice Total</span>
              <span>{formatINR(invoice.invoiceTotalPaise)}</span>
            </div>
            <div className="flex justify-between text-[#625D66] pt-1"><span>Cash / Digital Paid</span><span>{formatINR(invoice.paymentReceivedPaise)}</span></div>
            {invoice.exchangeCreditAppliedPaise > 0 && (
              <div className="flex justify-between text-[#625D66]"><span>Old Gold Credit</span><span>{formatINR(invoice.exchangeCreditAppliedPaise)}</span></div>
            )}
            {invoice.advanceCreditAppliedPaise > 0 && (
              <div className="flex justify-between text-[#625D66]"><span>Advance Applied</span><span>{formatINR(invoice.advanceCreditAppliedPaise)}</span></div>
            )}
            <div className="flex justify-between font-semibold text-[#242127] border-t border-dashed border-[#E5E0D8] pt-1">
              <span>Outstanding Balance</span>
              <span>{formatINR(invoice.outstandingPaise)}</span>
            </div>
          </div>
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-8 pt-8 text-xs text-[#77717B]">
          <div className="border-t border-[#E5E0D8] pt-2">Customer Signature</div>
          <div className="border-t border-[#E5E0D8] pt-2 text-right">Authorised Signatory</div>
        </div>

        <div className="flex items-center justify-between border-t border-[#E5E0D8] pt-3">
          <span className="text-[10px] text-[#77717B]">{BRAND.tagline}</span>
          <DeveloperCredit />
        </div>
      </div>
    </Modal>
  );
};
