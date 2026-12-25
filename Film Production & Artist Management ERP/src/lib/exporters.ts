import { BRANDING } from '@/lib/branding';
import { formatDate } from '@/lib/utils';

export interface PdfTableDocOptions {
  title: string;
  reference: string;
  subtitle?: string;
  companyName?: string;
  headers: string[];
  rows: (string | number)[][];
  summaryPairs?: { label: string; value: string }[];
  filename: string;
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

export async function generateBrandedPdf(opts: PdfTableDocOptions) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ orientation: opts.headers.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const logoData = await loadLogoDataUrl();

  // Header bar
  doc.setFillColor(17, 19, 24);
  doc.rect(0, 0, pageWidth, 74, 'F');
  doc.setFillColor(212, 75, 69);
  doc.rect(0, 72, pageWidth, 2, 'F');

  if (logoData) {
    try {
      doc.addImage(logoData, 'PNG', 36, 16, 40, 40);
    } catch {
      // Ignore invalid image format
    }
  }

  doc.setTextColor(244, 243, 241);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(opts.title, logoData ? 88 : 36, 33);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(173, 180, 191);
  doc.text(opts.companyName || BRANDING.defaultCompanyName, logoData ? 88 : 36, 49);
  if (opts.subtitle) {
    doc.text(opts.subtitle, logoData ? 88 : 36, 62);
  }

  doc.setTextColor(201, 165, 106);
  doc.setFontSize(9);
  doc.text(`Ref: ${opts.reference}`, pageWidth - 36, 33, { align: 'right' });
  doc.setTextColor(173, 180, 191);
  doc.text(`Date: ${formatDate(new Date().toISOString())}`, pageWidth - 36, 49, { align: 'right' });

  // Watermark
  doc.setTextColor(235, 235, 238);
  doc.setFontSize(34);
  doc.setFont('helvetica', 'bold');
  doc.text('DEMONSTRATION', pageWidth / 2, pageHeight / 2, { align: 'center', angle: 32 });

  autoTable(doc, {
    startY: 96,
    head: [opts.headers],
    body: opts.rows.map((r) => r.map((c) => String(c ?? ''))),
    styles: { fontSize: 8.5, cellPadding: 5, textColor: [37, 41, 50] },
    headStyles: { fillColor: [34, 38, 45], textColor: [244, 243, 241], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 245, 244] },
    margin: { left: 36, right: 36, bottom: 54 },
  });

  if (opts.summaryPairs && opts.summaryPairs.length > 0) {
    const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 120;
    let y = Math.min(finalY + 22, pageHeight - 90);
    doc.setFontSize(9.5);
    doc.setTextColor(37, 41, 50);
    for (const pair of opts.summaryPairs) {
      doc.setFont('helvetica', 'bold');
      doc.text(`${pair.label}:`, 36, y);
      doc.setFont('helvetica', 'normal');
      doc.text(pair.value, 180, y);
      y += 14;
    }
  }

  // Footer
  doc.setDrawColor(220, 223, 228);
  doc.line(36, pageHeight - 36, pageWidth - 36, pageHeight - 36);
  doc.setFontSize(8);
  doc.setTextColor(105, 113, 126);
  doc.text(`${BRANDING.demoNotice}`, 36, pageHeight - 22);
  doc.text(`Powered by ${BRANDING.companyName} (${BRANDING.companyWebsite})`, pageWidth - 36, pageHeight - 22, { align: 'right' });

  doc.save(opts.filename.endsWith('.pdf') ? opts.filename : `${opts.filename}.pdf`);
}

export async function exportToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
) {
  const ExcelJS = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  wb.creator = BRANDING.productName;
  const ws = wb.addWorksheet(sheetName.slice(0, 31));
  ws.addRow(headers);
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFF4F3F1' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF22262D' } };
  rows.forEach((r) => ws.addRow(r.map((v) => v ?? '')));
  ws.columns.forEach((col) => {
    col.width = 20;
  });
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
