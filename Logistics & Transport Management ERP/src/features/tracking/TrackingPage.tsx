import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { CheckCircle2, MapPin, Plus, Search, Truck } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatDate, formatDateTime, generateId } from '@/utils/format'

export function TrackingPage() {
  const [params] = useSearchParams()
  const activeUserName = useAppStore((s) => s.activeUserName)
  const [query, setQuery] = useState(params.get('q') || 'POEAGE-SHP-000125')
  const [eventTitle, setEventTitle] = useState('Hub Checkpoint Reached')
  const [eventLocation, setEventLocation] = useState('Vellore Transit Point (Demo)')
  const [eventDesc, setEventDesc] = useState('Local demonstration tracking update entered manually.')

  useEffect(() => {
    const q = params.get('q')
    if (q) setQuery(q)
  }, [params])

  const shipments = useLiveQuery(() => db.shipments.toArray(), [], [])
  const trackingAll = useLiveQuery(() => db.trackingEvents.toArray(), [], [])
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), [], [])
  const drivers = useLiveQuery(() => db.drivers.toArray(), [], [])

  const matched = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return shipments.find((s) => s.shipmentNo === 'POEAGE-SHP-000125') ?? shipments[0]
    return shipments.find(
      (s) =>
        s.shipmentNo.toLowerCase() === q ||
        s.lrNo.toLowerCase() === q ||
        s.shipmentNo.toLowerCase().includes(q) ||
        s.lrNo.toLowerCase().includes(q)
    )
  }, [query, shipments])

  const timeline = useMemo(() => {
    if (!matched) return []
    return trackingAll
      .filter((e) => e.shipmentId === matched.id)
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
  }, [matched, trackingAll])

  const vehicle = matched?.assignedVehicleId
    ? vehicles.find((v) => v.id === matched.assignedVehicleId)
    : undefined
  const driver = matched?.assignedDriverId
    ? drivers.find((d) => d.id === matched.assignedDriverId)
    : undefined

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!matched) return
    const now = new Date().toISOString()
    await db.trackingEvents.add({
      id: generateId(),
      shipmentId: matched.id,
      tripId: matched.assignedTripId,
      eventType: 'checkpoint',
      title: eventTitle,
      location: eventLocation,
      description: eventDesc,
      recordedBy: activeUserName,
      timestamp: now,
      isDemoEvent: true,
    })
    await db.shipments.update(matched.id, {
      currentLocation: eventLocation,
      updatedAt: now,
    })
    toast.success(`Recorded demo checkpoint for ${matched.shipmentNo}`)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Shipment Tracking"
        badge="Local Demo Events"
        subtitle="Track consignments by Shipment Number or LR Number. Events shown are locally recorded demonstration logs — not live GPS."
      />

      {/* Search Bar */}
      <div className="poeage-card p-4 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Shipment No (e.g. POEAGE-SHP-000125) or LR No…"
            className="w-full h-10 pl-9 pr-3 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] font-mono-id text-[13px]"
          />
        </div>
        <button
          type="button"
          onClick={() => setQuery('POEAGE-SHP-000125')}
          className="h-10 px-3.5 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-border)]/40 text-[12.5px] font-medium cursor-pointer"
        >
          Sample: POEAGE-SHP-000125
        </button>
      </div>

      {!matched ? (
        <div className="poeage-card p-10 text-center text-[var(--color-text-muted)]">
          No shipment matched “{query}”. Try <span className="font-mono-id font-semibold">POEAGE-SHP-000125</span>.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left summary */}
          <div className="space-y-4">
            <div className="poeage-card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono-id text-[18px] font-bold text-[var(--color-primary)]">
                    {matched.shipmentNo}
                  </div>
                  <div className="font-mono-id text-[12px] text-[var(--color-text-muted)]">
                    LR: {matched.lrNo}
                  </div>
                </div>
                <StatusBadge status={matched.status} />
              </div>

              <div className="p-3 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-[13px]">
                <div className="flex items-center justify-between font-semibold">
                  <span>{matched.originCity}</span>
                  <Truck className="w-4 h-4 text-[var(--color-primary)]" />
                  <span>{matched.destinationCity}</span>
                </div>
                <div className="mt-1.5 text-[11.5px] text-[var(--color-text-muted)] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  {matched.currentLocation}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <div className="p-2 rounded border border-[var(--color-border)]">
                  <span className="text-[var(--color-text-muted)] block">Packages</span>
                  <span className="font-semibold tabular-nums">{matched.packageCount}</span>
                </div>
                <div className="p-2 rounded border border-[var(--color-border)]">
                  <span className="text-[var(--color-text-muted)] block">Actual / Chg Wt</span>
                  <span className="font-semibold tabular-nums">{matched.actualWeightKg} / {matched.chargeableWeightKg} kg</span>
                </div>
                <div className="p-2 rounded border border-[var(--color-border)]">
                  <span className="text-[var(--color-text-muted)] block">Vehicle</span>
                  <span className="font-mono-id font-semibold">{vehicle?.code ?? 'Unassigned'}</span>
                </div>
                <div className="p-2 rounded border border-[var(--color-border)]">
                  <span className="text-[var(--color-text-muted)] block">Driver</span>
                  <span className="font-semibold truncate block">{driver?.name ?? 'Unassigned'}</span>
                </div>
                <div className="p-2 rounded border border-[var(--color-border)] col-span-2">
                  <span className="text-[var(--color-text-muted)] block">Promised Delivery Date</span>
                  <span className="font-semibold">{formatDate(matched.expectedDeliveryDate)}</span>
                </div>
              </div>
            </div>

            {/* Record local checkpoint */}
            <form onSubmit={handleAddEvent} className="poeage-card p-4 space-y-2.5 text-[12.5px]">
              <h3 className="font-display text-[15px] font-semibold">Record Local Checkpoint</h3>
              <input value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} required placeholder="Event title" className="w-full h-8.5 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)]" />
              <input value={eventLocation} onChange={(e) => setEventLocation(e.target.value)} required placeholder="Location (Demo)" className="w-full h-8.5 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)]" />
              <input value={eventDesc} onChange={(e) => setEventDesc(e.target.value)} placeholder="Notes" className="w-full h-8.5 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)]" />
              <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 h-8.5 rounded bg-[#162638] hover:bg-[#223548] text-white font-medium cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Add Demo Event
              </button>
            </form>
          </div>

          {/* Right Timeline */}
          <div className="poeage-card p-5 lg:col-span-2">
            <h3 className="font-display text-[17px] font-semibold mb-4">
              Recorded Tracking Timeline ({timeline.length})
            </h3>
            <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-[2px] before:bg-[var(--color-border)]">
              {timeline.map((ev, idx) => (
                <div key={ev.id} className="relative">
                  <span
                    className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 ${
                      idx === 0
                        ? 'bg-[#C95618] border-[#C95618] text-white'
                        : 'bg-[var(--color-card)] border-[var(--color-secondary)] text-[var(--color-secondary)]'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                  </span>
                  <div className="p-3 rounded-lg bg-[var(--color-surface)]/55 border border-[var(--color-border)]">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <span className="font-semibold text-[13.5px] text-[var(--color-text)]">{ev.title}</span>
                      <span className="font-mono-id text-[11px] text-[var(--color-text-muted)]">{formatDateTime(ev.timestamp)}</span>
                    </div>
                    <div className="text-[12px] text-[var(--color-text-secondary)] mt-0.5">
                      {ev.location} · Recorded by {ev.recordedBy}
                    </div>
                    <div className="text-[12px] text-[var(--color-text-muted)] mt-1">{ev.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
