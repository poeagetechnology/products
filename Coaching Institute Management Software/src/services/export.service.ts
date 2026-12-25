import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { BRAND } from '@/config/brand';
import { db } from '@/database/db';
import { downloadBlob, formatDate, formatINR } from '@/utils/format';
import type { CertificateRecord, Course, FeeDemand, InstituteSettings, Payment, Student } from '@/types/entities';

export function exportToCSV(rows: Record<string, any>[], filename: string): void {
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function exportToExcel(rows: Record<string, any>[], filename: string, sheetName = 'Report'): void {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  downloadBlob(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportTablePDF(params: {
  title: string;
  subtitle?: string;
  headers: string[];
  rows: (string | number)[][];
  filename: string;
  instituteName?: string;
}): void {
  const doc = new jsPDF({ orientation: params.headers.length > 6 ? 'landscape' : 'portrait' });
  doc.setFillColor(49, 32, 79);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text(params.instituteName ?? BRAND.defaultInstitute.name, 14, 10);
  doc.setFontSize(9);
  doc.text(`${BRAND.shortName}  •  DEMO DOCUMENT`, 14, 16);

  doc.setTextColor(32, 27, 51);
  doc.setFontSize(12);
  doc.text(params.title, 14, 32);
  if (params.subtitle) {
    doc.setFontSize(9);
    doc.setTextColor(113, 107, 133);
    doc.text(params.subtitle, 14, 38);
  }

  autoTable(doc, {
    startY: params.subtitle ? 44 : 38,
    head: [params.headers],
    body: params.rows.map((r) => r.map((c) => String(c ?? ''))),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [109, 40, 217], textColor: 255 },
    alternateRowStyles: { fillColor: [247, 247, 252] },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(113, 107, 133);
    doc.text(
      `Generated on ${new Date().toLocaleDateString('en-IN')} • Crafted By ${BRAND.developerName} • DEMO`,
      14,
      doc.internal.pageSize.getHeight() - 8
    );
    doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.getWidth() - 32, doc.internal.pageSize.getHeight() - 8);
  }

  doc.save(params.filename.endsWith('.pdf') ? params.filename : `${params.filename}.pdf`);
}

export function generateFeeReceiptPDF(params: {
  settings: InstituteSettings;
  student: Student;
  demand: FeeDemand;
  payment: Payment;
}): void {
  const { settings, student, demand, payment } = params;
  const doc = new jsPDF();
  doc.setFillColor(49, 32, 79);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(settings.instituteName, 14, 12);
  doc.setFontSize(9);
  doc.text(settings.address, 14, 18);
  doc.text(`${settings.phone}  |  ${settings.email}  |  DEMO RECEIPT`, 14, 24);

  doc.setTextColor(32, 27, 51);
  doc.setFontSize(14);
  doc.text('FEE PAYMENT RECEIPT (DEMO)', 14, 42);
  doc.setFontSize(9.5);
  doc.text(`Receipt No: ${payment.receiptNo}`, 140, 38);
  doc.text(`Date: ${formatDate(payment.paymentDate)}`, 140, 44);

  doc.setDrawColor(230, 227, 240);
  doc.roundedRect(14, 50, 182, 26, 2, 2);
  doc.setFontSize(9.5);
  doc.text(`Student Name: ${student.name}`, 20, 59);
  doc.text(`Student ID: ${student.studentNo}`, 120, 59);
  doc.text(`Invoice Ref: ${demand.invoiceNo}`, 20, 67);
  doc.text(`Payment Method: ${payment.method} (${payment.transactionRef})`, 120, 67);

  autoTable(doc, {
    startY: 84,
    head: [['Description', 'Net Demand', 'Previously Paid', 'This Payment', 'Balance']],
    body: [
      [
        demand.description,
        formatINR(demand.netAmountPaise, true),
        formatINR(Math.max(0, demand.paidAmountPaise - payment.amountPaise), true),
        formatINR(payment.amountPaise, true),
        formatINR(Math.max(0, demand.netAmountPaise - demand.paidAmountPaise), true),
      ],
    ],
    headStyles: { fillColor: [109, 40, 217] },
    styles: { fontSize: 9 },
  });

  const y = (doc as any).lastAutoTable?.finalY ?? 120;
  doc.setFontSize(8.5);
  doc.setTextColor(113, 107, 133);
  doc.text('Note: This is a demonstration payment receipt generated locally. Not an official tax invoice.', 14, y + 14);
  doc.text(`Authorized Signatory (${settings.signatoryLabel})`, 130, y + 32);
  doc.text(`Crafted By ${BRAND.developerName} • ${BRAND.developerWebsite}`, 14, 285);
  doc.save(`${payment.receiptNo}.pdf`);
}

export function generateCertificatePDF(params: {
  settings: InstituteSettings;
  student: Student;
  course: Course;
  certificate: CertificateRecord;
}): void {
  const { settings, student, course, certificate } = params;
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setDrawColor(109, 40, 217);
  doc.setLineWidth(3);
  doc.rect(10, 10, 277, 190);
  doc.setDrawColor(230, 227, 240);
  doc.setLineWidth(0.8);
  doc.rect(15, 15, 267, 180);

  doc.setTextColor(49, 32, 79);
  doc.setFontSize(14);
  doc.text(settings.instituteName.toUpperCase(), 148.5, 42, { align: 'center' });
  doc.setTextColor(109, 40, 217);
  doc.setFontSize(28);
  doc.text('CERTIFICATE OF COMPLETION', 148.5, 68, { align: 'center' });
  doc.setTextColor(113, 107, 133);
  doc.setFontSize(11);
  doc.text('This demonstration certificate is proudly presented to', 148.5, 86, { align: 'center' });
  doc.setTextColor(32, 27, 51);
  doc.setFontSize(24);
  doc.text(student.name, 148.5, 104, { align: 'center' });
  doc.setFontSize(11);
  doc.setTextColor(113, 107, 133);
  doc.text(`for successfully completing the program`, 148.5, 118, { align: 'center' });
  doc.setTextColor(49, 32, 79);
  doc.setFontSize(16);
  doc.text(course.name, 148.5, 132, { align: 'center' });
  doc.setFontSize(10);
  doc.setTextColor(113, 107, 133);
  doc.text(`Certificate No: ${certificate.certificateNo}  •  Issue Date: ${formatDate(certificate.issueDate)}  •  DEMO RECORD`, 148.5, 148, { align: 'center' });
  doc.text(`${settings.ownerName} (${settings.signatoryLabel})`, 220, 174, { align: 'center' });
  doc.text(`Crafted By ${BRAND.developerName}`, 75, 174, { align: 'center' });
  doc.save(`${certificate.certificateNo}.pdf`);
}

export async function exportFullBackupJSON(): Promise<void> {
  const tablesData: Record<string, any[]> = {};
  const counts: Record<string, number> = {};
  for (const table of db.tables) {
    const rows = await table.toArray();
    tablesData[table.name] = rows;
    counts[table.name] = rows.length;
  }
  const payload = {
    app: BRAND.shortName,
    version: BRAND.appVersion,
    schemaVersion: BRAND.dbVersion,
    exportedAt: new Date().toISOString(),
    counts,
    data: tablesData,
  };
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  downloadBlob(blob, `poeage-educoach360-backup-${new Date().toISOString().slice(0, 10)}.json`);
}

export async function restoreFullBackupJSON(file: File): Promise<{ ok: boolean; message: string }> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || parsed.app !== BRAND.shortName || !parsed.data || typeof parsed.data !== 'object') {
      return { ok: false, message: 'Invalid backup file format. Expected a Poeage EduCoach360 JSON backup.' };
    }
    if (parsed.schemaVersion !== BRAND.dbVersion) {
      return { ok: false, message: `Incompatible schema version (${parsed.schemaVersion}). Expected v${BRAND.dbVersion}.` };
    }
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        const rows = parsed.data[table.name];
        if (Array.isArray(rows)) {
          await table.clear();
          if (rows.length > 0) await table.bulkPut(rows);
        }
      }
    });
    return { ok: true, message: `Backup restored successfully from ${parsed.exportedAt ?? 'file'}.` };
  } catch (err) {
    return { ok: false, message: `Failed to restore backup: ${(err as Error).message}` };
  }
}
