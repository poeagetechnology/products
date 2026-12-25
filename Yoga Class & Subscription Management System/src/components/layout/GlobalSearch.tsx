import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Users, CreditCard, Layers, GraduationCap, FileText, Award, Package, ArrowRight } from 'lucide-react'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { Input } from '@/components/ui/primitives'

interface SearchResult {
  id: string
  group: string
  title: string
  subtitle: string
  path: string
}

export function GlobalSearch() {
  const open = useAppStore((s) => s.globalSearchOpen)
  const setOpen = useAppStore((s) => s.setGlobalSearchOpen)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(!open)
      } else if (e.key === 'Escape' && open) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  useEffect(() => {
    if (!open) return
    const q = query.trim().toLowerCase()
    let active = true
    const run = async () => {
      const [students, subs, batches, instructors, workshops, invoices, products] = await Promise.all([
        db.students.toArray(),
        db.subscriptions.toArray(),
        db.batches.toArray(),
        db.instructors.toArray(),
        db.workshops.toArray(),
        db.invoices.toArray(),
        db.products.toArray(),
      ])
      if (!active) return
      const out: SearchResult[] = []
      const match = (s: string) => !q || s.toLowerCase().includes(q)

      students.filter((r) => match(`${r.name} ${r.ref} ${r.city}`)).slice(0, 5).forEach((r) =>
        out.push({ id: r.id, group: 'Students', title: r.name, subtitle: `${r.ref} • ${r.category}`, path: `/students/${r.id}` }),
      )
      subs.filter((r) => match(`${r.ref} ${r.studentName} ${r.planSnapshot.name}`)).slice(0, 4).forEach((r) =>
        out.push({ id: r.id, group: 'Subscriptions', title: `${r.studentName} — ${r.planSnapshot.name}`, subtitle: `${r.ref} • ${r.status}`, path: '/subscriptions' }),
      )
      batches.filter((r) => match(`${r.ref} ${r.name} ${r.category}`)).slice(0, 4).forEach((r) =>
        out.push({ id: r.id, group: 'Batches', title: r.name, subtitle: `${r.ref} • ${r.category}`, path: '/classes/batches' }),
      )
      instructors.filter((r) => match(`${r.ref} ${r.name} ${r.category}`)).slice(0, 4).forEach((r) =>
        out.push({ id: r.id, group: 'Instructors', title: r.name, subtitle: `${r.ref} • ${r.category}`, path: '/instructors' }),
      )
      workshops.filter((r) => match(`${r.ref} ${r.name} ${r.category}`)).slice(0, 3).forEach((r) =>
        out.push({ id: r.id, group: 'Workshops', title: r.name, subtitle: `${r.ref} • ${r.date}`, path: '/workshops' }),
      )
      invoices.filter((r) => match(`${r.ref} ${r.partyName} ${r.invoiceType}`)).slice(0, 4).forEach((r) =>
        out.push({ id: r.id, group: 'Invoices', title: `${r.ref} — ${r.partyName}`, subtitle: `${r.invoiceType} • ${r.status}`, path: '/finance/invoices' }),
      )
      products.filter((r) => match(`${r.sku} ${r.name} ${r.category}`)).slice(0, 3).forEach((r) =>
        out.push({ id: r.id, group: 'Products', title: r.name, subtitle: `${r.sku} • Qty: ${r.stockQty}`, path: '/inventory/products' }),
      )
      setResults(out)
    }
    void run()
    return () => {
      active = false
    }
  }, [query, open])

  const grouped = useMemo(() => {
    const map = new Map<string, SearchResult[]>()
    for (const r of results) {
      map.set(r.group, [...(map.get(r.group) ?? []), r])
    }
    return Array.from(map.entries())
  }, [results])

  if (!open) return null

  const iconFor = (g: string) => {
    switch (g) {
      case 'Students': return Users
      case 'Subscriptions': return CreditCard
      case 'Batches': return Layers
      case 'Instructors': return GraduationCap
      case 'Workshops': return Award
      case 'Invoices': return FileText
      default: return Package
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] p-4 bg-black/45 backdrop-blur-[1px]"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-2xl rounded-[14px] border border-[var(--border-color)] bg-[var(--surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border-color)]">
          <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search students, subscriptions, batches, instructors, invoices…"
            className="border-0 focus:ring-0 px-1 h-8 bg-transparent"
          />
          <kbd className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-[var(--border-color)] text-[var(--text-muted)]">ESC</kbd>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {grouped.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] text-center py-8">No matching records found.</p>
          ) : (
            grouped.map(([group, items]) => {
              const Icon = iconFor(group)
              return (
                <div key={group} className="mb-3 last:mb-0">
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5" />
                    {group}
                  </div>
                  {items.map((item) => (
                    <button
                      key={`${group}-${item.id}`}
                      onClick={() => {
                        setOpen(false)
                        setQuery('')
                        navigate(item.path)
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[8px] text-left hover:bg-[var(--surface-alt)] transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate">{item.title}</p>
                        <p className="text-xs text-[var(--text-secondary)] truncate">{item.subtitle}</p>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
                    </button>
                  ))}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
