import { useLiveQuery } from 'dexie-react-hooks'
import { Download, FileSpreadsheet, FileText } from 'lucide-react'
import { db } from '@/database/db'
import { PageHeader } from '@/components/ui/PageHeader'
import { exportToCsv, exportToExcel, exportToPdf } from '@/utils/export'
import { formatDate } from '@/utils/format'

export function ReportCentrePage() {
  const shipments = useLiveQuery(() => db.shipments.toArray(), [], [])
  const trips = useLiveQuery(() => db.trips.toArray(), [], [])
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), [], [])
  const invoices = useLiveQuery(() => db.invoices.toArray(), [], [])
  const customers = useLiveQuery(() => db.customers.toArray(), [], [])
  const fuel = useLiveQuery(() => db.fuelRecords.toArray(), [], [])

  const reports = [
    {
      title: 'Shipment & Consignment Register',
      category: 'Shipments',
      count: shipments.length,
      headers: ['Shipment No', 'LR No', 'Origin', 'Destination', 'Pkgs', 'Chargeable kg', 'Total INR', 'Status'],
      rows: shipments.map((s) => [s.shipmentNo, s.lrNo, s.originCity, s.destinationCity, s.packageCount, s.chargeableWeightKg, s.totalAmount, s.status]),
    },
    {
      title: 'Transport Trip Register',
      category: 'Routes & Trips',
      count: trips.length,
      headers: ['Trip No', 'Origin', 'Destination', 'Distance km', 'Weight kg', 'Est. Fuel', 'Status'],
      rows: trips.map((t) => [t.tripNo, t.originCity, t.destinationCity, t.plannedDistanceKm, t.totalWeightKg, t.estimatedFuelCost, t.status]),
    },
    {
      title: 'Vehicle Fleet Register',
      category: 'Fleet',
      count: vehicles.length,
      headers: ['Code', 'Reg (Demo)', 'Category', 'Ownership', 'Payload kg', 'Volume m3', 'Odometer km', 'Status'],
      rows: vehicles.map((v) => [v.code, v.regNoDemo, v.category, v.ownershipType, v.payloadCapacityKg, v.volumeCapacityM3, v.odometerKm, v.status]),
    },
    {
      title: 'Freight Invoice & Receivables',
      category: 'Finance',
      count: invoices.length,
      headers: ['Invoice No', 'Date', 'Due Date', 'Total INR', 'Paid INR', 'Balance INR', 'Status'],
      rows: invoices.map((i) => [i.invoiceNo, formatDate(i.invoiceDate), formatDate(i.dueDate), i.totalAmount, i.amountPaid, Math.max(0, i.totalAmount - i.amountPaid), i.status]),
    },
    {
      title: 'Fuel Expenditure Register',
      category: 'Fleet Costs',
      count: fuel.length,
      headers: ['Date', 'Fuel Type', 'Quantity', 'Unit Cost', 'Total Amount', 'Odometer km'],
      rows: fuel.map((f) => [formatDate(f.date), f.fuelType, f.quantity, f.unitCost, f.totalAmount, f.odometerKm]),
    },
    {
      title: 'Customer Master Directory',
      category: 'Customers',
      count: customers.length,
      headers: ['Code', 'Company', 'Category', 'City', 'Credit Limit', 'Payment Terms'],
      rows: customers.map((c) => [c.code, c.companyName, c.category, c.city, c.creditLimit, `${c.paymentTermsDays} days`]),
    },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Enterprise Report Centre"
        badge="Live Exports"
        subtitle="Generate filtered CSV, Excel (ExcelJS), and PDF (jsPDF) exports directly from local IndexedDB records."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reports.map((r) => (
          <div key={r.title} className="poeage-card p-4 flex flex-col justify-between gap-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--color-surface)] text-[var(--color-text-secondary)]">
                {r.category}
              </span>
              <h3 className="mt-2 font-display text-[17px] font-semibold">{r.title}</h3>
              <p className="text-[12px] text-[var(--color-text-muted)] mt-1">
                {r.count} live records ready for export
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-[var(--color-border)]">
              <button
                type="button"
                onClick={() => exportToCsv(r.title.replace(/\s+/g, '-'), r.headers, r.rows)}
                className="flex-1 inline-flex items-center justify-center gap-1 h-8 rounded border border-[var(--color-border)] hover:bg-[var(--color-surface)] text-[12px] font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() => exportToExcel(r.title.replace(/\s+/g, '-'), r.category, r.headers, r.rows)}
                className="flex-1 inline-flex items-center justify-center gap-1 h-8 rounded border border-[var(--color-border)] hover:bg-[var(--color-surface)] text-[12px] font-medium cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
              </button>
              <button
                type="button"
                onClick={() => exportToPdf(r.title.replace(/\s+/g, '-'), r.title, r.headers, r.rows.map((row) => row.map((v) => String(v))))}
                className="flex-1 inline-flex items-center justify-center gap-1 h-8 rounded bg-[#162638] text-white text-[12px] font-medium cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" /> PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
