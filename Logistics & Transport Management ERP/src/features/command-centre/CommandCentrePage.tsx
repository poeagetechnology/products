import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { Columns3, Table2, ArrowRight, AlertTriangle } from 'lucide-react'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatDate, formatWeight } from '@/utils/format'
import type { Shipment } from '@/types'

const BOARD_COLUMNS: Array<{ id: string; title: string; statuses: Shipment['status'][] }> = [
  { id: 'awaiting', title: 'Awaiting Pickup', statuses: ['booked', 'awaiting_pickup'] },
  { id: 'assigned', title: 'Pickup Assigned', statuses: ['pickup_assigned', 'picked_up'] },
  { id: 'hub', title: 'At Hub / Loading', statuses: ['at_hub', 'loading'] },
  { id: 'transit', title: 'In Transit', statuses: ['in_transit'] },
  { id: 'ofd', title: 'Out for Delivery', statuses: ['out_for_delivery'] },
  { id: 'delivered', title: 'Delivered', statuses: ['delivered'] },
  { id: 'exceptions', title: 'Exceptions / Delay', statuses: ['delayed', 'failed_delivery', 'returned'] },
]

export function CommandCentrePage() {
  const navigate = useNavigate()
  const branchId = useAppStore((s) => s.selectedBranchId)
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [selected, setSelected] = useState<Shipment | null>(null)

  const shipmentsAll = useLiveQuery(() => db.shipments.toArray(), [], [])
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), [], [])

  const filtered = useMemo(() => {
    return shipmentsAll.filter((s) => {
      if (branchId !== 'all' && s.branchId !== branchId) return false
      if (priorityFilter !== 'all' && s.priority !== priorityFilter) return false
      return true
    })
  }, [shipmentsAll, branchId, priorityFilter])

  const vehicleMap = useMemo(() => new Map(vehicles.map((v) => [v.id, v])), [vehicles])

  return (
    <div className="space-y-4">
      <PageHeader
        title="Logistics Command Centre"
        badge="Control Tower"
        subtitle="Real-time local freight board across booking, hub custody, transit, delivery and exceptions."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-card)] text-[12.5px]"
              aria-label="Filter by priority"
            >
              <option value="all">All Priorities</option>
              <option value="Express">Express</option>
              <option value="Urgent">Urgent</option>
              <option value="High">High</option>
              <option value="Standard">Standard</option>
            </select>
            <div className="inline-flex rounded-md border border-[var(--color-border)] overflow-hidden bg-[var(--color-card)]">
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`inline-flex items-center gap-1.5 px-3 h-9 text-[12.5px] font-medium cursor-pointer ${viewMode === 'kanban' ? 'bg-[#162638] text-white' : 'hover:bg-[var(--color-surface)]'}`}
              >
                <Columns3 className="w-4 h-4" /> Board
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 h-9 text-[12.5px] font-medium cursor-pointer ${viewMode === 'table' ? 'bg-[#162638] text-white' : 'hover:bg-[var(--color-surface)]'}`}
              >
                <Table2 className="w-4 h-4" /> Table
              </button>
            </div>
          </div>
        }
      />

      {viewMode === 'kanban' ? (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {BOARD_COLUMNS.map((col) => {
            const cards = filtered.filter((s) => col.statuses.includes(s.status))
            return (
              <div key={col.id} className="w-[270px] shrink-0 flex flex-col gap-2">
                <div className="px-3 py-2 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[var(--color-text)]">{col.title}</span>
                  <span className="px-1.5 py-0.5 rounded bg-[var(--color-card)] border border-[var(--color-border)] text-[11px] font-bold tabular-nums">
                    {cards.length}
                  </span>
                </div>
                <div className="space-y-2 max-h-[68vh] overflow-y-auto pr-1">
                  {cards.slice(0, 18).map((s) => {
                    const veh = s.assignedVehicleId ? vehicleMap.get(s.assignedVehicleId) : undefined
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelected(s)}
                        className="w-full poeage-card p-3 text-left hover:border-[var(--color-primary)]/50 transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-id text-[12px] font-semibold text-[var(--color-primary)]">
                            {s.shipmentNo}
                          </span>
                          <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-[var(--color-surface)] text-[var(--color-text-secondary)]">
                            {s.priority}
                          </span>
                        </div>
                        <div className="mt-1 text-[12.5px] font-medium text-[var(--color-text)] truncate">
                          {s.consignorName}
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-[11px] text-[var(--color-text-secondary)]">
                          <span>{s.originCity}</span>
                          <ArrowRight className="w-3 h-3 shrink-0" />
                          <span>{s.destinationCity}</span>
                        </div>
                        <div className="mt-2 pt-2 border-t border-[var(--color-border)] flex items-center justify-between text-[11px] text-[var(--color-text-muted)] tabular-nums">
                          <span>{s.packageCount} pkgs · {formatWeight(s.actualWeightKg)}</span>
                          <span>{veh?.code ?? 'Unassigned'}</span>
                        </div>
                      </button>
                    )
                  })}
                  {cards.length === 0 && (
                    <div className="p-4 text-center text-[11.5px] text-[var(--color-text-muted)] border border-dashed border-[var(--color-border)] rounded-lg">
                      No shipments in stage
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="poeage-card overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-[var(--color-surface)] border-b border-[var(--color-border)] text-[11px] uppercase tracking-wider text-[var(--color-text-secondary)]">
                <th className="px-3 py-2">Consignment</th>
                <th className="px-3 py-2">Customer</th>
                <th className="px-3 py-2">Lane</th>
                <th className="px-3 py-2">Cargo</th>
                <th className="px-3 py-2">Vehicle</th>
                <th className="px-3 py-2">Promised ETA</th>
                <th className="px-3 py-2">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filtered.map((s) => (
                <tr key={s.id} onClick={() => setSelected(s)} className="hover:bg-[var(--color-surface)]/50 cursor-pointer">
                  <td className="px-3 py-2 font-mono-id font-medium">{s.shipmentNo}</td>
                  <td className="px-3 py-2 truncate max-w-[200px]">{s.consignorName}</td>
                  <td className="px-3 py-2">{s.originCity} → {s.destinationCity}</td>
                  <td className="px-3 py-2 tabular-nums">{s.packageCount} pkgs · {formatWeight(s.actualWeightKg)}</td>
                  <td className="px-3 py-2 font-mono-id text-[12px]">{s.assignedVehicleId ? vehicleMap.get(s.assignedVehicleId)?.code : '—'}</td>
                  <td className="px-3 py-2 tabular-nums">{formatDate(s.expectedDeliveryDate)}</td>
                  <td className="px-3 py-2"><StatusBadge status={s.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md bg-[var(--color-card)] h-full shadow-2xl p-5 overflow-y-auto animate-poeage-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--color-border)]">
              <div>
                <div className="font-mono-id text-[15px] font-bold text-[var(--color-primary)]">{selected.shipmentNo}</div>
                <div className="text-[12px] text-[var(--color-text-muted)]">LR: {selected.lrNo}</div>
              </div>
              <StatusBadge status={selected.status} />
            </div>
            <div className="mt-4 space-y-3 text-[13px]">
              <div className="p-3 rounded-lg bg-[var(--color-surface)]/60 border border-[var(--color-border)]">
                <div className="text-[11px] uppercase tracking-wider text-[var(--color-text-muted)]">Consignor</div>
                <div className="font-medium mt-0.5">{selected.consignorName}</div>
                <div className="text-[11.5px] text-[var(--color-text-secondary)]">{selected.consignorAddress}</div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--color-surface)]/60 border border-[var(--color-border)]">
                <div className="text-[11px] uppercase tracking-wider text-[var(--color-text-muted)]">Consignee</div>
                <div className="font-medium mt-0.5">{selected.consigneeName}</div>
                <div className="text-[11.5px] text-[var(--color-text-secondary)]">{selected.consigneeAddress}</div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-[12px]">
                <div className="p-2.5 rounded border border-[var(--color-border)]">
                  <span className="text-[var(--color-text-muted)] block">Actual Weight</span>
                  <span className="font-semibold tabular-nums">{selected.actualWeightKg} kg</span>
                </div>
                <div className="p-2.5 rounded border border-[var(--color-border)]">
                  <span className="text-[var(--color-text-muted)] block">Chargeable Wt.</span>
                  <span className="font-semibold tabular-nums">{selected.chargeableWeightKg} kg</span>
                </div>
                <div className="p-2.5 rounded border border-[var(--color-border)]">
                  <span className="text-[var(--color-text-muted)] block">Packages</span>
                  <span className="font-semibold tabular-nums">{selected.packageCount}</span>
                </div>
                <div className="p-2.5 rounded border border-[var(--color-border)]">
                  <span className="text-[var(--color-text-muted)] block">Promised ETA</span>
                  <span className="font-semibold">{formatDate(selected.expectedDeliveryDate)}</span>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#DDA33E]/12 border border-[#DDA33E]/30 flex items-start gap-2 text-[11.5px] text-[#7A5410] dark:text-[#F0BA5D]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Stage transitions require valid cargo receiving, manifest dispatch, or delivery actions rather than unrestricted card dragging.</span>
              </div>
              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/tracking?q=${encodeURIComponent(selected.shipmentNo)}`)}
                  className="flex-1 h-9 rounded-md bg-[#C95618] hover:bg-[#A84412] text-white text-[13px] font-medium cursor-pointer"
                >
                  Open Tracking Timeline
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 h-9 rounded-md border border-[var(--color-border)] hover:bg-[var(--color-surface)] text-[13px] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
