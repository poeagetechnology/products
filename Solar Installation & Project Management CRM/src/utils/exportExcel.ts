import ExcelJS from 'exceljs';

export async function exportTableToExcel(
  filename: string,
  headers: string[],
  rows: unknown[][],
  sheetName = 'Poeage SolarFlow Export'
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Poeage SolarFlow by Poeage';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName);
  const headerRow = sheet.addRow(headers);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1B5948' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
  });

  rows.forEach((r) => {
    sheet.addRow(r.map((v) => (v === null || v === undefined ? '' : String(v))));
  });

  sheet.columns.forEach((col, i) => {
    const headerLen = (headers[i] || '').length;
    col.width = Math.max(14, Math.min(40, headerLen + 8));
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
