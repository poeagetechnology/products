import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle, CheckCircle2, Truck } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { evaluateLoadPlan } from '@/domain/load-planning'
import { generateId } from '@/utils/format'

export function LoadPlanningPage() {
  const activeUserName = useAppStore((s) => s.activeUserName)
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), [], [])
  const drivers = useLiveQuery(() => db.drivers.toArray(), [], [])
  const shipments = useLiveQuery(() => db.shipments.toArray(), [], [])
  const routes = useLiveQuery(() => db.routes.toArray(), [], [])

  const [vehicleId, setVehicleId] = useState('veh-9')
  const [driverId, setDriverId] = useState('drv-9')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const eligibleShipments = useMemo(
    () => shipments.filter((s) => ['booked', 'awaiting_pickup', 'at_hub', 'loading'].includes(s.status)),
    [shipments]
  )

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === vehicleId) ?? vehicles[0],
    [vehicles, vehicleId]
  )

  const selectedShipments = useMemo(
    () => eligibleShipments.filter((s) => selectedIds.includes(s.id)),
    [eligibleShipments, selectedIds]
  )

  const loadSummary = useMemo(() => {
    if (!selectedVehicle) return null
    return evaluateLoadPlan(selectedVehicle, selectedShipments)
  }, [selectedVehicle, selectedShipments])

  const toggleShipment = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const handleCreateTrip = async () => {
    if (!selectedVehicle || !loadSummary || !loadSummary.canDispatch) {
      toast.error('Resolve load capacity or vehicle warnings before creating a trip.')
      return
    }
    const route = routes[0]
    const count = await db.trips.count()
    const tripNo = `POEAGE-TRP-${String(count + 50).padStart(4, '0')}`
    const tripId = generateId()
    const now = new Date().toISOString()

    await db.transaction('rw', [db.trips, db.shipments, db.activityLogs], async () => {
      await db.trips.add({
        id: tripId,
        tripNo,
        routeId: route.id,
        branchId: selectedVehicle.branchId,
        originCity: selectedShipments[0].originCity,
        destinationCity: selectedShipments[0].destinationCity,
        originHubId: selectedShipments[0].originHubId,
        destinationHubId: selectedShipments[0].destinationHubId,
        vehicleId: selectedVehicle.id,
        driverId,
        scheduledDeparture: now,
        expectedArrival: new Date(Date.now() + 86400000).toISOString(),
        shipmentIds: selectedShipments.map((s) => s.id),
        stops: route.stops,
        totalWeightKg: loadSummary.totalActualWeightKg,
        totalVolumeM3: loadSummary.totalVolumeM3,
        plannedDistanceKm: route.distanceKm,
        estimatedFuelCost: Math.round(route.distanceKm * 11.5),
        estimatedTollCost: route.estimatedTollCost,
        estimatedDriverCost: 1000,
        otherEstimatedCost: 300,
        status: 'ready_for_dispatch',
        isHiredVehicle: selectedVehicle.ownershipType === 'Hired',
        vendorId: selectedVehicle.vendorId,
        notes: 'Created from interactive Load Planner.',
        createdAt: now,
      })

      for (const s of selectedShipments) {
        await db.shipments.update(s.id, {
          status: 'loading',
          assignedTripId: tripId,
          assignedVehicleId: selectedVehicle.id,
          assignedDriverId: driverId,
          updatedAt: now,
        })
      }

      await db.activityLogs.add({
        id: generateId(),
        timestamp: now,
        userName: activeUserName,
        userRole: 'Load Planner',
        branchId: selectedVehicle.branchId,
        action: 'Load Plan Created Trip',
        entityType: 'TransportTrip',
        entityId: tripId,
        entityRef: tripNo,
        newValue: `${selectedShipments.length} shipments, ${loadSummary.totalActualWeightKg} kg`,
      })
    })

    toast.success(`Trip ${tripNo} created and ready for dispatch.`)
    setSelectedIds([])
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vehicle Load Planning Engine"
        badge="Planning Aid"
        subtitle="Consolidate compatible consignments against configured illustrative payload and cubic volume capacities."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Vehicle & Utilisation Panel */}
        <div className="poeage-card p-4 space-y-4">
          <h2 className="font-display text-[17px] font-semibold flex items-center gap-2">
            <Truck className="w-4 h-4 text-[var(--color-primary)]" /> Select Vehicle &amp; Driver
          </h2>
          <div className="space-y-2.5 text-[13px]">
            <label className="block">
              <span className="text-[11.5px] text-[var(--color-text-muted)]">Vehicle</span>
              <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]">
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.code} — {v.category} ({v.payloadCapacityKg} kg / {v.volumeCapacityM3} m³)
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[11.5px] text-[var(--color-text-muted)]">Driver</span>
              <select value={driverId} onChange={(e) => setDriverId(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]">
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.availability})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {loadSummary && (
            <div className="space-y-3 pt-2 border-t border-[var(--color-border)]">
              {/* Payload Bar */}
              <div>
                <div className="flex justify-between text-[12px] mb-1">
                  <span>Payload Utilisation</span>
                  <span className={`font-semibold tabular-nums ${loadSummary.exceedsPayload ? 'text-[#C74343]' : ''}`}>
                    {loadSummary.totalActualWeightKg} / {loadSummary.payloadCapacityKg} kg ({loadSummary.payloadUtilisationPercent}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--color-surface)] overflow-hidden">
                  <div
                    className={`h-full transition-all ${loadSummary.exceedsPayload ? 'bg-[#C74343]' : loadSummary.payloadUtilisationPercent > 85 ? 'bg-[#DDA33E]' : 'bg-[#19824E]'}`}
                    style={{ width: `${Math.min(100, loadSummary.payloadUtilisationPercent)}%` }}
                  />
                </div>
              </div>

              {/* Volume Bar */}
              <div>
                <div className="flex justify-between text-[12px] mb-1">
                  <span>Volume Utilisation</span>
                  <span className={`font-semibold tabular-nums ${loadSummary.exceedsVolume ? 'text-[#C74343]' : ''}`}>
                    {loadSummary.totalVolumeM3} / {loadSummary.volumeCapacityM3} m³ ({loadSummary.volumeUtilisationPercent}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--color-surface)] overflow-hidden">
                  <div
                    className={`h-full transition-all ${loadSummary.exceedsVolume ? 'bg-[#C74343]' : loadSummary.volumeUtilisationPercent > 85 ? 'bg-[#DDA33E]' : 'bg-[#16849B]'}`}
                    style={{ width: `${Math.min(100, loadSummary.volumeUtilisationPercent)}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <div className="p-2 rounded bg-[var(--color-surface)]">
                  <span className="text-[var(--color-text-muted)] block">Remaining kg</span>
                  <span className="font-bold tabular-nums">{loadSummary.remainingPayloadKg} kg</span>
                </div>
                <div className="p-2 rounded bg-[var(--color-surface)]">
                  <span className="text-[var(--color-text-muted)] block">Remaining m³</span>
                  <span className="font-bold tabular-nums">{loadSummary.remainingVolumeM3} m³</span>
                </div>
              </div>

              {loadSummary.warnings.length > 0 && (
                <div className="p-2.5 rounded-md bg-[#C74343]/10 border border-[#C74343]/30 text-[11.5px] text-[#C74343] space-y-1">
                  {loadSummary.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                disabled={!loadSummary.canDispatch}
                onClick={handleCreateTrip}
                className="w-full h-9 rounded-md bg-[#C95618] hover:bg-[#A84412] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Create Trip ({loadSummary.totalShipments} Shipments)
              </button>
              <p className="text-[10.5px] text-[var(--color-text-muted)]">
                Illustrative planning aid only. Does not certify axle loads, packing feasibility, or legal transport limits.
              </p>
            </div>
          )}
        </div>

        {/* Eligible Consignments List */}
        <div className="poeage-card overflow-hidden lg:col-span-2">
          <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between">
            <h2 className="font-display text-[17px] font-semibold">
              Available Consignments ({eligibleShipments.length})
            </h2>
            <span className="text-[12px] text-[var(--color-text-muted)]">
              {selectedIds.length} selected
            </span>
          </div>
          <div className="overflow-x-auto max-h-[62vh]">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead className="sticky top-0 bg-[var(--color-surface)] border-b border-[var(--color-border)] text-[11px] uppercase text-[var(--color-text-secondary)]">
                <tr>
                  <th className="px-3 py-2 w-10">Pick</th>
                  <th className="px-3 py-2">Shipment</th>
                  <th className="px-3 py-2">Lane</th>
                  <th className="px-3 py-2">Pkgs</th>
                  <th className="px-3 py-2">Actual Wt</th>
                  <th className="px-3 py-2">Volume</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {eligibleShipments.map((s) => {
                  const checked = selectedIds.includes(s.id)
                  return (
                    <tr
                      key={s.id}
                      onClick={() => toggleShipment(s.id)}
                      className={`cursor-pointer transition-colors ${checked ? 'bg-[#C95618]/8' : 'hover:bg-[var(--color-surface)]/50'}`}
                    >
                      <td className="px-3 py-2">
                        <input type="checkbox" checked={checked} readOnly className="accent-[#C95618]" />
                      </td>
                      <td className="px-3 py-2 font-mono-id font-medium">{s.shipmentNo}</td>
                      <td className="px-3 py-2">{s.originCity} → {s.destinationCity}</td>
                      <td className="px-3 py-2 tabular-nums">{s.packageCount}</td>
                      <td className="px-3 py-2 tabular-nums">{s.actualWeightKg} kg</td>
                      <td className="px-3 py-2 tabular-nums">{s.volumeM3} m³</td>
                      <td className="px-3 py-2"><StatusBadge status={s.status} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
