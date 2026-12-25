import { csvEscape, formatDate, formatINR } from '@/utils/format';
import { BRANDING } from '@/config/branding';

export interface ExportColumn<T = Record<string, unknown>> {
  header: string;
  key: keyof T | string;
  format?: (row: T) => string | number;
}

export function exportToCSV<T extends Record<string, unknown>>(
  filename: string,
  rows: T[],
  columns: ExportColumn<T>[]
): void {
  const headers = columns.map((c) => csvEscape(c.header)).join(',');
  const lines = rows.map((row) =>
    columns
      .map((c) => {
        const val = c.format ? c.format(row) : row[c.key as keyof T];
        return csvEscape(val);
      })
      .join(',')
  );
  const csv = [headers, ...lines].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportToExcel<T extends Record<string, unknown>>(
  filename: string,
  sheetName: string,
  rows: T[],
  columns: ExportColumn<T>[]
): Promise<void> {
  const ExcelJS = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  wb.creator = `${BRANDING.shortName} — ${BRANDING.companyName}`;
  wb.created = new Date();
  const ws = wb.addWorksheet(sheetName.slice(0, 31));

  ws.columns = columns.map((c) => ({
    header: c.header,
    key: String(c.key),
    width: Math.max(14, c.header.length + 6),
  }));

  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF205B49' },
  };

  for (const row of rows) {
    const data: Record<string, unknown> = {};
    for (const c of columns) {
      data[String(c.key)] = c.format ? c.format(row) : row[c.key as keyof T] ?? '';
    }
    ws.addRow(data);
  }

  const buffer = await wb.xlsx.writeBuffer();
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

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch(BRANDING.localLogoPath);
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

export async function exportTableToPDF<T extends Record<string, unknown>>(params: {
  filename: string;
  title: string;
  subtitle?: string;
  propertyName?: string;
  rows: T[];
  columns: ExportColumn<T>[];
}): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ orientation: params.columns.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  const logo = await loadLogoDataUrl();

  if (logo) {
    doc.addImage(logo, 'PNG', 36, 24, 34, 34);
  }
  doc.setFontSize(14);
  doc.setTextColor(32, 91, 73);
  doc.text(params.title, logo ? 80 : 36, 38);
  doc.setFontSize(9);
  doc.setTextColor(101, 113, 106);
  doc.text(
    `${params.propertyName ?? BRANDING.hotelGroupName}  |  Generated: ${formatDate(new Date().toISOString())}`,
    logo ? 80 : 36,
    52
  );
  if (params.subtitle) {
    doc.text(params.subtitle, 36, 72);
  }

  // Discreet demo watermark notice
  doc.setFontSize(8);
  doc.setTextColor(180, 122, 35);
  doc.text(BRANDING.demoNotice, 36, 86);

  const head = [params.columns.map((c) => c.header)];
  const body = params.rows.map((row) =>
    params.columns.map((c) => String(c.format ? c.format(row) : row[c.key as keyof T] ?? ''))
  );

  autoTable(doc, {
    startY: 96,
    head,
    body,
    styles: { fontSize: 8, cellPadding: 5, textColor: [38, 47, 44] },
    headStyles: { fillColor: [32, 91, 73], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [247, 246, 242] },
    didDrawPage: (data) => {
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(7.5);
      doc.setTextColor(120, 131, 124);
      doc.text(
        `${BRANDING.shortName} — Powered by ${BRANDING.companyName} (${BRANDING.companyWebsite})  |  Page ${data.pageNumber}`,
        36,
        pageHeight - 18
      );
    },
  });

  doc.save(params.filename.endsWith('.pdf') ? params.filename : `${params.filename}.pdf`);
}

