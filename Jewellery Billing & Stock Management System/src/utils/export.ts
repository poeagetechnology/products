import { BRAND } from '@/config/brand';
import { escapeCSV, formatDateTime } from './format';

/**
 * Download filtered dataset as CSV with formula-injection protection
 */
export function exportToCSV(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const csvLines = [
    headers.map(escapeCSV).join(','),
    ...rows.map((r) => r.map(escapeCSV).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

/**
 * Dynamically imports ExcelJS so it never bloats the initial bundle
 */
export async function exportToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): Promise<void> {
  const ExcelJS = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  wb.creator = BRAND.fullName;
  wb.created = new Date();
  const ws = wb.addWorksheet(sheetName.slice(0, 31));

  // Header metadata row
  ws.addRow([`${BRAND.shortName} — ${sheetName} (DEMO DATA)`]);
  ws.addRow([`Generated: ${formatDateTime(new Date().toISOString())} | Powered by ${BRAND.developer}`]);
  ws.addRow([]);

  const headerRow = ws.addRow(headers);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF651D32' },
  };

  rows.forEach((r) => ws.addRow(r));
  ws.columns.forEach((col, i) => {
    const headerLen = String(headers[i] ?? '').length;
    col.width = Math.max(headerLen + 4, 14);
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

/**
 * Dynamically imports jsPDF + AutoTable for PDF reports
 */
export async function exportToPDF(
  filename: string,
  title: string,
  headers: string[],
  rows: (string | number)[][],
  subtitle?: string
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;

  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });
  doc.setFontSize(14);
  doc.setTextColor(101, 29, 50); // Primary Burgundy #651D32
  doc.text(`${BRAND.shortName} — ${title}`, 14, 16);

  doc.setFontSize(8.5);
  doc.setTextColor(98, 93, 102);
  doc.text(
    subtitle ??
      `Generated: ${formatDateTime(new Date().toISOString())} | ${BRAND.demoInvoiceNotice}`,
    14,
    22
  );

  autoTable(doc, {
    startY: 27,
    head: [headers],
    body: rows,
    theme: 'striped',
    headStyles: { fillColor: [101, 29, 50], fontSize: 8 },
    bodyStyles: { fontSize: 7.5 },
    margin: { left: 14, right: 14 },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(120, 115, 125);
    doc.text(
      `Powered by ${BRAND.developer} (${BRAND.websiteUrl})  •  Page ${i} of ${pageCount}  •  DEMONSTRATION DATA ONLY`,
      14,
      doc.internal.pageSize.getHeight() - 8
    );
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
