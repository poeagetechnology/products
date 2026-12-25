import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, Users, Briefcase, BookOpen, Building2, UserPlus, TrendingUp } from 'lucide-react'
import { db } from '@/database/db'

interface SearchResult {
  id: string
  label: string
  sublabel: string
  group: string
  path: string
}

interface GlobalSearchProps {
  open: boolean
  onClose: () => void
}

export function GlobalSearch({ open, onClose }: GlobalSearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const q = query.trim().toLowerCase()
    if (q.length < 2) {
      setResults([])
      return
    }
    let active = true
    const run = async () => {
      const [students, faculty, books, depts, admissions, recruiters] = await Promise.all([
        db.students.filter((s) => s.fullName.toLowerCase().includes(q) || s.registerNumber.toLowerCase().includes(q)).limit(5).toArray(),
        db.faculty.filter((f) => f.fullName.toLowerCase().includes(q) || f.employeeId.toLowerCase().includes(q)).limit(4).toArray(),
        db.books.filter((b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)).limit(4).toArray(),
        db.departments.filter((d) => d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q)).limit(3).toArray(),
        db.admissions.filter((a) => a.applicantName.toLowerCase().includes(q) || a.applicationNumber.toLowerCase().includes(q)).limit(4).toArray(),
        db.recruiters.filter((r) => r.companyName.toLowerCase().includes(q)).limit(3).toArray(),
      ])
      if (!active) return
      const out: SearchResult[] = [
        ...students.map((s) => ({ id: s.id, label: s.fullName, sublabel: `${s.registerNumber} • Sem ${s.currentSemester}`, group: 'Students', path: `/students/${s.id}` })),
        ...faculty.map((f) => ({ id: f.id, label: f.fullName, sublabel: `${f.employeeId} • ${f.designation}`, group: 'Faculty', path: `/faculty/${f.id}` })),
        ...admissions.map((a) => ({ id: a.id, label: a.applicantName, sublabel: `${a.applicationNumber} • ${a.status}`, group: 'Admissions', path: `/admissions/applications` })),
        ...books.map((b) => ({ id: b.id, label: b.title, sublabel: `${b.author} • ${b.availableCopies} avail.`, group: 'Library Books', path: `/library/books` })),
        ...depts.map((d) => ({ id: d.id, label: d.name, sublabel: d.code, group: 'Departments', path: `/academics/departments` })),
        ...recruiters.map((r) => ({ id: r.id, label: r.companyName, sublabel: r.industry, group: 'Recruiters', path: `/placements/drives` })),
      ]
      setResults(out)
    }
    const timer = setTimeout(run, 150)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query, open])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const iconFor = (group: string) => {
    switch (group) {
      case 'Students': return Users
      case 'Faculty': return Briefcase
      case 'Library Books': return BookOpen
      case 'Departments': return Building2
      case 'Admissions': return UserPlus
      default: return TrendingUp
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 p-4 pt-20 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="w-full max-w-xl overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--text-secondary)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search students, faculty, admissions, books, departments, recruiters..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
          <button type="button" onClick={onClose} className="rounded p-1 hover:bg-[var(--elevated)] cursor-pointer">
            <X className="h-4 w-4 text-[var(--text-secondary)]" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto p-2">
          {query.trim().length < 2 ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
              Type at least 2 characters to search across the ERP database.
            </div>
          ) : results.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
              No matching records found for “{query}”.
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((r) => {
                const Icon = iconFor(r.group)
                return (
                  <button
                    key={`${r.group}-${r.id}`}
                    type="button"
                    onClick={() => {
                      navigate(r.path)
                      onClose()
                      setQuery('')
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-[var(--elevated)] cursor-pointer"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{r.label}</p>
                      <p className="truncate text-[11px] text-[var(--text-secondary)]">{r.sublabel}</p>
                    </div>
                    <span className="rounded bg-[var(--elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                      {r.group}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
