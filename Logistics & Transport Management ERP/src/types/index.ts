import type { RoleId } from '@/config/roles'

export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Debit Card'
  | 'Credit Card'
  | 'Bank Transfer'
  | 'Cheque'

export type FreightPaymentType =
  | 'Prepaid'
  | 'To Pay'
  | 'Credit Account'
  | 'Demonstration Contract Billing'

export type ShipmentStatus =
  | 'booked'
  | 'awaiting_pickup'
  | 'pickup_assigned'
  | 'picked_up'
  | 'at_hub'
  | 'loading'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'delayed'
  | 'failed_delivery'
  | 'returned'
  | 'cancelled'

export type PackageStatus =
  | 'registered'
  | 'pickup_pending'
  | 'picked_up'
  | 'at_hub'
  | 'loaded'
  | 'in_transit'
  | 'received_at_destination'
  | 'out_for_delivery'
  | 'delivered'
  | 'damaged'
  | 'missing'
  | 'returned'

export type TripStatus =
  | 'draft'
  | 'planned'
  | 'vehicle_assigned'
  | 'loading'
  | 'ready_for_dispatch'
  | 'dispatched'
  | 'in_transit'
  | 'at_intermediate_hub'
  | 'arrived'
  | 'unloading'
  | 'completed'
  | 'settlement_pending'
  | 'closed'
  | 'cancelled'

export type VehicleStatus =
  | 'available'
  | 'reserved'
  | 'loading'
  | 'in_transit'
  | 'under_maintenance'
  | 'temporarily_unavailable'
  | 'inactive'

export type PriorityLevel = 'Standard' | 'High' | 'Urgent' | 'Express'

export interface AppSettings {
  id: string
  companyName: string
  legalDisclaimer: string
  address: string
  phone: string
  email: string
  businessHours: string
  currency: string
  currencySymbol: string
  weightUnit: 'kg' | 't'
  volumeUnit: 'm3' | 'cm3'
  defaultVolumetricFactor: number
  defaultTaxRatePercent: number
  defaultFuelSurchargePercent: number
  discountApprovalLimitPercent: number
  turnaroundBufferMinutes: number
  driverMaxDailyHours: number
  maintenanceReminderDays: number
  docExpiryReminderDays: number
  costAllocationMethod: 'chargeable_weight' | 'actual_weight' | 'revenue_share' | 'distance'
  invoicePrefix: string
  lrPrefix: string
  shipmentPrefix: string
  tripPrefix: string
  manifestPrefix: string
  podPrefix: string
  quotationPrefix: string
  enquiryPrefix: string
  pickupPrefix: string
  workOrderPrefix: string
  defaultPaymentTermsDays: number
  tableDensity: 'compact' | 'comfortable'
  dateFormat: string
  updatedAt: string
}

export interface Branch {
  id: string
  code: string
  name: string
  city: string
  state: string
  address: string
  managerName: string
  phone: string
  email: string
  businessHours: string
  invoicePrefix: string
  lrPrefix: string
  active: boolean
  createdAt: string
}

export interface Hub {
  id: string
  code: string
  name: string
  branchId: string
  city: string
  address: string
  hubType:
    | 'Origin Collection Hub'
    | 'Transit Hub'
    | 'Distribution Hub'
    | 'Destination Hub'
    | 'Cross-Docking Facility'
  managerName: string
  operatingHours: string
  storageBays: string[]
  loadingZones: number
  active: boolean
}

export interface Staff {
  id: string
  employeeId: string
  name: string
  roleId: RoleId
  department: string
  branchId: string
  hubId?: string
  phone: string
  email: string
  joiningDate: string
  active: boolean
}

export interface ServiceType {
  id: string
  code: string
  name: string
  description: string
  pricingMethod: PricingMethod
  requiredVehicleCategory: string
  defaultTransitDays: number
  volumetricFactor: number
  handlingRequirements: string
  active: boolean
}

export type PricingMethod =
  | 'per_kg'
  | 'per_tonne'
  | 'per_package'
  | 'per_km'
  | 'per_m3'
  | 'per_vehicle'
  | 'fixed_route'

