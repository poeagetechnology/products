import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, CreditCard, Award } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR, formatPct } from '@/utils/format';
import { downloadCertificatePDF, downloadFeeReceiptPDF, downloadStudentIdCardPDF } from '@/services/pdf';
import { calculateAttendancePercentage, checkCompletionEligibility } from '@/services/business';

export function StudentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<'overview' | 'fees' | 'attendance' | 'eligibility' | 'certs'>('overview');

  const student = useLiveQuery(() => (id ? db.students.get(id) : undefined), [id]);
  const enrollments = useLiveQuery(() => (id ? db.enrollments.where('studentId').equals(id).toArray() : []), [id]) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const demands = useLiveQuery(() => (id ? db.feeDemands.where('studentId').equals(id).toArray() : []), [id]) ?? [];
  const payments = useLiveQuery(() => (id ? db.payments.where('studentId').equals(id).toArray() : []), [id]) ?? [];
  const attendance = useLiveQuery(() => (id ? db.attendance.where('studentId').equals(id).toArray() : []), [id]) ?? [];
  const certs = useLiveQuery(() => (id ? db.certificates.where('studentId').equals(id).toArray() : []), [id]) ?? [];
  const attempts = useLiveQuery(() => (id ? db.assessmentAttempts.where('studentId').equals(id).toArray() : []), [id]) ?? [];

  if (!student) {
    return (
      <div className="surface-card p-8 text-center">
        <p className="text-sm text-[var(--text-secondary)]">Student record not found.</p>
        <Link to="/students" className="mt-3 inline-block text-xs font-semibold text-blue-600 hover:underline">
          ← Back to Student Directory
        </Link>
      </div>
    );
  }

  const primaryCourse = courses.find((c) => c.id === enrollments[0]?.courseId);
  const attPct = calculateAttendancePercentage(attendance);
  const latestScorePct = attempts[0]?.percentage ?? null;
  const eligibility = checkCompletionEligibility({
    theoryCompletionPct: enrollments[0]?.theoryProgressPct ?? 0,
    verifiedPracticalHours: enrollments[0]?.practicalHoursVerified ?? 0,
    requiredPracticalHours: primaryCourse?.practicalHours ?? 0,
    attendancePct: attPct,
    minAttendancePct: 75,
    projectEvaluated: true,
    assessmentScorePct: latestScorePct,
    minPassPct: 40,
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
        <Link to="/students" className="inline-flex items-center gap-1 hover:text-blue-600">
          <ArrowLeft className="h-3.5 w-3.5" /> Students
        </Link>
        <span>/</span>
        <span className="font-mono-num">{student.studentId}</span>
      </div>

      <PageHeader
        title={student.name}
        subtitle={`${student.studentId} • ${student.qualification} • ${student.email} • ${student.mobile}`}
        badge={student.academicStatus}
        actions={
          <button
            onClick={() => downloadStudentIdCardPDF(student, primaryCourse?.name)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <CreditCard className="h-4 w-4" />
            Download ID Card PDF
          </button>
        }
      />

      {/* Profile Header Card */}
      <div className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1">
          <div>
            <p className="text-[11px] text-[var(--text-secondary)]">Admission Date</p>
            <p className="font-mono-num text-sm font-semibold">{formatDate(student.admissionDate)}</p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-secondary)]">Attendance</p>
            <p className="font-mono-num text-sm font-semibold">{attPct === null ? 'N/A' : `${attPct}%`}</p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-secondary)]">Outstanding Fees</p>
            <p className="font-mono-num text-sm font-semibold text-amber-600">
              {formatINR(demands.reduce((s, d) => s + d.balancePaise, 0))}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-secondary)]">Career Status</p>
            <StatusBadge status={student.careerStatus} />
          </div>
        </div>
        <div className="rounded-lg border bg-white p-2 shrink-0">
          <QRCodeSVG value={`POEAGE-DEMO:${student.studentId}`} size={56} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b">
        {[
          ['overview', 'Enrollments & Info'],
          ['fees', `Fee Ledger (${demands.length})`],
          ['attendance', `Attendance (${attendance.length})`],
          ['eligibility', 'Completion Eligibility'],
          ['certs', `Certificates (${certs.length})`],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key as typeof tab)}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors ${
              tab === key
                ? 'border-blue-700 text-blue-700 dark:border-sky-400 dark:text-sky-300'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="surface-card p-4 space-y-2.5">
            <h3 className="font-heading text-sm font-bold">Course Enrollments</h3>
            {enrollments.map((e) => {
              const crs = courses.find((c) => c.id === e.courseId);
              return (
                <div key={e.id} className="surface-elevated p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{crs?.name ?? e.courseId}</span>
                    <StatusBadge status={e.status} />
                  </div>
                  <p className="font-mono-num text-xs text-[var(--text-secondary)]">
                    Version {e.courseVersion} • Mode: {e.trainingMode} • Net Fee: {formatINR(e.netFeePaise)}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Theory: {e.theoryProgressPct}% • Verified Practical: {e.practicalHoursVerified} / {crs?.practicalHours ?? 0} hrs ({formatPct(e.practicalHoursVerified, crs?.practicalHours ?? 0)})
                  </p>
                </div>
              );
            })}
          </div>
          <div className="surface-card p-4 space-y-2">
            <h3 className="font-heading text-sm font-bold">Personal & Guardian Details</h3>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <dt className="text-[var(--text-secondary)]">DOB</dt><dd>{formatDate(student.dob)}</dd>
              <dt className="text-[var(--text-secondary)]">Occupation</dt><dd>{student.occupation}</dd>
              <dt className="text-[var(--text-secondary)]">Address</dt><dd>{student.address}</dd>
              <dt className="text-[var(--text-secondary)]">Guardian</dt><dd>{student.guardianName ?? '—'}</dd>
              <dt className="text-[var(--text-secondary)]">Guardian Phone</dt><dd>{student.guardianPhone ?? '—'}</dd>
            </dl>
          </div>
        </div>
      )}

      {tab === 'fees' && (
        <div className="space-y-4">
          <div className="surface-card p-4">
            <h3 className="font-heading text-sm font-bold mb-3">Fee Demands & Installments</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b bg-[var(--bg-elevated)]">
                  <tr>
                    <th className="p-2">Invoice</th><th className="p-2">Description</th><th className="p-2">Due</th>
                    <th className="p-2">Net</th><th className="p-2">Paid</th><th className="p-2">Balance</th><th className="p-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {demands.map((d) => (
                    <tr key={d.id}>
                      <td className="p-2 font-mono-num font-semibold">{d.demandNo}</td>
                      <td className="p-2">{d.description}</td>
                      <td className="p-2 font-mono-num">{formatDate(d.dueDate)}</td>
                      <td className="p-2 font-mono-num">{formatINR(d.netAmountPaise)}</td>
                      <td className="p-2 font-mono-num text-emerald-600">{formatINR(d.paidAmountPaise)}</td>
                      <td className="p-2 font-mono-num font-semibold">{formatINR(d.balancePaise)}</td>
                      <td className="p-2"><StatusBadge status={d.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="surface-card p-4">
            <h3 className="font-heading text-sm font-bold mb-3">Payment Receipts</h3>
            <div className="space-y-2">
              {payments.map((p) => (
                <div key={p.id} className="surface-elevated flex items-center justify-between p-2.5 text-xs">
                  <div>
                    <span className="font-mono-num font-semibold">{p.receiptNo}</span>
                    <span className="ml-2 text-[var(--text-secondary)]">{formatDate(p.paymentDate)} • {p.method}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num font-bold text-emerald-600">{formatINR(p.amountPaise, true)}</span>
                    <button
                      onClick={() => downloadFeeReceiptPDF(p, student, primaryCourse?.name)}
                      className="rounded border px-2 py-1 text-[11px] hover:border-blue-400"
                    >
                      PDF Receipt
                    </button>
                  </div>
                </div>
              ))}
              {payments.length === 0 && <p className="text-xs text-[var(--text-secondary)]">No recorded payments yet.</p>}
            </div>
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="surface-card p-4 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b bg-[var(--bg-elevated)]">
              <tr><th className="p-2">Date</th><th className="p-2">Type</th><th className="p-2">Verified Minutes</th><th className="p-2">Status</th></tr>
            </thead>
            <tbody className="divide-y">
              {attendance.slice(0, 30).map((a) => (
                <tr key={a.id}>
                  <td className="p-2 font-mono-num">{formatDate(a.date)}</td>
                  <td className="p-2">{a.sessionType}</td>
                  <td className="p-2 font-mono-num">{a.verifiedMinutes} min</td>
                  <td className="p-2"><StatusBadge status={a.status} /></td>
                </tr>
              ))}
              {attendance.length === 0 && (
                <tr><td colSpan={4} className="p-6 text-center text-[var(--text-secondary)]">No attendance records yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'eligibility' && (
        <div className="surface-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-sm font-bold">Course Completion Eligibility Checklist</h3>
            <StatusBadge status={eligibility.eligible ? 'Completed' : 'Pending'} />
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Learning competency is evaluated independently from financial clearance.
          </p>
          <div className="space-y-2">
            {eligibility.checks.map((c) => (
              <div key={c.label} className="surface-elevated flex items-center justify-between p-2.5 text-xs">
                <span className="font-medium">{c.label}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-[var(--text-secondary)]">{c.detail}</span>
                  <StatusBadge status={c.passed ? 'Approved' : 'Pending'} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'certs' && (
        <div className="surface-card p-4 space-y-2">
          {certs.map((c) => (
            <div key={c.id} className="surface-elevated flex items-center justify-between p-3 text-xs">
              <div>
                <p className="font-mono-num font-semibold">{c.certificateNo}</p>
                <p className="text-[var(--text-secondary)]">{c.type} • Grade {c.grade} • Issued {formatDate(c.issueDate)}</p>
              </div>
              <button
                onClick={() => downloadCertificatePDF(c, student, courses.find((cr) => cr.id === c.courseId))}
                className="inline-flex items-center gap-1 rounded bg-blue-700 px-3 py-1.5 text-[11px] font-semibold text-white"
              >
                <Award className="h-3.5 w-3.5" />
                PDF
              </button>
            </div>
          ))}
          {certs.length === 0 && <p className="text-xs text-[var(--text-secondary)]">No certificates issued for this student yet.</p>}
        </div>
      )}
    </div>
  );
}
