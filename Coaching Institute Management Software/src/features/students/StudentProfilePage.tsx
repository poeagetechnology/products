import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Download } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { formatDate, formatINR, formatPercent } from '@/utils/format';
import { calculateAttendancePercentage } from '@/services/business.service';
import { generateFeeReceiptPDF } from '@/services/export.service';

export function StudentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<'overview' | 'attendance' | 'exams' | 'fees' | 'certificates'>('overview');

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const student = await db.students.get(id);
    if (!student) return null;
    const [enrolments, courses, batches, attendance, attempts, tests, demands, payments, certificates, settings, branches] = await Promise.all([
      db.enrolments.where('studentId').equals(id).toArray(),
      db.courses.toArray(),
      db.batches.toArray(),
      db.attendance.where('studentId').equals(id).toArray(),
      db.testAttempts.where('studentId').equals(id).toArray(),
      db.tests.toArray(),
      db.feeDemands.where('studentId').equals(id).toArray(),
      db.payments.where('studentId').equals(id).toArray(),
      db.certificates.where('studentId').equals(id).toArray(),
      db.settings.get('default'),
      db.branches.toArray(),
    ]);
    return { student, enrolments, courses, batches, attendance, attempts, tests, demands, payments, certificates, settings, branches };
  }, [id]);

  if (data === undefined) return <div className="py-12 text-center text-sm text-[var(--text-secondary)]">Loading student profile…</div>;
  if (data === null) return <div className="py-12 text-center text-sm">Student record not found. <Link to="/students" className="text-[var(--primary)] underline">Back to Directory</Link></div>;

  const { student, enrolments, courses, batches, attendance, attempts, tests, demands, payments, certificates, settings, branches } = data;
  const attPct = calculateAttendancePercentage(attendance);
  const totalNet = demands.reduce((s, d) => s + d.netAmountPaise, 0);
  const totalPaid = payments.filter((p) => !p.reversed).reduce((s, p) => s + p.amountPaise, 0);
  const balance = Math.max(0, totalNet - totalPaid);

  return (
    <div className="space-y-4">
      <PageHeader
        title={student.name}
        description={`${student.studentNo} • ${branches.find((b) => b.id === student.branchId)?.name ?? ''} • Admitted ${formatDate(student.admissionDate)}`}
        badge={<StatusBadge status={student.status} />}
        actions={<Link to="/students"><Button variant="outline" size="sm"><ArrowLeft className="h-3.5 w-3.5" />Directory</Button></Link>}
      />

      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-color)] pb-2">
        {(['overview', 'attendance', 'exams', 'fees', 'certificates'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
              tab === t ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--surface)]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="card-surface space-y-2 p-4 text-xs md:col-span-2">
            <h3 className="font-display text-sm font-bold">Personal & Guardian Information</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <div><span className="text-[var(--text-secondary)]">Phone:</span> {student.phone}</div>
              <div><span className="text-[var(--text-secondary)]">Email:</span> {student.email}</div>
              <div><span className="text-[var(--text-secondary)]">Guardian:</span> {student.guardianName} ({student.guardianRelation})</div>
              <div><span className="text-[var(--text-secondary)]">Guardian Phone:</span> {student.guardianPhone}</div>
              <div><span className="text-[var(--text-secondary)]">Target Exam:</span> {student.targetExam}</div>
              <div><span className="text-[var(--text-secondary)]">Counsellor:</span> {student.assignedCounsellor}</div>
            </div>
            <h3 className="pt-3 font-display text-sm font-bold">Course Enrolments</h3>
            {enrolments.map((e) => (
              <div key={e.id} className="flex items-center justify-between rounded-lg border border-[var(--border-color)] p-2.5">
                <div>
                  <div className="font-semibold">{courses.find((c) => c.id === e.courseId)?.name ?? e.courseId}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">Batch: {batches.find((b) => b.id === e.batchId)?.code ?? e.batchId} • {e.learningMode}</div>
                </div>
                <StatusBadge status={e.status} />
              </div>
            ))}
          </div>
          <div className="card-surface space-y-3 p-4">
            <h3 className="font-display text-sm font-bold">Quick Snapshot</h3>
            <div className="rounded-lg bg-[var(--bg)] p-3"><div className="text-[11px] text-[var(--text-secondary)]">Attendance</div><div className="font-num text-xl font-bold">{formatPercent(attPct)}</div></div>
            <div className="rounded-lg bg-[var(--bg)] p-3"><div className="text-[11px] text-[var(--text-secondary)]">Tests Attempted</div><div className="font-num text-xl font-bold">{attempts.length}</div></div>
            <div className="rounded-lg bg-[var(--bg)] p-3"><div className="text-[11px] text-[var(--text-secondary)]">Fee Balance</div><div className="font-num text-xl font-bold text-[#DC2626]">{formatINR(balance)}</div></div>
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-color)] bg-[var(--bg)]/60"><tr><th className="px-4 py-2.5">Date</th><th className="px-4 py-2.5">Batch</th><th className="px-4 py-2.5">Status</th></tr></thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {attendance.map((a) => (
                <tr key={a.id}><td className="px-4 py-2">{formatDate(a.date)}</td><td className="px-4 py-2">{batches.find((b) => b.id === a.batchId)?.code ?? a.batchId}</td><td className="px-4 py-2"><StatusBadge status={a.status} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'exams' && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-color)] bg-[var(--bg)]/60"><tr><th className="px-4 py-2.5">Test</th><th className="px-4 py-2.5">Marks</th><th className="px-4 py-2.5">Accuracy</th><th className="px-4 py-2.5">Status</th></tr></thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {attempts.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2 font-medium">{tests.find((t) => t.id === a.testId)?.name ?? a.testId}</td>
                  <td className="font-num px-4 py-2">{a.obtainedMarks ?? '—'} / {a.maxMarks}</td>
                  <td className="font-num px-4 py-2">{formatPercent(a.accuracyPercent)}</td>
                  <td className="px-4 py-2"><StatusBadge status={a.resultStatus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'fees' && (
        <div className="space-y-4">
          <div className="card-surface overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg)]/60"><tr><th className="px-4 py-2.5">Invoice</th><th className="px-4 py-2.5">Description</th><th className="px-4 py-2.5">Net</th><th className="px-4 py-2.5">Paid</th><th className="px-4 py-2.5">Status</th></tr></thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {demands.map((d) => (
                  <tr key={d.id}>
                    <td className="font-num px-4 py-2 font-semibold">{d.invoiceNo}</td>
                    <td className="px-4 py-2">{d.description}</td>
                    <td className="font-num px-4 py-2">{formatINR(d.netAmountPaise)}</td>
                    <td className="font-num px-4 py-2">{formatINR(d.paidAmountPaise)}</td>
                    <td className="px-4 py-2"><StatusBadge status={d.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card-surface p-4">
            <h3 className="mb-2 font-display text-sm font-bold">Payment Receipts</h3>
            <div className="space-y-2">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg border border-[var(--border-color)] p-2.5 text-xs">
                  <div><span className="font-num font-semibold">{p.receiptNo}</span> • {formatDate(p.paymentDate)} • {p.method}</div>
                  <div className="flex items-center gap-3">
                    <span className="font-num font-bold text-emerald-600">{formatINR(p.amountPaise)}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const dem = demands.find((d) => d.id === p.feeDemandId);
                        if (dem && settings) generateFeeReceiptPDF({ settings, student, demand: dem, payment: p });
                      }}
                    >
                      <Download className="h-3.5 w-3.5" /> PDF
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'certificates' && (
        <div className="card-surface p-4 text-xs">
          {certificates.length === 0 ? 'No certificates issued yet for this student.' : certificates.map((c) => (
            <div key={c.id} className="flex items-center justify-between border-b border-[var(--border-color)] py-2 last:border-0">
              <span>{c.certificateNo} • {c.type}</span>
              <StatusBadge status={c.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
