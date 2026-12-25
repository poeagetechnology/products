export function exportToCSV<T extends Record<string, unknown>>(
  filename: string,
  headers: { key: keyof T | string; label: string }[],
  rows: T[]
): void {
  const escape = (val: unknown): string => {
    const s = val == null ? '' : String(val);
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const headerLine = headers.map((h) => escape(h.label)).join(',');
  const bodyLines = rows.map((row) =>
    headers.map((h) => escape(row[h.key as keyof T])).join(',')
  );
  const csv = [headerLine, ...bodyLines].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportToExcel<T extends Record<string, unknown>>(
  filename: string,
  sheetName: string,
  headers: { key: keyof T | string; label: string; width?: number }[],
  rows: T[],
  meta?: { title?: string; clinicName?: string; filters?: string }
): Promise<void> {
  const ExcelJS = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Poeage Dental Clinic & Patient Management System — Poeage';
  wb.created = new Date();
  const ws = wb.addWorksheet(sheetName.slice(0, 31));

  let startRow = 1;
  if (meta?.title) {
    ws.addRow([meta.clinicName || 'Poeage Multispeciality Dental Clinic — Demo']);
    ws.getRow(1).font = { bold: true, size: 14, color: { argb: 'FF197C83' } };
    ws.addRow([meta.title]);
    ws.getRow(2).font = { bold: true, size: 12 };
    ws.addRow([
      `Generated: ${new Date().toLocaleString('en-IN')} | DEMONSTRATION DATA — NOT FOR CLINICAL USE${meta.filters ? ` | Filters: ${meta.filters}` : ''}`,
    ]);
    ws.getRow(3).font = { italic: true, size: 9, color: { argb: 'FF64748B' } };
    ws.addRow([]);
    startRow = 5;
  }

  const headerRow = ws.getRow(startRow);
  headers.forEach((h, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = h.label;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF197C83' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    ws.getColumn(i + 1).width = h.width ?? Math.max(14, h.label.length + 4);
  });

  rows.forEach((r, rIdx) => {
    const row = ws.getRow(startRow + 1 + rIdx);
    headers.forEach((h, cIdx) => {
      row.getCell(cIdx + 1).value = (r[h.key as keyof T] ?? '') as string | number;
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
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