export interface Customer {
  id: string
  code: string
  name: string
  companyName: string
  category:
    | 'Individual Customer'
    | 'Retail Business'
    | 'Manufacturer'
    | 'Distributor'
    | 'Wholesaler'
    | 'Corporate Customer'
    | 'E-commerce Business'
    | 'Contract Customer'
  phone: string
  email: string
  billingAddress: string
  pickupAddress: string
  city: string
  branchId: string
  accountManager: string
  paymentTermsDays: number
  creditLimit: number
  taxRefDemo: string
  defaultRateCardId?: string
  notes: string
  active: boolean
  createdAt: string
}

export interface FreightRateCard {
  id: string
  code: string
  name: string
  customerId?: string
  customerCategory?: Customer['category']
  originZone: string
  destinationZone: string
  serviceTypeId: string
  vehicleCategory: string
  pricingMethod: PricingMethod
  unitRate: number
  minCharge: number
  handlingCharge: number
  pickupCharge: number
  deliveryCharge: number
  fuelSurchargePercent: number
  effectiveDate: string
  expiryDate?: string
  active: boolean
}

export interface FreightEnquiry {
  id: string
  enquiryNo: string
  customerId: string
  branchId: string
  enquiryDate: string
  origin: string
  destination: string
  cargoCategory: string
  packageCount: number
  estimatedWeightKg: number
  estimatedVolumeM3: number
  serviceTypeId: string
  expectedPickupDate: string
  expectedDeliveryDate: string
  handlingRequirements: string
  assignedExecutive: string
  status:
    | 'new'
    | 'under_review'
    | 'estimate_prepared'
    | 'quotation_provided'
    | 'negotiation'
    | 'converted'
    | 'rejected'
    | 'closed'
  notes: string
}

export interface FreightQuotation {
  id: string
  quotationNo: string
  revision: number
  enquiryId?: string
  customerId: string
  branchId: string
  origin: string
  destination: string
  serviceTypeId: string
  cargoDescription: string
  packageCount: number
  actualWeightKg: number
  volumeM3: number
  chargeableWeightKg: number
  estimatedDistanceKm: number
  rateCardId?: string
  appliedUnitRate: number
  baseFreight: number
  pickupCharge: number
  deliveryCharge: number
  handlingCharge: number
  fuelSurcharge: number
  otherCharges: number
  discountAmount: number
  taxRatePercent: number
  taxAmount: number
  totalAmount: number
  validUntil: string
  estimatedTransitDays: number
  status:
    | 'draft'
    | 'issued'
    | 'negotiation'
    | 'revised'
    | 'accepted'
    | 'rejected'
    | 'expired'
    | 'converted'
    | 'cancelled'
  notes: string
  createdAt: string
}

export interface Shipment {
  id: string
  shipmentNo: string
  lrNo: string
  bookingDate: string
  customerId: string
  quotationId?: string
  consignorName: string
  consignorAddress: string
  consigneeName: string
  consigneeAddress: string
  billingPartyName: string
  branchId: string
  originCity: string
  destinationCity: string
  originHubId: string
  destinationHubId: string
  currentHubId?: string
  routeId?: string
  serviceTypeId: string
  priority: PriorityLevel
  requestedPickupDate: string
  expectedDeliveryDate: string
  actualDeliveryDate?: string
  cargoDescription: string
  cargoCategory: string
  packageCount: number
  packageType: string
  actualWeightKg: number
  volumeM3: number
  volumetricFactor: number
  chargeableWeightKg: number
  declaredValueDemo: number
  handlingInstructions: string
  rateCardId?: string
  appliedUnitRate: number
  baseFreight: number
  pickupCharge: number
  handlingCharge: number
  deliveryCharge: number
  fuelSurcharge: number
  discountAmount: number
  taxRatePercent: number
  taxAmount: number
  totalAmount: number
  paymentType: FreightPaymentType
  codAmount: number
  status: ShipmentStatus
  assignedTripId?: string
  assignedVehicleId?: string
  assignedDriverId?: string
  currentLocation: string
  invoicedId?: string
  notes: string
  createdAt: string
  updatedAt: string
}

