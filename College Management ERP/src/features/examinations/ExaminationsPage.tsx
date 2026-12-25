import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { ColumnDef } from '@tanstack/react-table'
import { FileSpreadsheet, CheckCircle2, AlertTriangle, Printer, Award } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { computeMarkOutcome } from '@/services/grading.service'
import { generateHallTicketPDF } from '@/services/document.service'
import { PageHeader } from '@/components/common/PageHeader'
import { KpiCard } from '@/components/common/KpiCard'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDate } from '@/utils/format'
import type { Examination, ExamSchedule, ExamMark, ArrearRecord } from '@/types/erp'

export function ExaminationsPage({
  mode = 'dashboard',
}: {
  mode?: 'dashboard' | 'schedule' | 'registration' | 'hall-tickets' | 'marks' | 'results' | 'arrears'
}) {
  const exams = useLiveQuery(() => db.examinations.toArray(), []) || []
  const schedules = useLiveQuery(() => db.examSchedules.toArray(), []) || []
  const marks = useLiveQuery(() => db.examMarks.limit(400).toArray(), []) || []
  const arrears = useLiveQuery(() => db.arrears.toArray(), []) || []
  const students = useLiveQuery(() => db.students.toArray(), []) || []
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) || []
  const departments = useLiveQuery(() => db.departments.toArray(), []) || []

  const stuMap = useMemo(() => Object.fromEntries(students.map((s) => [s.id, s])), [students])
  const subMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects])
  const deptMap = useMemo(() => Object.fromEntries(departments.map((d) => [d.id, d])), [departments])

  const [selectedHtStudent, setSelectedHtStudent] = useState('stu-0001')

  const passCount = marks.filter((m) => m.resultStatus === 'Pass').length
  const passPct = marks.length ? ((passCount / marks.length) * 100).toFixed(1) : '0.0'

  const handleQuickMarkUpdate = async (m: ExamMark, newExternal: number) => {
    const out = computeMarkOutcome({
      internalMarks: m.internalMarks,
      externalMarks: Math.max(0, Math.min(60, newExternal)),
      maxMarks: 100,
      minExternalPass: 24,
      minTotalPass: 50,
    })
    await db.examMarks.update(m.id, {
      externalMarks: newExternal,
      totalMarks: out.totalMarks,
      grade: out.grade,
      gradePoint: out.gradePoint,
      resultStatus: out.resultStatus,
    })
    toast.success(`Updated marks → ${out.totalMarks} (${out.grade})`)
  }

  const handlePublishAll = async () => {
    const pending = marks.filter((m) => m.approvalStatus !== 'Published')
    for (const m of pending.slice(0, 50)) {
      await db.examMarks.update(m.id, { approvalStatus: 'Published' })
    }
    toast.success(`Published ${Math.min(50, pending.length)} approved examination result records!`)
  }

  if (mode === 'hall-tickets') {
    const stu = stuMap[selectedHtStudent] || students[0]
    return (
      <div className="space-y-4">
        <PageHeader
          title="Hall Ticket Generation"
          subtitle="Download demonstration hall tickets with exam schedules and eligibility verification"
          actions={
            stu && (
              <button
                type="button"
                onClick={() => generateHallTicketPDF(stu, schedules.slice(0, 6), subMap, 'End Semester Exam 2026', deptMap[stu.departmentId]?.name || '')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#193B60] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" /> Download Hall Ticket PDF
              </button>
            )
          }
        />
        <div className="erp-card p-4 space-y-3">
          <label className="text-xs font-medium text-[var(--text-secondary)]">Select Candidate:</label>
          <select value={selectedHtStudent} onChange={(e) => setSelectedHtStudent(e.target.value)} className="w-full max-w-md rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs">
            {students.slice(0, 100).map((s) => (
              <option key={s.id} value={s.id}>{s.registerNumber} — {s.fullName} (Att: {s.attendancePct.toFixed(1)}%)</option>
            ))}
          </select>
          {stu && (
            <div className="mt-4 rounded-xl border border-[var(--border)] p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-bold text-sm">{stu.fullName} ({stu.registerNumber})</p>
                <StatusBadge status={stu.attendancePct >= 75 ? 'Approved' : 'Pending'} />
              </div>
              <p className="text-[var(--text-secondary)]">{deptMap[stu.departmentId]?.name} • Semester {stu.currentSemester} • Attendance {stu.attendancePct.toFixed(1)}%</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  if (mode === 'schedule' || mode === 'registration') {
    const cols: ColumnDef<ExamSchedule, any>[] = [
      { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(i.getValue()) },
      { id: 'time', header: 'Timing', cell: ({ row }) => `${row.original.startTime}–${row.original.endTime}` },
      { id: 'sub', header: 'Subject', cell: ({ row }) => subMap[row.original.subjectId]?.name || '-' },
      { accessorKey: 'semester', header: 'Sem', cell: (i) => `Sem ${i.getValue()}` },
      { accessorKey: 'roomNo', header: 'Exam Hall', cell: (i) => <span className="font-numeric font-semibold">{i.getValue()}</span> },
      { accessorKey: 'invigilatorName', header: 'Invigilator' },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title={mode === 'registration' ? 'Exam Registration & Seating Allocation' : 'Examination Schedule'} subtitle="Timetable, halls, and invigilator assignments" />
        <DataTable data={schedules} columns={cols} searchPlaceholder="Search hall, subject, invigilator..." exportFilename="poeage-exam-schedule" />
      </div>
    )
  }

  if (mode === 'marks' || mode === 'results') {
    const cols: ColumnDef<ExamMark, any>[] = [
      { id: 'stu', header: 'Student', cell: ({ row }) => stuMap[row.original.studentId]?.fullName || row.original.studentId },
      { id: 'sub', header: 'Subject', cell: ({ row }) => subMap[row.original.subjectId]?.code || '-' },
      { accessorKey: 'internalMarks', header: 'Int (40)', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      {
        accessorKey: 'externalMarks',
        header: 'Ext (60)',
        cell: ({ row }) =>
          mode === 'marks' ? (
            <input
              type="number"
              min={0}
              max={60}
              defaultValue={row.original.externalMarks}
              onBlur={(e) => {
                const val = Number(e.target.value)
                if (val !== row.original.externalMarks) handleQuickMarkUpdate(row.original, val)
              }}
              className="w-16 rounded border border-[var(--border)] bg-[var(--elevated)] px-1.5 py-0.5 font-numeric text-xs"
            />
          ) : <span className="font-numeric">{row.original.externalMarks}</span>,
      },
      { accessorKey: 'totalMarks', header: 'Total', cell: (i) => <span className="font-numeric font-bold">{i.getValue()}</span> },
      { accessorKey: 'grade', header: 'Grade', cell: (i) => <span className="font-numeric font-bold text-indigo-600">{i.getValue()}</span> },
      { accessorKey: 'resultStatus', header: 'Result', cell: (i) => <StatusBadge status={i.getValue()} /> },
      { accessorKey: 'approvalStatus', header: 'Workflow', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader
          title={mode === 'marks' ? 'Spreadsheet Marks Entry' : 'Results Processing & Publication'}
          subtitle={mode === 'marks' ? 'Edit external marks inline; grades auto-recalculate using CBCS scale' : 'Review computed grades, SGPA/CGPA, and publish approved results'}
          actions={
            mode === 'results' && (
              <button type="button" onClick={handlePublishAll} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white cursor-pointer">
                <CheckCircle2 className="h-3.5 w-3.5" /> Publish Approved Results
              </button>
            )
          }
        />
        <DataTable data={marks} columns={cols} searchPlaceholder="Search student, subject, grade..." exportFilename="poeage-exam-results" />
      </div>
    )
  }

  if (mode === 'arrears') {
    const cols: ColumnDef<ArrearRecord, any>[] = [
      { id: 'stu', header: 'Student', cell: ({ row }) => stuMap[row.original.studentId]?.fullName || row.original.studentId },
      { accessorKey: 'subjectCode', header: 'Code', cell: (i) => <span className="font-numeric font-bold">{i.getValue()}</span> },
      { accessorKey: 'subjectName', header: 'Subject' },
      { accessorKey: 'originalSemester', header: 'Sem', cell: (i) => `Sem ${i.getValue()}` },
      { accessorKey: 'attempt', header: 'Attempt', cell: (i) => `#${i.getValue()}` },
      { accessorKey: 'lastMarks', header: 'Last Marks', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Arrear & Supplementary Examination Tracking" subtitle="Track failed subjects, exam attempts, and clearance status" />
        <DataTable data={arrears} columns={cols} searchPlaceholder="Search arrear records..." exportFilename="poeage-arrears" />
      </div>
    )
  }

  const examCols: ColumnDef<Examination, any>[] = [
    { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-numeric font-medium">{i.getValue()}</span> },
    { accessorKey: 'name', header: 'Examination Session', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { accessorKey: 'examType', header: 'Type' },
    { accessorKey: 'semester', header: 'Sem', cell: (i) => `Sem ${i.getValue()}` },
    { accessorKey: 'startDate', header: 'Start', cell: (i) => formatDate(i.getValue()) },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
  ]

  return (
    <div className="space-y-4">
      <PageHeader title="Examination Control Dashboard" subtitle="Sessions, marks processing, pass analytics, and arrears" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard title="Exam Sessions" value={exams.length} icon={FileSpreadsheet} tone="navy" />
        <KpiCard title="Pass Percentage" value={`${passPct}%`} icon={Award} tone="emerald" />
        <KpiCard title="Active Arrears" value={arrears.length} icon={AlertTriangle} tone="rose" />
        <KpiCard title="Published Sessions" value={exams.filter((e) => e.status === 'Published').length} icon={CheckCircle2} tone="indigo" />
      </div>
      <DataTable data={exams} columns={examCols} searchPlaceholder="Search exams..." exportFilename="poeage-examinations" />
    </div>
  )
}
