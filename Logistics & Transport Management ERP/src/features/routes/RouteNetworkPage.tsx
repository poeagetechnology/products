import { useLiveQuery } from 'dexie-react-hooks'
import { PageHeader } from '@/components/ui/PageHeader'
import { formatCurrency } from '@/utils/format'

const NODES: Record<string, { x: number; y: number }> = {
  Bengaluru: { x: 250, y: 70 },
  Chennai: { x: 520, y: 110 },
  Salem: { x: 300, y: 170 },
  Erode: { x: 220, y: 230 },
  Tiruppur: { x: 165, y: 255 },
  Coimbatore: { x: 115, y: 270 },
  Tiruchirappalli: { x: 380, y: 265 },
  Madurai: { x: 300, y: 345 },
  Kochi: { x: 75, y: 355 },
}

export function RouteNetworkPage() {
  const routes = useLiveQuery(() => db.routes.toArray(), [], [])

  return (
    <div className="space-y-4">
      <PageHeader
        title="Route Master & Schematic Network"
        badge="Local Schematic"
        subtitle="Configured illustrative corridor distances and toll estimates. No external map APIs or live traffic feeds."
      />

      <div className="poeage-card p-4 overflow-x-auto">
        <svg viewBox="0 0 620 410" className="w-full max-w-3xl mx-auto h-auto">
          {routes.map((r) => {
            const a = NODES[r.origin]
            const b = NODES[r.destination]
            if (!a || !b) return null
            return (
              <line
                key={r.id}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#355B79"
                strokeOpacity="0.45"
                strokeWidth="2.2"
                strokeDasharray="5 4"
              />
            )
          })}
          {Object.entries(NODES).map(([city, pos]) => (
            <g key={city}>
              <circle cx={pos.x} cy={pos.y} r="9" fill="#C95618" stroke="#FFFFFF" strokeWidth="2.5" />
              <text
                x={pos.x + 13}
                y={pos.y + 4}
                fontSize="12"
                fontWeight="600"
                className="fill-[var(--color-text)]"
              >
                {city}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="poeage-card overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13px]">
          <thead className="bg-[var(--color-surface)] border-b border-[var(--color-border)] text-[11px] uppercase text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-3 py-2">Code</th>
              <th className="px-3 py-2">Route Name</th>
              <th className="px-3 py-2 text-right">Stops</th>
              <th className="px-3 py-2 text-right">Est. Dist</th>
              <th className="px-3 py-2 text-right">Est. Hours</th>
              <th className="px-3 py-2 text-right">Est. Toll</th>
              <th className="px-3 py-2 text-right">Est. Op Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)] tabular-nums">
            {routes.map((r) => (
              <tr key={r.id} className="hover:bg-[var(--color-surface)]/50">
                <td className="px-3 py-2 font-mono-id font-semibold text-[var(--color-primary)]">{r.code}</td>
                <td className="px-3 py-2 font-medium">{r.name}</td>
                <td className="px-3 py-2 text-right">{r.stops.length}</td>
                <td className="px-3 py-2 text-right">{r.distanceKm} km</td>
                <td className="px-3 py-2 text-right">{r.estimatedHours} h</td>
                <td className="px-3 py-2 text-right">{formatCurrency(r.estimatedTollCost)}</td>
                <td className="px-3 py-2 text-right font-semibold">{formatCurrency(r.estimatedOperatingCost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

import { db } from '@/database/db'
