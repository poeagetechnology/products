import { useLiveQuery } from 'dexie-react-hooks'
import { CheckCheck } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { ROLES } from '@/config/roles'
import { useAppStore } from '@/stores/appStore'
import { EntityTablePage } from '@/features/common/EntityTablePage'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatDateTime } from '@/utils/format'

export function CustomersView() {
  const data = useLiveQuery(() => db.customers.toArray(), [], [])
  return (
    <EntityTablePage
      title="Customer Directory"
      subtitle="B2B and B2C logistics accounts with payment terms and credit limits (fictional demo records)."
      badge={`${data.length} Customers`}
      data={data}
      exportName="POEAGE-Customers"
      columns={[
        { key: 'code', header: 'Code', type: 'mono' },
        { key: 'companyName', header: 'Company' },
        { key: 'category', header: 'Category' },
        { key: 'city', header: 'City' },
        { key: 'paymentTermsDays', header: 'Terms (Days)', type: 'number' },
        { key: 'creditLimit', header: 'Credit Limit', type: 'currency' },
        { key: 'accountManager', header: 'Account Manager' },
      ]}
    />
  )
}

export function EnquiriesView() {
  const data = useLiveQuery(() => db.enquiries.toArray(), [], [])
  return (
    <EntityTablePage
      title="Customer Freight Enquiries"
      subtitle="Track incoming rate enquiries and conversion pipeline."
      badge={`${data.length} Enquiries`}
      data={data}
      exportName="POEAGE-Enquiries"
      columns={[
        { key: 'enquiryNo', header: 'Enquiry No', type: 'mono' },
        { key: 'origin', header: 'Origin' },
        { key: 'destination', header: 'Destination' },
        { key: 'cargoCategory', header: 'Cargo' },
        { key: 'packageCount', header: 'Pkgs', type: 'number' },
        { key: 'estimatedWeightKg', header: 'Est. kg', type: 'number' },
        { key: 'enquiryDate', header: 'Date', type: 'date' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function QuotationsView() {
  const data = useLiveQuery(() => db.quotations.toArray(), [], [])
  return (
    <EntityTablePage
      title="Freight Quotations"
      subtitle="Estimated freight proposals (not recognised as completed revenue)."
      badge={`${data.length} Quotes`}
      data={data}
      exportName="POEAGE-Quotations"
      columns={[
        { key: 'quotationNo', header: 'Quote No', type: 'mono' },
        { key: 'origin', header: 'Origin' },
        { key: 'destination', header: 'Destination' },
        { key: 'actualWeightKg', header: 'Actual kg', type: 'number' },
        { key: 'chargeableWeightKg', header: 'Chg. kg', type: 'number' },
        { key: 'totalAmount', header: 'Total (Demo)', type: 'currency' },
        { key: 'validUntil', header: 'Valid Until', type: 'date' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function RateCardsView() {
  const data = useLiveQuery(() => db.rateCards.toArray(), [], [])
  return (
    <EntityTablePage
      title="Freight Rate Cards"
      subtitle="Configured pricing engine rules. Updating future rates preserves historical booking snapshots."
      badge={`${data.length} Rate Cards`}
      data={data}
      exportName="POEAGE-RateCards"
      columns={[
        { key: 'code', header: 'Code', type: 'mono' },
        { key: 'name', header: 'Rate Card Name' },
        { key: 'originZone', header: 'Origin' },
        { key: 'destinationZone', header: 'Destination' },
        { key: 'pricingMethod', header: 'Method' },
        { key: 'unitRate', header: 'Unit Rate', type: 'currency' },
        { key: 'minCharge', header: 'Min Charge', type: 'currency' },
        { key: 'effectiveDate', header: 'Effective', type: 'date' },
      ]}
    />
  )
}

export function PickupRequestsView() {
  const data = useLiveQuery(() => db.pickupRequests.toArray(), [], [])
  return (
    <EntityTablePage
      title="Pickup Requests & Scheduling"
      subtitle="First-mile pickup coordination linked to shipment bookings."
      badge={`${data.length} Requests`}
      data={data}
      exportName="POEAGE-Pickups"
      columns={[
        { key: 'pickupNo', header: 'Pickup No', type: 'mono' },
        { key: 'requestedDate', header: 'Requested', type: 'date' },
        { key: 'timeWindow', header: 'Window' },
        { key: 'packageCount', header: 'Pkgs', type: 'number' },
        { key: 'estimatedWeightKg', header: 'Est. kg', type: 'number' },
        { key: 'requiredVehicleCategory', header: 'Vehicle Type' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function CargoReceivingView() {
  const data = useLiveQuery(() => db.cargoReceipts.toArray(), [], [])
  return (
    <EntityTablePage
      title="Cargo Receiving Register"
      subtitle="Origin hub intake verification. Received cargo is tracked as customer custody, never owned inventory."
      badge={`${data.length} Receipts`}
      data={data}
      exportName="POEAGE-CargoReceipts"
      columns={[
        { key: 'receiptNo', header: 'Receipt No', type: 'mono' },
        { key: 'expectedPackages', header: 'Expected', type: 'number' },
        { key: 'receivedPackages', header: 'Received', type: 'number' },
        { key: 'recordedWeightKg', header: 'Wt (kg)', type: 'number' },
        { key: 'storageLocation', header: 'Bay' },
        { key: 'condition', header: 'Condition' },
        { key: 'receivedBy', header: 'Received By' },
        { key: 'receivedAt', header: 'Date', type: 'date' },
      ]}
    />
  )
}

export function ManifestsView() {
  const data = useLiveQuery(() => db.manifests.toArray(), [], [])
  return (
    <EntityTablePage
      title="Freight Manifests"
      subtitle="Manifest verification linking line-haul trips, vehicles, and allocated consignments."
      badge={`${data.length} Manifests`}
      data={data}
      exportName="POEAGE-Manifests"
      columns={[
        { key: 'manifestNo', header: 'Manifest No', type: 'mono' },
        { key: 'totalPackages', header: 'Pkgs', type: 'number' },
        { key: 'totalWeightKg', header: 'Weight kg', type: 'number' },
        { key: 'totalVolumeM3', header: 'Volume m³', type: 'number' },
        { key: 'verifiedBy', header: 'Verified By' },
        { key: 'createdAt', header: 'Created', type: 'date' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function FleetView({ mode = 'all' }: { mode?: 'all' | 'available' | 'hired' }) {
  const all = useLiveQuery(() => db.vehicles.toArray(), [], [])
  const data = mode === 'available'
    ? all.filter((v) => v.status === 'available')
    : mode === 'hired'
      ? all.filter((v) => v.ownershipType === 'Hired')
      : all
  return (
    <EntityTablePage
      title={mode === 'available' ? 'Vehicle Availability' : mode === 'hired' ? 'Hired Vehicles' : 'Vehicle Fleet Directory'}
      subtitle="Illustrative fleet capacities and ownership classification. Hired vehicles are excluded from owned asset value."
      badge={`${data.length} Vehicles`}
      data={data}
      exportName="POEAGE-Fleet"
      columns={[
        { key: 'code', header: 'Vehicle Code', type: 'mono' },
        { key: 'regNoDemo', header: 'Reg (Demo)', type: 'mono' },
        { key: 'brand', header: 'Brand' },
        { key: 'model', header: 'Model' },
        { key: 'category', header: 'Category' },
        { key: 'ownershipType', header: 'Ownership' },
        { key: 'payloadCapacityKg', header: 'Payload kg', type: 'number' },
        { key: 'volumeCapacityM3', header: 'Volume m³', type: 'number' },
        { key: 'odometerKm', header: 'Odometer km', type: 'number' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function DriversView() {
  const data = useLiveQuery(() => db.drivers.toArray(), [], [])
  return (
    <EntityTablePage
      title="Driver Directory & Assignments"
      subtitle="Fictional driver profiles and demo qualification reminders."
      badge={`${data.length} Drivers`}
      data={data}
      exportName="POEAGE-Drivers"
      columns={[
        { key: 'driverCode', header: 'Driver ID', type: 'mono' },
        { key: 'name', header: 'Name' },
        { key: 'licenseRefDemo', header: 'Licence Ref (Demo)', type: 'mono' },
        { key: 'experienceYears', header: 'Exp (Yrs)', type: 'number' },
        { key: 'completedTripsCount', header: 'Trips', type: 'number' },
        { key: 'dailyAllowanceRate', header: 'Daily Allow.', type: 'currency' },
        { key: 'availability', header: 'Availability', type: 'status' },
      ]}
    />
  )
}

export function FuelView() {
  const data = useLiveQuery(() => db.fuelRecords.toArray(), [], [])
  return (
    <EntityTablePage
      title="Fuel & Energy Expenditure"
      subtitle="Simulated fuel fills and EV charging logs linked to vehicles and trips."
      badge={`${data.length} Records`}
      data={data}
      exportName="POEAGE-Fuel"
      columns={[
        { key: 'date', header: 'Date', type: 'date' },
        { key: 'fuelType', header: 'Fuel Type' },
        { key: 'quantity', header: 'Qty (L/kWh)', type: 'number' },
        { key: 'unitCost', header: 'Rate', type: 'currency' },
        { key: 'totalAmount', header: 'Total', type: 'currency' },
        { key: 'odometerKm', header: 'Odometer', type: 'number' },
        { key: 'stationDemo', header: 'Station (Demo)' },
      ]}
    />
  )
}

export function MaintenanceView() {
  const data = useLiveQuery(() => db.maintenanceRecords.toArray(), [], [])
  return (
    <EntityTablePage
      title="Vehicle Maintenance Schedule"
      subtitle="Preventive and corrective service records blocking incompatible vehicle allocations."
      badge={`${data.length} Jobs`}
      data={data}
      exportName="POEAGE-Maintenance"
      columns={[
        { key: 'category', header: 'Category' },
        { key: 'reportedConcern', header: 'Concern' },
        { key: 'workshopName', header: 'Workshop' },
        { key: 'scheduledDate', header: 'Scheduled', type: 'date' },
        { key: 'estimatedCost', header: 'Est. Cost', type: 'currency' },
        { key: 'actualCost', header: 'Actual Cost', type: 'currency' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function VehicleDocsView() {
  const data = useLiveQuery(() => db.vehicleDocuments.toArray(), [], [])
  return (
    <EntityTablePage
      title="Vehicle Documentation Reminders"
      subtitle="Illustrative administrative checklist — not verified against government transport portals."
      badge={`${data.length} Docs`}
      data={data}
      exportName="POEAGE-VehicleDocs"
      columns={[
        { key: 'category', header: 'Document Type' },
        { key: 'referenceDemo', header: 'Reference (Demo)', type: 'mono' },
        { key: 'issueDate', header: 'Issue Date', type: 'date' },
        { key: 'expiryDate', header: 'Expiry Date', type: 'date' },
        { key: 'assignedStaff', header: 'Owner' },
        { key: 'reviewStatus', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function HubsView() {
  const data = useLiveQuery(() => db.hubs.toArray(), [], [])
  return (
    <EntityTablePage
      title="Hub & Warehouse Management"
      subtitle="Multi-hub network facilities supporting collection, storage, cross-docking and final delivery."
      badge={`${data.length} Hubs`}
      data={data}
      exportName="POEAGE-Hubs"
      columns={[
        { key: 'code', header: 'Code', type: 'mono' },
        { key: 'name', header: 'Hub Name' },
        { key: 'city', header: 'City' },
        { key: 'hubType', header: 'Hub Type' },
        { key: 'managerName', header: 'Manager' },
        { key: 'loadingZones', header: 'Docks', type: 'number' },
        { key: 'operatingHours', header: 'Hours' },
      ]}
    />
  )
}

export function CustodyView() {
  const data = useLiveQuery(() => db.custodyEvents.toArray(), [], [])
  return (
    <EntityTablePage
      title="Cargo Custody Register"
      subtitle="Traceable physical package custody ledger independent from business inventory assets."
      badge={`${data.length} Events`}
      data={data}
      exportName="POEAGE-Custody"
      columns={[
        { key: 'timestamp', header: 'Timestamp', type: 'date' },
        { key: 'action', header: 'Action', type: 'status' },
        { key: 'fromLocation', header: 'From' },
        { key: 'toLocation', header: 'To' },
        { key: 'performedBy', header: 'Staff' },
        { key: 'notes', header: 'Notes' },
      ]}
    />
  )
}

export function HubTransfersView({ mode = 'all' }: { mode?: 'all' | 'cross_dock' }) {
  const all = useLiveQuery(() => db.hubTransfers.toArray(), [], [])
  const data = mode === 'cross_dock' ? all.filter((h) => h.transferType === 'cross_dock') : all
  return (
    <EntityTablePage
      title={mode === 'cross_dock' ? 'Cross-Docking Operations' : 'Inter-Hub Transfers'}
      subtitle="Multi-leg freight transfers without duplicating package counts or revenue."
      badge={`${data.length} Transfers`}
      data={data}
      exportName="POEAGE-HubTransfers"
      columns={[
        { key: 'transferNo', header: 'Transfer No', type: 'mono' },
        { key: 'transferType', header: 'Type' },
        { key: 'packageCount', header: 'Pkgs', type: 'number' },
        { key: 'totalWeightKg', header: 'Weight kg', type: 'number' },
        { key: 'responsibleStaff', header: 'Coordinator' },
        { key: 'transferDate', header: 'Date', type: 'date' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function ConsolidationsView() {
  const data = useLiveQuery(() => db.consolidations.toArray(), [], [])
  return (
    <EntityTablePage
      title="Shipment Consolidation"
      subtitle="Group compatible PTL and parcel consignments into single line-haul dispatches."
      data={data}
      exportName="POEAGE-Consolidations"
      columns={[
        { key: 'consolidationNo', header: 'Ref No', type: 'mono' },
        { key: 'totalWeightKg', header: 'Weight kg', type: 'number' },
        { key: 'totalVolumeM3', header: 'Volume m³', type: 'number' },
        { key: 'coordinator', header: 'Coordinator' },
        { key: 'plannedDispatchDate', header: 'Dispatch Date', type: 'date' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function ExceptionsView() {
  const data = useLiveQuery(() => db.exceptions.toArray(), [], [])
  return (
    <EntityTablePage
      title="Shipment Exceptions Register"
      subtitle="Central operational exception queue preserving original issues and resolution history."
      badge={`${data.filter((e) => e.status === 'open').length} Open`}
      data={data}
      exportName="POEAGE-Exceptions"
      columns={[
        { key: 'exceptionNo', header: 'Exception No', type: 'mono' },
        { key: 'category', header: 'Category' },
        { key: 'severity', header: 'Severity', type: 'status' },
        { key: 'location', header: 'Location' },
        { key: 'affectedPackages', header: 'Pkgs', type: 'number' },
        { key: 'assignedCoordinator', header: 'Coordinator' },
        { key: 'reportedDate', header: 'Reported', type: 'date' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function DeliveriesView({ mode = 'all' }: { mode?: 'all' | 'failed' }) {
  const all = useLiveQuery(() => db.deliveries.toArray(), [], [])
  const data = mode === 'failed' ? all.filter((d) => d.status === 'failed_delivery') : all
  return (
    <EntityTablePage
      title={mode === 'failed' ? 'Failed Deliveries' : 'Last-Mile Delivery Dispatch'}
      subtitle="Final-mile delivery schedules, confirmations, and exception handling."
      badge={`${data.length} Deliveries`}
      data={data}
      exportName="POEAGE-Deliveries"
      columns={[
        { key: 'deliveryNo', header: 'Delivery No', type: 'mono' },
        { key: 'consigneeName', header: 'Consignee' },
        { key: 'expectedPackages', header: 'Expected', type: 'number' },
        { key: 'deliveredPackages', header: 'Delivered', type: 'number' },
        { key: 'timeWindow', header: 'Window' },
        { key: 'scheduledDate', header: 'Scheduled', type: 'date' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function PodsView() {
  const data = useLiveQuery(() => db.pods.toArray(), [], [])
  return (
    <EntityTablePage
      title="Proof of Delivery (POD)"
      subtitle="Demonstration delivery acknowledgements — not real customer signatures."
      badge={`${data.length} PODs`}
      data={data}
      exportName="POEAGE-POD"
      columns={[
        { key: 'podNo', header: 'POD No', type: 'mono' },
        { key: 'consigneeName', header: 'Consignee' },
        { key: 'deliveredPackages', header: 'Pkgs', type: 'number' },
        { key: 'condition', header: 'Condition' },
        { key: 'recordedBy', header: 'Recorded By' },
        { key: 'deliveryDate', header: 'Date', type: 'date' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function ReturnsView() {
  const data = useLiveQuery(() => db.returns.toArray(), [], [])
  return (
    <EntityTablePage
      title="Reverse Logistics & Return Shipments"
      subtitle="Return shipments linked independently to original consignment history."
      badge={`${data.length} Returns`}
      data={data}
      exportName="POEAGE-Returns"
      columns={[
        { key: 'returnNo', header: 'Return No', type: 'mono' },
        { key: 'reason', header: 'Reason' },
        { key: 'returnedPackages', header: 'Pkgs', type: 'number' },
        { key: 'currentLocation', header: 'Current Loc' },
        { key: 'returnDestination', header: 'Return To' },
        { key: 'returnFreightRate', header: 'Freight', type: 'currency' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function CodView() {
  const data = useLiveQuery(() => db.codRecords.toArray(), [], [])
  return (
    <EntityTablePage
      title="Cash on Delivery (COD) Register"
      subtitle="COD collected on behalf of merchants is tracked separately from freight revenue."
      badge={`${data.length} COD`}
      data={data}
      exportName="POEAGE-COD"
      columns={[
        { key: 'consigneeName', header: 'Consignee' },
        { key: 'expectedAmount', header: 'Expected COD', type: 'currency' },
        { key: 'collectedAmount', header: 'Collected', type: 'currency' },
        { key: 'remittedAmount', header: 'Remitted', type: 'currency' },
        { key: 'collectionDate', header: 'Collected Date', type: 'date' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function VendorsView({ mode = 'all' }: { mode?: 'all' | 'workshops' }) {
  const all = useLiveQuery(() => db.vendors.toArray(), [], [])
  const data = mode === 'workshops' ? all.filter((v) => v.category === 'Workshop Partner') : all
  return (
    <EntityTablePage
      title={mode === 'workshops' ? 'Workshop Partners' : 'Transport Vendors'}
      subtitle="External fleet operators, contractors, handling partners, and workshops."
      badge={`${data.length} Partners`}
      data={data}
      exportName="POEAGE-Vendors"
      columns={[
        { key: 'code', header: 'Code', type: 'mono' },
        { key: 'name', header: 'Vendor Name' },
        { key: 'category', header: 'Category' },
        { key: 'city', header: 'City' },
        { key: 'paymentTermsDays', header: 'Terms (Days)', type: 'number' },
        { key: 'openingPayable', header: 'Opening Bal', type: 'currency' },
      ]}
    />
  )
}

export function WorkOrdersView() {
  const data = useLiveQuery(() => db.workOrders.toArray(), [], [])
  return (
    <EntityTablePage
      title="Transport Work Orders"
      subtitle="Subcontracted hired vehicle assignments and agreed freight charges."
      data={data}
      exportName="POEAGE-WorkOrders"
      columns={[
        { key: 'workOrderNo', header: 'WO No', type: 'mono' },
        { key: 'vehicleRef', header: 'Vehicle', type: 'mono' },
        { key: 'driverNameDemo', header: 'Driver (Demo)' },
        { key: 'routeName', header: 'Route' },
        { key: 'agreedCharge', header: 'Agreed', type: 'currency' },
        { key: 'expectedCompletion', header: 'ETA', type: 'date' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function VendorInvoicesView({ mode = 'all' }: { mode?: 'all' | 'payables' }) {
  const all = useLiveQuery(() => db.vendorInvoices.toArray(), [], [])
  const data = mode === 'payables' ? all.filter((i) => i.totalPayable - i.amountPaid > 0.01) : all
  return (
    <EntityTablePage
      title={mode === 'payables' ? 'Vendor Payables' : 'Vendor Invoices'}
      subtitle="Subcontractor billing reconciled against transport work orders."
      data={data}
      exportName="POEAGE-VendorInvoices"
      columns={[
        { key: 'invoiceNo', header: 'Invoice No', type: 'mono' },
        { key: 'invoiceDate', header: 'Date', type: 'date' },
        { key: 'dueDate', header: 'Due Date', type: 'date' },
        { key: 'totalPayable', header: 'Total Payable', type: 'currency' },
        { key: 'amountPaid', header: 'Paid', type: 'currency' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function VendorPaymentsView() {
  const data = useLiveQuery(() => db.vendorPayments.toArray(), [], [])
  return (
    <EntityTablePage
      title="Vendor Payments"
      subtitle="Simulated outward payments against vendor invoices."
      data={data}
      exportName="POEAGE-VendorPayments"
      columns={[
        { key: 'paymentNo', header: 'Payment No', type: 'mono' },
        { key: 'date', header: 'Date', type: 'date' },
        { key: 'amount', header: 'Amount', type: 'currency' },
        { key: 'paymentMethod', header: 'Method' },
        { key: 'referenceDemo', header: 'Ref (Demo)', type: 'mono' },
      ]}
    />
  )
}

export function DriverAdvancesView() {
  const data = useLiveQuery(() => db.driverAdvances.toArray(), [], [])
  return (
    <EntityTablePage
      title="Driver Advances Register"
      subtitle="Advances issued are reconciled at trip settlement and not double-counted as expenses."
      data={data}
      exportName="POEAGE-DriverAdvances"
      columns={[
        { key: 'advanceNo', header: 'Advance No', type: 'mono' },
        { key: 'date', header: 'Date', type: 'date' },
        { key: 'amount', header: 'Advance Amt', type: 'currency' },
        { key: 'paymentMethod', header: 'Method' },
        { key: 'approvedBy', header: 'Approved By' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function TripExpensesView() {
  const data = useLiveQuery(() => db.tripExpenses.toArray(), [], [])
  return (
    <EntityTablePage
      title="Trip Expense Register"
      subtitle="Actual fuel, toll, allowance, and route-level expenses."
      data={data}
      exportName="POEAGE-TripExpenses"
      columns={[
        { key: 'date', header: 'Date', type: 'date' },
        { key: 'category', header: 'Category' },
        { key: 'amount', header: 'Amount', type: 'currency' },
        { key: 'paymentMethod', header: 'Method' },
        { key: 'approvalStatus', header: 'Approval', type: 'status' },
        { key: 'notes', header: 'Notes' },
      ]}
    />
  )
}

export function TripSettlementsView() {
  const data = useLiveQuery(() => db.tripSettlements.toArray(), [], [])
  return (
    <EntityTablePage
      title="Trip Settlements"
      subtitle="Reconciled advance vs eligible expenses showing return due or reimbursement due."
      data={data}
      exportName="POEAGE-TripSettlements"
      columns={[
        { key: 'settlementNo', header: 'Settlement No', type: 'mono' },
        { key: 'driverAdvanceTotal', header: 'Advance', type: 'currency' },
        { key: 'expensesPaidFromAdvance', header: 'Adv Expenses', type: 'currency' },
        { key: 'remainingAdvance', header: 'Return Due', type: 'currency' },
        { key: 'reimbursementDue', header: 'Reimburse', type: 'currency' },
        { key: 'allocatedRevenue', header: 'Alloc. Rev', type: 'currency' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function CollectionsView() {
  const data = useLiveQuery(() => db.customerPayments.toArray(), [], [])
  return (
    <EntityTablePage
      title="Customer Collections"
      subtitle="Recorded payments allocated against freight invoices."
      data={data}
      exportName="POEAGE-Collections"
      columns={[
        { key: 'receiptNo', header: 'Receipt No', type: 'mono' },
        { key: 'paymentDate', header: 'Date', type: 'date' },
        { key: 'amount', header: 'Amount', type: 'currency' },
        { key: 'paymentMethod', header: 'Method' },
        { key: 'referenceDemo', header: 'Ref (Demo)', type: 'mono' },
        { key: 'receivedBy', header: 'Received By' },
      ]}
    />
  )
}

export function CompanyExpensesView() {
  const data = useLiveQuery(() => db.companyExpenses.toArray(), [], [])
  return (
    <EntityTablePage
      title="Company Overhead Expenses"
      subtitle="Office rent, salaries, electricity, warehouse lease, and general expenses."
      data={data}
      exportName="POEAGE-CompanyExpenses"
      columns={[
        { key: 'expenseNo', header: 'Expense No', type: 'mono' },
        { key: 'category', header: 'Category' },
        { key: 'date', header: 'Date', type: 'date' },
        { key: 'description', header: 'Description' },
        { key: 'amount', header: 'Amount', type: 'currency' },
        { key: 'paymentMethod', header: 'Method' },
        { key: 'approvalStatus', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function CashCounterView() {
  const data = useLiveQuery(() => db.cashSessions.toArray(), [], [])
  return (
    <EntityTablePage
      title="Branch Cash Counter & Daybook"
      subtitle="Daily cash drawer reconciliation keeping COD cash strictly separate."
      data={data}
      exportName="POEAGE-CashCounter"
      columns={[
        { key: 'date', header: 'Date', type: 'date' },
        { key: 'cashierName', header: 'Cashier' },
        { key: 'openingCash', header: 'Opening', type: 'currency' },
        { key: 'cashCollections', header: 'Collections', type: 'currency' },
        { key: 'driverAdvancesIssued', header: 'Adv Issued', type: 'currency' },
        { key: 'codCashHeld', header: 'COD Held', type: 'currency' },
        { key: 'expectedClosing', header: 'Exp. Closing', type: 'currency' },
        { key: 'status', header: 'Status', type: 'status' },
      ]}
    />
  )
}

export function BranchesView() {
  const data = useLiveQuery(() => db.branches.toArray(), [], [])
  return (
    <EntityTablePage
      title="Branch Management"
      subtitle="Multi-branch logistics network offices across Tamil Nadu."
      data={data}
      exportName="POEAGE-Branches"
      columns={[
        { key: 'code', header: 'Code', type: 'mono' },
        { key: 'name', header: 'Branch Name' },
        { key: 'city', header: 'City' },
        { key: 'managerName', header: 'Manager' },
        { key: 'businessHours', header: 'Hours' },
        { key: 'invoicePrefix', header: 'Inv Prefix', type: 'mono' },
      ]}
    />
  )
}

export function StaffView() {
  const data = useLiveQuery(() => db.staff.toArray(), [], [])
  return (
    <EntityTablePage
      title="Staff Management"
      subtitle="Fictional employee roster assigned across branches and operational roles."
      data={data}
      exportName="POEAGE-Staff"
      columns={[
        { key: 'employeeId', header: 'Employee ID', type: 'mono' },
        { key: 'name', header: 'Name' },
        { key: 'department', header: 'Department' },
        { key: 'roleId', header: 'Simulated Role' },
        { key: 'joiningDate', header: 'Joined', type: 'date' },
      ]}
    />
  )
}

export function ActivityHistoryView() {
  const data = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().toArray(), [], [])
  return (
    <EntityTablePage
      title="Activity History (Local Audit Log)"
      subtitle="Read-only local log of operational and financial actions."
      badge={`${data.length} Events`}
      data={data}
      exportName="POEAGE-ActivityLog"
      columns={[
        { key: 'timestamp', header: 'Date', type: 'date' },
        { key: 'action', header: 'Action' },
        { key: 'entityRef', header: 'Reference', type: 'mono' },
        { key: 'userName', header: 'User' },
        { key: 'userRole', header: 'Role' },
        { key: 'newValue', header: 'Details' },
      ]}
    />
  )
}

export function NotificationsView() {
  const items = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), [], [])

  const markAllRead = async () => {
    const unread = items.filter((n) => !n.read)
    for (const n of unread) {
      await db.notifications.update(n.id, { read: true })
    }
    toast.success('All notifications marked as read.')
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications Centre"
        badge={`${items.filter((i) => !i.read).length} Unread`}
        subtitle="Locally generated operational alerts across bookings, fleet maintenance, exceptions and receivables."
        actions={
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-surface)] text-[13px] font-medium cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        }
      />
      <div className="space-y-2.5">
        {items.map((n) => (
          <div
            key={n.id}
            onClick={() => db.notifications.update(n.id, { read: true })}
            className={`poeage-card p-4 flex items-start justify-between gap-3 cursor-pointer transition-colors ${!n.read ? 'border-l-4 border-l-[#C95618]' : 'opacity-75'}`}
          >
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-[14px]">{n.title}</span>
                <StatusBadge status={n.priority} />
                <span className="text-[11px] uppercase tracking-wider text-[var(--color-text-muted)]">{n.category}</span>
              </div>
              <p className="text-[12.5px] text-[var(--color-text-secondary)] mt-1">{n.message}</p>
              <div className="text-[11px] text-[var(--color-text-muted)] mt-1">{formatDateTime(n.createdAt)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function RolesView() {
  const activeRoleId = useAppStore((s) => s.activeRoleId)
  const setActiveRoleId = useAppStore((s) => s.setActiveRoleId)

  return (
    <div className="space-y-4">
      <PageHeader
        title="Simulated Roles & Permissions"
        badge="Frontend Demo"
        subtitle="Switch roles to demonstrate operational visibility. These controls are for demonstration only — not production security."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ROLES.map((r) => {
          const isActive = r.id === activeRoleId
          return (
            <div key={r.id} className={`poeage-card p-4 space-y-2.5 ${isActive ? 'border-[#C95618] ring-1 ring-[#C95618]/40' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-[16px] font-semibold">{r.name}</h3>
                {isActive && <span className="px-2 py-0.5 rounded bg-[#C95618] text-white text-[10px] font-semibold">ACTIVE</span>}
              </div>
              <p className="text-[12px] text-[var(--color-text-secondary)]">{r.description}</p>
              <div className="text-[11px] text-[var(--color-text-muted)]">
                {r.permissions.length} permission capabilities enabled
              </div>
              {!isActive && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveRoleId(r.id)
                    toast.success(`Switched simulated role to ${r.name}`)
                  }}
                  className="h-8 px-3 rounded border border-[var(--color-border)] hover:bg-[var(--color-surface)] text-[12px] font-medium cursor-pointer"
                >
                  Switch to {r.shortLabel}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
