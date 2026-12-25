import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Printer, Search } from 'lucide-react'
import { db } from '@/database/db'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { BarcodeLabel } from '@/components/ui/BarcodeLabel'
import { BrandLogo } from '@/components/branding/BrandLogo'

export function PackageRegistryPage() {
  const [query, setQuery] = useState('')
  const packages = useLiveQuery(() => db.packages.toArray(), [], [])
  const [showLabels, setShowLabels] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return packages.slice(0, 80)
    return packages
      .filter(
        (p) =>
          p.packageCode.toLowerCase().includes(q) ||
          p.barcode.toLowerCase().includes(q) ||
          p.currentLocation.toLowerCase().includes(q)
      )
      .slice(0, 80)
  }, [packages, query])

  return (
    <div className="space-y-4">
      <PageHeader
        title="Package Registry & Barcodes"
        badge={`${packages.length} Packages`}
        subtitle="Individual package tracking using local Code128 barcodes (JsBarcode) with batch label printing."
        actions={
          <button
            type="button"
            onClick={() => setShowLabels((s) => !s)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-[#162638] text-white text-[13px] font-medium cursor-pointer"
          >
            <Printer className="w-4 h-4" /> {showLabels ? 'Table View' : 'Label Print View'}
          </button>
        }
      />

      <div className="poeage-card p-3 flex items-center gap-2">
        <Search className="w-4 h-4 text-[var(--color-text-muted)]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Scan or type package barcode (e.g. POEAGE-SHP-000125-P01)…"
          className="flex-1 bg-transparent text-[13px] font-mono-id focus:outline-none"
        />
      </div>

      {showLabels ? (
        <div className="space-y-3">
          <div className="flex justify-end no-print">
            <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#C95618] text-white text-[12px] font-medium cursor-pointer">
              <Printer className="w-3.5 h-3.5" /> Print Labels
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.slice(0, 12).map((p) => (
              <div key={p.id} className="bg-white text-[#162638] border border-[#DDE5ED] rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <BrandLogo variant="icon" imgClassName="h-6 w-6" />
                  <span className="text-[10px] font-semibold uppercase text-[#6B8091]">Demo Label</span>
                </div>
                <div className="text-[12px] font-semibold truncate">{p.description}</div>
                <div className="text-[11px] text-[#53697B]">{p.weightKg} kg · {p.packageType}</div>
                <BarcodeLabel value={p.barcode} height={36} width={1.25} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="poeage-card overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead className="bg-[var(--color-surface)] border-b border-[var(--color-border)] text-[11px] uppercase text-[var(--color-text-secondary)]">
              <tr>
                <th className="px-3 py-2">Package Code</th>
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2">Weight</th>
                <th className="px-3 py-2">Current Location</th>
                <th className="px-3 py-2">Condition</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[var(--color-surface)]/50">
                  <td className="px-3 py-2 font-mono-id font-semibold">{p.packageCode}</td>
                  <td className="px-3 py-2">{p.description}</td>
                  <td className="px-3 py-2 tabular-nums">{p.weightKg} kg</td>
                  <td className="px-3 py-2 text-[var(--color-text-secondary)]">{p.currentLocation}</td>
                  <td className="px-3 py-2">{p.condition}</td>
                  <td className="px-3 py-2"><StatusBadge status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
