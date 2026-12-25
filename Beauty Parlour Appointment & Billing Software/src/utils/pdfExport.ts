import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BRAND } from '@/config/brand';
import { formatDate, formatINRPlain } from '@/utils/format';
import type { BridalQuotation, Invoice } from '@/types/models';

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch(BRAND.logoLocal);
    if (!res.ok) return null;
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function addDocumentFooter(doc: jsPDF) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    doc.setDrawColor(231, 221, 227);
    doc.line(14, h - 18, w - 14, h - 18);
    doc.setFontSize(7.5);
    doc.setTextColor(116, 104, 117);
    doc.text(BRAND.demoDisclosure + ' ' + BRAND.financialDisclaimer, 14, h - 12);
    doc.text(`Powered by ${BRAND.companyName} (${BRAND.website})`, 14, h - 7);
    doc.text(`Page ${i} of ${pageCount}`, w - 14, h - 7, { align: 'right' });
  }
}

export async function exportInvoicePDF(invoice: Invoice, customerName: string, branchName: string) {
  const doc = new jsPDF();
  const logo = await loadLogoDataUrl();
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', 14, 10, 26, 26, undefined, 'FAST');
    } catch {
      // skip if image format fails
    }
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(58, 37, 53);
  doc.text(BRAND.shortName, logo ? 45 : 14, 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(96, 83, 96);
  doc.text(BRAND.tagline, logo ? 45 : 14, 24);
  doc.text(`Branch: ${branchName}`, logo ? 45 : 14, 29);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(164, 73, 104);
  doc.text('TAX INVOICE (DEMO)', 196, 18, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(42, 32, 41);
  doc.text(`Invoice #: ${invoice.ref}`, 196, 24, { align: 'right' });
  doc.text(`Date: ${formatDate(invoice.invoiceDate)}`, 196, 29, { align: 'right' });
  doc.text(`Status: ${invoice.status}`, 196, 34, { align: 'right' });

  doc.setDrawColor(231, 221, 227);
  doc.line(14, 41, 196, 41);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Billed To:', 14, 49);
  doc.setFont('helvetica', 'normal');
  doc.text(customerName, 14, 55);
  doc.text(`Invoice Type: ${invoice.invoiceType}`, 14, 61);

  autoTable(doc, {
    startY: 68,
    head: [['#', 'Description', 'Type', 'Qty', 'Rate', 'Disc', 'Tax %', 'Amount']],
    body: invoice.items.map((item, idx) => [
      idx + 1,
      item.description + (item.isPackageRedemption ? ' (Pkg)' : ''),
      item.itemType,
      item.qty,
      formatINRPlain(item.ratePaise),
      formatINRPlain(item.discountPaise),
      `${item.taxRatePct}%`,
      formatINRPlain(item.lineTotalPaise),
    ]),
    styles: { fontSize: 8.5, cellPadding: 3 },
    headStyles: { fillColor: [58, 37, 53], textColor: [255, 241, 246] },
    alternateRowStyles: { fillColor: [250, 247, 248] },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  const x = 132;
  let y = finalY + 10;
  const summaryRows: [string, string][] = [
    ['Service Subtotal', formatINRPlain(invoice.serviceSubtotalPaise)],
    ['Product Subtotal', formatINRPlain(invoice.productSubtotalPaise)],
    ['Discounts', `-${formatINRPlain(invoice.discountPaise + invoice.membershipDiscountPaise + invoice.loyaltyDiscountPaise)}`],
    ['Illustrative Tax', formatINRPlain(invoice.taxPaise)],
    ...(invoice.tipPaise > 0 ? [['Staff Tip (Pass-through)', formatINRPlain(invoice.tipPaise)] as [string, string]] : []),
    ['Grand Total', formatINRPlain(invoice.grandTotalPaise)],
    ['Payments / Advances', formatINRPlain(invoice.paidPaise + invoice.advanceAllocatedPaise + invoice.voucherAllocatedPaise)],
    ['Balance Due', formatINRPlain(invoice.balancePaise)],
  ];
  doc.setFontSize(9);
  for (const [label, value] of summaryRows) {
    const isTotal = label === 'Grand Total' || label === 'Balance Due';
    doc.setFont('helvetica', isTotal ? 'bold' : 'normal');
    doc.setTextColor(isTotal ? 58 : 96, isTotal ? 37 : 83, isTotal ? 53 : 96);
    doc.text(label, x, y);
    doc.text(value, 196, y, { align: 'right' });
    y += 6;
  }

  addDocumentFooter(doc);
  doc.save(`${invoice.ref}.pdf`);
}

export async function exportBridalQuotationPDF(q: BridalQuotation, customerName: string, artistName: string) {
  const doc = new jsPDF();
  const logo = await loadLogoDataUrl();
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', 14, 10, 24, 24, undefined, 'FAST');
    } catch {
      // ignore
    }
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(58, 37, 53);
  doc.text('Bridal Makeup Quotation', logo ? 44 : 14, 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(96, 83, 96);
  doc.text(`${BRAND.fullName}`, logo ? 44 : 14, 24);
  doc.text(`Ref: ${q.ref} (v${q.version}) | Valid Until: ${formatDate(q.validUntil)}`, logo ? 44 : 14, 30);

  doc.setFontSize(10);
  doc.setTextColor(42, 32, 41);
  doc.text(`Bride / Client: ${customerName}`, 14, 46);
  doc.text(`Event Date: ${formatDate(q.eventDate)} | Venue: ${q.venueType}`, 14, 52);
  doc.text(`Lead Makeup Artist: ${artistName}`, 14, 58);

  autoTable(doc, {
    startY: 66,
    head: [['Description', 'Qty', 'Rate', 'Amount']],
    body: [
      ...q.items.map((it) => [it.description, it.qty, formatINRPlain(it.ratePaise), formatINRPlain(it.amountPaise)]),
      ...(q.travelChargePaise > 0 ? [['Venue Travel Charge', 1, formatINRPlain(q.travelChargePaise), formatINRPlain(q.travelChargePaise)]] : []),
      ...(q.trialChargePaise > 0 ? [['Bridal Trial Session', 1, formatINRPlain(q.trialChargePaise), formatINRPlain(q.trialChargePaise)]] : []),
    ],
    headStyles: { fillColor: [164, 73, 104], textColor: [255, 255, 255] },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Total Quote: ${formatINRPlain(q.totalPaise)}`, 196, finalY + 10, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Required Booking Advance: ${formatINRPlain(q.requiredAdvancePaise)}`, 196, finalY + 16, { align: 'right' });
  doc.text(`Inclusions: ${q.inclusions}`, 14, finalY + 26, { maxWidth: 180 });
  doc.text(`Terms: ${q.terms}`, 14, finalY + 38, { maxWidth: 180 });

  addDocumentFooter(doc);
  doc.save(`${q.ref}.pdf`);
}

export async function exportTablePDF(title: string, headers: string[], rows: (string | number)[][], filename: string) {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });
  const logo = await loadLogoDataUrl();
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', 14, 8, 16, 16, undefined, 'FAST');
    } catch {
      // ignore
    }
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(58, 37, 53);
  doc.text(title, logo ? 34 : 14, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(96, 83, 96);
  doc.text(`${BRAND.shortName} | Generated: ${formatDate(new Date())}`, logo ? 34 : 14, 22);

  autoTable(doc, {
    startY: 28,
    head: [headers],
    body: rows.map((r) => r.map(String)),
    styles: { fontSize: 7.5, cellPadding: 2.5 },
    headStyles: { fillColor: [58, 37, 53], textColor: [255, 241, 246] },
  });

  addDocumentFooter(doc);
  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export async function exportTableExcel(
  title: string,
  headers: string[],
  rows: (string | number)[][],
  filename: string,
) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = BRAND.companyName;
  const ws = wb.addWorksheet(title.slice(0, 31));
  ws.addRow([BRAND.fullName]);
  ws.addRow([title, `Generated: ${formatDate(new Date())}`]);
  ws.addRow([]);
  const headerRow = ws.addRow(headers);
  headerRow.font = { bold: true, color: { argb: 'FFFFF1F6' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3A2535' } };
  rows.forEach((r) => ws.addRow(r));
  ws.columns.forEach((col) => {
    col.width = 18;
  });
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
