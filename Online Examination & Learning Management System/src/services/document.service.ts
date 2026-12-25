import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { BRAND_CONFIG } from '@/config/brand';
import { downloadBlob, formatDate } from '@/utils';
import type { Certificate, TestResult } from '@/types/models';

export function exportToCsv(filename: string, rows: Record<string, any>[]): void {
  const csv = Papa.unparse(rows);
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${filename}.csv`);
}

export function exportToExcel(filename: string, sheetName: string, rows: Record<string, any>[]): void {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  downloadBlob(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${filename}.xlsx`
  );
}

export function exportTablePdf(
  title: string,
  subtitle: string,
  columns: string[],
  rows: (string | number)[][],
  filename: string
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  doc.setFillColor(67, 56, 202);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 54, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(title, 36, 28);
  doc.setFontSize(9);
  doc.text(`${subtitle} • ${BRAND_CONFIG.productShortName} • DEMO RECORD`, 36, 44);

  autoTable(doc, {
    startY: 72,
    head: [columns],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [24, 35, 61], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 36, right: 36 },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(105, 117, 140);
    doc.text(
      `Generated ${formatDate(new Date())} | ${BRAND_CONFIG.productShortName} — Crafted By ${BRAND_CONFIG.developerName} | Page ${i} of ${pageCount}`,
      36,
      doc.internal.pageSize.getHeight() - 20
    );
  }
  doc.save(`${filename}.pdf`);
}

export function generateCertificatePdf(cert: Certificate, institutionName = BRAND_CONFIG.demoOrganization): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Outer border
  doc.setDrawColor(67, 56, 202);
  doc.setLineWidth(6);
  doc.rect(24, 24, w - 48, h - 48);
  doc.setDrawColor(6, 182, 212);
  doc.setLineWidth(1.5);
  doc.rect(34, 34, w - 68, h - 68);

  doc.setTextColor(67, 56, 202);
  doc.setFontSize(13);
  doc.text(institutionName.toUpperCase(), w / 2, 92, { align: 'center' });

  doc.setTextColor(24, 35, 61);
  doc.setFontSize(34);
  doc.text('Certificate of Completion', w / 2, 152, { align: 'center' });

  doc.setTextColor(105, 117, 140);
  doc.setFontSize(13);
  doc.text('This is to proudly certify that', w / 2, 205, { align: 'center' });

  doc.setTextColor(24, 35, 61);
  doc.setFontSize(28);
  doc.text(cert.learnerName, w / 2, 255, { align: 'center' });

  doc.setDrawColor(223, 229, 240);
  doc.line(w / 2 - 180, 270, w / 2 + 180, 270);

  doc.setTextColor(105, 117, 140);
  doc.setFontSize(13);
  doc.text('has successfully completed all required modules and assessments for', w / 2, 305, { align: 'center' });

  doc.setTextColor(67, 56, 202);
  doc.setFontSize(20);
  doc.text(cert.courseTitle, w / 2, 345, { align: 'center' });

  doc.setTextColor(24, 35, 61);
  doc.setFontSize(11);
  doc.text(`Certificate No: ${cert.certificateNumber}`, 80, h - 110);
  doc.text(`Reference Code: ${cert.referenceCode}`, 80, h - 92);
  doc.text(`Completion Date: ${formatDate(cert.completionDate)}`, 80, h - 74);

  doc.text(cert.approverName, w - 80, h - 96, { align: 'right' });
  doc.setTextColor(105, 117, 140);
  doc.setFontSize(10);
  doc.text('Authorized Signatory (DEMO)', w - 80, h - 78, { align: 'right' });

  doc.setFontSize(8);
  doc.setTextColor(120, 130, 150);
  doc.text(
    `DEMO CERTIFICATE — Local Demonstration Registry Only | ${BRAND_CONFIG.productShortName} • Crafted By ${BRAND_CONFIG.developerName}`,
    w / 2,
    h - 42,
    { align: 'center' }
  );

  doc.save(`${cert.certificateNumber}.pdf`);
}

export function generateResultPdf(
  result: TestResult,
  learnerName: string,
  examTitle: string
): void {
  exportTablePdf(
    'Examination Result Report',
    `${examTitle} — ${learnerName}`,
    ['Metric', 'Value'],
    [
      ['Result Code', result.resultCode],
      ['Learner Name', learnerName],
      ['Examination', examTitle],
      ['Obtained Marks', `${result.obtainedMarks} / ${result.maxMarks}`],
      ['Percentage', `${result.percentage}%`],
      ['Grade', result.grade],
      ['Pass Status', result.passStatus],
      ['Correct Answers', result.correctCount],
      ['Incorrect Answers', result.incorrectCount],
      ['Unanswered', result.unansweredCount],
      ['Objective Accuracy', `${result.accuracyPct}%`],
      ['Status', result.status],
    ],
    result.resultCode
  );
}
