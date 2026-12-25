import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Calendar, Download, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDate, generateId } from '@/utils/format'

export function CalendarPage() {
  const events = useLiveQuery(() => db.calendarEvents.orderBy('startDate').toArray(), []) || []
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('2026-12-28')
  const [category, setCategory] = useState<'Workshop' | 'Holiday' | 'Exam' | 'Symposium' | 'Meeting'>('Workshop')

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const now = new Date().toISOString()
    await db.calendarEvents.add({
      id: generateId('cal'),
      createdAt: now, updatedAt: now, createdBy: 'admin', updatedBy: 'admin',
      campusId: 'camp-main',
      title,
      category,
      startDate: date,
      endDate: date,
      venue: 'Main Campus',
      description: 'Added via Academic Calendar',
      status: 'Scheduled',
    })
    setTitle('')
    toast.success('Event added to Academic Calendar.')
  }

  const handleExportICS = () => {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Poeage//Poeage Campus360//EN',
      ...events.flatMap((e) => [
        'BEGIN:VEVENT',
        `UID:${e.id}@poeage-campus360`,
        `DTSTART;VALUE=DATE:${e.startDate.replace(/-/g, '')}`,
        `SUMMARY:${e.title}`,
        `DESCRIPTION:${e.description}`,
        'END:VEVENT',
      ]),
      'END:VCALENDAR',
    ]
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'poeage-campus360-calendar.ics'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Calendar exported in ICS format.')
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Academic Calendar"
        subtitle="Shared institutional calendar for exams, events, holidays, and placement drives"
        actions={
          <button type="button" onClick={handleExportICS} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium cursor-pointer">
            <Download className="h-3.5 w-3.5" /> Export ICS
          </button>
        }
      />

      <form onSubmit={handleAdd} className="erp-card p-3 flex flex-wrap gap-2 items-center">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New event title..." className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs flex-1 min-w-[200px]" />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs" />
        <select value={category} onChange={(e) => setCategory(e.target.value as any)} className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs">
          <option>Workshop</option><option>Holiday</option><option>Exam</option><option>Symposium</option><option>Meeting</option>
        </select>
        <button type="submit" className="inline-flex items-center gap-1 rounded-lg bg-[#193B60] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"><Plus className="h-3.5 w-3.5" /> Add Event</button>
      </form>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {events.map((ev) => (
          <div key={ev.id} className="erp-card p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold">{ev.title}</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">{ev.category} • {ev.venue}</p>
                </div>
              </div>
              <StatusBadge status={ev.status} />
            </div>
            <p className="text-[11px] font-numeric font-medium text-indigo-600 dark:text-indigo-400">
              {formatDate(ev.startDate)}{ev.endDate !== ev.startDate ? ` — ${formatDate(ev.endDate)}` : ''}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