export interface PackageRecord {
  id: string
  packageCode: string // e.g. POEAGE-SHP-000125-P01
  shipmentId: string
  packageNumber: number
  packageType: string
  description: string
  weightKg: number
  lengthCm: number
  widthCm: number
  heightCm: number
  volumeM3: number
  barcode: string
  currentHubId?: string
  storageLocation?: string
  currentTripId?: string
  currentLocation: string
  condition: 'Good' | 'Minor Wear' | 'Damaged' | 'Missing' | 'Under Inspection'
  status: PackageStatus
  updatedAt: string
}

export interface ShipmentTrackingEvent {
  id: string
  shipmentId: string
  tripId?: string
  hubId?: string
  eventType: string
  title: string
  location: string
  description: string
  recordedBy: string
  timestamp: string
  isDemoEvent: true
}

export interface PickupRequest {
  id: string
  pickupNo: string
  shipmentId: string
  customerId: string
  branchId: string
  pickupAddress: string
  contactPlaceholder: string
  requestedDate: string
  timeWindow: string
  packageCount: number
  estimatedWeightKg: number
  requiredVehicleCategory: string
  assignedVehicleId?: string
  assignedDriverId?: string
  handlingNotes: string
  status:
    | 'requested'
    | 'scheduled'
    | 'assigned'
    | 'out_for_pickup'
    | 'collected'
    | 'partially_collected'
    | 'failed_pickup'
    | 'rescheduled'
    | 'cancelled'
  notes: string
}

export interface CargoReceipt {
  id: string
  receiptNo: string
  shipmentId: string
  pickupRequestId?: string
  hubId: string
  expectedPackages: number
  receivedPackages: number
  missingPackages: number
  damagedPackages: number
  recordedWeightKg: number
  storageLocation: string
  condition: 'Good' | 'Damaged' | 'Short Received'
  receivedBy: string
  receivedAt: string
  notes: string
}

export interface CargoCustodyEvent {
  id: string
  packageId: string
  shipmentId: string
  hubId?: string
  tripId?: string
  action: 'received' | 'stored' | 'allocated' | 'loaded' | 'dispatched' | 'transferred' | 'delivered' | 'exception' | 'returned' | 'audit_adjusted'
  fromLocation: string
  toLocation: string
  performedBy: string
  notes: string
  timestamp: string
}

export interface RouteStop {
  sequence: number
  location: string
  hubId?: string
  stopType: 'Pickup' | 'Origin Hub' | 'Intermediate Hub' | 'Cargo Transfer' | 'Destination Hub' | 'Delivery' | 'Return to Base'
  distanceFromPrevKm: number
  plannedArrival?: string
  plannedDeparture?: string
  notes?: string
}

export interface RouteTemplate {
  id: string
  code: string
  name: string
  origin: string
  destination: string
  stops: RouteStop[]
  distanceKm: number
  estimatedHours: number
  preferredVehicleCategories: string[]
  estimatedTollCost: number
  estimatedOperatingCost: number
  active: boolean
}

export interface TransportTrip {
  id: string
  tripNo: string
  routeId: string
  branchId: string
  originCity: string
  destinationCity: string
  originHubId: string
  destinationHubId: string
  vehicleId: string
  driverId: string
  coDriverId?: string
  scheduledDeparture: string
  expectedArrival: string
  actualDeparture?: string
  actualArrival?: string
  shipmentIds: string[]
  stops: RouteStop[]
  totalWeightKg: number
  totalVolumeM3: number
  plannedDistanceKm: number
  recordedDistanceKm?: number
  startOdometer?: number
  endOdometer?: number
  estimatedFuelCost: number
  estimatedTollCost: number
  estimatedDriverCost: number
  otherEstimatedCost: number
  status: TripStatus
  manifestId?: string
  isHiredVehicle: boolean
  vendorId?: string
  notes: string
  createdAt: string
}

export interface FreightManifest {
  id: string
  manifestNo: string
  tripId: string
  vehicleId: string
  originHubId: string
  destinationHubId: string
  shipmentIds: string[]
  packageIds: string[]
  totalPackages: number
  totalWeightKg: number
  totalVolumeM3: number
  verifiedBy?: string
  verifiedAt?: string
  dispatchedAt?: string
  receivedAt?: string
  status: 'draft' | 'loading' | 'verified' | 'dispatched' | 'partially_received' | 'received' | 'discrepancy' | 'closed'
  notes: string
  createdAt: string
}

