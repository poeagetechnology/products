import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { BRAND } from '@/config/brand';

export function exportTableToPDF(options: {
  title: string;
  subtitle?: string;
  headers: string[];
  rows: (string | number)[][];
  filename: string;
}) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  doc.setFillColor(36, 27, 57);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 54, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(`${BRAND.shortProductName} — ${options.title}`, 28, 28);
  doc.setFontSize(9);
  doc.text(options.subtitle ?? BRAND.demoNotice, 28, 43);

  autoTable(doc, {
    startY: 70,
    head: [options.headers],
    body: options.rows,
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [105, 68, 179], textColor: 255 },
    alternateRowStyles: { fillColor: [247, 245, 250] },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 110, 140);
    doc.text(
      `Powered by ${BRAND.companyName} (${BRAND.websiteUrl}) • Page ${i} of ${pageCount} • Demonstration Document`,
      28,
      doc.internal.pageSize.getHeight() - 18,
    );
  }

  doc.save(options.filename.endsWith('.pdf') ? options.filename : `${options.filename}.pdf`);
}

export async function exportTableToExcel(options: {
  sheetName: string;
  headers: string[];
  rows: (string | number)[][];
  filename: string;
}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = BRAND.shortProductName;
  const ws = wb.addWorksheet(options.sheetName.slice(0, 31));
  ws.addRow(options.headers);
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6944B3' } };

  for (const r of options.rows) {
    // Prefix cells that start with formula characters to prevent injection
    const safeRow = r.map((cell) => {
      if (typeof cell === 'string' && /^[=+\-@\t\r]/.test(cell)) return `'${cell}`;
      return cell;
    });
    ws.addRow(safeRow);
  }
  ws.columns.forEach((col) => {
    col.width = 20;
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = options.filename.endsWith('.xlsx') ? options.filename : `${options.filename}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
