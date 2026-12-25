import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { BRAND } from '@/config/brand';
import { formatDate } from '@/utils/format';

export interface ExportTableOptions {
  title: string;
  subtitle?: string;
  filename: string;
  headers: string[];
  rows: (string | number)[][];
}

export async function exportTableToPDF(opts: ExportTableOptions): Promise<void> {
  const doc = new jsPDF({ orientation: opts.headers.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(25, 46, 41); // #192E29 sidebar forest
  doc.rect(0, 0, pageWidth, 68, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(BRAND.shortName.toUpperCase(), 32, 30);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(230, 244, 237);
  doc.text(BRAND.tagline, 32, 48);

  doc.setFontSize(9);
  doc.text(`Generated: ${formatDate(new Date())}`, pageWidth - 32, 32, { align: 'right' });
  doc.text('Local Demo Export', pageWidth - 32, 46, { align: 'right' });

  // Title
  doc.setTextColor(33, 43, 39);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(opts.title, 32, 92);
  if (opts.subtitle) {
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(86, 100, 92);
    doc.text(opts.subtitle, 32, 108);
  }

  autoTable(doc, {
    startY: opts.subtitle ? 120 : 106,
    head: [opts.headers],
    body: opts.rows.map((r) => r.map((v) => String(v ?? '').replace(/₹/g, 'INR '))),
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [33, 43, 39],
      lineColor: [220, 228, 223],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [36, 89, 77],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [247, 247, 243],
    },
    margin: { left: 32, right: 32, bottom: 52 },
    didDrawPage: () => {
      const ph = doc.internal.pageSize.getHeight();
      doc.setFontSize(7.5);
      doc.setTextColor(104, 118, 111);
      doc.text(
        `Demo environment — fictional local data. Powered by Poeage (${BRAND.website})`,
        32,
        ph - 22,
      );
      doc.text(`Page ${doc.getNumberOfPages()}`, pageWidth - 32, ph - 22, { align: 'right' });
    },
  });

  doc.save(opts.filename.endsWith('.pdf') ? opts.filename : `${opts.filename}.pdf`);
}

export async function exportTableToExcel(opts: ExportTableOptions): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = BRAND.developer;
  wb.created = new Date();
  const ws = wb.addWorksheet(opts.title.slice(0, 31));

  ws.addRow([`${BRAND.fullName} — ${opts.title}`]);
  ws.addRow([opts.subtitle || BRAND.demoBanner]);
  ws.addRow([`Exported: ${formatDate(new Date())} | Powered by Poeage (${BRAND.website})`]);
  ws.addRow([]);

  const headerRow = ws.addRow(opts.headers);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF24594D' } };

  for (const r of opts.rows) {
    ws.addRow(r);
  }

  ws.columns.forEach((col, idx) => {
    col.width = idx === 0 ? 18 : 22;
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = opts.filename.endsWith('.xlsx') ? opts.filename : `${opts.filename}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
