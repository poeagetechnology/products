import { useLiveQuery } from 'dexie-react-hooks';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/common/Button';
import { exportTablePDF, exportToCSV, exportToExcel } from '@/services/export.service';
import { formatINR } from '@/utils/format';

export function ReportsPage() {
  const data = useLiveQuery(async () => {
    const [enquiries, students, batches, feeDemands, payments, expenses, attempts, branches, courses] = await Promise.all([
      db.enquiries.toArray(),
      db.students.toArray(),
      db.batches.toArray(),
      db.feeDemands.toArray(),
      db.payments.toArray(),
      db.expenses.toArray(),
      db.testAttempts.toArray(),
      db.branches.toArray(),
      db.courses.toArray(),
    ]);
    return { enquiries, students, batches, feeDemands, payments, expenses, attempts, branches, courses };
  }, []);

  if (!data) return <div className="py-12 text-center text-sm text-[var(--text-secondary)]">Preparing report centre…</div>;

  const reports = [
    {
      title: 'Admission & Enquiry Summary',
      category: 'Admissions',
      desc: `${data.enquiries.length} enquiries across lead sources and pipeline stages.`,
      build: () => data.enquiries.map((e) => ({ EnquiryNo: e.enquiryNo, Student: e.studentName, Source: e.leadSource, Stage: e.stage, Status: e.status, Counsellor: e.assignedCounsellor })),
    },
    {
      title: 'Student Roster Report',
      category: 'Students',
      desc: `${data.students.length} fictional students with branch and status details.`,
      build: () => data.students.map((s) => ({ StudentID: s.studentNo, Name: s.name, Phone: s.phone, Branch: data.branches.find((b) => b.id === s.branchId)?.city ?? '', AdmissionDate: s.admissionDate, Status: s.status })),
    },
    {
      title: 'Financial Collection Summary',
      category: 'Finance',
      desc: `${data.payments.length} fee receipts totaling ${formatINR(data.payments.filter((p) => !p.reversed).reduce((s, p) => s + p.amountPaise, 0))}.`,
      build: () => data.payments.map((p) => ({ ReceiptNo: p.receiptNo, Date: p.paymentDate, Method: p.method, AmountINR: (p.amountPaise / 100).toFixed(2), Ref: p.transactionRef })),
    },
    {
      title: 'Branch Performance Report',
      category: 'Executive',
      desc: 'Consolidated students, collections, and expenses per branch.',
      build: () =>
        data.branches.map((b) => ({
          Branch: b.name,
          Students: data.students.filter((s) => s.branchId === b.id).length,
          Batches: data.batches.filter((x) => x.branchId === b.id).length,
          CollectedINR: (data.payments.filter((p) => !p.reversed && p.branchId === b.id).reduce((s, p) => s + p.amountPaise, 0) / 100).toFixed(2),
          ExpensesINR: (data.expenses.filter((e) => e.status !== 'Reversed' && e.branchId === b.id).reduce((s, e) => s + e.amountPaise, 0) / 100).toFixed(2),
        })),
    },
    {
      title: 'Examination Results Export',
      category: 'Academics',
      desc: `${data.attempts.length} evaluated test attempts with score % and accuracy.`,
      build: () => data.attempts.map((a) => ({ AttemptID: a.id, StudentID: a.studentId, TestID: a.testId, Marks: `${a.obtainedMarks ?? 0}/${a.maxMarks}`, ScorePct: a.scorePercent ?? 0, AccuracyPct: a.accuracyPercent ?? 0, Status: a.resultStatus })),
    },
    {
      title: 'Operating Expenses Report',
      category: 'Finance',
      desc: `${data.expenses.length} recorded expense vouchers across categories.`,
      build: () => data.expenses.map((e) => ({ Voucher: e.voucherNo, Date: e.date, Category: e.category, Vendor: e.vendor, AmountINR: (e.amountPaise / 100).toFixed(2), Status: e.status })),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Report Centre" description="Generate real CSV, Excel, and PDF reports directly from live IndexedDB records." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {reports.map((rep) => (
          <div key={rep.title} className="card-surface flex flex-col justify-between p-4">
            <div>
              <span className="rounded bg-[var(--primary)]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--primary)]">{rep.category}</span>
              <h3 className="mt-2 font-display text-sm font-bold text-[var(--text-primary)]">{rep.title}</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{rep.desc}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[var(--border-color)] pt-3">
              <Button variant="outline" size="sm" onClick={() => exportToCSV(rep.build(), rep.title.toLowerCase().replace(/\s+/g, '-'))}>
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => exportToExcel(rep.build(), rep.title.toLowerCase().replace(/\s+/g, '-'))}>
                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  const rows = rep.build();
                  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
                  exportTablePDF({
                    title: rep.title,
                    subtitle: rep.desc,
                    headers,
                    rows: rows.map((r) => headers.map((h) => String((r as any)[h] ?? ''))),
                    filename: rep.title.toLowerCase().replace(/\s+/g, '-'),
                  });
                }}
              >
                <FileText className="h-3.5 w-3.5" /> PDF
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
