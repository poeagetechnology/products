import { useLiveQuery } from 'dexie-react-hooks'
import type { ColumnDef } from '@tanstack/react-table'
import { Home, Bus, Boxes, Printer, CheckCircle2, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { generatePurchaseOrderPDF } from '@/services/document.service'
import { PageHeader } from '@/components/common/PageHeader'
import { KpiCard } from '@/components/common/KpiCard'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDate, formatINR } from '@/utils/format'
import type { HostelBed, TransportRoute, Facility, Asset, PurchaseOrder } from '@/types/erp'

export function OperationsPage({
  section,
}: {
  section: 'hostel' | 'transport' | 'campus' | 'inventory' | 'procurement'
}) {
  const hostels = useLiveQuery(() => db.hostels.toArray(), []) || []
  const beds = useLiveQuery(() => db.hostelBeds.toArray(), []) || []
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) || []
  const routes = useLiveQuery(() => db.transportRoutes.toArray(), []) || []
  const facilities = useLiveQuery(() => db.facilities.toArray(), []) || []
  const assets = useLiveQuery(() => db.assets.toArray(), []) || []
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) || []

  if (section === 'hostel') {
    const occupied = beds.filter((b) => b.status === 'Occupied').length
    const pct = beds.length ? ((occupied / beds.length) * 100).toFixed(1) : '0.0'
    const cols: ColumnDef<HostelBed, any>[] = [
      { accessorKey: 'bedNumber', header: 'Bed', cell: (i) => <span className="font-numeric font-bold">{i.getValue()}</span> },
      { accessorKey: 'studentName', header: 'Resident', cell: (i) => i.getValue() || <span className="text-[var(--text-secondary)]">Vacant</span> },
      { accessorKey: 'allocatedDate', header: 'Allocated', cell: (i) => formatDate(i.getValue()) },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Hostel & Mess Management" subtitle="Buildings, rooms, bed occupancy, and student allocations" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KpiCard title="Hostel Buildings" value={hostels.length} icon={Home} tone="navy" />
          <KpiCard title="Occupied Beds" value={`${occupied} / ${beds.length}`} icon={CheckCircle2} tone="emerald" />
          <KpiCard title="Occupancy Rate" value={`${pct}%`} icon={Home} tone="indigo" />
        </div>
        <DataTable data={beds} columns={cols} searchPlaceholder="Search resident, bed..." exportFilename="poeage-hostel-beds" />
      </div>
    )
  }

  if (section === 'transport') {
    const cols: ColumnDef<TransportRoute, any>[] = [
      { accessorKey: 'code', header: 'Route', cell: (i) => <span className="font-numeric font-bold">{i.getValue()}</span> },
      { accessorKey: 'name', header: 'Route Name', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'departureTime', header: 'Departure' },
      { accessorKey: 'distanceKm', header: 'Distance', cell: (i) => `${i.getValue()} km` },
      { id: 'occ', header: 'Allocated', cell: ({ row }) => <span className="font-numeric">{row.original.allocatedCount}/{row.original.capacity}</span> },
      { accessorKey: 'monthlyFeeRupees', header: 'Monthly Fee', cell: (i) => formatINR(i.getValue()) },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Transport Fleet & Routes" subtitle="Vehicles, drivers, boarding points, and capacity allocation (no fake GPS)" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KpiCard title="Total Vehicles" value={vehicles.length} icon={Bus} tone="navy" />
          <KpiCard title="Active Routes" value={routes.length} icon={Bus} tone="emerald" />
          <KpiCard title="Maintenance" value={vehicles.filter((v) => v.status === 'Maintenance').length} icon={AlertTriangle} tone="amber" />
        </div>
        <DataTable data={routes} columns={cols} searchPlaceholder="Search routes..." exportFilename="poeage-transport-routes" />
      </div>
    )
  }

  if (section === 'inventory') {
    const cols: ColumnDef<Asset, any>[] = [
      { accessorKey: 'assetTag', header: 'Tag', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      { accessorKey: 'name', header: 'Asset Name', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'location', header: 'Location' },
      { accessorKey: 'quantity', header: 'Qty', cell: (i) => <span className="font-numeric font-bold">{i.getValue()}</span> },
      { accessorKey: 'purchaseCostRupees', header: 'Unit Cost', cell: (i) => formatINR(i.getValue()) },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Assets & Inventory Register" subtitle="Equipment tags, stock levels, custodians, and maintenance status" />
        <DataTable data={assets} columns={cols} searchPlaceholder="Search assets, tags..." exportFilename="poeage-assets" />
      </div>
    )
  }

  if (section === 'procurement') {
    const cols: ColumnDef<PurchaseOrder, any>[] = [
      { accessorKey: 'poNumber', header: 'PO Number', cell: (i) => <span className="font-numeric font-medium">{i.getValue()}</span> },
      { accessorKey: 'vendorName', header: 'Vendor', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'itemSummary', header: 'Items' },
      { accessorKey: 'quantity', header: 'Qty', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      { accessorKey: 'totalRupees', header: 'Total', cell: (i) => <span className="font-numeric font-bold">{formatINR(i.getValue())}</span> },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
      {
        id: 'act',
        header: 'PDF / Receive',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => generatePurchaseOrderPDF(row.original)} className="rounded p-1 text-indigo-600 hover:bg-indigo-50 cursor-pointer" title="Download PO PDF">
              <Printer className="h-3.5 w-3.5" />
            </button>
            {row.original.status !== 'Received' && (
              <button
                type="button"
                onClick={async () => {
                  await db.purchaseOrders.update(row.original.id, { status: 'Received', receivedQuantity: row.original.quantity })
                  toast.success(`PO ${row.original.poNumber} marked as Received.`)
                }}
                className="text-[10px] font-semibold text-emerald-600 hover:underline cursor-pointer"
              >
                Receive
              </button>
            )}
          </div>
        ),
      },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Procurement & Purchase Orders" subtitle="Local PO lifecycle, goods receipt, and PDF generation" />
        <DataTable data={pos} columns={cols} searchPlaceholder="Search PO number, vendor..." exportFilename="poeage-purchase-orders" />
      </div>
    )
  }

  const facCols: ColumnDef<Facility, any>[] = [
    { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { accessorKey: 'name', header: 'Facility Name', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { accessorKey: 'facilityType', header: 'Type' },
    { accessorKey: 'building', header: 'Building' },
    { accessorKey: 'capacity', header: 'Capacity', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { accessorKey: 'responsibleStaff', header: 'In-Charge' },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
  ]
  return (
    <div className="space-y-4">
      <PageHeader title="Campus Facilities & Laboratories" subtitle="Academic blocks, classrooms, labs, seminar halls, and auditoriums" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard title="Total Facilities" value={facilities.length} icon={Boxes} tone="navy" />
        <KpiCard title="Laboratories" value={facilities.filter((f) => f.facilityType === 'Laboratory').length} icon={Boxes} tone="indigo" />
        <KpiCard title="Available" value={facilities.filter((f) => f.status === 'Available').length} icon={CheckCircle2} tone="emerald" />
      </div>
      <DataTable data={facilities} columns={facCols} searchPlaceholder="Search facilities..." exportFilename="poeage-facilities" />
    </div>
  )
}
