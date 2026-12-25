import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { BRAND } from '@/config/brand';
import { formatDate } from '@/utils/format';

export interface PdfTableOptions {
  title: string;
  subtitle?: string;
  refNumber?: string;
  metaPairs?: { label: string; value: string }[];
  headers: string[];
  rows: (string | number)[][];
  totals?: { label: string; value: string }[];
  filename?: string;
}

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch(BRAND.logoLocal);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function generateBrandedPdf(opts: PdfTableOptions): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header band
  doc.setFillColor(23, 23, 45);
  doc.rect(0, 0, pageWidth, 26, 'F');

  const logo = await loadLogoDataUrl();
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', 12, 5, 16, 16, undefined, 'FAST');
    } catch {
      // Ignore if image format unsupported in test env
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(BRAND.fullName, logo ? 32 : 12, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(200, 205, 230);
  doc.text(BRAND.tagline, logo ? 32 : 12, 17.5);
  doc.text(`Generated: ${formatDate(new Date().toISOString(), 'dd/MM/yyyy HH:mm')}`, pageWidth - 12, 12, { align: 'right' });
  if (opts.refNumber) {
    doc.text(`Ref: ${opts.refNumber}`, pageWidth - 12, 17.5, { align: 'right' });
  }

  // Document title
  let y = 35;
  doc.setTextColor(24, 24, 43);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(opts.title, 12, y);
  y += 6;
  if (opts.subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(84, 86, 108);
    doc.text(opts.subtitle, 12, y);
    y += 6;
  }

  // Meta grid
  if (opts.metaPairs && opts.metaPairs.length > 0) {
    y += 2;
    doc.setFontSize(8.5);
    const colWidth = (pageWidth - 24) / 2;
    opts.metaPairs.forEach((pair, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 12 + col * colWidth;
      const py = y + row * 6;
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(84, 86, 108);
      doc.text(`${pair.label}: `, x, py);
      const lw = doc.getTextWidth(`${pair.label}: `);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(24, 24, 43);
      doc.text(pair.value || '—', x + lw, py);
    });
    y += Math.ceil(opts.metaPairs.length / 2) * 6 + 4;
  }

  autoTable(doc, {
    startY: y,
    head: [opts.headers],
    body: opts.rows,
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [24, 24, 43],
    },
    headStyles: {
      fillColor: [67, 56, 202],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [245, 246, 250],
    },
    margin: { left: 12, right: 12, bottom: 22 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 20;

  if (opts.totals && opts.totals.length > 0) {
    let ty = Math.min(finalY + 8, pageHeight - 40);
    doc.setFontSize(9.5);
    for (const t of opts.totals) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(84, 86, 108);
      doc.text(t.label, pageWidth - 65, ty);
      doc.setTextColor(24, 24, 43);
      doc.text(t.value, pageWidth - 12, ty, { align: 'right' });
      ty += 6;
    }
  }

  // Footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(225, 227, 237);
    doc.line(12, pageHeight - 15, pageWidth - 12, pageHeight - 15);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(107, 114, 128);
    doc.text(
      `DEMO DOCUMENT — Illustrative fictional data. Not a statutory/legal record.`,
      12,
      pageHeight - 10,
    );
    doc.text(`Powered by ${BRAND.developer} | Page ${i} of ${pageCount}`, pageWidth - 12, pageHeight - 10, {
      align: 'right',
    });
  }

  const fname = opts.filename || `${opts.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`;
  doc.save(fname.endsWith('.pdf') ? fname : `${fname}.pdf`);
}

export async function exportToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][],
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = `${BRAND.fullName} (${BRAND.developer})`;
  const ws = wb.addWorksheet(sheetName.slice(0, 31));

  ws.addRow([`${BRAND.fullName} — ${sheetName}`]);
  ws.getRow(1).font = { bold: true, size: 13, color: { argb: 'FF4338CA' } };
  ws.addRow([`Generated: ${formatDate(new Date().toISOString(), 'dd/MM/yyyy HH:mm')} | ${BRAND.demoNotice}`]);
  ws.getRow(2).font = { italic: true, size: 9, color: { argb: 'FF6B7280' } };
  ws.addRow([]);

  const headerRow = ws.addRow(headers);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4338CA' } };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
  });

  for (const r of rows) {
    ws.addRow(r.map((v) => (v == null ? '' : v)));
  }

  ws.columns.forEach((col, i) => {
    const h = headers[i] || '';
    col.width = Math.max(14, Math.min(40, h.length + 6));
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
