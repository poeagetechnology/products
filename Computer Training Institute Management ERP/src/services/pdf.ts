import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BRAND } from '@/config/brand';
import { formatDate, formatINR } from '@/utils/format';
import type { Certificate, Course, Payment, PayrollRecord, Student } from '@/types/models';

export function downloadFeeReceiptPDF(payment: Payment, student?: Student, courseName?: string) {
  const doc = new jsPDF();
  doc.setFillColor(23, 38, 60);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(BRAND.demoInstitute.name, 14, 14);
  doc.setFontSize(9);
  doc.text(`${BRAND.demoInstitute.headOffice} | ${BRAND.demoInstitute.phone}`, 14, 21);
  doc.text('DEMO FEE RECEIPT — FRONTEND DEMONSTRATION RECORD', 14, 27);

  doc.setTextColor(22, 36, 58);
  doc.setFontSize(13);
  doc.text(`Receipt No: ${payment.receiptNo}`, 14, 45);
  doc.setFontSize(10);
  doc.text(`Date: ${formatDate(payment.paymentDate)}`, 150, 45);

  autoTable(doc, {
    startY: 54,
    head: [['Field', 'Details']],
    body: [
      ['Student Name', student?.name ?? payment.studentId],
      ['Student ID', student?.studentId ?? payment.studentId],
      ['Course', courseName ?? payment.enrollmentId],
      ['Payment Method', payment.method],
      ['Reference', payment.reference ?? '—'],
      ['Collected By', payment.collectedBy],
      ['Amount Received', formatINR(payment.amountPaise, true)],
      ['Status', `${payment.status} (DEMO)`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [29, 78, 216] },
  });

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'This is a computer-generated demonstration receipt from Poeage TechAcademy360. No real payment was processed.',
    14,
    doc.internal.pageSize.getHeight() - 18
  );
  doc.text(`Crafted By ${BRAND.developerName} — ${BRAND.developerWebsite}`, 14, doc.internal.pageSize.getHeight() - 12);
  doc.save(`${payment.receiptNo}.pdf`);
}

export function downloadCertificatePDF(cert: Certificate, student?: Student, course?: Course) {
  const doc = new jsPDF({ orientation: 'landscape' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Outer frame
  doc.setDrawColor(29, 78, 216);
  doc.setLineWidth(3);
  doc.rect(10, 10, w - 20, h - 20);
  doc.setDrawColor(8, 145, 178);
  doc.setLineWidth(0.8);
  doc.rect(14, 14, w - 28, h - 28);

  doc.setTextColor(23, 38, 60);
  doc.setFontSize(13);
  doc.text(BRAND.demoInstitute.name.toUpperCase(), w / 2, 34, { align: 'center' });

  doc.setTextColor(29, 78, 216);
  doc.setFontSize(28);
  doc.text('CERTIFICATE OF COMPLETION', w / 2, 56, { align: 'center' });

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(11);
  doc.text('THIS DEMONSTRATION CERTIFICATE IS PRESENTED TO', w / 2, 74, { align: 'center' });

  doc.setTextColor(22, 36, 58);
  doc.setFontSize(26);
  doc.text(student?.name ?? cert.studentId, w / 2, 92, { align: 'center' });

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(12);
  doc.text(`for successfully completing the ${cert.type} requirements in`, w / 2, 108, { align: 'center' });

  doc.setTextColor(8, 145, 178);
  doc.setFontSize(20);
  doc.text(course?.name ?? cert.courseId, w / 2, 124, { align: 'center' });

  doc.setTextColor(22, 36, 58);
  doc.setFontSize(11);
  doc.text(
    `Grade: ${cert.grade}   |   Completed: ${formatDate(cert.completionDate)}   |   Issued: ${formatDate(cert.issueDate)}`,
    w / 2,
    142,
    { align: 'center' }
  );

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Certificate Ref: ${cert.certificateNo} (DEMO IDENTIFIER)`, 28, h - 30);
  doc.text(`Authorized Signatory: ${cert.approverName}`, w - 28, h - 30, { align: 'right' });
  doc.text(
    'Note: Generated locally for software demonstration. Does not claim government or third-party vendor accreditation.',
    w / 2,
    h - 19,
    { align: 'center' }
  );
  doc.save(`${cert.certificateNo}.pdf`);
}

export function downloadStudentIdCardPDF(student: Student, courseName?: string, branchName?: string) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [86, 54] });
  doc.setFillColor(23, 38, 60);
  doc.rect(0, 0, 86, 14, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.text(BRAND.demoInstitute.name, 4, 6);
  doc.setFontSize(6);
  doc.text(`DEMO STUDENT ID CARD — ${branchName ?? student.branchId}`, 4, 11);

  doc.setTextColor(22, 36, 58);
  doc.setFontSize(10);
  doc.text(student.name, 4, 24);
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(`ID: ${student.studentId}`, 4, 30);
  doc.text(`Admission: ${student.admissionNo}`, 4, 35);
  doc.text(`Course: ${(courseName ?? 'Enrolled Program').slice(0, 32)}`, 4, 40);
  doc.text(`Mobile: ${student.mobile}`, 4, 45);
  doc.setTextColor(29, 78, 216);
  doc.setFontSize(6);
  doc.text(BRAND.shortName, 4, 51);
  doc.save(`${student.studentId}-ID-Card.pdf`);
}

export function downloadPayslipPDF(payroll: PayrollRecord) {
  const doc = new jsPDF();
  doc.setFillColor(23, 38, 60);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(`${BRAND.demoInstitute.name} — Payslip (DEMO)`, 14, 14);
  doc.setFontSize(9);
  doc.text(`Period: ${payroll.month} | Employee: ${payroll.employeeName} (${payroll.employeeType})`, 14, 22);

  autoTable(doc, {
    startY: 38,
    head: [['Component', 'Amount (INR)']],
    body: [
      ['Base Salary', formatINR(payroll.baseSalaryPaise, true)],
      ['Verified Hourly Earnings', formatINR(payroll.hourlyEarningsPaise, true)],
      ['Allowances', formatINR(payroll.allowancesPaise, true)],
      ['Deductions (Demo)', `- ${formatINR(payroll.deductionsPaise, true)}`],
      ['Net Payable Salary', formatINR(payroll.netSalaryPaise, true)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [29, 78, 216] },
  });
  doc.save(`Payslip-${payroll.employeeId}-${payroll.month}.pdf`);
}

export function downloadTableReportPDF(title: string, headers: string[], rows: (string | number)[][]) {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });
  doc.setTextColor(23, 38, 60);
  doc.setFontSize(14);
  doc.text(title, 14, 16);
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`${BRAND.demoInstitute.name} | ${BRAND.shortName} | DEMO REPORT`, 14, 22);
  autoTable(doc, {
    startY: 28,
    head: [headers],
    body: rows.map((r) => r.map(String)),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [29, 78, 216] },
  });
  doc.save(`${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}
