import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { CheckCircle2, MapPin, Plus, Receipt, Truck } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatCurrency, generateId } from '@/utils/format'

export function DriverWorkspacePage() {
  const trip = useLiveQuery(() => db.trips.get('trp-48'), [], undefined)
  const vehicle = useLiveQuery(() => db.vehicles.get('veh-1'), [], undefined)
  const driver = useLiveQuery(() => db.drivers.get('drv-1'), [], undefined)
  const expenses = useLiveQuery(
    () => db.tripExpenses.where('tripId').equals('trp-48').toArray(),
    [],
    []
  )

  const [expCat, setExpCat] = useState<'Toll' | 'Parking' | 'Fuel' | 'Loading Charges'>('Toll')
  const [expAmt, setExpAmt] = useState(250)

  const handleLogCheckpoint = async (title: string) => {
    if (!trip) return
    await db.trackingEvents.add({
      id: generateId(),
      shipmentId: 'shp-125',
      tripId: trip.id,
      eventType: 'driver_update',
      title,
      location: 'En route NH-48 (Local Demo)',
      description: 'Submitted from simulated Driver Workspace.',
      recordedBy: driver?.name ?? 'Driver Demo',
      timestamp: new Date().toISOString(),
      isDemoEvent: true,
    })
    toast.success(`Logged: ${title} (Demo)`)
  }

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!trip || expAmt <= 0) return
    await db.tripExpenses.add({
      id: generateId(),
      tripId: trip.id,
      vehicleId: trip.vehicleId,
      driverId: trip.driverId,
      branchId: trip.branchId,
      category: expCat,
      date: new Date().toISOString(),
      amount: expAmt,
      paymentMethod: 'Cash',
      paidFromAdvance: true,
      approvalStatus: 'pending',
      notes: 'Logged from Driver Demo Workspace.',
    })
    toast.success(`Logged ${expCat} expense of ${formatCurrency(expAmt)}`)
  }

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <PageHeader
        title="Driver Demo Workspace"
        badge="Mobile View"
        subtitle="Simulated driver companion interface. No real GPS or location permissions required."
      />

      {trip && (
        <div className="poeage-card p-4 space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="font-mono-id text-[18px] font-bold text-[var(--color-primary)]">
                {trip.tripNo}
              </div>
              <div className="text-[12.5px] text-[var(--color-text-secondary)]">
                {driver?.name} · {vehicle?.code} ({vehicle?.regNoDemo})
              </div>
            </div>
            <StatusBadge status={trip.status} />
          </div>

          <div className="p-3 rounded-lg bg-[var(--color-surface)] flex items-center justify-between text-[13px] font-semibold">
            <span className="flex items-center gap-1"><MapPin className="w-4 h-4 text-[var(--color-primary)]" /> {trip.originCity}</span>
            <Truck className="w-4 h-4 text-[var(--color-text-muted)]" />
            <span>{trip.destinationCity}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => handleLogCheckpoint('Arrived at Stop (Demo)')} className="h-10 rounded-md bg-[#162638] text-white text-[12.5px] font-medium cursor-pointer flex items-center justify-center gap-1.5">
              <MapPin className="w-4 h-4" /> Arrive Stop
            </button>
            <button onClick={() => handleLogCheckpoint('Delivery Confirmed (Demo)')} className="h-10 rounded-md bg-[#19824E] text-white text-[12.5px] font-medium cursor-pointer flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Complete Stop
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleAddExpense} className="poeage-card p-4 space-y-3">
        <h3 className="font-display text-[16px] font-semibold flex items-center gap-1.5">
          <Receipt className="w-4 h-4 text-[var(--color-primary)]" /> Quick Trip Expense
        </h3>
        <div className="flex gap-2">
          <select value={expCat} onChange={(e) => setExpCat(e.target.value as typeof expCat)} className="flex-1 h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-[13px]">
            <option value="Toll">Toll</option>
            <option value="Parking">Parking</option>
            <option value="Fuel">Fuel</option>
            <option value="Loading Charges">Loading Charges</option>
          </select>
          <input type="number" min={1} value={expAmt} onChange={(e) => setExpAmt(Number(e.target.value))} className="w-28 h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-[13px] tabular-nums" />
          <button type="submit" className="h-9 px-3 rounded bg-[#C95618] text-white text-[13px] font-medium inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
        <div className="space-y-1.5 text-[12px] pt-1">
          {expenses.map((ex) => (
            <div key={ex.id} className="flex justify-between p-2 rounded bg-[var(--color-surface)]/55">
              <span>{ex.category}</span>
              <span className="font-semibold tabular-nums">{formatCurrency(ex.amount)}</span>
            </div>
          ))}
        </div>
      </form>
    </div>
  )
}
