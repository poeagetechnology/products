import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { BRAND } from '@/config/brand';
import { formatDate, toRupees } from './format';

/** Load logo as data URL for jsPDF embedding */
async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch(BRAND.logoLocal);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** Format paise safely for jsPDF standard fonts (uses Rs. to avoid missing glyph boxes) */
export function formatINRForPDF(paise: number): string {
  const rupees = toRupees(paise);
  return `Rs. ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(rupees)}`;
}

export async function exportTablePDF(params: {
  title: string;
  subtitle?: string;
  docRef?: string;
  columns: string[];
  rows: Array<Array<string | number>>;
  summaryLines?: Array<{ label: string; value: string }>;
  fileName: string;
}): Promise<void> {
  const doc = new jsPDF({ orientation: params.columns.length > 7 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const logo = await loadLogoDataUrl();
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', 36, 22, 42, 42);
    } catch {
      // ignore if browser fails to decode PNG
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(120, 40, 61);
  doc.text(BRAND.fullName, logo ? 88 : 36, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(98, 91, 100);
  doc.text(`${BRAND.tagline}  |  Powered by ${BRAND.company}`, logo ? 88 : 36, 52);
  if (params.docRef) {
    doc.text(`Ref: ${params.docRef}`, pageWidth - 36, 38, { align: 'right' });
  }
  doc.text(`Issued: ${formatDate(new Date())}`, pageWidth - 36, 52, { align: 'right' });

  doc.setDrawColor(167, 131, 67);
  doc.setLineWidth(1.2);
  doc.line(36, 72, pageWidth - 36, 72);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(38, 33, 42);
  doc.text(params.title, 36, 94);
  let startY = 108;
  if (params.subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(116, 108, 118);
    doc.text(params.subtitle, 36, 108);
    startY = 122;
  }

  autoTable(doc, {
    startY,
    head: [params.columns],
    body: params.rows.map((r) => r.map((c) => String(c ?? ''))),
    styles: { fontSize: 8, cellPadding: 5, textColor: [38, 33, 42] },
    headStyles: { fillColor: [120, 40, 61], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 246, 242] },
    margin: { left: 36, right: 36, bottom: 48 },
    didDrawPage: (data) => {
      doc.setFontSize(7.5);
      doc.setTextColor(116, 108, 118);
      doc.text(
        `${BRAND.disclosure}  |  Powered by ${BRAND.company} (${BRAND.website})`,
        36,
        pageHeight - 20
      );
      doc.text(`Page ${data.pageNumber}`, pageWidth - 36, pageHeight - 20, { align: 'right' });
    },
  });

  if (params.summaryLines && params.summaryLines.length > 0) {
    const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? startY + 40;
    let y = Math.min(finalY + 20, pageHeight - 100);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    for (const line of params.summaryLines) {
      doc.setTextColor(98, 91, 100);
      doc.text(line.label, pageWidth - 220, y);
      doc.setTextColor(38, 33, 42);
      doc.text(line.value, pageWidth - 36, y, { align: 'right' });
      y += 15;
    }
  }

  doc.save(params.fileName.endsWith('.pdf') ? params.fileName : `${params.fileName}.pdf`);
}

export async function exportDocumentPDF(params: {
  title: string;
  docRef: string;
  status?: string;
  metaPairs: Array<{ label: string; value: string }>;
  columns: string[];
  rows: Array<Array<string | number>>;
  totals: Array<{ label: string; value: string; bold?: boolean }>;
  terms?: string[];
  fileName: string;
}): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const logo = await loadLogoDataUrl();
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', 36, 24, 44, 44);
    } catch {
      // ignore
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(120, 40, 61);
  doc.text(BRAND.fullName, logo ? 90 : 36, 40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(98, 91, 100);
  doc.text(`${BRAND.tagline}  |  Demonstration Venue Document`, logo ? 90 : 36, 54);
  doc.text(`Document: ${params.title}`, pageWidth - 36, 36, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.text(`Ref: ${params.docRef}`, pageWidth - 36, 50, { align: 'right' });
  if (params.status) {
    doc.setFont('helvetica', 'normal');
    doc.text(`Status: ${params.status}`, pageWidth - 36, 63, { align: 'right' });
  }

  doc.setDrawColor(167, 131, 67);
  doc.setLineWidth(1.5);
  doc.line(36, 78, pageWidth - 36, 78);

  let y = 98;
  doc.setFontSize(9);
  for (let i = 0; i < params.metaPairs.length; i += 2) {
    const left = params.metaPairs[i];
    const right = params.metaPairs[i + 1];
    if (left) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(98, 91, 100);
      doc.text(`${left.label}:`, 36, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(38, 33, 42);
      doc.text(left.value, 135, y);
    }
    if (right) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(98, 91, 100);
      doc.text(`${right.label}:`, pageWidth / 2 + 10, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(38, 33, 42);
      doc.text(right.value, pageWidth / 2 + 110, y);
    }
    y += 16;
  }

  autoTable(doc, {
    startY: y + 8,
    head: [params.columns],
    body: params.rows.map((r) => r.map((c) => String(c ?? ''))),
    styles: { fontSize: 8.5, cellPadding: 6, textColor: [38, 33, 42] },
    headStyles: { fillColor: [120, 40, 61], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 246, 242] },
    margin: { left: 36, right: 36, bottom: 52 },
    didDrawPage: (data) => {
      doc.setFontSize(7.5);
      doc.setTextColor(116, 108, 118);
      doc.text(
        `Illustrative Demo Document — Not legally binding / Not a real payment receipt. Powered by ${BRAND.company}`,
        36,
        pageHeight - 20
      );
      doc.text(`Page ${data.pageNumber}`, pageWidth - 36, pageHeight - 20, { align: 'right' });
    },
  });

  const tableEnd = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 80;
  let ty = tableEnd + 22;
  for (const t of params.totals) {
    doc.setFont('helvetica', t.bold ? 'bold' : 'normal');
    doc.setFontSize(t.bold ? 10.5 : 9);
    doc.setTextColor(t.bold ? 120 : 98, t.bold ? 40 : 91, t.bold ? 61 : 100);
    doc.text(t.label, pageWidth - 220, ty);
    doc.setTextColor(38, 33, 42);
    doc.text(t.value, pageWidth - 36, ty, { align: 'right' });
    ty += 16;
  }

  if (params.terms && params.terms.length > 0 && ty < pageHeight - 90) {
    ty += 12;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(98, 91, 100);
    doc.text('Terms & Notes (Illustrative Demo):', 36, ty);
    ty += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    for (const term of params.terms) {
      doc.text(`• ${term}`, 40, ty);
      ty += 12;
    }
  }

  doc.save(params.fileName.endsWith('.pdf') ? params.fileName : `${params.fileName}.pdf`);
}

export async function exportTableExcel(params: {
  sheetName: string;
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
  fileName: string;
}): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = BRAND.company;
  wb.created = new Date();
  const ws = wb.addWorksheet(params.sheetName.slice(0, 31));

  ws.mergeCells(1, 1, 1, Math.max(1, params.columns.length));
  const titleCell = ws.getCell(1, 1);
  titleCell.value = `${BRAND.fullName} — ${params.title}`;
  titleCell.font = { bold: true, size: 13, color: { argb: 'FF78283D' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
  ws.getRow(1).height = 24;

  ws.addRow([`Generated: ${formatDate(new Date())} | ${BRAND.disclosure} | Powered by ${BRAND.company}`]);
  ws.getRow(2).font = { italic: true, size: 9, color: { argb: 'FF625B64' } };
  ws.addRow([]);

  const headerRow = ws.addRow(params.columns);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF78283D' } };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FFA78343' } },
    };
  });
  headerRow.height = 22;

  for (const r of params.rows) {
    ws.addRow(r);
  }

  ws.columns.forEach((col, i) => {
    let maxLen = params.columns[i]?.length ?? 12;
    for (const r of params.rows) {
      const len = String(r[i] ?? '').length;
      if (len > maxLen) maxLen = len;
    }
    col.width = Math.min(40, Math.max(12, maxLen + 4));
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, params.fileName.endsWith('.xlsx') ? params.fileName : `${params.fileName}.xlsx`);
}

export function exportTableCSV(params: {
  columns: string[];
  rows: Array<Array<string | number>>;
  fileName: string;
}): void {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [params.columns.map(esc).join(','), ...params.rows.map((r) => r.map(esc).join(','))];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, params.fileName.endsWith('.csv') ? params.fileName : `${params.fileName}.csv`);
}

export function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