export interface Vehicle {
  id: string
  code: string
  brand: string
  model: string
  category:
    | 'Mini Truck'
    | 'Pickup Vehicle'
    | 'Delivery Van'
    | 'Light Commercial Vehicle'
    | 'Medium Truck'
    | 'Heavy Truck'
    | 'Container Truck'
    | 'Trailer'
    | 'Refrigerated Vehicle (Demo)'
  regNoDemo: string
  ownershipType: 'Company-Owned' | 'Leased' | 'Hired' | 'Vendor-Owned'
  vendorId?: string
  branchId: string
  payloadCapacityKg: number
  volumeCapacityM3: number
  fuelType: 'Diesel' | 'Petrol' | 'CNG' | 'Electric'
  odometerKm: number
  acquisitionCostDemo: number
  status: VehicleStatus
  activeTripId?: string
  notes: string
}

export interface Driver {
  id: string
  driverCode: string
  name: string
  phoneDemo: string
  branchId: string
  supportedCategories: string[]
  assignedVehicleId?: string
  currentTripId?: string
  licenseRefDemo: string
  licenseExpiryDate: string
  experienceYears: number
  dailyAllowanceRate: number
  completedTripsCount: number
  availability: 'available' | 'on_trip' | 'on_leave' | 'rest_period' | 'training'
  status: 'active' | 'inactive'
  notes: string
}

export interface FuelRecord {
  id: string
  vehicleId: string
  driverId?: string
  tripId?: string
  branchId: string
  date: string
  fuelType: 'Diesel' | 'Petrol' | 'CNG' | 'Electric (kWh)'
  quantity: number
  unitCost: number
  totalAmount: number
  odometerKm: number
  stationDemo: string
  paymentMethod: PaymentMethod
  notes: string
}

export interface MaintenanceRecord {
  id: string
  vehicleId: string
  branchId: string
  category:
    | 'Scheduled Service'
    | 'General Inspection'
    | 'Tyre Service'
    | 'Reported Mechanical Concern'
    | 'Electrical Service'
    | 'Bodywork'
    | 'Cleaning'
    | 'Other Maintenance'
  reportedConcern: string
  workshopName: string
  scheduledDate: string
  expectedCompletion: string
  completedDate?: string
  odometerKm: number
  estimatedCost: number
  actualCost: number
  status: 'planned' | 'vehicle_blocked' | 'in_service' | 'awaiting_parts' | 'review_pending' | 'completed' | 'cancelled'
  notes: string
}

export interface VehicleDocument {
  id: string
  vehicleId: string
  category: 'Registration' | 'Insurance' | 'Permit (Placeholder)' | 'Fitness (Placeholder)' | 'Maintenance Record' | 'Other'
  referenceDemo: string
  issueDate: string
  expiryDate: string
  reviewStatus: 'valid_demo' | 'expiring_soon' | 'expired_demo' | 'pending_review'
  assignedStaff: string
  notes: string
}

export interface DriverAdvance {
  id: string
  advanceNo: string
  driverId: string
  tripId: string
  branchId: string
  date: string
  amount: number
  paymentMethod: PaymentMethod
  purpose: string
  approvedBy: string
  settlementId?: string
  status: 'issued' | 'partially_adjusted' | 'settled'
  notes: string
}

export interface TripExpense {
  id: string
  tripId: string
  vehicleId: string
  driverId?: string
  branchId: string
  category:
    | 'Fuel'
    | 'Toll'
    | 'Parking'
    | 'Driver Allowance'
    | 'Loading Charges'
    | 'Unloading Charges'
    | 'Vehicle Hire'
    | 'Route Miscellaneous'
    | 'Emergency Expense'
  date: string
  amount: number
  paymentMethod: PaymentMethod
  paidFromAdvance: boolean
  fuelRecordId?: string // prevents double counting with fuel records
  approvalStatus: 'pending' | 'approved' | 'rejected'
  notes: string
}

