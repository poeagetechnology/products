import { useLiveQuery } from 'dexie-react-hooks'
import { GraduationCap, ClipboardCheck, Wallet, BookOpen, Briefcase, Users, TrendingUp, Award } from 'lucide-react'
import { db } from '@/database/db'
import { useAppStore } from '@/store/useAppStore'
import { PageHeader } from '@/components/common/PageHeader'
import { KpiCard } from '@/components/common/KpiCard'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatCompactINR, formatINRFromPaise } from '@/utils/format'

export function PortalsPage({ portal }: { portal: 'student' | 'faculty' | 'department' | 'principal' | 'parent' }) {
  const demoStudentId = useAppStore((s) => s.demoStudentId)
  const student = useLiveQuery(() => db.students.get(demoStudentId), [demoStudentId])
  const allStudents = useLiveQuery(() => db.students.toArray(), []) || []
  const faculty = useLiveQuery(() => db.faculty.toArray(), []) || []
  const marks = useLiveQuery(() => (demoStudentId ? db.examMarks.where('studentId').equals(demoStudentId).toArray() : []), [demoStudentId]) || []
  const demands = useLiveQuery(() => (demoStudentId ? db.feeDemands.where('studentId').equals(demoStudentId).toArray() : []), [demoStudentId]) || []
  const issues = useLiveQuery(() => (demoStudentId ? db.bookIssues.where('memberId').equals(demoStudentId).toArray() : []), [demoStudentId]) || []
  const payments = useLiveQuery(() => db.feePayments.toArray(), []) || []

  if (portal === 'student' || portal === 'parent') {
    const outstanding = demands.reduce((s, d) => s + Math.max(0, d.grossAmountPaise - d.waiverPaise - d.scholarshipPaise - d.paidPaise), 0)
    return (
      <div className="space-y-4">
        <PageHeader
          title={portal === 'parent' ? 'Parent / Guardian Portal (Demo)' : 'Student Self-Service Portal (Demo)'}
          subtitle={student ? `${student.fullName} • ${student.registerNumber} • Batch ${student.batch}` : 'Scoped view of linked student record'}
          badge="SCOPED ROLE VIEW"
        />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard title="Current CGPA" value={student ? student.cgpa.toFixed(2) : '—'} subtitle={`Sem ${student?.currentSemester || 1}`} icon={GraduationCap} tone="indigo" />
          <KpiCard title="Attendance" value={student ? `${student.attendancePct.toFixed(1)}%` : '—'} icon={ClipboardCheck} tone="emerald" />
          <KpiCard title="Fee Balance" value={formatINRFromPaise(outstanding)} icon={Wallet} tone="amber" />
          <KpiCard title="Library Books" value={issues.filter((i) => i.status !== 'Returned').length} icon={BookOpen} tone="navy" />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="erp-card p-4">
            <h3 className="text-sm font-bold mb-2">Recent Published Results</h3>
            <div className="space-y-2 text-xs">
              {marks.map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-lg bg-[var(--elevated)] px-3 py-2">
                  <span className="font-numeric">{m.subjectId}</span>
                  <span className="font-numeric font-bold">{m.totalMarks}/100 ({m.grade})</span>
                  <StatusBadge status={m.resultStatus} />
                </div>
              ))}
            </div>
          </div>
          <div className="erp-card p-4">
            <h3 className="text-sm font-bold mb-2">Fee Ledger Summary</h3>
            <div className="space-y-2 text-xs">
              {demands.map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-lg bg-[var(--elevated)] px-3 py-2">
                  <span>{d.category}</span>
                  <span className="font-numeric font-semibold">{formatINRFromPaise(d.grossAmountPaise)}</span>
                  <StatusBadge status={d.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (portal === 'faculty') {
    const fac = faculty[0]
    return (
      <div className="space-y-4">
        <PageHeader title="Faculty Workspace Portal" subtitle={fac ? `${fac.fullName} • ${fac.designation}` : 'Assigned classes, workload, and evaluations'} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard title="Weekly Hours" value={`${fac?.weeklyHours || 16} hrs`} icon={Briefcase} tone="navy" />
          <KpiCard title="Assigned Subjects" value={fac?.assignedSubjectIds.length || 3} icon={BookOpen} tone="indigo" />
          <KpiCard title="Today's Attendance" value={fac?.attendanceToday || 'Present'} icon={ClipboardCheck} tone="emerald" />
          <KpiCard title="Experience" value={`${fac?.experienceYears || 8} yrs`} icon={Award} tone="gold" />
        </div>
      </div>
    )
  }

  const totalCollected = payments.filter((p) => !p.isReversed).reduce((s, p) => s + p.amountPaise, 0) / 100
  return (
    <div className="space-y-4">
      <PageHeader
        title={portal === 'department' ? 'Head of Department Portal' : 'Principal & Management Executive Portal'}
        subtitle="High-level institutional intelligence across enrolment, faculty, attendance, and finance"
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard title="Total Enrolment" value={allStudents.length} icon={Users} tone="navy" />
        <KpiCard title="Faculty Strength" value={faculty.length} icon={Briefcase} tone="indigo" />
        <KpiCard title="Avg Attendance" value={`${(allStudents.reduce((s, st) => s + st.attendancePct, 0) / Math.max(1, allStudents.length)).toFixed(1)}%`} icon={ClipboardCheck} tone="emerald" />
        <KpiCard title="Fee Collections" value={formatCompactINR(totalCollected)} icon={TrendingUp} tone="gold" />
      </div>
    </div>
  )
}
