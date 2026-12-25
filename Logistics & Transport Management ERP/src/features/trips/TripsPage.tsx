import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Printer, Send } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { dispatchTripTransaction } from '@/database/transactions/operations'
import { PageHeader } from '@/components/ui/PageHeader'
import { DataTable, type TableColumn } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { BrandLogo } from '@/components/branding/BrandLogo'
import { DeveloperCredit } from '@/components/branding/DeveloperCredit'
import { exportToCsv, exportToExcel, exportToPdf } from '@/utils/export'
import { formatCurrency, formatDate } from '@/utils/format'
import { BRAND } from '@/config/brand'
import type { TransportTrip } from '@/types'

interface TripsPageProps {
  mode?: 'all' | 'active' | 'completed' | 'planning' | 'sheets' | 'multi_stop'
}

export function TripsPage({ mode = 'all' }: TripsPageProps) {
  const activeUserName = useAppStore((s) => s.activeUserName)
  const activeRoleId = useAppStore((s) => s.activeRoleId)
  const branchId = useAppStore((s) => s.selectedBranchId)

  const tripsAll = useLiveQuery(() => db.trips.toArray(), [], [])
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), [], [])
  const drivers = useLiveQuery(() => db.drivers.toArray(), [], [])
  const [sheetTrip, setSheetTrip] = useState<TransportTrip | null>(null)

  const vehMap = useMemo(() => new Map(vehicles.map((v) => [v.id, v])), [vehicles])
  const drvMap = useMemo(() => new Map(drivers.map((d) => [d.id, d])), [drivers])

  const filtered = useMemo(() => {
    return tripsAll.filter((t) => {
      if (branchId !== 'all' && t.branchId !== branchId) return false
      if (mode === 'active') return ['dispatched', 'in_transit', 'at_intermediate_hub'].includes(t.status)
      if (mode === 'completed') return ['completed', 'closed', 'settlement_pending'].includes(t.status)
      if (mode === 'planning') return ['draft', 'planned', 'vehicle_assigned', 'loading', 'ready_for_dispatch'].includes(t.status)
      if (mode === 'multi_stop') return t.stops.length > 2
      return true
    })
  }, [tripsAll, branchId, mode])

  const handleDispatch = async (trip: TransportTrip) => {
    const veh = vehMap.get(trip.vehicleId)
    const res = await dispatchTripTransaction({
      tripId: trip.id,
      startOdometer: veh?.odometerKm ?? 42000,
      userName: activeUserName,
      userRole: activeRoleId,
    })
    if (res.ok) {
      toast.success(`Dispatched trip ${trip.tripNo} (Demo).`)
    } else {
      toast.error(res.error ?? 'Could not dispatch trip.')
    }
  }

  const columns: TableColumn<TransportTrip>[] = useMemo(
    () => [
      {
        accessorKey: 'tripNo',
        header: 'Trip No',
        cell: ({ row }) => <span className="font-mono-id font-semibold text-[var(--color-primary)]">{row.original.tripNo}</span>,
      },
      {
        id: 'route',
        header: 'Origin → Destination',
        cell: ({ row }) => <span>{row.original.originCity} → {row.original.destinationCity}</span>,
      },
      {
        id: 'vehicle',
        header: 'Vehicle',
        cell: ({ row }) => <span className="font-mono-id text-[12px]">{vehMap.get(row.original.vehicleId)?.code ?? '—'}</span>,
      },
      {
        id: 'driver',
        header: 'Driver',
        cell: ({ row }) => <span>{drvMap.get(row.original.driverId)?.name ?? '—'}</span>,
      },
      {
        accessorKey: 'plannedDistanceKm',
        header: 'Dist (Demo)',
        cell: ({ row }) => <span className="tabular-nums">{row.original.plannedDistanceKm} km</span>,
      },
      {
        accessorKey: 'totalWeightKg',
        header: 'Load Wt',
        cell: ({ row }) => <span className="tabular-nums">{row.original.totalWeightKg} kg</span>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            {['planned', 'vehicle_assigned', 'loading', 'ready_for_dispatch'].includes(row.original.status) && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleDispatch(row.original)
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#C95618] text-white text-[11px] font-medium cursor-pointer"
              >
                <Send className="w-3 h-3" /> Dispatch
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setSheetTrip(row.original)
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--color-border)] hover:bg-[var(--color-surface)] text-[11px] font-medium cursor-pointer"
            >
              <Printer className="w-3 h-3" /> Sheet
            </button>
          </div>
        ),
      },
    ],
    [vehMap, drvMap]
  )

  const titleMap = {
    all: 'All Transport Trips',
    active: 'Active Trips',
    completed: 'Completed Trips',
    planning: 'Trip Planning & Dispatch Queue',
    sheets: 'Trip Sheets Register',
    multi_stop: 'Multi-Stop Route Trips',
  }

  const headers = ['Trip No', 'Origin', 'Destination', 'Vehicle', 'Driver', 'Distance km', 'Weight kg', 'Status']
  const rows = filtered.map((t) => [
    t.tripNo, t.originCity, t.destinationCity,
    vehMap.get(t.vehicleId)?.code ?? '', drvMap.get(t.driverId)?.name ?? '',
    t.plannedDistanceKm, t.totalWeightKg, t.status,
  ])

  return (
    <div className="space-y-4">
      <PageHeader
        title={titleMap[mode]}
        badge="Dispatch Control"
        subtitle="Transactional vehicle & driver scheduling with overlap prevention, turnaround buffers, and printable trip sheets."
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search trip no, origin, destination…"
        onExportCsv={() => exportToCsv('POEAGE-Trips', headers, rows)}
        onExportExcel={() => exportToExcel('POEAGE-Trips', 'Trips', headers, rows)}
        onExportPdf={() => exportToPdf('POEAGE-Trips', titleMap[mode], headers, rows)}
      />

      {sheetTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setSheetTrip(null)}>
          <div className="w-full max-w-2xl bg-white text-[#162638] rounded-xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-[#DDE5ED] pb-3">
              <BrandLogo variant="print" />
              <div className="text-right">
                <div className="font-display text-lg font-bold">TRANSPORT TRIP SHEET</div>
                <div className="font-mono-id text-sm font-semibold text-[#C95618]">{sheetTrip.tripNo}</div>
              </div>
            </div>
            <div className="my-2 px-2 py-1 text-center text-[10px] font-semibold uppercase tracking-wider bg-[#FEF3C7] text-[#92400E] rounded">
              {BRAND.demoDocNotice}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-4 text-[12px]">
              <div className="p-2.5 rounded border border-[#DDE5ED]"><span className="text-[#6B8091] block text-[10px] uppercase">Route</span><strong>{sheetTrip.originCity} → {sheetTrip.destinationCity}</strong></div>
              <div className="p-2.5 rounded border border-[#DDE5ED]"><span className="text-[#6B8091] block text-[10px] uppercase">Vehicle</span><strong className="font-mono-id">{vehMap.get(sheetTrip.vehicleId)?.code}</strong></div>
              <div className="p-2.5 rounded border border-[#DDE5ED]"><span className="text-[#6B8091] block text-[10px] uppercase">Driver</span><strong>{drvMap.get(sheetTrip.driverId)?.name}</strong></div>
              <div className="p-2.5 rounded border border-[#DDE5ED]"><span className="text-[#6B8091] block text-[10px] uppercase">Departure</span><strong>{formatDate(sheetTrip.scheduledDeparture)}</strong></div>
              <div className="p-2.5 rounded border border-[#DDE5ED]"><span className="text-[#6B8091] block text-[10px] uppercase">Est. Distance</span><strong>{sheetTrip.plannedDistanceKm} km (Demo)</strong></div>
              <div className="p-2.5 rounded border border-[#DDE5ED]"><span className="text-[#6B8091] block text-[10px] uppercase">Load Weight</span><strong>{sheetTrip.totalWeightKg} kg</strong></div>
            </div>
            <div className="mb-4">
              <div className="text-[11px] font-semibold uppercase text-[#6B8091] mb-1.5">Planned Stop Sequence</div>
              <table className="w-full text-[12px] border border-[#DDE5ED]">
                <thead className="bg-[#EAF0F5]"><tr><th className="p-2 text-left">Seq</th><th className="p-2 text-left">Location</th><th className="p-2 text-left">Stop Type</th><th className="p-2 text-right">Est. km</th></tr></thead>
                <tbody>
                  {sheetTrip.stops.map((st) => (
                    <tr key={st.sequence} className="border-t border-[#DDE5ED]">
                      <td className="p-2 tabular-nums">{st.sequence}</td>
                      <td className="p-2">{st.location}</td>
                      <td className="p-2">{st.stopType}</td>
                      <td className="p-2 text-right tabular-nums">{st.distanceFromPrevKm}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[12px] mb-4 bg-[#F3F6F9] p-3 rounded">
              <div>Est. Fuel: <strong>{formatCurrency(sheetTrip.estimatedFuelCost)}</strong></div>
              <div>Est. Toll: <strong>{formatCurrency(sheetTrip.estimatedTollCost)}</strong></div>
              <div>Est. Driver: <strong>{formatCurrency(sheetTrip.estimatedDriverCost)}</strong></div>
            </div>
            <div className="pt-3 border-t border-[#DDE5ED] flex items-center justify-between">
              <DeveloperCredit />
              <div className="flex gap-2 no-print">
                <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#162638] text-white text-[12px] cursor-pointer"><Printer className="w-3.5 h-3.5" /> Print</button>
                <button type="button" onClick={() => setSheetTrip(null)} className="px-3 py-1.5 rounded border border-[#DDE5ED] text-[12px] cursor-pointer">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
