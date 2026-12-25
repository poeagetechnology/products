import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Printer } from 'lucide-react'
import { db } from '@/database/db'
import { PageHeader } from '@/components/common/PageHeader'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const
const PERIODS = [1, 2, 3, 4]

export function TimetablePage() {
  const slots = useLiveQuery(() => db.timetableSlots.toArray(), []) || []
  const sections = useLiveQuery(() => db.sections.toArray(), []) || []
  const departments = useLiveQuery(() => db.departments.toArray(), []) || []
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) || []
  const faculty = useLiveQuery(() => db.faculty.toArray(), []) || []

  const [sectionId, setSectionId] = useState('sec-01')

  const deptMap = useMemo(() => Object.fromEntries(departments.map((d) => [d.id, d])), [departments])
  const subMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects])
  const facMap = useMemo(() => Object.fromEntries(faculty.map((f) => [f.id, f])), [faculty])

  const filteredSlots = useMemo(
    () => slots.filter((s) => s.sectionId === sectionId),
    [slots, sectionId],
  )

  return (
    <div className="space-y-4">
      <PageHeader
        title="College Master Timetable"
        subtitle="Weekly class schedule with room, subject, and faculty mapping"
        actions={
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#193B60] px-3 py-1.5 text-xs font-medium text-white cursor-pointer">
            <Printer className="h-3.5 w-3.5" /> Print Timetable
          </button>
        }
      />

      <div className="no-print erp-card p-3 flex items-center gap-3">
        <span className="text-xs font-medium text-[var(--text-secondary)]">Select Section:</span>
        <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-1.5 text-xs font-medium">
          {sections.slice(0, 20).map((s) => (
            <option key={s.id} value={s.id}>
              {deptMap[s.departmentId]?.shortName} — Sem {s.semester} Section {s.name} ({s.roomNo})
            </option>
          ))}
        </select>
      </div>

      <div className="erp-card overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs min-w-[700px]">
          <thead className="bg-[#193B60] text-white">
            <tr>
              <th className="border border-white/15 px-3 py-2.5 w-28">Day</th>
              {PERIODS.map((p) => (
                <th key={p} className="border border-white/15 px-3 py-2.5">Period {p}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((day) => (
              <tr key={day}>
                <td className="border border-[var(--border)] bg-[var(--elevated)] px-3 py-3 font-bold text-[#193B60] dark:text-sky-300">
                  {day}
                </td>
                {PERIODS.map((p) => {
                  const slot = filteredSlots.find((s) => s.day === day && s.period === p)
                  return (
                    <td key={p} className="border border-[var(--border)] p-2.5 align-top">
                      {slot ? (
                        <div className="rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 p-2 space-y-0.5">
                          <p className="font-semibold text-[var(--text-primary)]">{subMap[slot.subjectId]?.name || slot.subjectId}</p>
                          <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-numeric">{slot.startTime}–{slot.endTime} • {slot.roomNo}</p>
                          <p className="text-[10px] text-[var(--text-secondary)]">{facMap[slot.facultyId]?.fullName || 'Faculty'}</p>
                        </div>
                      ) : (
                        <span className="text-[10px] text-[var(--text-secondary)]">Free / Library</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
