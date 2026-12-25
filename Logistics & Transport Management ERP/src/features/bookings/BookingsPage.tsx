import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Printer, X } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { PageHeader } from '@/components/ui/PageHeader'
import { DataTable, type TableColumn } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { BrandLogo } from '@/components/branding/BrandLogo'
import { DeveloperCredit } from '@/components/branding/DeveloperCredit'
import { BarcodeLabel } from '@/components/ui/BarcodeLabel'
import { calculateChargeableWeightKg, roundTo } from '@/domain/cargo-measurements'
import { calculateFreightBreakdown } from '@/domain/freight-pricing'
import { logActivity } from '@/database/transactions/operations'
import { exportToCsv, exportToExcel, exportToPdf } from '@/utils/export'
import { formatCurrency, formatDate, generateId } from '@/utils/format'
import { BRAND } from '@/config/brand'
import type { FreightPaymentType, PriorityLevel, Shipment } from '@/types'

export function BookingsPage() {
  const branchId = useAppStore((s) => s.selectedBranchId)
  const activeUserName = useAppStore((s) => s.activeUserName)
  const activeRoleId = useAppStore((s) => s.activeRoleId)

  const shipmentsAll = useLiveQuery(
    async () => {
      const rows = await db.shipments.toArray()
      return rows.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    },
    [],
    []
  )
  const customers = useLiveQuery(() => db.customers.toArray(), [], [])
  const branches = useLiveQuery(() => db.branches.toArray(), [], [])
  const hubs = useLiveQuery(() => db.hubs.toArray(), [], [])
  const serviceTypes = useLiveQuery(() => db.serviceTypes.toArray(), [], [])
  const rateCards = useLiveQuery(() => db.rateCards.toArray(), [], [])

  const [showCreate, setShowCreate] = useState(false)
  const [printLr, setPrintLr] = useState<Shipment | null>(null)
  const [statusFilter, setStatusFilter] = useState('all')

  // Form state
  const [customerId, setCustomerId] = useState('cust-1')
  const [consigneeName, setConsigneeName] = useState('Metro Apparel Hub — Demo')
  const [originCity, setOriginCity] = useState('Erode')
  const [destinationCity, setDestinationCity] = useState('Chennai')
  const [serviceTypeId, setServiceTypeId] = useState('srv-ptl')
  const [rateCardId, setRateCardId] = useState('rc-1')
  const [priority, setPriority] = useState<PriorityLevel>('High')
  const [paymentType, setPaymentType] = useState<FreightPaymentType>('Credit Account')
  const [cargoDescription, setCargoDescription] = useState('Packed Textile Cartons')
  const [packageCount, setPackageCount] = useState(12)
  const [actualWeightKg, setActualWeightKg] = useState(240)
  const [volumeM3, setVolumeM3] = useState(1.8)
  const [handlingCharge, setHandlingCharge] = useState(350)
  const [deliveryCharge] = useState(250)
  const [codAmount, setCodAmount] = useState(0)

  const filtered = useMemo(() => {
    return shipmentsAll.filter((s) => {
      if (branchId !== 'all' && s.branchId !== branchId) return false
      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      return true
    })
  }, [shipmentsAll, branchId, statusFilter])

  const selectedRate = useMemo(
    () => rateCards.find((r) => r.id === rateCardId) ?? rateCards[0],
    [rateCards, rateCardId]
  )

  const selectedService = useMemo(
    () => serviceTypes.find((s) => s.id === serviceTypeId) ?? serviceTypes[0],
    [serviceTypes, serviceTypeId]
  )

  const weightCalc = useMemo(() => {
    const factor = selectedService?.volumetricFactor ?? 166.67
    return calculateChargeableWeightKg(Math.max(0, actualWeightKg), Math.max(0, volumeM3), factor)
  }, [actualWeightKg, volumeM3, selectedService])

  const pricing = useMemo(() => {
    return calculateFreightBreakdown({
      pricingMethod: selectedRate?.pricingMethod ?? 'per_kg',
      unitRate: selectedRate?.unitRate ?? 7.5,
      actualWeightKg: weightCalc.actualWeightKg,
      chargeableWeightKg: weightCalc.chargeableWeightKg,
      volumeM3: weightCalc.volumeM3,
      packageCount: Math.max(1, packageCount),
      minCharge: selectedRate?.minCharge ?? 0,
      handlingCharge,
      deliveryCharge,
      fuelSurchargePercent: selectedRate?.fuelSurchargePercent ?? 0,
      taxRatePercent: 18,
    })
  }, [selectedRate, weightCalc, packageCount, handlingCharge, deliveryCharge])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (packageCount <= 0 || actualWeightKg <= 0) {
      toast.error('Package count and actual weight must be greater than zero.')
      return
    }
    const cust = customers.find((c) => c.id === customerId)
    const count = await db.shipments.count()
    const seq = String(count + 126).padStart(6, '0')
    const now = new Date().toISOString()
    const id = generateId()
    const shipmentNo = `POEAGE-SHP-${seq}`
    const lrNo = `POEAGE-LR-${seq}`
    const originHub = hubs.find((h) => h.city === originCity) ?? hubs[0]
    const destHub = hubs.find((h) => h.city === destinationCity) ?? hubs[3] ?? hubs[0]
    const targetBranchId = branchId !== 'all' ? branchId : cust?.branchId ?? branches[0]?.id ?? 'br-erd'

    const newShipment: Shipment = {
      id,
      shipmentNo,
      lrNo,
      bookingDate: now,
      customerId,
      consignorName: cust?.companyName ?? 'Demo Customer',
      consignorAddress: cust?.pickupAddress ?? `${originCity} Industrial Estate (Demo)`,
      consigneeName,
      consigneeAddress: `${destinationCity} Commercial Hub (Demo)`,
      billingPartyName: cust?.companyName ?? 'Demo Customer',
      branchId: targetBranchId,
      originCity,
      destinationCity,
      originHubId: originHub.id,
      destinationHubId: destHub.id,
      serviceTypeId,
      priority,
      requestedPickupDate: now,
      expectedDeliveryDate: new Date(Date.now() + 3 * 86400000).toISOString(),
      cargoDescription,
      cargoCategory: 'General Cargo',
      packageCount,
      packageType: 'Corrugated Carton',
      actualWeightKg: weightCalc.actualWeightKg,
      volumeM3: weightCalc.volumeM3,
      volumetricFactor: selectedService?.volumetricFactor ?? 166.67,
      chargeableWeightKg: weightCalc.chargeableWeightKg,
      declaredValueDemo: 50000,
      handlingInstructions: 'Standard handling',
      rateCardId: selectedRate?.id,
      appliedUnitRate: selectedRate?.unitRate ?? 7.5,
      baseFreight: pricing.baseFreight,
      pickupCharge: pricing.pickupCharge,
      handlingCharge: pricing.handlingCharge,
      deliveryCharge: pricing.deliveryCharge,
      fuelSurcharge: pricing.fuelSurcharge,
      discountAmount: pricing.discountAmount,
      taxRatePercent: pricing.taxRatePercent,
      taxAmount: pricing.taxAmount,
      totalAmount: pricing.totalAmount,
      paymentType,
      codAmount,
      status: 'booked',
      currentLocation: originCity,
      notes: 'Created locally in Poeage FreightFlow demo.',
      createdAt: now,
      updatedAt: now,
    }

    await db.transaction('rw', [db.shipments, db.packages, db.trackingEvents, db.activityLogs], async () => {
      await db.shipments.add(newShipment)
      const pkgCap = Math.min(packageCount, 12)
      for (let i = 1; i <= pkgCap; i++) {
        const code = `${shipmentNo}-P${String(i).padStart(2, '0')}`
        await db.packages.add({
          id: generateId(),
          packageCode: code,
          shipmentId: id,
          packageNumber: i,
          packageType: 'Corrugated Carton',
          description: cargoDescription,
          weightKg: roundTo(actualWeightKg / packageCount, 1),
          lengthCm: 50,
          widthCm: 40,
          heightCm: 40,
          volumeM3: roundTo(volumeM3 / packageCount, 3),
          barcode: code,
          currentLocation: originCity,
          condition: 'Good',
          status: 'registered',
          updatedAt: now,
        })
      }
      await db.trackingEvents.add({
        id: generateId(),
        shipmentId: id,
        eventType: 'booked',
        title: 'Booking Confirmed',
        location: originCity,
        description: `Consignment note ${lrNo} generated for ${packageCount} packages.`,
        recordedBy: activeUserName,
        timestamp: now,
        isDemoEvent: true,
      })
    })

    await logActivity({
      userName: activeUserName,
      userRole: activeRoleId,
      branchId: targetBranchId,
      action: 'Shipment Booking Created',
      entityType: 'Shipment',
      entityId: id,
      entityRef: shipmentNo,
      newValue: `${originCity} → ${destinationCity} (${formatCurrency(pricing.totalAmount)})`,
    })

    toast.success(`Created booking ${shipmentNo} with LR ${lrNo}`)
    setShowCreate(false)
    setPrintLr(newShipment)
  }

  const columns: TableColumn<Shipment>[] = useMemo(
    () => [
      {
        accessorKey: 'shipmentNo',
        header: 'Shipment / LR',
        cell: ({ row }) => (
          <div>
            <div className="font-mono-id font-semibold text-[var(--color-primary)]">
              {row.original.shipmentNo}
            </div>
            <div className="font-mono-id text-[11px] text-[var(--color-text-muted)]">
              {row.original.lrNo}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'consignorName',
        header: 'Customer',
        cell: ({ row }) => (
          <div className="max-w-[210px] truncate font-medium">{row.original.consignorName}</div>
        ),
      },
      {
        id: 'lane',
        header: 'Lane',
        cell: ({ row }) => (
          <span>
            {row.original.originCity} → {row.original.destinationCity}
          </span>
        ),
      },
      {
        id: 'cargo',
        header: 'Pkg / Chg. Wt.',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {row.original.packageCount} pkgs · {row.original.chargeableWeightKg} kg
          </span>
        ),
      },
      {
        accessorKey: 'totalAmount',
        header: 'Total (Demo)',
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums">{formatCurrency(row.original.totalAmount)}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'bookingDate',
        header: 'Booked',
        cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.bookingDate)}</span>,
      },
      {
        id: 'actions',
        header: 'LR',
        enableSorting: false,
        cell: ({ row }) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setPrintLr(row.original)
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--color-border)] hover:bg-[var(--color-surface)] text-[11px] font-medium cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> LR
          </button>
        ),
      },
    ],
    []
  )

  const exportHeaders = ['Shipment No', 'LR No', 'Customer', 'Origin', 'Destination', 'Packages', 'Actual Kg', 'Chargeable Kg', 'Total INR', 'Status']
  const exportRows = filtered.map((s) => [
    s.shipmentNo, s.lrNo, s.consignorName, s.originCity, s.destinationCity,
    s.packageCount, s.actualWeightKg, s.chargeableWeightKg, s.totalAmount, s.status,
  ])

  return (
    <div className="space-y-4">
      <PageHeader
        title="Shipment Bookings & Consignments"
        badge="Core ERP"
        subtitle="Create freight bookings with live volumetric weight calculation, rate card pricing, and printable Lorry Receipts."
        actions={
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-[#C95618] hover:bg-[#A84412] text-white text-[13px] font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Shipment Booking
          </button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search shipment no, LR, customer, city…"
        onExportCsv={() => exportToCsv('POEAGE-Shipments', exportHeaders, exportRows)}
        onExportExcel={() => exportToExcel('POEAGE-Shipments', 'Shipments', exportHeaders, exportRows)}
        onExportPdf={() => exportToPdf('POEAGE-Shipments', 'Shipment Booking Register', exportHeaders, exportRows)}
        toolbarExtra={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 px-2 rounded-md border border-[var(--color-border)] bg-[var(--color-card)] text-[12px]"
          >
            <option value="all">All Statuses</option>
            <option value="booked">Booked</option>
            <option value="awaiting_pickup">Awaiting Pickup</option>
            <option value="at_hub">At Hub</option>
            <option value="in_transit">In Transit</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="delayed">Delayed</option>
          </select>
        }
      />

      {/* Create Booking Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55" onClick={() => setShowCreate(false)}>
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto poeage-card p-5 space-y-4 animate-poeage-in"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--color-border)]">
              <h2 className="font-display text-[20px] font-bold">New Shipment Booking</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="p-1 rounded hover:bg-[var(--color-surface)] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Booking Customer *</span>
                <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]">
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.companyName}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Consignee Name *</span>
                <input required value={consigneeName} onChange={(e) => setConsigneeName(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]" />
              </label>
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Origin City</span>
                <select value={originCity} onChange={(e) => setOriginCity(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]">
                  {['Erode', 'Coimbatore', 'Salem', 'Chennai', 'Madurai', 'Tiruppur', 'Bengaluru'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Destination City</span>
                <select value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]">
                  {['Chennai', 'Coimbatore', 'Salem', 'Bengaluru', 'Madurai', 'Erode', 'Kochi'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Service Type</span>
                <select value={serviceTypeId} onChange={(e) => setServiceTypeId(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]">
                  {serviceTypes.map((st) => <option key={st.id} value={st.id}>{st.name} ({st.code})</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Rate Card</span>
                <select value={rateCardId} onChange={(e) => setRateCardId(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]">
                  {rateCards.map((rc) => <option key={rc.id} value={rc.id}>{rc.name} (₹{rc.unitRate})</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Cargo Description *</span>
                <input required value={cargoDescription} onChange={(e) => setCargoDescription(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]" />
              </label>
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Priority &amp; Payment</span>
                <div className="mt-1 flex gap-2">
                  <select value={priority} onChange={(e) => setPriority(e.target.value as PriorityLevel)} className="flex-1 h-9 px-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]">
                    <option value="Standard">Standard</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                    <option value="Express">Express</option>
                  </select>
                  <select value={paymentType} onChange={(e) => setPaymentType(e.target.value as FreightPaymentType)} className="flex-1 h-9 px-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]">
                    <option value="Prepaid">Prepaid</option>
                    <option value="To Pay">To Pay</option>
                    <option value="Credit Account">Credit Account</option>
                    <option value="Demonstration Contract Billing">Contract</option>
                  </select>
                </div>
              </label>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-[13px]">
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Packages</span>
                <input type="number" min={1} value={packageCount} onChange={(e) => setPackageCount(Number(e.target.value))} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] tabular-nums" />
              </label>
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Actual Wt (kg)</span>
                <input type="number" min={1} step="0.5" value={actualWeightKg} onChange={(e) => setActualWeightKg(Number(e.target.value))} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] tabular-nums" />
              </label>
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Volume (m³)</span>
                <input type="number" min={0} step="0.1" value={volumeM3} onChange={(e) => setVolumeM3(Number(e.target.value))} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] tabular-nums" />
              </label>
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">Handling (₹)</span>
                <input type="number" min={0} value={handlingCharge} onChange={(e) => setHandlingCharge(Number(e.target.value))} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] tabular-nums" />
              </label>
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">COD Amt (₹)</span>
                <input type="number" min={0} value={codAmount} onChange={(e) => setCodAmount(Number(e.target.value))} className="mt-1 w-full h-9 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] tabular-nums" />
              </label>
            </div>

            {/* Live Pricing Summary */}
            <div className="p-3.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] grid grid-cols-2 md:grid-cols-4 gap-3 text-[12px]">
              <div>
                <div className="text-[var(--color-text-muted)]">Volumetric Wt</div>
                <div className="font-semibold tabular-nums">{weightCalc.volumetricWeightKg} kg</div>
              </div>
              <div>
                <div className="text-[var(--color-text-muted)]">Chargeable Wt ({weightCalc.basis})</div>
                <div className="font-bold text-[var(--color-primary)] tabular-nums">{weightCalc.chargeableWeightKg} kg</div>
              </div>
              <div>
                <div className="text-[var(--color-text-muted)]">Subtotal (pre-tax)</div>
                <div className="font-semibold tabular-nums">{formatCurrency(pricing.taxableSubtotal)}</div>
              </div>
              <div>
                <div className="text-[var(--color-text-muted)]">Grand Total (incl. 18% demo tax)</div>
                <div className="font-display text-[18px] font-bold tabular-nums">{formatCurrency(pricing.totalAmount)}</div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 h-9 rounded-md border border-[var(--color-border)] text-[13px] cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-5 h-9 rounded-md bg-[#C95618] hover:bg-[#A84412] text-white text-[13px] font-medium cursor-pointer">
                Confirm Booking &amp; Generate LR
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Lorry Receipt Modal */}
      {printLr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setPrintLr(null)}>
          <div className="w-full max-w-2xl bg-white text-[#162638] rounded-xl shadow-2xl p-6 max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-[#DDE5ED] pb-4">
              <BrandLogo variant="print" />
              <div className="text-right">
                <div className="font-display text-lg font-bold">CONSIGNMENT NOTE / LR</div>
                <div className="font-mono-id text-sm font-semibold text-[#C95618]">{printLr.lrNo}</div>
                <div className="text-[11px] text-[#6B8091]">Shipment: {printLr.shipmentNo}</div>
              </div>
            </div>
            <div className="my-2 px-2 py-1 text-center text-[10px] font-semibold uppercase tracking-wider bg-[#FEF3C7] text-[#92400E] rounded">
              {BRAND.demoDocNotice}
            </div>
            <div className="grid grid-cols-2 gap-4 my-4 text-[12px]">
              <div className="p-3 rounded border border-[#DDE5ED]">
                <div className="text-[10px] font-semibold uppercase text-[#6B8091]">Consignor</div>
                <div className="font-semibold mt-0.5">{printLr.consignorName}</div>
                <div className="text-[#53697B]">{printLr.consignorAddress}</div>
              </div>
              <div className="p-3 rounded border border-[#DDE5ED]">
                <div className="text-[10px] font-semibold uppercase text-[#6B8091]">Consignee</div>
                <div className="font-semibold mt-0.5">{printLr.consigneeName}</div>
                <div className="text-[#53697B]">{printLr.consigneeAddress}</div>
              </div>
            </div>
            <table className="w-full text-[12px] border border-[#DDE5ED] mb-4">
              <thead className="bg-[#EAF0F5]">
                <tr>
                  <th className="p-2 text-left">Cargo Description</th>
                  <th className="p-2 text-right">Pkgs</th>
                  <th className="p-2 text-right">Actual Wt</th>
                  <th className="p-2 text-right">Chg. Wt</th>
                  <th className="p-2 text-right">Freight</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-[#DDE5ED]">
                  <td className="p-2">{printLr.cargoDescription} ({printLr.originCity} → {printLr.destinationCity})</td>
                  <td className="p-2 text-right tabular-nums">{printLr.packageCount}</td>
                  <td className="p-2 text-right tabular-nums">{printLr.actualWeightKg} kg</td>
                  <td className="p-2 text-right tabular-nums">{printLr.chargeableWeightKg} kg</td>
                  <td className="p-2 text-right tabular-nums font-semibold">{formatCurrency(printLr.baseFreight)}</td>
                </tr>
              </tbody>
            </table>
            <div className="flex items-end justify-between border-t border-[#DDE5ED] pt-4">
              <BarcodeLabel value={printLr.lrNo} height={38} />
              <div className="text-right text-[12px] space-y-0.5 tabular-nums">
                <div>Handling: {formatCurrency(printLr.handlingCharge)} · Delivery: {formatCurrency(printLr.deliveryCharge)}</div>
                <div>Demo Tax ({printLr.taxRatePercent}%): {formatCurrency(printLr.taxAmount)}</div>
                <div className="text-base font-bold">Total: {formatCurrency(printLr.totalAmount)}</div>
                <div className="text-[11px] text-[#53697B]">Payment: {printLr.paymentType}</div>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#DDE5ED] flex items-center justify-between">
              <DeveloperCredit />
              <div className="flex gap-2 no-print">
                <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#162638] text-white text-[12px] font-medium cursor-pointer">
                  <Printer className="w-3.5 h-3.5" /> Print LR
                </button>
                <button type="button" onClick={() => setPrintLr(null)} className="px-3 py-1.5 rounded border border-[#DDE5ED] text-[12px] cursor-pointer">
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
