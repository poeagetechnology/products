import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { BRAND } from '@/config/brand';
import { sanitizeExportCell } from '@/utils/format';

export async function exportToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: unknown[][]
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = BRAND.companyName;
  const ws = wb.addWorksheet(sheetName.slice(0, 31));
  ws.addRow(headers.map(sanitizeExportCell));
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF145C78' },
  };
  for (const r of rows) {
    ws.addRow(r.map((cell) => sanitizeExportCell(cell)));
  }
  ws.columns.forEach((col) => {
    col.width = 20;
  });
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportTableToPDF(
  filename: string,
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });
  doc.setFillColor(16, 44, 62);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(BRAND.shortName, 14, 11);
  doc.setFontSize(9);
  doc.text(title, 14, 17);

  doc.setTextColor(22, 49, 66);
  doc.setFontSize(9);
  doc.text(subtitle, 14, 30);

  autoTable(doc, {
    startY: 35,
    head: [headers],
    body: rows.map((r) => r.map((c) => sanitizeExportCell(c))),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [20, 92, 120] },
    alternateRowStyles: { fillColor: [243, 248, 251] },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const h = doc.internal.pageSize.getHeight();
    doc.setFontSize(7.5);
    doc.setTextColor(107, 128, 140);
    doc.text(
      `Demonstration Document — Fictional Data | Powered by ${BRAND.companyName} (${BRAND.website})`,
      14,
      h - 8
    );
    doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.getWidth() - 30, h - 8);
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export function generateInvoicePDF(params: {
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  customerName: string;
  customerAddress: string;
  businessName: string;
  businessAddress: string;
  businessPhone: string;
  taxRef: string;
  items: Array<{ description: string; qty: number; rate: string; discount: string; tax: string; total: string }>;
  subtotal: string;
  discount: string;
  covered: string;
  tax: string;
  total: string;
  paid: string;
  outstanding: string;
  notes?: string;
}): void {
  const doc = new jsPDF();
  doc.setFillColor(16, 44, 62);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(BRAND.shortName, 14, 12);
  doc.setFontSize(9);
  doc.text(BRAND.fullName, 14, 19);
  doc.setFontSize(12);
  doc.text('INVOICE (DEMO)', 155, 13);
  doc.setFontSize(9);
  doc.text(params.invoiceNumber, 155, 20);

  doc.setTextColor(22, 49, 66);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('From:', 14, 38);
  doc.setFont('helvetica', 'normal');
  doc.text(params.businessName, 14, 43);
  doc.text(params.businessAddress, 14, 48, { maxWidth: 85 });
  doc.text(`Phone: ${params.businessPhone} | Ref: ${params.taxRef}`, 14, 58);

  doc.setFont('helvetica', 'bold');
  doc.text('Bill To:', 115, 38);
  doc.setFont('helvetica', 'normal');
  doc.text(params.customerName, 115, 43);
  doc.text(params.customerAddress, 115, 48, { maxWidth: 80 });
  doc.text(`Invoice Date: ${params.invoiceDate}`, 115, 58);
  doc.text(`Due Date: ${params.dueDate}`, 115, 63);

  autoTable(doc, {
    startY: 70,
    head: [['Description', 'Qty', 'Rate', 'Disc.', 'Tax %', 'Amount']],
    body: params.items.map((i) => [i.description, String(i.qty), i.rate, i.discount, i.tax, i.total]),
    headStyles: { fillColor: [20, 92, 120] },
    styles: { fontSize: 9 },
  });

  const finalY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120) + 8;
  const xLabel = 130;
  const xVal = 195;
  const addRow = (label: string, val: string, bold = false, yOffset = 0) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.text(label, xLabel, finalY + yOffset);
    doc.text(val, xVal, finalY + yOffset, { align: 'right' });
  };
  addRow('Subtotal:', params.subtotal, false, 0);
  addRow('Discount:', params.discount, false, 6);
  addRow('AMC Covered:', params.covered, false, 12);
  addRow('Demo Tax:', params.tax, false, 18);
  addRow('Grand Total:', params.total, true, 26);
  addRow('Amount Paid:', params.paid, false, 32);
  addRow('Outstanding:', params.outstanding, true, 38);

  if (params.notes) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`Notes: ${params.notes}`, 14, finalY + 50, { maxWidth: 180 });
  }

  doc.setFontSize(8);
  doc.setTextColor(107, 128, 140);
  doc.text('Demonstration Invoice — Fictional data and illustrative demo taxes only.', 14, 280);
  doc.textWithLink(`Powered by ${BRAND.companyName}`, 14, 286, { url: BRAND.website });

  doc.save(`${params.invoiceNumber}.pdf`);
}
