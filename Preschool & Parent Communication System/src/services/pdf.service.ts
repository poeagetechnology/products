import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BRAND_CONFIG } from '@/config/brand';
import { formatDate, formatINRFromPaise } from '@/utils/format';
import type {
  Child,
  DailyReport,
  FeeDemand,
  PaymentRecord,
  PayrollRecord,
  StaffMember,
  DevelopmentObservation,
} from '@/types';

function addBrandHeader(doc: jsPDF, title: string, subtitle?: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  // Header banner
  doc.setFillColor(39, 125, 118); // Primary Teal #277D76
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(BRAND_CONFIG.demoInstitutionName, 14, 12);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`${BRAND_CONFIG.productShortName}  |  ${BRAND_CONFIG.productTagline}`, 14, 19);

  // DEMO badge
  doc.setFillColor(232, 199, 108);
  doc.roundedRect(pageWidth - 36, 8, 22, 8, 2, 2, 'F');
  doc.setTextColor(36, 54, 47);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('DEMO', pageWidth - 25, 13.5, { align: 'center' });

  doc.setTextColor(36, 54, 47);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 38);

  if (subtitle) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(105, 121, 111);
    doc.text(subtitle, 14, 44);
  }
}

function addBrandFooter(doc: jsPDF) {
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setDrawColor(221, 232, 224);
  doc.line(14, pageHeight - 16, pageWidth - 14, pageHeight - 16);
  doc.setFontSize(7.5);
  doc.setTextColor(105, 121, 111);
  doc.text(
    `Generated locally on ${new Date().toLocaleString()} · DEMONSTRATION RECORD ONLY (Not for real safeguarding or statutory use) · Crafted By ${BRAND_CONFIG.developerName}`,
    14,
    pageHeight - 10
  );
}

export function generateDailyReportPDF(child: Child, report: DailyReport, classroomName: string) {
  const doc = new jsPDF();
  addBrandHeader(
    doc,
    'Daily Child Care Report',
    `${child.displayName} (${child.childCode})  ·  ${classroomName}  ·  ${formatDate(report.date)}`
  );

  autoTable(doc, {
    startY: 50,
    head: [['Section', 'Recorded Observation']],
    body: [
      ['Attendance', report.attendanceSummary || 'Not recorded.'],
      ['Meals & Snacks', report.mealsSummary || 'Not recorded.'],
      ['Rest & Nap', report.napSummary || 'Not recorded.'],
      ['Learning Activities', report.learningSummary || 'Not recorded.'],
      ['Mood Observation', report.moodSummary || 'Not recorded.'],
      ['Teacher Summary', report.teacherSummary || 'Not recorded.'],
      ['Report Status', report.status.replace('_', ' ').toUpperCase()],
    ],
    headStyles: { fillColor: [39, 125, 118] },
    styles: { fontSize: 9.5, cellPadding: 4 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 48 } },
  });

  addBrandFooter(doc);
  doc.save(`Daily-Report-${child.childCode}-${report.date}.pdf`);
}

export function generateFeeReceiptPDF(child: Child, payment: PaymentRecord, demand?: FeeDemand) {
  const doc = new jsPDF();
  addBrandHeader(
    doc,
    'Fee Payment Receipt (DEMO)',
    `Receipt No: ${payment.receiptNumber}  ·  Date: ${formatDate(payment.paymentDate)}`
  );

  autoTable(doc, {
    startY: 50,
    head: [['Field', 'Details']],
    body: [
      ['Child Reference', `${child.displayName} (${child.childCode})`],
      ['Fee Description', demand?.description ?? 'Preschool Fee Payment'],
      ['Invoice Reference', demand?.invoiceNumber ?? '—'],
      ['Amount Paid', formatINRFromPaise(payment.amountPaise)],
      ['Payment Method', payment.method],
      ['Transaction Ref (Demo)', payment.reference],
      ['Collected By', payment.collectedBy],
      ['Notes', payment.notes || 'Demonstration receipt only. No real payment processed.'],
    ],
    headStyles: { fillColor: [40, 84, 75] },
    styles: { fontSize: 9.5, cellPadding: 4 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 55 } },
  });

  if (demand) {
    const net = Math.max(0, demand.grossAmountPaise - demand.discountPaise - demand.waiverPaise);
    const bal = Math.max(0, net - demand.paidAmountPaise);
    const y = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(10);
    doc.setTextColor(36, 54, 47);
    doc.setFont('helvetica', 'bold');
    doc.text(`Remaining Balance on Invoice: ${formatINRFromPaise(bal)}`, 14, y);
  }

  addBrandFooter(doc);
  doc.save(`Fee-Receipt-${payment.receiptNumber}.pdf`);
}

