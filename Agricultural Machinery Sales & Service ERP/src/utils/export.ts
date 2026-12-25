import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BRAND } from '@/config/brand';

/**
 * Escapes spreadsheet formula injection risks (=, +, -, @, tab, CR)
 */
export function escapeSpreadsheetCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function escapeCSVField(value: unknown): string {
  const safe = escapeSpreadsheetCell(value);
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportToCSV(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): void {
  const csvLines = [
    headers.map(escapeCSVField).join(','),
    ...rows.map((row) => row.map(escapeCSVField).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export async function exportToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = BRAND.shortName;
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(sheetName.slice(0, 31));

  // Title banner
  sheet.addRow([`${BRAND.fullName} — ${sheetName}`]);
  sheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FF243522' } };
  sheet.addRow([`Generated: ${new Date().toLocaleString('en-IN')} | Powered by ${BRAND.companyName} (${BRAND.websiteUrl})`]);
  sheet.getRow(2).font = { italic: true, size: 9, color: { argb: 'FF596657' } };
  sheet.addRow([]);

  const headerRow = sheet.addRow(headers.map(escapeSpreadsheetCell));
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF49652C' } };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFDDE3D5' } },
      bottom: { style: 'thin', color: { argb: 'FFDDE3D5' } },
    };
  });

  for (const row of rows) {
    sheet.addRow(
      row.map((val) => (typeof val === 'number' ? val : escapeSpreadsheetCell(val))),
    );
  }

  sheet.columns.forEach((col, i) => {
    const headerLen = headers[i]?.length ?? 10;
    col.width = Math.min(40, Math.max(12, headerLen + 6));
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export async function exportTableToPDF(
  filename: string,
  title: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
  subtitle?: string,
): Promise<void> {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header strip
  doc.setFillColor(36, 53, 34);
  doc.rect(0, 0, pageWidth, 20, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(BRAND.shortName, 14, 9);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(BRAND.fullName, 14, 15);
  doc.text(title, pageWidth - 14, 11, { align: 'right' });

  doc.setTextColor(39, 51, 41);
  doc.setFontSize(9);
  if (subtitle) {
    doc.text(subtitle, 14, 27);
  }
  doc.setFontSize(7.5);
  doc.setTextColor(114, 126, 112);
  doc.text('Demonstration Environment — Fictional Records & Local Browser Storage', 14, subtitle ? 32 : 27);

  autoTable(doc, {
    startY: subtitle ? 36 : 31,
    head: [headers],
    body: rows.map((r) => r.map((c) => (c === null || c === undefined ? '' : String(c)))),
    styles: { fontSize: 7.5, cellPadding: 2, textColor: [39, 51, 41] },
    headStyles: { fillColor: [73, 101, 44], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [246, 247, 240] },
    margin: { left: 14, right: 14, bottom: 16 },
    didDrawPage: (data) => {
      const ph = doc.internal.pageSize.getHeight();
      doc.setFontSize(7.5);
      doc.setTextColor(114, 126, 112);
      doc.text(`Powered by ${BRAND.companyName} (${BRAND.websiteUrl})`, 14, ph - 8);
      doc.text(`Page ${data.pageNumber}`, pageWidth - 14, ph - 8, { align: 'right' });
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
