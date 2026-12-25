import { BRANDING } from '@/config/branding';
import { downloadTextFile, escapeCsvCell } from '@/utils/format';

export interface ExportColumn<T> {
  header: string;
  accessor: (row: T) => string | number | boolean | null | undefined;
}

export function exportToCsv<T>(filename: string, rows: T[], columns: ExportColumn<T>[]): void {
  const headerLine = columns.map((c) => escapeCsvCell(c.header)).join(',');
  const dataLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(c.accessor(row))).join(',')
  );
  downloadTextFile(
    filename.endsWith('.csv') ? filename : `${filename}.csv`,
    [headerLine, ...dataLines].join('\r\n'),
    'text/csv;charset=utf-8'
  );
}

export async function exportToExcel<T>(
  filename: string,
  sheetName: string,
  rows: T[],
  columns: ExportColumn<T>[]
): Promise<void> {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = `${BRANDING.companyName} — ${BRANDING.shortName}`;
  const sheet = workbook.addWorksheet(sheetName.slice(0, 30));

  sheet.addRow(columns.map((c) => c.header));
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFA64B29' },
  };

  for (const r of rows) {
    sheet.addRow(columns.map((c) => c.accessor(r) ?? ''));
  }

  sheet.columns.forEach((col) => {
    col.width = 20;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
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

export async function exportToPdf<T>(
  filename: string,
  title: string,
  rows: T[],
  columns: ExportColumn<T>[]
): Promise<void> {
  const { default: jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });

  doc.setFillColor(53, 39, 31);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 22, 'F');
  doc.setTextColor(248, 245, 239);
  doc.setFontSize(13);
  doc.text(`${BRANDING.shortName} — ${title}`, 14, 10);
  doc.setFontSize(8);
  doc.text(
    `Powered by ${BRANDING.companyName} | ${BRANDING.demoNotice}`,
    14,
    17
  );

  doc.setTextColor(48, 39, 32);
  autoTable(doc, {
    startY: 28,
    head: [columns.map((c) => c.header)],
    body: rows.map((row) => columns.map((c) => String(c.accessor(row) ?? ''))),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [166, 75, 41], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [248, 245, 239] },
  });

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
