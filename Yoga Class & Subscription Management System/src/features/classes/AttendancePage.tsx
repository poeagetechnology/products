import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { CheckCircle2, Users } from 'lucide-react'
import { db, nextRef } from '@/database/db'
import { formatDate, formatTime12h, todayISO, uid } from '@/utils/format'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, Button, StatusBadge, Select } from '@/components/ui/primitives'
import type { ClassAttendance } from '@/types/models'

export default function AttendancePage() {
  const [params] = useSearchParams()
  const today = todayISO()

  const occurrences = useLiveQuery(() => db.classOccurrences.toArray(), []) ?? []
  const todayOrRecent = occurrences
    .filter((o) => o.date >= today || o.date === today)
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
    .slice(0, 30)

  const [selectedClassId, setSelectedClassId] = useState(params.get('classId') ?? '')
  const activeClass = occurrences.find((o) => o.id === selectedClassId) ?? todayOrRecent[0] ?? occurrences[0]

  const students = useLiveQuery(() => db.students.toArray(), []) ?? []
  const reservations = useLiveQuery(
    () => (activeClass ? db.classReservations.where('classOccurrenceId').equals(activeClass.id).toArray() : []),
    [activeClass?.id],
  ) ?? []
  const attendanceRecords = useLiveQuery(
    () => (activeClass ? db.classAttendance.where('classOccurrenceId').equals(activeClass.id).toArray() : []),
    [activeClass?.id],
  ) ?? []

  // Build unified roster from reservations or fallback branch students
  const roster = reservations.length > 0
    ? reservations.map((r) => ({ id: r.studentId, name: r.studentName, resId: r.id, type: r.eligibilityType }))
    : students.filter((s) => s.branchId === activeClass?.branchId).slice(0, 12).map((s) => ({ id: s.id, name: s.name, resId: undefined, type: 'Fixed Batch' }))

  const getRecord = (studentId: string) => attendanceRecords.find((a) => a.studentId === studentId)

  const markAttendance = async (studentId: string, studentName: string, status: ClassAttendance['attendanceStatus'], resId?: string) => {
    if (!activeClass) return
    const existing = getRecord(studentId)
    const now = new Date().toISOString()
    if (existing) {
      await db.classAttendance.update(existing.id, { attendanceStatus: status, status: 'Corrected', updatedAt: now })
    } else {
      const ref = await nextRef('attendance', 'ATT')
      await db.classAttendance.put({
        id: uid(),
        ref,
        branchId: activeClass.branchId,
        classOccurrenceId: activeClass.id,
        reservationId: resId,
        studentId,
        studentName,
        date: activeClass.date,
        attendanceStatus: status,
        creditRedeemed: status === 'Present' || status === 'Late',
        notes: '',
        status: 'Recorded',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo User',
        updatedBy: 'Demo User',
      })
    }
    toast.success(`${studentName}: ${status}`)
  }

  const bulkMarkPresent = async () => {
    if (!activeClass) return
    for (const r of roster) {
      if (!getRecord(r.id)) {
        await markAttendance(r.id, r.name, 'Present', r.resId)
      }
    }
    await db.classOccurrences.update(activeClass.id, {
      checkedInCount: roster.length,
      updatedAt: new Date().toISOString(),
    })
    toast.success(`Bulk marked ${roster.length} participants Present`)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Class Attendance Desk"
        description="Fast instructor and reception attendance recording. Duplicate attendance and double credit consumption are prevented."
        actions={
          <Button onClick={bulkMarkPresent}>
            <CheckCircle2 className="h-4 w-4" /> Bulk Mark Present
          </Button>
        }
      />

      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 max-w-lg">
          <Select value={activeClass?.id ?? ''} onChange={(e) => setSelectedClassId(e.target.value)} aria-label="Select class occurrence">
            {todayOrRecent.map((o) => (
              <option key={o.id} value={o.id}>
                {o.className} — {formatDate(o.date)} {formatTime12h(o.startTime)} ({o.reservedCount}/{o.capacity})
              </option>
            ))}
          </Select>
        </div>
        {activeClass && (
          <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
            <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {roster.length} on roster</span>
            <StatusBadge status={activeClass.status} />
          </div>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{activeClass?.className ?? 'Select a class'} — Roster</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--surface-alt)]/60 border-b border-[var(--border-color)] text-xs uppercase text-[var(--text-secondary)]">
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Eligibility</th>
                  <th className="px-4 py-3">Current Status</th>
                  <th className="px-4 py-3">Credit</th>
                  <th className="px-4 py-3">Mark Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-sm">
                {roster.map((row) => {
                  const rec = getRecord(row.id)
                  return (
                    <tr key={row.id} className="hover:bg-[var(--surface-alt)]/35">
                      <td className="px-4 py-3 font-medium">{row.name}</td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{row.type}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={rec?.attendanceStatus ?? 'Expected'} />
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {rec?.creditRedeemed ? 'Redeemed (Once)' : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(['Present', 'Late', 'Absent', 'Excused', 'No-Show'] as const).map((st) => (
                            <Button
                              key={st}
                              size="sm"
                              variant={rec?.attendanceStatus === st ? 'primary' : 'outline'}
                              onClick={() => markAttendance(row.id, row.name, st, row.resId)}
                            >
                              {st}
                            </Button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
