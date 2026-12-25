import { sanitizeCsvCell } from './format';

export interface ExportColumn<T> {
  header: string;
  accessor: (row: T) => string | number;
}

export function exportToCsv<T>(filename: string, columns: ExportColumn<T>[], rows: T[]) {
  const headerLine = columns.map((c) => sanitizeCsvCell(c.header)).join(',');
  const dataLines = rows.map((row) =>
    columns.map((c) => sanitizeCsvCell(c.accessor(row))).join(',')
  );
  const csv = [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportToExcel<T>(
  filename: string,
  sheetName: string,
  columns: ExportColumn<T>[],
  rows: T[]
) {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Poeage AutoVault — Powered by Poeage';
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(sheetName.slice(0, 31));

  sheet.columns = columns.map((c) => ({
    header: c.header,
    key: c.header,
    width: Math.max(14, Math.min(34, c.header.length + 6)),
  }));

  // Style header row
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF087E79' },
  };

  rows.forEach((row) => {
    const values: Record<string, string | number> = {};
    columns.forEach((c) => {
      const val = c.accessor(row);
      values[c.header] =
        typeof val === 'string' && /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
    });
    sheet.addRow(values);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportToPdf<T>(
  filename: string,
  title: string,
  subtitle: string,
  columns: ExportColumn<T>[],
  rows: T[]
) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const autoTable = autoTableModule.default;
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });

  doc.setFillColor(32, 44, 49);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('Poeage AutoVault', 14, 11);
  doc.setFontSize(9);
  doc.setTextColor(215, 228, 224);
  doc.text(title, 14, 18);

  doc.setTextColor(83, 103, 107);
  doc.setFontSize(8.5);
  doc.text(`${subtitle} • Generated ${new Date().toLocaleString('en-IN')}`, 14, 31);
  doc.text('DEMONSTRATION DATA — Powered by Poeage (poeagetechnology.com)', 14, 36);

  autoTable(doc, {
    startY: 41,
    head: [columns.map((c) => c.header)],
    body: rows.map((r) => columns.map((c) => String(c.accessor(r)))),
    styles: { fontSize: 7.5, cellPadding: 2.5 },
    headStyles: { fillColor: [8, 126, 121], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [243, 246, 245] },
    margin: { left: 14, right: 14 },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(120, 134, 136);
    doc.text(
      `Powered by Poeage • Page ${i} of ${pageCount}`,
      14,
      doc.internal.pageSize.getHeight() - 8
    );
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
