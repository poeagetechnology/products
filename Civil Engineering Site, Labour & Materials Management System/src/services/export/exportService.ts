import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Papa from 'papaparse';
import { BRANDING } from '../../config/branding';
import { formatDate } from '../../utils/format';

export interface ExportColumn {
  header: string;
  key: string;
}

/**
 * Safe CSV export (mitigates formula injection and escapes UTF-8 cleanly).
 */
function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) return `'${str}`;
  return str;
}

export function exportToCsv(
  fileName: string,
  columns: ExportColumn[],
  rows: Array<Record<string, unknown>>,
): void {
  const data = rows.map((row) => {
    const obj: Record<string, string> = {};
    columns.forEach((col) => {
      obj[col.header] = sanitizeCsvCell(row[col.key]);
    });
    return obj;
  });
  const csv = Papa.unparse(data);
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Real ExcelJS workbook export (.xlsx).
 */
export async function exportToExcel(
  fileName: string,
  sheetName: string,
  title: string,
  columns: ExportColumn[],
  rows: Array<Record<string, unknown>>,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = BRANDING.companyName;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName.slice(0, 31) || 'Report');

  // Header branding block
  sheet.addRow([BRANDING.fullProductName]);
  sheet.addRow([`${title} — Generated ${formatDate(new Date().toISOString())}`]);
  sheet.addRow([]);

  sheet.getRow(1).font = { bold: true, size: 13, color: { argb: 'FF0F766E' } };
  sheet.getRow(2).font = { italic: true, size: 10, color: { argb: 'FF64748B' } };

  const headerRow = sheet.addRow(columns.map((c) => c.header));
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F766E' },
  };

  rows.forEach((row) => {
    sheet.addRow(columns.map((c) => row[c.key] ?? ''));
  });

  sheet.columns = columns.map((c) => ({
    width: Math.max(14, Math.min(34, c.header.length + 8)),
  }));

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Branded PDF export via jsPDF + autoTable (A4 Portrait/Landscape).
 */
export function exportToPdf(params: {
  fileName: string;
  title: string;
  subtitle?: string;
  columns: ExportColumn[];
  rows: Array<Record<string, unknown>>;
  orientation?: 'portrait' | 'landscape';
}): void {
  const orientation = params.orientation ?? (params.columns.length > 6 ? 'landscape' : 'portrait');
  const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Top brand accent strip
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, pageWidth, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(BRANDING.shortProductName, 14, 10.5);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`${BRANDING.companyName} · ${BRANDING.productTagline}`, pageWidth - 14, 10.5, {
    align: 'right',
  });

  // Document title
  doc.setTextColor(23, 43, 53);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(params.title, 14, 26);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  const metaLine = `${params.subtitle ? params.subtitle + '  |  ' : ''}Generated: ${formatDate(new Date().toISOString())}`;
  doc.text(metaLine, 14, 32);

  // Clean INR symbol fallback for built-in Helvetica font
  const safeVal = (v: unknown) => String(v ?? '—').replace(/₹/g, 'INR ');

  autoTable(doc, {
    startY: 37,
    head: [params.columns.map((c) => c.header)],
    body: params.rows.map((r) => params.columns.map((c) => safeVal(r[c.key]))),
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [23, 43, 53],
    },
    headStyles: {
      fillColor: [15, 118, 110],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [244, 247, 248],
    },
    margin: { left: 14, right: 14, bottom: 18 },
    didDrawPage: (data) => {
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(7.5);
      doc.setTextColor(120, 130, 140);
      doc.text(
        `${BRANDING.poweredByText} · Demonstration Record`,
        14,
        pageHeight - 8,
      );
      doc.text(
        `Page ${data.pageNumber}`,
        pageWidth - 14,
        pageHeight - 8,
        { align: 'right' },
      );
    },
  });

  doc.save(params.fileName.endsWith('.pdf') ? params.fileName : `${params.fileName}.pdf`);
}
