import { csvEscape } from '@/config/regional';
import { BRAND } from '@/config/brand';

export function exportToCSV(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const csvLines = [
    headers.map(csvEscape).join(','),
    ...rows.map((row) => row.map(csvEscape).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export async function exportToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
) {
  const ExcelJS = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  wb.creator = `${BRAND.productName} — ${BRAND.companyName}`;
  wb.created = new Date();
  const ws = wb.addWorksheet(sheetName.slice(0, 31));

  ws.addRow(headers);
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF4338CA' },
  };
  headerRow.alignment = { vertical: 'middle' };

  for (const row of rows) {
    // Protect string cells from formula injection
    const safeRow = row.map((v) =>
      typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v ?? ''
    );
    ws.addRow(safeRow);
  }

  ws.columns.forEach((col, i) => {
    const headerLen = String(headers[i] ?? '').length;
    col.width = Math.min(Math.max(headerLen + 6, 14), 42);
  });
  ws.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: headers.length },
  };

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  downloadBlob(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export async function exportToPDF(options: {
  filename: string;
  title: string;
  subtitle?: string;
  schoolName?: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
  orientation?: 'portrait' | 'landscape';
  watermark?: string;
}) {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ orientation: options.orientation ?? 'landscape', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header band
  doc.setFillColor(23, 37, 84);
  doc.rect(0, 0, pageWidth, 64, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(options.schoolName ?? 'Cauvery Valley Academy', 40, 28);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(options.title, 40, 46);

  doc.setFontSize(8.5);
  doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, pageWidth - 40, 28, { align: 'right' });
  if (options.subtitle) {
    doc.text(options.subtitle, pageWidth - 40, 46, { align: 'right' });
  }

  autoTable(doc, {
    startY: 82,
    head: [options.headers],
    body: options.rows.map((r) => r.map((v) => (v === null || v === undefined ? '' : String(v)))),
    styles: { fontSize: 8.5, cellPadding: 5, textColor: [23, 32, 51] },
    headStyles: { fillColor: [67, 56, 202], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 247, 251] },
    margin: { left: 40, right: 40, bottom: 48 },
    didDrawPage: (data) => {
      if (options.watermark) {
        doc.saveGraphicsState();
        doc.setTextColor(220, 226, 236);
        doc.setFontSize(42);
        doc.text(options.watermark, pageWidth / 2, pageHeight / 2, { align: 'center', angle: 30 });
        doc.restoreGraphicsState();
      }
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `${BRAND.productName} | Powered by ${BRAND.companyName} (${BRAND.website}) — Demo Data Only`,
        40,
        pageHeight - 20
      );
      doc.text(`Page ${data.pageNumber}`, pageWidth - 40, pageHeight - 20, { align: 'right' });
    },
  });

  doc.save(options.filename.endsWith('.pdf') ? options.filename : `${options.filename}.pdf`);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
