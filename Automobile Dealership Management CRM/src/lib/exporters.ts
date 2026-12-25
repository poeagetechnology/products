import { BRAND } from '@/config/brand';
import { formatDate } from '@/lib/utils';

export async function exportReportPdf(params: {
  title: string;
  subtitle?: string;
  headers: string[];
  rows: (string | number)[][];
  filename: string;
  disclaimer?: string;
}): Promise<void> {
  const { default: jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF({ orientation: params.headers.length > 6 ? 'landscape' : 'portrait' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Official logo if loadable
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('logo'));
      img.src = BRAND.logoLocal;
    });
    doc.addImage(img, 'PNG', 14, 10, 12, 12);
  } catch {
    // Fallback cleanly without blocking PDF generation
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(BRAND.fullName, 30, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text(`${params.title}${params.subtitle ? ` — ${params.subtitle}` : ''}`, 30, 21);
  doc.text(`Generated: ${formatDate(new Date(), 'dd MMM yyyy, HH:mm')}`, pageWidth - 14, 16, { align: 'right' });

  if (params.disclaimer) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 50, 50);
    doc.text(params.disclaimer, 14, 29);
    doc.setTextColor(30);
  }

  autoTable(doc, {
    startY: params.disclaimer ? 33 : 27,
    head: [params.headers],
    body: params.rows.map((r) => r.map((v) => String(v ?? ''))),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [23, 33, 45], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [243, 245, 248] },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(110);
    doc.text(
      `Powered by ${BRAND.developerName} (${BRAND.developerUrl}) • Demonstration Document`,
      14,
      doc.internal.pageSize.getHeight() - 8
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, doc.internal.pageSize.getHeight() - 8, { align: 'right' });
  }

  doc.save(params.filename.endsWith('.pdf') ? params.filename : `${params.filename}.pdf`);
}

export async function exportReportExcel(params: {
  sheetName: string;
  headers: string[];
  rows: (string | number)[][];
  filename: string;
}): Promise<void> {
  const ExcelJS = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  wb.creator = `${BRAND.shortName} by ${BRAND.developerName}`;
  const ws = wb.addWorksheet(params.sheetName.slice(0, 31));

  ws.addRow(params.headers);
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF17212D' } };

  for (const r of params.rows) {
    // Sanitize formula-like text cells
    const safe = r.map((cell) => {
      if (typeof cell === 'string' && /^[=+\-@]/.test(cell)) return `'${cell}`;
      return cell;
    });
    ws.addRow(safe);
  }

  ws.columns.forEach((col) => {
    col.width = 18;
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = params.filename.endsWith('.xlsx') ? params.filename : `${params.filename}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
