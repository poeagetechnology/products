import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BRAND } from '@/config/brand';

export interface PdfReportOptions {
  title: string;
  subtitle?: string;
  refNumber?: string;
  meta?: Array<{ label: string; value: string }>;
  columns: string[];
  rows: (string | number)[][];
  summaryLines?: Array<{ label: string; value: string }>;
  disclaimer?: string;
  filename: string;
}

export function exportBrandedPdf(options: PdfReportOptions): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(16, 46, 39); // #102E27 Deep Forest
  doc.rect(0, 0, pageWidth, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(BRAND.shortName, 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(233, 168, 45); // Solar Amber
  doc.text(BRAND.tagline, 14, 16.5);

  doc.setTextColor(210, 225, 218);
  doc.setFontSize(8);
  doc.text(`DEMONSTRATION DOCUMENT — NOT A CERTIFIED QUOTE OR ENGINEERING DESIGN`, 14, 22);

  if (options.refNumber) {
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(options.refNumber, pageWidth - 14, 12, { align: 'right' });
  }

  let cursorY = 34;
  doc.setTextColor(27, 45, 38);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(options.title, 14, cursorY);
  cursorY += 6;

  if (options.subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(86, 105, 95);
    doc.text(options.subtitle, 14, cursorY);
    cursorY += 7;
  }

  if (options.meta && options.meta.length > 0) {
    doc.setFontSize(8.5);
    options.meta.forEach((m, idx) => {
      const colX = idx % 2 === 0 ? 14 : pageWidth / 2 + 4;
      if (idx % 2 === 0 && idx > 0) cursorY += 5;
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(27, 45, 38);
      doc.text(`${m.label}: `, colX, cursorY);
      const labelW = doc.getTextWidth(`${m.label}: `);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(86, 105, 95);
      doc.text(m.value, colX + labelW, cursorY);
    });
    cursorY += 8;
  }

  autoTable(doc, {
    startY: cursorY,
    head: [options.columns],
    body: options.rows,
    styles: { fontSize: 8.5, cellPadding: 2.8, textColor: [27, 45, 38] },
    headStyles: { fillColor: [27, 89, 72], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 247, 242] },
    margin: { left: 14, right: 14 },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cursorY = (doc as any).lastAutoTable.finalY + 8;

  if (options.summaryLines && options.summaryLines.length > 0) {
    options.summaryLines.forEach((line) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(27, 45, 38);
      doc.text(line.label, pageWidth - 75, cursorY);
      doc.text(line.value, pageWidth - 14, cursorY, { align: 'right' });
      cursorY += 5.5;
    });
    cursorY += 4;
  }

  const disclaimer =
    options.disclaimer ||
    'All figures, energy generation estimates, savings scenarios, pricing, and utility/subsidy statuses are fictional demonstration records. They are not guaranteed outcomes or engineering certifications.';
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(105, 123, 112);
  const split = doc.splitTextToSize(disclaimer, pageWidth - 28);
  doc.text(split, 14, Math.min(cursorY, 272));

  // Footer
  doc.setDrawColor(220, 229, 221);
  doc.line(14, 282, pageWidth - 14, 282);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(105, 123, 112);
  doc.text(`Powered by ${BRAND.companyName} (${BRAND.websiteUrl})`, 14, 287);
  doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, pageWidth - 14, 287, { align: 'right' });

  doc.save(options.filename.endsWith('.pdf') ? options.filename : `${options.filename}.pdf`);
}
