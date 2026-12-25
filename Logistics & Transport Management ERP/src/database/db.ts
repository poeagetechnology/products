import Dexie, { type EntityTable } from 'dexie'
import type {
  AppSettings,
  Branch,
  Hub,
  Staff,
  ServiceType,
  Customer,
  FreightRateCard,
  FreightEnquiry,
  FreightQuotation,
  Shipment,
  PackageRecord,
  ShipmentTrackingEvent,
  PickupRequest,
  CargoReceipt,
  CargoCustodyEvent,
  RouteTemplate,
  TransportTrip,
  FreightManifest,
  Vehicle,
  Driver,
  FuelRecord,
  MaintenanceRecord,
  VehicleDocument,
  DriverAdvance,
  TripExpense,
  TripSettlement,
  HubTransfer,
  ShipmentException,
  DeliveryRecord,
  ProofOfDelivery,
  ReturnShipment,
  CODRecord,
  TransportVendor,
  TransportWorkOrder,
  VendorInvoice,
  VendorPayment,
  FreightInvoice,
  CustomerPayment,
  CompanyExpense,
  CashCounterSession,
  AppNotification,
  ActivityLog,
  Consolidation,
} from '@/types'

export class PoeageFreightFlowDB extends Dexie {
  settings!: EntityTable<AppSettings, 'id'>
  branches!: EntityTable<Branch, 'id'>
  hubs!: EntityTable<Hub, 'id'>
  staff!: EntityTable<Staff, 'id'>
  serviceTypes!: EntityTable<ServiceType, 'id'>
  customers!: EntityTable<Customer, 'id'>
  rateCards!: EntityTable<FreightRateCard, 'id'>
  enquiries!: EntityTable<FreightEnquiry, 'id'>
  quotations!: EntityTable<FreightQuotation, 'id'>
  shipments!: EntityTable<Shipment, 'id'>
  packages!: EntityTable<PackageRecord, 'id'>
  trackingEvents!: EntityTable<ShipmentTrackingEvent, 'id'>
  pickupRequests!: EntityTable<PickupRequest, 'id'>
  cargoReceipts!: EntityTable<CargoReceipt, 'id'>
  custodyEvents!: EntityTable<CargoCustodyEvent, 'id'>
  routes!: EntityTable<RouteTemplate, 'id'>
  trips!: EntityTable<TransportTrip, 'id'>
  manifests!: EntityTable<FreightManifest, 'id'>
  vehicles!: EntityTable<Vehicle, 'id'>
  drivers!: EntityTable<Driver, 'id'>
  fuelRecords!: EntityTable<FuelRecord, 'id'>
  maintenanceRecords!: EntityTable<MaintenanceRecord, 'id'>
  vehicleDocuments!: EntityTable<VehicleDocument, 'id'>
  driverAdvances!: EntityTable<DriverAdvance, 'id'>
  tripExpenses!: EntityTable<TripExpense, 'id'>
  tripSettlements!: EntityTable<TripSettlement, 'id'>
  hubTransfers!: EntityTable<HubTransfer, 'id'>
  exceptions!: EntityTable<ShipmentException, 'id'>
  deliveries!: EntityTable<DeliveryRecord, 'id'>
  pods!: EntityTable<ProofOfDelivery, 'id'>
  returns!: EntityTable<ReturnShipment, 'id'>
  codRecords!: EntityTable<CODRecord, 'id'>
  vendors!: EntityTable<TransportVendor, 'id'>
  workOrders!: EntityTable<TransportWorkOrder, 'id'>
  vendorInvoices!: EntityTable<VendorInvoice, 'id'>
  vendorPayments!: EntityTable<VendorPayment, 'id'>
  invoices!: EntityTable<FreightInvoice, 'id'>
  customerPayments!: EntityTable<CustomerPayment, 'id'>
  companyExpenses!: EntityTable<CompanyExpense, 'id'>
  cashSessions!: EntityTable<CashCounterSession, 'id'>
  notifications!: EntityTable<AppNotification, 'id'>
  activityLogs!: EntityTable<ActivityLog, 'id'>
  consolidations!: EntityTable<Consolidation, 'id'>

