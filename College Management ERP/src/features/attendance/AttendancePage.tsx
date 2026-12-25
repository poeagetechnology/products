import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { ColumnDef } from '@tanstack/react-table'
import { CheckCheck, Save, AlertTriangle, ClipboardCheck } from 'lucide-react'
import { toast } from 'sonner'
import { db, logActivity } from '@/database/db'
import { hasDuplicateAttendanceSession } from '@/services/attendance.service'
import { useAppStore } from '@/store/useAppStore'
import { ROLE_MAP } from '@/config/roles'
import type { AttendanceSession, AttendanceStatus, Student } from '@/types/erp'
import { PageHeader } from '@/components/common/PageHeader'
import { KpiCard } from '@/components/common/KpiCard'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDate, generateId } from '@/utils/format'

export function AttendancePage({ mode = 'mark' }: { mode?: 'mark' | 'register' | 'reports' }) {
  const activeRole = useAppStore((s) => s.activeRole)
  const departments = useLiveQuery(() => db.departments.toArray(), []) || []
  const sections = useLiveQuery(() => db.sections.toArray(), []) || []
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) || []
  const students = useLiveQuery(() => db.students.toArray(), []) || []
  const sessions = useLiveQuery(() => db.attendanceSessions.toArray(), []) || []

  const deptMap = useMemo(() => Object.fromEntries(departments.map((d) => [d.id, d])), [departments])
  const subMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects])

  const [selectedSectionId, setSelectedSectionId] = useState('sec-01')
  const [selectedSubjectId, setSelectedSubjectId] = useState('sub-001')
  const [date, setDate] = useState('2026-12-21')
  const [period, setPeriod] = useState(1)
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({})

  const sectionStudents = useMemo(
    () => students.filter((s) => s.sectionId === selectedSectionId),
    [students, selectedSectionId],
  )

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {}
    sectionStudents.forEach((s) => { next[s.id] = 'Present' })
    setMarks(next)
    toast.success(`Marked all ${sectionStudents.length} students Present.`)
  }

  const handleSaveSession = async () => {
    if (sectionStudents.length === 0) return toast.error('No students in selected section.')
    const duplicate = hasDuplicateAttendanceSession(sessions, {
      sectionId: selectedSectionId,
      subjectId: selectedSubjectId,
      date,
      period,
    })
    if (duplicate) {
      toast.error('An attendance session already exists for this section, subject, date & period.')
      return
    }

    const sec = sections.find((s) => s.id === selectedSectionId)
    const sessionId = generateId('atts')
    const now = new Date().toISOString()
    let present = 0, absent = 0, od = 0
    const records = sectionStudents.map((stu) => {
      const st = marks[stu.id] || 'Present'
      if (st === 'Absent') absent++
      else if (st === 'On Duty') od++
      else present++
      return {
        id: generateId('attr'),
        sessionId,
        studentId: stu.id,
        subjectId: selectedSubjectId,
        date,
        period,
        status: st,
      }
    })

    await db.transaction('rw', [db.attendanceSessions, db.attendanceRecords, db.students, db.activityLogs], async () => {
      await db.attendanceSessions.add({
        id: sessionId,
        createdAt: now, updatedAt: now,
        createdBy: ROLE_MAP[activeRole].demoUserName,
        updatedBy: ROLE_MAP[activeRole].demoUserName,
        academicYearId: 'ay-2026-27',
        campusId: sec?.campusId || 'camp-main',
        departmentId: sec?.departmentId || 'dept-cse',
        programId: sec?.programId || 'prog-be-cse',
        sectionId: selectedSectionId,
        semester: sec?.semester || 1,
        subjectId: selectedSubjectId,
        facultyId: 'fac-001',
        date,
        period,
        totalStudents: sectionStudents.length,
        presentCount: present,
        absentCount: absent,
        onDutyCount: od,
        status: 'Submitted',
      })
      await db.attendanceRecords.bulkAdd(records)
      // Gently adjust student's cached attendancePct for instant UI feedback
      for (const stu of sectionStudents) {
        const st = marks[stu.id] || 'Present'
        const delta = st === 'Absent' ? -0.4 : 0.1
        const nextPct = Number(Math.max(0, Math.min(100, stu.attendancePct + delta)).toFixed(1))
        await db.students.update(stu.id, { attendancePct: nextPct })
      }
      await logActivity({
        user: ROLE_MAP[activeRole].demoUserName,
        role: ROLE_MAP[activeRole].name,
        module: 'Attendance',
        action: 'Save Session',
        relatedRecord: `${selectedSectionId} • P${period}`,
        description: `Recorded attendance (${present} P, ${absent} A, ${od} OD) for ${date}.`,
      })
    })
    toast.success(`Attendance saved! (${present} Present, ${absent} Absent, ${od} On Duty)`)
  }

  if (mode === 'register') {
    const cols: ColumnDef<AttendanceSession, any>[] = [
      { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(i.getValue()) },
      { id: 'dept', header: 'Dept', cell: ({ row }) => deptMap[row.original.departmentId]?.shortName || '-' },
      { id: 'sub', header: 'Subject', cell: ({ row }) => subMap[row.original.subjectId]?.code || '-' },
      { accessorKey: 'period', header: 'Period', cell: (i) => `P${i.getValue()}` },
      { accessorKey: 'totalStudents', header: 'Total', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      { accessorKey: 'presentCount', header: 'Present', cell: (i) => <span className="font-numeric text-emerald-600 font-semibold">{i.getValue()}</span> },
      { accessorKey: 'absentCount', header: 'Absent', cell: (i) => <span className="font-numeric text-rose-600 font-semibold">{i.getValue()}</span> },
      { accessorKey: 'onDutyCount', header: 'OD', cell: (i) => <span className="font-numeric text-blue-600">{i.getValue()}</span> },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Attendance Register" subtitle="History of submitted period-wise attendance sessions" />
        <DataTable data={sessions} columns={cols} searchPlaceholder="Search by date, subject..." exportFilename="poeage-attendance-register" />
      </div>
    )
  }

  if (mode === 'reports') {
    const shortage = students.filter((s) => s.status === 'Active' && s.attendancePct < 75)
    const cols: ColumnDef<Student, any>[] = [
      { accessorKey: 'registerNumber', header: 'Reg No', cell: (i) => <span className="font-numeric font-medium">{i.getValue()}</span> },
      { accessorKey: 'fullName', header: 'Student Name', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { id: 'dept', header: 'Dept', cell: ({ row }) => deptMap[row.original.departmentId]?.shortName || '-' },
      { accessorKey: 'currentSemester', header: 'Sem', cell: (i) => `Sem ${i.getValue()}` },
      { accessorKey: 'attendancePct', header: 'Attendance %', cell: (i) => <span className="font-numeric font-bold text-rose-600">{Number(i.getValue()).toFixed(1)}%</span> },
      { id: 'flag', header: 'Eligibility Flag', cell: () => <StatusBadge status="Overdue" className="text-rose-700" /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Attendance Shortage & Eligibility Report" subtitle="Students below the configured 75% demonstration threshold" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KpiCard title="Students Below 75%" value={shortage.length} icon={AlertTriangle} tone="rose" />
          <KpiCard title="Total Sessions Logged" value={sessions.length} icon={ClipboardCheck} tone="navy" />
          <KpiCard title="Threshold Policy" value="75.0%" icon={CheckCheck} tone="indigo" />
        </div>
        <DataTable data={shortage} columns={cols} searchPlaceholder="Search shortage list..." exportFilename="poeage-attendance-shortage" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Period-wise Student Attendance"
        subtitle="Mark daily class attendance with duplicate-session prevention"
        actions={
          <>
            <button type="button" onClick={handleMarkAllPresent} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium cursor-pointer">
              <CheckCheck className="h-3.5 w-3.5" /> Mark All Present
            </button>
            <button type="button" onClick={handleSaveSession} className="inline-flex items-center gap-1.5 rounded-lg bg-[#193B60] px-3 py-1.5 text-xs font-medium text-white cursor-pointer">
              <Save className="h-3.5 w-3.5" /> Save Attendance
            </button>
          </>
        }
      />

      <div className="erp-card p-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="text-[11px] font-medium text-[var(--text-secondary)]">Section / Batch</label>
          <select value={selectedSectionId} onChange={(e) => setSelectedSectionId(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs">
            {sections.map((s) => <option key={s.id} value={s.id}>{deptMap[s.departmentId]?.shortName} • Sem {s.semester} ({s.name})</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-medium text-[var(--text-secondary)]">Subject</label>
          <select value={selectedSubjectId} onChange={(e) => setSelectedSubjectId(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs">
            {subjects.slice(0, 40).map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-medium text-[var(--text-secondary)]">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-[var(--text-secondary)]">Period</label>
          <select value={period} onChange={(e) => setPeriod(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs">
            {[1, 2, 3, 4, 5, 6].map((p) => <option key={p} value={p}>Period {p}</option>)}
          </select>
        </div>
      </div>

      <div className="erp-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--elevated)] text-[11px] uppercase text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-2.5">Reg No</th>
              <th className="px-4 py-2.5">Student Name</th>
              <th className="px-4 py-2.5">Current %</th>
              <th className="px-4 py-2.5">Attendance Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {sectionStudents.map((stu) => {
              const st = marks[stu.id] || 'Present'
              return (
                <tr key={stu.id}>
                  <td className="px-4 py-2 font-numeric">{stu.registerNumber}</td>
                  <td className="px-4 py-2 font-semibold">{stu.fullName}</td>
                  <td className={`px-4 py-2 font-numeric ${stu.attendancePct < 75 ? 'text-rose-600' : 'text-emerald-600'}`}>{stu.attendancePct.toFixed(1)}%</td>
                  <td className="px-4 py-2">
                    <div className="flex flex-wrap gap-1">
                      {(['Present', 'Absent', 'On Duty', 'Late', 'Medical Leave'] as AttendanceStatus[]).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setMarks((prev) => ({ ...prev, [stu.id]: opt }))}
                          className={`rounded-md px-2 py-1 text-[10px] font-medium border cursor-pointer ${
                            st === opt
                              ? opt === 'Absent'
                                ? 'bg-rose-600 text-white border-rose-600'
                                : opt === 'Present'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-indigo-600 text-white border-indigo-600'
                              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