export async function exportDocumentPDF(params: {
  filename: string;
  docTitle: string;
  referenceNumber: string;
  propertyName: string;
  partyLabel: string;
  partyName: string;
  date: string;
  meta: Array<{ label: string; value: string }>;
  lines: Array<{ description: string; qty: number; unitPrice: number; tax: number; total: number }>;
  summary: Array<{ label: string; value: string; bold?: boolean }>;
  notes?: string;
}): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const logo = await loadLogoDataUrl();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(36, 59, 52);
  doc.rect(0, 0, pageWidth, 84, 'F');
  if (logo) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(36, 18, 48, 48, 6, 6, 'F');
    doc.addImage(logo, 'PNG', 41, 23, 38, 38);
  }
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(params.propertyName, 96, 38);
  doc.setFontSize(9);
  doc.setTextColor(212, 190, 134);
  doc.text(`${BRANDING.shortName}  •  ${BRANDING.productTagline}`, 96, 54);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text(params.docTitle.toUpperCase(), pageWidth - 36, 38, { align: 'right' });
  doc.setFontSize(9);
  doc.text(`Ref: ${params.referenceNumber}`, pageWidth - 36, 53, { align: 'right' });
  doc.text(`Date: ${formatDate(params.date)}`, pageWidth - 36, 66, { align: 'right' });

  // Demonstration watermark banner
  doc.setFillColor(253, 246, 231);
  doc.rect(36, 98, pageWidth - 72, 22, 'F');
  doc.setTextColor(180, 122, 35);
  doc.setFontSize(8);
  doc.text(
    'DEMONSTRATION DOCUMENT — Fictional property, guest & transaction records. Not a valid legal or tax document.',
    pageWidth / 2,
    112,
    { align: 'center' }
  );

  // Party & meta
  doc.setTextColor(101, 113, 106);
  doc.setFontSize(8.5);
  doc.text(params.partyLabel.toUpperCase(), 36, 142);
  doc.setTextColor(38, 47, 44);
  doc.setFontSize(12);
  doc.text(params.partyName, 36, 158);

  let metaY = 142;
  params.meta.forEach((m) => {
    doc.setFontSize(8.5);
    doc.setTextColor(101, 113, 106);
    doc.text(`${m.label}:`, pageWidth - 200, metaY);
    doc.setTextColor(38, 47, 44);
    doc.text(m.value, pageWidth - 36, metaY, { align: 'right' });
    metaY += 14;
  });

  autoTable(doc, {
    startY: Math.max(185, metaY + 12),
    head: [['Description', 'Qty', 'Unit Rate', 'Tax', 'Amount']],
    body: params.lines.map((l) => [
      l.description,
      String(l.qty),
      formatINR(l.unitPrice, true),
      formatINR(l.tax, true),
      formatINR(l.total, true),
    ]),
    headStyles: { fillColor: [32, 91, 73], textColor: [255, 255, 255] },
    styles: { fontSize: 9, cellPadding: 7 },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
    },
  });

  const finalY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 300) + 18;
  let sumY = finalY;
  params.summary.forEach((s) => {
    doc.setFontSize(s.bold ? 11 : 9.5);
    doc.setTextColor(s.bold ? 32 : 70, s.bold ? 91 : 78, s.bold ? 73 : 74);
    doc.text(s.label, pageWidth - 200, sumY);
    doc.text(s.value, pageWidth - 36, sumY, { align: 'right' });
    sumY += s.bold ? 18 : 14;
  });

  if (params.notes) {
    doc.setFontSize(8.5);
    doc.setTextColor(101, 113, 106);
    doc.text(`Notes: ${params.notes}`, 36, sumY + 14, { maxWidth: pageWidth - 72 });
  }

  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setDrawColor(226, 230, 223);
  doc.line(36, pageHeight - 40, pageWidth - 36, pageHeight - 40);
  doc.setFontSize(8);
  doc.setTextColor(120, 131, 124);
  doc.text(
    `Powered by ${BRANDING.companyName} (${BRANDING.companyWebsite})  •  ${BRANDING.companyTagline}`,
    pageWidth / 2,
    pageHeight - 24,
    { align: 'center' }
  );

  doc.save(params.filename.endsWith('.pdf') ? params.filename : `${params.filename}.pdf`);
}