  constructor() {
    super('PoeageFreightFlowDB_v1')
    this.version(1).stores({
      settings: 'id',
      branches: 'id, code, active',
      hubs: 'id, code, branchId, city',
      staff: 'id, employeeId, branchId, roleId',
      serviceTypes: 'id, code, active',
      customers: 'id, code, branchId, category, active',
      rateCards: 'id, code, customerId, serviceTypeId, active',
      enquiries: 'id, enquiryNo, customerId, branchId, status',
      quotations: 'id, quotationNo, customerId, branchId, status',
      shipments:
        'id, shipmentNo, lrNo, customerId, branchId, status, assignedTripId, bookingDate, expectedDeliveryDate',
      packages: 'id, packageCode, barcode, shipmentId, currentHubId, status',
      trackingEvents: 'id, shipmentId, tripId, timestamp',
      pickupRequests: 'id, pickupNo, shipmentId, customerId, branchId, status, requestedDate',
      cargoReceipts: 'id, receiptNo, shipmentId, hubId, receivedAt',
      custodyEvents: 'id, packageId, shipmentId, hubId, tripId, timestamp',
      routes: 'id, code, origin, destination, active',
      trips:
        'id, tripNo, routeId, branchId, vehicleId, driverId, status, scheduledDeparture, expectedArrival',
      manifests: 'id, manifestNo, tripId, vehicleId, originHubId, destinationHubId, status',
      vehicles: 'id, code, regNoDemo, branchId, category, ownershipType, status',
      drivers: 'id, driverCode, branchId, availability, status',
      fuelRecords: 'id, vehicleId, driverId, tripId, branchId, date',
      maintenanceRecords: 'id, vehicleId, branchId, status, scheduledDate',
      vehicleDocuments: 'id, vehicleId, category, expiryDate, reviewStatus',
      driverAdvances: 'id, advanceNo, driverId, tripId, branchId, status',
      tripExpenses: 'id, tripId, vehicleId, driverId, branchId, category, date',
      tripSettlements: 'id, settlementNo, tripId, driverId, branchId, status',
      hubTransfers: 'id, transferNo, fromHubId, toHubId, transferType, status',
      exceptions: 'id, exceptionNo, shipmentId, tripId, branchId, severity, status',
      deliveries: 'id, deliveryNo, shipmentId, destinationHubId, branchId, status, scheduledDate',
      pods: 'id, podNo, shipmentId, deliveryId, status',
      returns: 'id, returnNo, originalShipmentId, customerId, branchId, status',
      codRecords: 'id, shipmentId, customerId, branchId, status',
      vendors: 'id, code, category, city, active',
      workOrders: 'id, workOrderNo, vendorId, branchId, tripId, status',
      vendorInvoices: 'id, invoiceNo, vendorId, workOrderId, tripId, branchId, status',
      vendorPayments: 'id, paymentNo, vendorId, vendorInvoiceId, date',
      invoices: 'id, invoiceNo, customerId, branchId, status, invoiceDate, dueDate',
      customerPayments: 'id, receiptNo, customerId, invoiceId, branchId, paymentDate',
      companyExpenses: 'id, expenseNo, branchId, category, date',
      cashSessions: 'id, branchId, date, status',
      notifications: 'id, dedupeKey, category, priority, read, createdAt',
      activityLogs: 'id, timestamp, branchId, entityType, entityId',
      consolidations: 'id, consolidationNo, originHubId, destinationHubId, status',
    })
    this.version(2).stores({
      shipments:
        'id, shipmentNo, lrNo, customerId, branchId, status, assignedTripId, bookingDate, expectedDeliveryDate, createdAt',
    })
  }
}

export const db = new PoeageFreightFlowDB()