export interface TripSettlement {
  id: string
  settlementNo: string
  tripId: string
  driverId: string
  branchId: string
  settledDate: string
  plannedDistanceKm: number
  recordedDistanceKm: number
  allocatedRevenue: number
  estimatedTripCost: number
  actualEligibleCost: number
  driverAdvanceTotal: number
  expensesPaidFromAdvance: number
  remainingAdvance: number
  reimbursementDue: number
  amountReturned: number
  status: 'pending' | 'under_review' | 'approved' | 'reconciled' | 'closed'
  notes: string
}

export interface HubTransfer {
  id: string
  transferNo: string
  fromHubId: string
  toHubId: string
  incomingTripId?: string
  outgoingTripId?: string
  shipmentIds: string[]
  packageCount: number
  totalWeightKg: number
  transferType: 'inter_hub' | 'cross_dock'
  transferDate: string
  responsibleStaff: string
  status: 'planned' | 'in_progress' | 'dispatched' | 'received' | 'completed'
  notes: string
}

export interface ShipmentException {
  id: string
  exceptionNo: string
  shipmentId?: string
  tripId?: string
  hubId?: string
  branchId: string
  category:
    | 'Pickup Failure'
    | 'Vehicle Unavailability'
    | 'Delivery Delay'
    | 'Incorrect Cargo Count'
    | 'Package Damage'
    | 'Missing Package'
    | 'Documentation Pending'
    | 'Route Change'
    | 'Customer Unavailable'
    | 'Vehicle Breakdown'
    | 'Hub Discrepancy'
  severity: 'low' | 'medium' | 'high' | 'critical'
  reportedDate: string
  location: string
  affectedPackages: number
  description: string
  assignedCoordinator: string
  resolutionNotes: string
  expectedResolutionDate?: string
  status: 'open' | 'assigned' | 'under_review' | 'action_required' | 'resolved' | 'closed'
}

export interface DeliveryRecord {
  id: string
  deliveryNo: string
  shipmentId: string
  destinationHubId: string
  branchId: string
  consigneeName: string
  deliveryAddress: string
  vehicleId?: string
  driverId?: string
  scheduledDate: string
  timeWindow: string
  expectedPackages: number
  deliveredPackages: number
  weightKg: number
  status:
    | 'pending'
    | 'scheduled'
    | 'assigned'
    | 'out_for_delivery'
    | 'partially_delivered'
    | 'delivered'
    | 'failed_delivery'
    | 'rescheduled'
    | 'returned'
  failureReason?: string
  deliveredAt?: string
  notes: string
}

export interface ProofOfDelivery {
  id: string
  podNo: string
  shipmentId: string
  deliveryId: string
  consigneeName: string
  deliveryDate: string
  deliveryTime: string
  deliveredPackages: number
  condition: 'Good Condition' | 'Minor Damage' | 'Short Delivered'
  acknowledgementPlaceholder: string
  recordedBy: string
  remarks: string
  status: 'pending' | 'recorded' | 'under_review' | 'accepted_demo' | 'discrepancy'
  attachmentDataUrl?: string
}

export interface ReturnShipment {
  id: string
  returnNo: string
  originalShipmentId: string
  customerId: string
  branchId: string
  reason: string
  returnedPackages: number
  currentLocation: string
  returnDestination: string
  returnFreightRate: number
  expectedReturnDate: string
  status:
    | 'requested'
    | 'approved'
    | 'collected'
    | 'in_transit'
    | 'returned_to_origin'
    | 'closed'
  notes: string
}

export interface CODRecord {
  id: string
  shipmentId: string
  customerId: string
  branchId: string
  consigneeName: string
  expectedAmount: number
  collectedAmount: number
  collectionDate?: string
  paymentMethod?: PaymentMethod
  driverId?: string
  remittedAmount: number
  remittanceDate?: string
  status: 'pending_collection' | 'collected_demo' | 'partially_collected' | 'remittance_pending' | 'remitted_demo' | 'reconciled'
  notes: string
}

export interface TransportVendor {
  id: string
  code: string
  name: string
  category:
    | 'Truck Owner'
    | 'Fleet Operator'
    | 'Transport Contractor'
    | 'Last-Mile Delivery Partner'
    | 'Freight Handling Partner'
    | 'Workshop Partner'
  supportedCategories: string[]
  serviceAreas: string
  phoneDemo: string
  city: string
  paymentTermsDays: number
  openingPayable: number
  notes: string
  active: boolean
}