export function generateChildIdCardPDF(child: Child, classroomName: string, programName: string) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [110, 72] });
  doc.setFillColor(39, 125, 118);
  doc.rect(0, 0, 110, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(BRAND_CONFIG.demoInstitutionName, 6, 8);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('DEMO CHILD ID CARD — Not proof of identity for real handover', 6, 14);

  doc.setTextColor(36, 54, 47);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(child.displayName, 6, 30);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Child ID: ${child.childCode}`, 6, 37);
  doc.text(`Program: ${programName}`, 6, 43);
  doc.text(`Classroom: ${classroomName}`, 6, 49);
  doc.text(`Schedule: ${child.careSchedule}`, 6, 55);

  doc.setFillColor(248, 250, 247);
  doc.setDrawColor(221, 232, 224);
  doc.roundedRect(76, 24, 28, 28, 2, 2, 'FD');
  doc.setFontSize(7);
  doc.setTextColor(105, 121, 111);
  doc.text('DEMO REF', 90, 38, { align: 'center' });
  doc.text(child.childCode, 90, 43, { align: 'center' });

  doc.setFontSize(6.5);
  doc.text(`Crafted By ${BRAND_CONFIG.developerName} · ${BRAND_CONFIG.productShortName}`, 6, 66);
  doc.save(`Child-ID-${child.childCode}.pdf`);
}

export function generateProgressReportPDF(
  child: Child,
  classroomName: string,
  observations: DevelopmentObservation[]
) {
  const doc = new jsPDF();
  addBrandHeader(
    doc,
    'Qualitative Development Progress Report',
    `${child.displayName} (${child.childCode})  ·  ${classroomName}  ·  Session ${BRAND_CONFIG.defaultAcademicSession}`
  );

  doc.setFontSize(9);
  doc.setTextColor(105, 121, 111);
  doc.text(
    'Note: Observational records reflect participation in classroom contexts only. No competitive grades or clinical scores are assigned.',
    14,
    50
  );

  autoTable(doc, {
    startY: 56,
    head: [['Date', 'Learning Area', 'Observation Context', 'Educator Observation', 'Recorded Status']],
    body:
      observations.length > 0
        ? observations.map((o) => [
            formatDate(o.date),
            o.learningArea,
            o.activityContext,
            o.factualObservation,
            o.category,
          ])
        : [['—', '—', '—', 'No observations recorded yet.', 'Not Yet Observed']],
    headStyles: { fillColor: [136, 117, 199] },
    styles: { fontSize: 8.5, cellPadding: 3 },
  });

  addBrandFooter(doc);
  doc.save(`Progress-Report-${child.childCode}.pdf`);
}

export function generatePayslipPDF(staff: StaffMember, record: PayrollRecord) {
  const doc = new jsPDF();
  addBrandHeader(
    doc,
    'Staff Payslip (DEMO)',
    `${staff.name} (${staff.staffCode})  ·  ${staff.role}  ·  ${record.monthLabel}`
  );

  autoTable(doc, {
    startY: 50,
    head: [['Component', 'Amount (INR)']],
    body: [
      ['Basic Salary', formatINRFromPaise(record.basicPaise)],
      ['Allowances', formatINRFromPaise(record.allowancesPaise)],
      ['Approved Deductions (Demo)', `- ${formatINRFromPaise(record.deductionsPaise)}`],
      ['Net Pay', formatINRFromPaise(record.netPayPaise)],
      ['Status', record.status.toUpperCase()],
      ['Payment Reference', record.paymentRef ?? 'Pending'],
    ],
    headStyles: { fillColor: [39, 125, 118] },
    styles: { fontSize: 10, cellPadding: 4.5 },
  });

  addBrandFooter(doc);
  doc.save(`Payslip-${staff.staffCode}-${record.monthLabel.replace(/\s+/g, '-')}.pdf`);
}

export function generateOperationsTablePDF(title: string, columns: string[], rows: (string | number)[][], filename: string) {
  const doc = new jsPDF({ orientation: 'landscape' });
  addBrandHeader(doc, title, `Exported from ${BRAND_CONFIG.productShortName}`);
  autoTable(doc, {
    startY: 50,
    head: [columns],
    body: rows.map((r) => r.map(String)),
    headStyles: { fillColor: [39, 125, 118] },
    styles: { fontSize: 8, cellPadding: 2.5 },
  });
  addBrandFooter(doc);
  doc.save(filename);
}
