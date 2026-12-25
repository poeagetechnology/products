import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { PageHeader } from '@/components/ui/PageHeader'
import { KpiCard } from '@/components/ui/KpiCard'
import { formatCompactCurrency, formatCurrency } from '@/utils/format'
import { IndianRupee, TrendingUp, Route, Percent } from 'lucide-react'

export function ProfitabilityPage() {
  const branchId = useAppStore((s) => s.selectedBranchId)
  const settlementsAll = useLiveQuery(() => db.tripSettlements.toArray(), [], [])
  const tripsAll = useLiveQuery(() => db.trips.toArray(), [], [])

  const settlements = useMemo(
    () => (branchId === 'all' ? settlementsAll : settlementsAll.filter((s) => s.branchId === branchId)),
    [settlementsAll, branchId]
  )

  const tripMap = useMemo(() => new Map(tripsAll.map((t) => [t.id, t])), [tripsAll])

  const summary = useMemo(() => {
    const rev = settlements.reduce((sum, s) => sum + s.allocatedRevenue, 0)
    const cost = settlements.reduce((sum, s) => sum + s.actualEligibleCost, 0)
    const contribution = rev - cost
    const margin = rev > 0 ? (contribution / rev) * 100 : 0
    return { rev, cost, contribution, margin }
  }, [settlements])

  const byRoute = useMemo(() => {
    const map = new Map<string, { route: string; revenue: number; cost: number; contribution: number; trips: number }>()
    for (const s of settlements) {
      const t = tripMap.get(s.tripId)
      const route = t ? `${t.originCity} → ${t.destinationCity}` : 'Unknown Route'
      const cur = map.get(route) ?? { route, revenue: 0, cost: 0, contribution: 0, trips: 0 }
      cur.revenue += s.allocatedRevenue
      cur.cost += s.actualEligibleCost
      cur.contribution += s.allocatedRevenue - s.actualEligibleCost
      cur.trips += 1
      map.set(route, cur)
    }
    return Array.from(map.values()).sort((a, b) => b.contribution - a.contribution)
  }, [settlements, tripMap])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Shipment, Trip & Route Profitability"
        badge="Financial Analytics"
        subtitle="Driver advances, expenses and settlements are reconciled once — never double-counted as separate operating costs."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Allocated Revenue" value={formatCompactCurrency(summary.rev)} icon={IndianRupee} accent="blue" />
        <KpiCard label="Actual Direct Trip Cost" value={formatCompactCurrency(summary.cost)} icon={Route} accent="orange" />
        <KpiCard label="Operating Contribution" value={formatCompactCurrency(summary.contribution)} icon={TrendingUp} accent="green" />
        <KpiCard label="Avg Contribution Margin" value={`${summary.margin.toFixed(1)}%`} icon={Percent} accent="teal" />
      </div>

      <div className="poeage-card p-4">
        <h3 className="font-display text-[17px] font-semibold mb-3">Route-Wise Revenue vs Direct Cost</h3>
        <div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byRoute.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(107,128,145,0.2)" />
              <XAxis dataKey="route" tick={{ fontSize: 11, fill: '#6B8091' }} />
              <YAxis tick={{ fontSize: 11, fill: '#6B8091' }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="revenue" name="Revenue (₹)" fill="#16849B" radius={[4, 4, 0, 0]} />
              <Bar dataKey="cost" name="Direct Cost (₹)" fill="#C95618" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="poeage-card overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13px]">
          <thead className="bg-[var(--color-surface)] border-b border-[var(--color-border)] text-[11px] uppercase text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-3 py-2">Route</th>
              <th className="px-3 py-2 text-right">Trips</th>
              <th className="px-3 py-2 text-right">Allocated Revenue</th>
              <th className="px-3 py-2 text-right">Direct Trip Cost</th>
              <th className="px-3 py-2 text-right">Contribution</th>
              <th className="px-3 py-2 text-right">Margin %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)] tabular-nums">
            {byRoute.map((r) => (
              <tr key={r.route} className="hover:bg-[var(--color-surface)]/50">
                <td className="px-3 py-2 font-medium">{r.route}</td>
                <td className="px-3 py-2 text-right">{r.trips}</td>
                <td className="px-3 py-2 text-right">{formatCurrency(r.revenue)}</td>
                <td className="px-3 py-2 text-right">{formatCurrency(r.cost)}</td>
                <td className="px-3 py-2 text-right font-semibold text-[#19824E]">{formatCurrency(r.contribution)}</td>
                <td className="px-3 py-2 text-right">{r.revenue > 0 ? ((r.contribution / r.revenue) * 100).toFixed(1) : '0.0'}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