export interface TransportWorkOrder {
  id: string
  workOrderNo: string
  vendorId: string
  branchId: string
  vehicleRef: string
  driverNameDemo: string
  routeName: string
  tripId?: string
  pricingMethod: PricingMethod
  agreedCharge: number
  additionalApproved: number
  expectedCompletion: string
  status:
    | 'draft'
    | 'approved'
    | 'vehicle_assigned'
    | 'in_progress'
    | 'completed'
    | 'invoice_pending'
    | 'settled'
    | 'cancelled'
  notes: string
}

export interface VendorInvoice {
  id: string
  invoiceNo: string
  vendorId: string
  workOrderId?: string
  tripId?: string
  branchId: string
  invoiceDate: string
  dueDate: string
  agreedAmount: number
  additionalCharges: number
  taxAmount: number
  totalPayable: number
  amountPaid: number
  status: 'pending' | 'partially_paid' | 'paid' | 'overdue'
  notes: string
}

export interface VendorPayment {
  id: string
  paymentNo: string
  vendorId: string
  vendorInvoiceId: string
  branchId: string
  date: string
  amount: number
  paymentMethod: PaymentMethod
  referenceDemo: string
  notes: string
}

export interface FreightInvoice {
  id: string
  invoiceNo: string
  customerId: string
  branchId: string
  shipmentIds: string[]
  invoiceDate: string
  dueDate: string
  freightAmount: number
  pickupCharge: number
  handlingCharge: number
  deliveryCharge: number
  fuelSurcharge: number
  discountAmount: number
  taxRatePercent: number
  taxAmount: number
  totalAmount: number
  amountPaid: number
  status: 'draft' | 'finalised' | 'partially_paid' | 'paid' | 'overdue' | 'reversed'
  notes: string
  createdAt: string
}

export interface CustomerPayment {
  id: string
  receiptNo: string
  customerId: string
  invoiceId: string
  branchId: string
  paymentDate: string
  amount: number
  paymentMethod: PaymentMethod
  referenceDemo: string
  receivedBy: string
  notes: string
}

export interface CompanyExpense {
  id: string
  expenseNo: string
  branchId: string
  category:
    | 'Office Rent'
    | 'Salaries'
    | 'Electricity'
    | 'Office Expenses'
    | 'Marketing'
    | 'Warehouse Rent'
    | 'Fleet Maintenance'
    | 'Vehicle Lease'
    | 'Transport Vendor Expense'
    | 'Fuel'
    | 'Loading and Unloading'
    | 'Equipment'
    | 'Miscellaneous'
  date: string
  description: string
  amount: number
  paymentMethod: PaymentMethod
  payee: string
  relatedVehicleId?: string
  relatedTripId?: string
  approvalStatus: 'approved' | 'pending'
  notes: string
}

export interface CashCounterSession {
  id: string
  branchId: string
  cashierName: string
  date: string
  openingCash: number
  cashCollections: number
  driverAdvancesIssued: number
  driverAdvancesReturned: number
  cashExpenses: number
  cashVendorPayments: number
  codCashHeld: number
  expectedClosing: number
  countedCash?: number
  variance?: number
  status: 'open' | 'closed' | 'reviewed'
  notes: string
}

export interface AppNotification {
  id: string
  title: string
  message: string
  category: 'booking' | 'dispatch' | 'tracking' | 'fleet' | 'delivery' | 'finance' | 'system'
  priority: 'low' | 'medium' | 'high' | 'critical'
  linkedPath?: string
  dedupeKey: string
  read: boolean
  createdAt: string
}

export interface ActivityLog {
  id: string
  timestamp: string
  userName: string
  userRole: string
  branchId: string
  action: string
  entityType: string
  entityId: string
  entityRef: string
  previousValue?: string
  newValue?: string
  notes?: string
}

export interface Consolidation {
  id: string
  consolidationNo: string
  originHubId: string
  destinationHubId: string
  shipmentIds: string[]
  totalWeightKg: number
  totalVolumeM3: number
  routeId?: string
  plannedDispatchDate: string
  coordinator: string
  status: 'draft' | 'awaiting_cargo' | 'ready' | 'allocated' | 'dispatched' | 'received' | 'closed'
}
