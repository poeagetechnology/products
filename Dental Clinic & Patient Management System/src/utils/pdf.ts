import { BRANDING } from '@/config/branding';

export interface PDFReportConfig {
  title: string;
  referenceNumber?: string;
  clinicName?: string;
  subtitle?: string;
  metaRows?: { label: string; value: string }[];
  columns: { header: string; dataKey: string }[];
  rows: Record<string, string | number>[];
  footerSummary?: { label: string; value: string }[];
  watermark?: string;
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

export async function generateDocumentPDF(config: PDFReportConfig, filename: string): Promise<void> {
  const [{ default: jsPDF }, { default: autoTable }, logoDataUrl] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    loadLogoDataUrl(),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header bar
  doc.setFillColor(25, 124, 131);
  doc.rect(0, 0, pageWidth, 6, 'F');

  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', 36, 22, 42, 42, undefined, 'FAST');
    } catch {
      // Ignore image errors gracefully
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(36, 50, 71);
  doc.text(config.clinicName || 'Poeage Multispeciality Dental Clinic — Demo', logoDataUrl ? 88 : 36, 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`${BRANDING.productName} • ${BRANDING.productTagline}`, logoDataUrl ? 88 : 36, 50);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(25, 124, 131);
  doc.text(config.title, pageWidth - 36, 36, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  const refLine = config.referenceNumber ? `Ref: ${config.referenceNumber}  |  ` : '';
  doc.text(`${refLine}Generated: ${new Date().toLocaleDateString('en-IN')}`, pageWidth - 36, 50, {
    align: 'right',
  });

  doc.setDrawColor(220, 230, 234);
  doc.line(36, 74, pageWidth - 36, 74);

  let y = 92;
  if (config.subtitle) {
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text(config.subtitle, 36, y);
    y += 16;
  }

  if (config.metaRows && config.metaRows.length > 0) {
    doc.setFillColor(239, 247, 245);
    const boxH = Math.ceil(config.metaRows.length / 2) * 18 + 14;
    doc.roundedRect(36, y, pageWidth - 72, boxH, 6, 6, 'F');
    doc.setFontSize(9);
    config.metaRows.forEach((m, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = col === 0 ? 48 : pageWidth / 2 + 12;
      const my = y + 18 + row * 18;
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(52, 67, 107);
      doc.text(`${m.label}:`, x, my);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(36, 50, 71);
      doc.text(String(m.value), x + 92, my);
    });
    y += boxH + 16;
  }

  // Table
  autoTable(doc, {
    startY: y,
    margin: { left: 36, right: 36, bottom: 72 },
    head: [config.columns.map((c) => c.header)],
    body: config.rows.map((r) => config.columns.map((c) => String(r[c.dataKey] ?? ''))),
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [36, 50, 71],
      lineColor: [220, 230, 234],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [25, 124, 131],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 251, 252],
    },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 40;
  if (config.footerSummary && config.footerSummary.length > 0) {
    let sy = finalY + 18;
    if (sy + config.footerSummary.length * 16 > pageHeight - 70) {
      doc.addPage();
      sy = 48;
    }
    config.footerSummary.forEach((f) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(36, 50, 71);
      doc.text(f.label, pageWidth - 200, sy);
      doc.text(f.value, pageWidth - 36, sy, { align: 'right' });
      sy += 16;
    });
  }

  // Watermark & footer on all pages
  const totalPages = doc.getNumberOfPages();
  const wm = config.watermark || 'DEMONSTRATION — NOT FOR CLINICAL USE';
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.saveGraphicsState();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(194, 65, 85);
    // Light watermark using high brightness simulation
    doc.setTextColor(235, 210, 214);
    doc.text(wm, pageWidth / 2, pageHeight / 2, {
      align: 'center',
      angle: 35,
    });
    doc.restoreGraphicsState();

    doc.setDrawColor(220, 230, 234);
    doc.line(36, pageHeight - 42, pageWidth - 36, pageHeight - 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(116, 130, 150);
    doc.text(`Powered by ${BRANDING.companyName} (${BRANDING.companyWebsite})`, 36, pageHeight - 28);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - 36, pageHeight - 28, { align: 'right' });
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
