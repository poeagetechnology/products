import { BRANDING } from '@/config/branding';

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCsv<T extends Record<string, unknown>>(
  filename: string,
  rows: T[],
  columns: { key: keyof T | string; label: string; format?: (row: T) => unknown }[],
): void {
  const header = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const body = rows.map((row) =>
    columns
      .map((c) => {
        const val = c.format ? c.format(row) : row[c.key as keyof T];
        return escapeCsvCell(val);
      })
      .join(','),
  );
  const csv = [header, ...body].join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export async function exportToExcel<T extends Record<string, unknown>>(
  filename: string,
  sheetName: string,
  rows: T[],
  columns: { key: keyof T | string; label: string; format?: (row: T) => unknown }[],
): Promise<void> {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = BRANDING.productName;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName.slice(0, 31));
  sheet.addRow([`${BRANDING.productName} — ${sheetName}`]);
  sheet.addRow([BRANDING.demoNotice]);
  sheet.addRow([]);

  const headerRow = sheet.addRow(columns.map((c) => c.label));
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF185A9D' },
    };
  });

  rows.forEach((row) => {
    const values = columns.map((c) =>
      c.format ? c.format(row) : row[c.key as keyof T] ?? '',
    );
    sheet.addRow(values);
  });

  sheet.columns.forEach((col, i) => {
    const headerLen = columns[i]?.label.length ?? 12;
    col.width = Math.max(headerLen + 4, 15);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export async function exportTablePdf(
  filename: string,
  title: string,
  headers: string[],
  bodyRows: (string | number)[][],
  subtitle?: string,
): Promise<void> {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ orientation: bodyRows[0]?.length > 6 ? 'landscape' : 'portrait' });
  doc.setFontSize(15);
  doc.setTextColor(21, 50, 75);
  doc.text(title, 14, 16);

  doc.setFontSize(9);
  doc.setTextColor(100, 117, 138);
  doc.text(subtitle || BRANDING.productName, 14, 22);
  doc.setTextColor(196, 65, 80);
  doc.text(BRANDING.demoNotice, 14, 27);

  autoTable(doc, {
    head: [headers],
    body: bodyRows.map((r) => r.map((v) => String(v ?? ''))),
    startY: 32,
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [24, 90, 157], textColor: 255 },
    didDrawPage: (data) => {
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(7.5);
      doc.setTextColor(122, 138, 155);
      doc.text(
        `Powered by ${BRANDING.developerCompany} (${BRANDING.officialWebsite}) | Page ${data.pageNumber}`,
        14,
        pageHeight - 8,
      );
    },
  });

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
