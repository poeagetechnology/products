import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Search, X, ArrowRight } from 'lucide-react'
import { db } from '@/database/db'
import { FLAT_NAV_ITEMS } from '@/config/navigation'
import { useAppStore } from '@/stores/appStore'

interface SearchHit {
  id: string
  group: string
  title: string
  subtitle: string
  path: string
}

export function CommandPalette() {
  const open = useAppStore((s) => s.commandPaletteOpen)
  const setOpen = useAppStore((s) => s.setCommandPaletteOpen)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const shipments = useLiveQuery(() => db.shipments.toArray(), [], [])
  const customers = useLiveQuery(() => db.customers.toArray(), [], [])
  const trips = useLiveQuery(() => db.trips.toArray(), [], [])
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), [], [])
  const invoices = useLiveQuery(() => db.invoices.toArray(), [], [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(!open)
      }
      if (e.key === 'Escape' && open) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, setOpen])

  const results = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase()
    const hits: SearchHit[] = []

    const navMatches = FLAT_NAV_ITEMS.filter(
      (n) => !q || n.label.toLowerCase().includes(q) || n.group.toLowerCase().includes(q)
    ).slice(0, q ? 8 : 10)
    for (const n of navMatches) {
      hits.push({
        id: `nav-${n.path}`,
        group: 'Pages',
        title: n.label,
        subtitle: n.group,
        path: n.path,
      })
    }

    if (q) {
      for (const s of shipments
        .filter(
          (x) =>
            x.shipmentNo.toLowerCase().includes(q) ||
            x.lrNo.toLowerCase().includes(q) ||
            x.consignorName.toLowerCase().includes(q) ||
            x.originCity.toLowerCase().includes(q) ||
            x.destinationCity.toLowerCase().includes(q)
        )
        .slice(0, 6)) {
        hits.push({
          id: `shp-${s.id}`,
          group: 'Shipments',
          title: `${s.shipmentNo} · ${s.lrNo}`,
          subtitle: `${s.originCity} → ${s.destinationCity} · ${s.consignorName}`,
          path: `/tracking?q=${encodeURIComponent(s.shipmentNo)}`,
        })
      }

      for (const c of customers
        .filter((x) => x.companyName.toLowerCase().includes(q) || x.code.toLowerCase().includes(q))
        .slice(0, 5)) {
        hits.push({
          id: `cust-${c.id}`,
          group: 'Customers',
          title: c.companyName,
          subtitle: `${c.code} · ${c.city}`,
          path: '/customers',
        })
      }

      for (const t of trips
        .filter((x) => x.tripNo.toLowerCase().includes(q) || x.originCity.toLowerCase().includes(q))
        .slice(0, 5)) {
        hits.push({
          id: `trp-${t.id}`,
          group: 'Trips',
          title: t.tripNo,
          subtitle: `${t.originCity} → ${t.destinationCity}`,
          path: '/active-trips',
        })
      }

      for (const v of vehicles
        .filter((x) => x.code.toLowerCase().includes(q) || x.regNoDemo.toLowerCase().includes(q))
        .slice(0, 4)) {
        hits.push({
          id: `veh-${v.id}`,
          group: 'Fleet',
          title: `${v.code} (${v.regNoDemo})`,
          subtitle: `${v.brand} ${v.model} · ${v.category}`,
          path: '/fleet',
        })
      }

      for (const inv of invoices
        .filter((x) => x.invoiceNo.toLowerCase().includes(q))
        .slice(0, 4)) {
        hits.push({
          id: `inv-${inv.id}`,
          group: 'Invoices',
          title: inv.invoiceNo,
          subtitle: `Status: ${inv.status}`,
          path: '/invoices',
        })
      }
    }

    return hits
  }, [query, shipments, customers, trips, vehicles, invoices])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-[#0D1620]/60 backdrop-blur-[2px]"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <div
        className="w-full max-w-xl poeage-card shadow-2xl overflow-hidden animate-poeage-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--color-border)]">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search shipments, LR, trips, customers, vehicles, or pages…"
            className="flex-1 bg-transparent text-[14px] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded hover:bg-[var(--color-surface)] text-[var(--color-text-muted)] cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[var(--color-text-muted)]">
              No matching records found for “{query}”.
            </div>
          ) : (
            results.map((hit) => (
              <button
                key={hit.id}
                type="button"
                onClick={() => {
                  navigate(hit.path)
                  setOpen(false)
                  setQuery('')
                }}
                className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md text-left hover:bg-[var(--color-surface)] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--color-surface)] text-[var(--color-text-secondary)]">
                      {hit.group}
                    </span>
                    <span className="text-[13px] font-medium text-[var(--color-text)] truncate">
                      {hit.title}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--color-text-muted)] truncate mt-0.5">
                    {hit.subtitle}
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--color-text-muted)] shrink-0" />
              </button>
            ))
          )}
        </div>
        <div className="px-4 py-2 border-t border-[var(--color-border)] bg-[var(--color-surface)]/50 text-[11px] text-[var(--color-text-muted)] flex items-center justify-between">
          <span>Shortcut: Ctrl+K / Cmd+K</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  )
}
