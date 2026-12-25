import { format } from 'date-fns';

export interface ExportColumn<T> {
  header: string;
  accessor: (row: T) => string | number;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportRowsToCsv<T>(
  filename: string,
  columns: ExportColumn<T>[],
  rows: T[]
) {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const headerLine = columns.map((c) => esc(c.header)).join(',');
  const bodyLines = rows.map((r) => columns.map((c) => esc(c.accessor(r))).join(','));
  const notice = `"Poeage Hospital Management ERP — Demonstration environment (fictional records only). Powered by Poeage."`;
  const csv = [notice, headerLine, ...bodyLines].join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${filename}.csv`);
}

export async function exportRowsToExcel<T>(
  filename: string,
  title: string,
  hospitalName: string,
  columns: ExportColumn<T>[],
  rows: T[],
  filterSummary?: string
) {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Poeage Hospital Management ERP — Poeage';
  const sheet = workbook.addWorksheet('Report');

  sheet.addRow([hospitalName]);
  sheet.addRow([title]);
  sheet.addRow([`Generated: ${format(new Date(), 'dd-MMM-yyyy HH:mm')} | ${filterSummary || 'All Records'}`]);
  sheet.addRow(['Demonstration environment — fictional records only. Not intended for clinical use.']);
  sheet.addRow([]);

  const headerRow = sheet.addRow(columns.map((c) => c.header));
  headerRow.font = { bold: true };

  for (const r of rows) {
    sheet.addRow(columns.map((c) => c.accessor(r)));
  }

  sheet.addRow([]);
  sheet.addRow(['Powered by Poeage (https://poeagetechnology.com)']);

  sheet.columns.forEach((col) => {
    col.width = 22;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `${filename}.xlsx`
  );
}

async function loadLogoBase64(): Promise<string | null> {
  try {
    const res = await fetch('/logo.png');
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

export async function exportRowsToPdf<T>(
  filename: string,
  title: string,
  hospitalName: string,
  columns: ExportColumn<T>[],
  rows: T[],
  filterSummary?: string
) {
  const { jsPDF } = await import('jspdf');
  const autoTableModule = await import('jspdf-autotable');
  const autoTable = autoTableModule.default;

  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });
  const logo = await loadLogoBase64();
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', 14, 10, 26, 12);
    } catch {
      // skip if image format unsupported
    }
  }

  doc.setFontSize(13);
  doc.text(hospitalName, logo ? 44 : 14, 15);
  doc.setFontSize(10);
  doc.text(title, logo ? 44 : 14, 21);
  doc.setFontSize(8);
  doc.setTextColor(100);
  doc.text(
    `Generated: ${format(new Date(), 'dd-MMM-yyyy HH:mm')} | ${filterSummary || 'All Records'}`,
    14,
    29
  );
  doc.text(
    'DEMONSTRATION ENVIRONMENT — FICTIONAL RECORDS ONLY. NOT INTENDED FOR CLINICAL USE.',
    14,
    34
  );

  autoTable(doc, {
    startY: 38,
    head: [columns.map((c) => c.header)],
    body: rows.map((r) => columns.map((c) => String(c.accessor(r) ?? ''))),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [8, 127, 140] },
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(7.5);
      doc.setTextColor(120);
      doc.text(
        `Powered by Poeage (https://poeagetechnology.com)  |  Page ${data.pageNumber} of ${pageCount}`,
        14,
        doc.internal.pageSize.getHeight() - 8
      );
    },
  });

  doc.save(`${filename}.pdf`);
}

export async function exportInvoicePdf(params: {
  hospitalName: string;
  hospitalAddress: string;
  invoiceNumber: string;
  invoiceDate: string;
  patientId: string;
  patientName: string;
  lines: Array<{
    description: string;
    category: string;
    qty: number;
    unitPrice: string;
    discount: string;
    tax: string;
    total: string;
  }>;
  subtotal: string;
  discount: string;
  tax: string;
  netAmount: string;
  paidAmount: string;
  balanceAmount: string;
  footerNote: string;
}) {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ orientation: 'portrait' });
  const logo = await loadLogoBase64();
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', 14, 12, 28, 13);
    } catch {
      // ignore
    }
  }

  doc.setFontSize(14);
  doc.text(params.hospitalName, 46, 16);
  doc.setFontSize(8.5);
  doc.setTextColor(90);
  doc.text(params.hospitalAddress, 46, 22);
  doc.setTextColor(20);
  doc.setFontSize(11);
  doc.text(`DEMONSTRATION INVOICE: ${params.invoiceNumber}`, 14, 34);
  doc.setFontSize(9);
  doc.text(`Date: ${params.invoiceDate}`, 150, 34);
  doc.text(`Patient: ${params.patientName} (${params.patientId})`, 14, 41);

  doc.setTextColor(180, 60, 60);
  doc.setFontSize(8);
  doc.text('DEMONSTRATION DOCUMENT — FICTIONAL RECORDS ONLY — NOT FOR CLINICAL OR STATUTORY USE', 14, 47);

  autoTable(doc, {
    startY: 51,
    head: [['Description', 'Category', 'Qty', 'Unit Price', 'Discount', 'Tax', 'Total']],
    body: params.lines.map((l) => [
      l.description,
      l.category,
      String(l.qty),
      l.unitPrice,
      l.discount,
      l.tax,
      l.total,
    ]),
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [8, 127, 140] },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  doc.setTextColor(20);
  doc.setFontSize(9.5);
  const x = 135;
  doc.text(`Subtotal: ${params.subtotal}`, x, finalY + 10);
  doc.text(`Discount: ${params.discount}`, x, finalY + 16);
  doc.text(`Tax (Demo): ${params.tax}`, x, finalY + 22);
  doc.setFontSize(10.5);
  doc.text(`Net Amount: ${params.netAmount}`, x, finalY + 29);
  doc.setFontSize(9.5);
  doc.text(`Paid: ${params.paidAmount}`, x, finalY + 35);
  doc.text(`Balance Due: ${params.balanceAmount}`, x, finalY + 41);

  doc.setFontSize(8);
  doc.setTextColor(110);
  doc.text(params.footerNote, 14, finalY + 54, { maxWidth: 180 });
  doc.text(
    'Poeage Hospital Management ERP — Powered by Poeage (https://poeagetechnology.com)',
    14,
    doc.internal.pageSize.getHeight() - 10
  );

  doc.save(`${params.invoiceNumber}.pdf`);
}
