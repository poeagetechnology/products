import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { BRAND } from '@/config/brand';

/**
 * Prevent CSV formula injection by prefixing cells that start with =, +, -, @, tab, or CR.
 */
export function escapeCSVCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(raw);
  const safe = needsFormulaGuard ? `'${raw}` : raw;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportToCSV(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const lines = [
    headers.map(escapeCSVCell).join(','),
    ...rows.map((row) => row.map(escapeCSVCell).join(',')),
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export async function exportToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = `${BRAND.shortName} — ${BRAND.companyName}`;
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(sheetName.slice(0, 31));

  const titleRow = sheet.addRow([`${BRAND.fullName} — ${sheetName}`]);
  titleRow.font = { bold: true, size: 13, color: { argb: 'FF2D5376' } };
  const subRow = sheet.addRow([`Generated: ${new Date().toLocaleString('en-IN')} | Demonstration Data — Powered by ${BRAND.companyName}`]);
  subRow.font = { italic: true, size: 9, color: { argb: 'FF6C7D8B' } };
  sheet.addRow([]);

  const headerRow = sheet.addRow(headers);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF202A34' } };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FFD9E2E9' } },
    };
  });

  rows.forEach((r) => {
    sheet.addRow(r.map((v) => (v === null || v === undefined ? '' : v)));
  });

  sheet.columns.forEach((col, i) => {
    const headerLen = headers[i]?.length ?? 12;
    col.width = Math.min(40, Math.max(14, headerLen + 4));
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportToPDF(
  filename: string,
  title: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][],
  orientation: 'portrait' | 'landscape' = 'landscape',
  subtitle?: string
): void {
  const doc = new jsPDF({ orientation, unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header bar
  doc.setFillColor(32, 42, 52);
  doc.rect(0, 0, pageWidth, 56, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(BRAND.shortName, 28, 26);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(190, 205, 220);
  doc.text(BRAND.fullName, 28, 41);

  doc.setTextColor(228, 123, 40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(title, pageWidth - 28, 27, { align: 'right' });
  doc.setTextColor(200, 212, 224);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(subtitle ?? `Demonstration Report • ${new Date().toLocaleDateString('en-IN')}`, pageWidth - 28, 41, { align: 'right' });

  autoTable(doc, {
    startY: 72,
    head: [headers],
    body: rows.map((r) => r.map((v) => (v === null || v === undefined ? '' : String(v)))),
    styles: {
      fontSize: 7.5,
      cellPadding: 4,
      lineColor: [217, 226, 233],
      lineWidth: 0.4,
    },
    headStyles: {
      fillColor: [45, 83, 118],
      textColor: 255,
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [242, 245, 247],
    },
    margin: { left: 28, right: 28, bottom: 36 },
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(7.5);
      doc.setTextColor(108, 125, 139);
      doc.text(
        `Powered by ${BRAND.companyName} (${BRAND.websiteUrl}) • Demonstration Data Only`,
        28,
        doc.internal.pageSize.getHeight() - 16
      );
      doc.text(
        `Page ${data.pageNumber} of ${pageCount}`,
        pageWidth - 28,
        doc.internal.pageSize.getHeight() - 16,
        { align: 'right' }
      );
    },
  });

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
