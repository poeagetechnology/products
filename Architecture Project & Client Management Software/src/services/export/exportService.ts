import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import Papa from 'papaparse';
import { format } from 'date-fns';
import { BRANDING } from '@/config/branding';
import { csvSafe } from '@/utils/format';

export interface ExportColumn {
  header: string;
  key: string;
}

export function exportToCSV(filename: string, columns: ExportColumn[], rows: Record<string, any>[]): void {
  const safeData = rows.map((row) => {
    const out: Record<string, string> = {};
    columns.forEach((c) => {
      out[c.header] = csvSafe(row[c.key]);
    });
    return out;
  });
  const csv = Papa.unparse(safeData);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export async function exportToExcel(
  filename: string,
  sheetName: string,
  columns: ExportColumn[],
  rows: Record<string, any>[],
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = `${BRANDING.shortName} — ${BRANDING.companyName}`;
  wb.created = new Date();
  const ws = wb.addWorksheet(sheetName.slice(0, 31));

  // Title banner
  ws.addRow([`${BRANDING.fullName} — ${sheetName}`]);
  ws.addRow([`${BRANDING.poweredBy}  |  Generated: ${format(new Date(), 'dd MMM yyyy HH:mm')}`]);
  ws.addRow([]);

  ws.columns = columns.map((c) => ({ header: c.header, key: c.key, width: Math.max(16, c.header.length + 6) }));
  const headerRow = ws.getRow(4);
  headerRow.values = columns.map((c) => c.header);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF243B53' } };

  rows.forEach((r) => {
    const row = ws.addRow(columns.map((c) => r[c.key] ?? ''));
    row.eachCell((cell) => {
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'FFD9E0E5' } },
      };
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  downloadBlob(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportTableToPDF(params: {
  filename: string;
  title: string;
  subtitle?: string;
  columns: ExportColumn[];
  rows: Record<string, any>[];
  orientation?: 'portrait' | 'landscape';
  disclaimer?: string;
}): void {
  const doc = new jsPDF({
    orientation: params.orientation ?? (params.columns.length > 6 ? 'landscape' : 'portrait'),
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header strip
  doc.setFillColor(36, 59, 83);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setFillColor(184, 92, 56);
  doc.rect(0, 24, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(params.title, 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    params.subtitle ?? `${BRANDING.fullName}  |  ${BRANDING.poweredBy}`,
    14,
    18,
  );

  doc.setFontSize(8);
  doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy HH:mm')}`, pageWidth - 14, 11, {
    align: 'right',
  });
  doc.text(`Records: ${params.rows.length}`, pageWidth - 14, 18, { align: 'right' });

  autoTable(doc, {
    startY: 32,
    head: [params.columns.map((c) => c.header)],
    body: params.rows.map((r) => params.columns.map((c) => formatPDFCell(r[c.key]))),
    styles: {
      fontSize: 7.5,
      cellPadding: 2.5,
      textColor: [23, 33, 43],
      lineColor: [217, 224, 229],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [36, 59, 83],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [244, 245, 243],
    },
    margin: { top: 30, bottom: 20, left: 12, right: 12 },
    didDrawPage: (data) => {
      doc.setFontSize(7);
      doc.setTextColor(100, 113, 125);
      if (params.disclaimer) {
        doc.text(params.disclaimer, 12, pageHeight - 10, { maxWidth: pageWidth - 50 });
      }
      doc.text(
        `${BRANDING.shortName} • ${BRANDING.poweredBy} • Page ${data.pageNumber}`,
        pageWidth - 12,
        pageHeight - 6,
        { align: 'right' },
      );
    },
  });

  doc.save(params.filename.endsWith('.pdf') ? params.filename : `${params.filename}.pdf`);
}

function formatPDFCell(val: unknown): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'number') {
    return Number.isInteger(val) ? val.toLocaleString('en-IN') : val.toFixed(2);
  }
  return String(val).slice(0, 90);
}

export function exportDocumentPDF(params: {
  filename: string;
  docType: string;
  reference: string;
  title: string;
  meta: { label: string; value: string }[];
  sections: { heading: string; content: string }[];
  table?: { columns: string[]; rows: string[][] };
  disclaimer?: string;
}): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();

  doc.setFillColor(23, 43, 61);
  doc.rect(0, 0, pw, 30, 'F');
  doc.setFillColor(184, 92, 56);
  doc.rect(0, 30, pw, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(params.docType.toUpperCase(), 16, 11);
  doc.setFontSize(16);
  doc.text(params.title, 16, 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`${BRANDING.fullName} — ${BRANDING.productTagline}`, 16, 26);

  doc.setFont('helvetica', 'bold');
  doc.text(`REF: ${params.reference}`, pw - 16, 11, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(`Date: ${format(new Date(), 'dd MMM yyyy')}`, pw - 16, 18, { align: 'right' });

  let y = 40;
  doc.setFillColor(244, 245, 243);
  const metaRows = Math.ceil(params.meta.length / 2);
  doc.rect(14, y - 4, pw - 28, metaRows * 11 + 6, 'F');
  doc.setDrawColor(217, 224, 229);
  doc.rect(14, y - 4, pw - 28, metaRows * 11 + 6, 'S');

  params.meta.forEach((m, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = col === 0 ? 18 : pw / 2 + 4;
    const yy = y + row * 11;
    doc.setFontSize(7.5);
    doc.setTextColor(100, 113, 125);
    doc.text(m.label.toUpperCase(), x, yy);
    doc.setFontSize(9);
    doc.setTextColor(23, 33, 43);
    doc.setFont('helvetica', 'bold');
    doc.text(m.value || '—', x, yy + 4.5);
    doc.setFont('helvetica', 'normal');
  });

  y += metaRows * 11 + 10;

  for (const s of params.sections) {
    if (y > ph - 40) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(36, 59, 83);
    doc.text(s.heading, 14, y);
    doc.setDrawColor(184, 92, 56);
    doc.line(14, y + 1.5, 48, y + 1.5);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(23, 33, 43);
    const lines = doc.splitTextToSize(s.content, pw - 28);
    doc.text(lines, 14, y);
    y += lines.length * 4.5 + 6;
  }

  if (params.table) {
    autoTable(doc, {
      startY: y,
      head: [params.table.columns],
      body: params.table.rows,
      margin: { left: 14, right: 14, bottom: 24 },
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [36, 59, 83], textColor: [255, 255, 255] },
    });
  }

  // Footer
  doc.setFontSize(7.2);
  doc.setTextColor(100, 113, 125);
  doc.text(
    params.disclaimer ?? BRANDING.agreementDisclaimer,
    14,
    ph - 12,
    { maxWidth: pw - 28 },
  );
  doc.text(`${BRANDING.poweredBy}  |  ${BRANDING.websiteUrl}`, 14, ph - 6);
  doc.text('DEMO DOCUMENT — NOT A CERTIFIED SIGNATURE', pw - 14, ph - 6, { align: 'right' });

  doc.save(params.filename.endsWith('.pdf') ? params.filename : `${params.filename}.pdf`);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
