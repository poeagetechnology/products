import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { BRANDING } from '@/constants/branding';
import type { FirmSettings, Invoice, Payment } from '@/types/models';
import { exportToCsv, formatDate, formatINR } from '@/utils/format';

export function exportTableToPdf(
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][],
  filename: string,
): void {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });
  doc.setFillColor(20, 43, 69);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text(BRANDING.shortName, 14, 10);
  doc.setFontSize(9);
  doc.text(`${BRANDING.company} — Demonstration Export`, 14, 16);

  doc.setTextColor(24, 36, 51);
  doc.setFontSize(14);
  doc.text(title, 14, 32);
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`${subtitle} | Generated: ${formatDate(new Date().toISOString())}`, 14, 38);

  autoTable(doc, {
    startY: 43,
    head: [headers],
    body: rows.map((r) => r.map((cell) => String(cell ?? ''))),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [20, 43, 69], textColor: 255 },
    alternateRowStyles: { fillColor: [245, 247, 250] },
  });

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export function exportTableToExcel(
  sheetName: string,
  headers: string[],
  rows: unknown[][],
  filename: string,
): void {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export { exportToCsv };

export function exportInvoicePdf(invoice: Invoice, settings?: FirmSettings | null): void {
  const doc = new jsPDF();
  doc.setFillColor(20, 43, 69);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(settings?.firmName || BRANDING.shortName, 14, 12);
  doc.setFontSize(9);
  doc.text(settings?.address || 'Coimbatore, Tamil Nadu', 14, 18);
  doc.text(`GSTIN: ${settings?.gstin || 'DEMO'} | PAN: ${settings?.pan || 'DEMO'}`, 14, 23);

  doc.setTextColor(24, 36, 51);
  doc.setFontSize(16);
  doc.text('FEE INVOICE (DEMO)', 14, 40);
  doc.setFontSize(10);
  doc.text(`Invoice No: ${invoice.invoiceNo}`, 14, 48);
  doc.text(`Date: ${formatDate(invoice.date)}`, 14, 54);
  doc.text(`Due Date: ${formatDate(invoice.dueDate)}`, 14, 60);
  doc.text(`Status: ${invoice.status}`, 14, 66);

  doc.text('Billed To:', 115, 48);
  doc.setFontSize(9);
  doc.text(invoice.billingName, 115, 54);
  doc.text(invoice.billingAddress.slice(0, 48), 115, 60);
  doc.text(`Place of Supply: ${invoice.placeOfSupply}`, 115, 66);
  if (invoice.billingGstin) doc.text(`GSTIN: ${invoice.billingGstin}`, 115, 72);

  autoTable(doc, {
    startY: 80,
    head: [['Description', 'SAC', 'Qty', 'Rate', 'Discount', 'Tax %', 'Taxable', 'Tax', 'Total']],
    body: invoice.lines.map((l) => [
      l.description,
      l.sacCode,
      l.quantity,
      formatINR(l.unitPrice, true),
      formatINR(l.discount, true),
      `${l.taxRate}%`,
      formatINR(l.taxableAmount, true),
      formatINR(l.taxAmount, true),
      formatINR(l.lineTotal, true),
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [8, 127, 140], textColor: 255 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  doc.setFontSize(10);
  doc.text(`Taxable Total: ${formatINR(invoice.taxableTotal, true)}`, 130, finalY + 12);
  doc.text(`Tax Total: ${formatINR(invoice.taxTotal, true)}`, 130, finalY + 19);
  doc.setFontSize(12);
  doc.text(`Grand Total: ${formatINR(invoice.invoiceTotal, true)}`, 130, finalY + 28);
  doc.setFontSize(9);
  doc.text(`Amount Paid: ${formatINR(invoice.amountPaid, true)}`, 130, finalY + 36);
  doc.text(`Outstanding: ${formatINR(invoice.outstandingBalance, true)}`, 130, finalY + 42);

  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(
    'DEMONSTRATION DOCUMENT — Not an official tax invoice, e-invoice, or IRN. Crafted By Poeage.',
    14,
    285,
  );
  doc.save(`${invoice.invoiceNo}.pdf`);
}

export function exportPaymentReceiptPdf(payment: Payment, clientName: string): void {
  const doc = new jsPDF();
  doc.setFillColor(22, 135, 107);
  doc.rect(0, 0, 210, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('PAYMENT RECEIPT (DEMO)', 14, 15);

  doc.setTextColor(24, 36, 51);
  doc.setFontSize(11);
  doc.text(`Receipt No: ${payment.receiptNo}`, 14, 38);
  doc.text(`Date: ${formatDate(payment.date)}`, 14, 46);
  doc.text(`Received From: ${clientName}`, 14, 54);
  doc.text(`Amount: ${formatINR(payment.amount, true)}`, 14, 62);
  doc.text(`Method: ${payment.method} | Ref: ${payment.reference || '—'}`, 14, 70);
  doc.text(`Status: ${payment.status}`, 14, 78);

  if (payment.allocations.length > 0) {
    autoTable(doc, {
      startY: 88,
      head: [['Invoice No', 'Allocated Amount']],
      body: payment.allocations.map((a) => [a.invoiceNo, formatINR(a.allocatedAmount, true)]),
      headStyles: { fillColor: [20, 43, 69] },
    });
  }
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text('SIMULATED RECEIPT — No actual payment gateway processed. Crafted By Poeage.', 14, 285);
  doc.save(`${payment.receiptNo}.pdf`);
}
