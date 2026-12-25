import Dexie, { type EntityTable } from 'dexie';
import type {
  CompanyProfile,
  Branch,
  AppUser,
  Customer,
  CorporateAccount,
  CorporateContract,
  CustomerEnquiry,
  ServiceType,
  ServiceLocation,
  RouteRecord,
  VehicleCategory,
  Vehicle,
  DocumentRecord,
  Driver,
  Vendor,
  Tariff,
  LocalRentalPackage,
  AdditionalChargeRule,
  Coupon,
  FareEstimate,
  Booking,
  TripItinerary,
  Assignment,
  Trip,
  TripSheet,
  OdometerRecord,
  FuelRecord,
  MaintenanceRecord,
  Invoice,
  Payment,
  Refund,
  DriverSettlement,
  VendorSettlement,
  CashHandover,
  Expense,
  SupportTicket,
  Employee,
  AttendanceRecord,
  LeaveRequest,
  PayrollRecord,
  CustomerFeedback,
  AppNotification,
  ActivityLog,
  ReferenceCounter,
  AppSettings,
} from '@/types/models';

export class PoeageFleetDB extends Dexie {
  companyProfile!: EntityTable<CompanyProfile, 'id'>;
  branches!: EntityTable<Branch, 'id'>;
  users!: EntityTable<AppUser, 'id'>;
  customers!: EntityTable<Customer, 'id'>;
  corporateAccounts!: EntityTable<CorporateAccount, 'id'>;
  corporateContracts!: EntityTable<CorporateContract, 'id'>;
  enquiries!: EntityTable<CustomerEnquiry, 'id'>;
  serviceTypes!: EntityTable<ServiceType, 'id'>;
  serviceLocations!: EntityTable<ServiceLocation, 'id'>;
  routes!: EntityTable<RouteRecord, 'id'>;
  vehicleCategories!: EntityTable<VehicleCategory, 'id'>;
  vehicles!: EntityTable<Vehicle, 'id'>;
  documents!: EntityTable<DocumentRecord, 'id'>;
  drivers!: EntityTable<Driver, 'id'>;
  vendors!: EntityTable<Vendor, 'id'>;
  tariffs!: EntityTable<Tariff, 'id'>;
  rentalPackages!: EntityTable<LocalRentalPackage, 'id'>;
  additionalCharges!: EntityTable<AdditionalChargeRule, 'id'>;
  coupons!: EntityTable<Coupon, 'id'>;
  fareEstimates!: EntityTable<FareEstimate, 'id'>;
  bookings!: EntityTable<Booking, 'id'>;
  itineraries!: EntityTable<TripItinerary, 'id'>;
  assignments!: EntityTable<Assignment, 'id'>;
  trips!: EntityTable<Trip, 'id'>;
  tripSheets!: EntityTable<TripSheet, 'id'>;
  odometerRecords!: EntityTable<OdometerRecord, 'id'>;
  fuelRecords!: EntityTable<FuelRecord, 'id'>;
  maintenanceRecords!: EntityTable<MaintenanceRecord, 'id'>;
  invoices!: EntityTable<Invoice, 'id'>;
  payments!: EntityTable<Payment, 'id'>;
  refunds!: EntityTable<Refund, 'id'>;
  driverSettlements!: EntityTable<DriverSettlement, 'id'>;
  vendorSettlements!: EntityTable<VendorSettlement, 'id'>;
  cashHandovers!: EntityTable<CashHandover, 'id'>;
  expenses!: EntityTable<Expense, 'id'>;
  supportTickets!: EntityTable<SupportTicket, 'id'>;
  employees!: EntityTable<Employee, 'id'>;
  attendance!: EntityTable<AttendanceRecord, 'id'>;
  leaveRequests!: EntityTable<LeaveRequest, 'id'>;
  payrollRecords!: EntityTable<PayrollRecord, 'id'>;
  feedback!: EntityTable<CustomerFeedback, 'id'>;
  notifications!: EntityTable<AppNotification, 'id'>;
  activityLogs!: EntityTable<ActivityLog, 'id'>;
  counters!: EntityTable<ReferenceCounter, 'key'>;
  settings!: EntityTable<AppSettings, 'id'>;

  constructor() {
    super('PoeageFleetTaxiDB');

    this.version(1).stores({
      companyProfile: 'id',
      branches: 'id, code, city, active',
      users: 'id, email, roleId, branchId',
      customers: 'id, referenceNumber, branchId, name, city, category, status, corporateAccountId',
      corporateAccounts: 'id, referenceNumber, branchId, companyName, status',
      corporateContracts: 'id, referenceNumber, corporateAccountId, status',
      enquiries: 'id, referenceNumber, branchId, customerId, status, travelDate, serviceTypeId',
      serviceTypes: 'id, code, name, fareMethod, active, displayOrder',
      serviceLocations: 'id, code, city, state, category, active',
      routes: 'id, code, origin, destination, isPopular, active',
      vehicleCategories: 'id, code, name, active, displayOrder',
      vehicles: 'id, referenceNumber, fleetId, vehicleIdentifier, categoryId, branchId, ownershipType, vendorId, status',
      documents: 'id, referenceNumber, entityType, entityId, status, renewalDueDate',
      drivers: 'id, referenceNumber, branchId, name, employmentType, vendorId, status',
      vendors: 'id, referenceNumber, branchId, companyName, city, status',
      tariffs: 'id, code, serviceTypeId, vehicleCategoryId, branchId, routeId, active',
      rentalPackages: 'id, code, vehicleCategoryId, active',
      additionalCharges: 'id, code, active',
      coupons: 'id, code, active',
      fareEstimates: 'id, referenceNumber, branchId, customerId, serviceTypeId, status',
      bookings: 'id, referenceNumber, branchId, customerId, serviceTypeId, vehicleCategoryId, pickupDateTime, status, assignedDriverId, assignedVehicleId, assignedVendorId',
      itineraries: 'id, referenceNumber, branchId, customerId, bookingId, status',
      assignments: 'id, referenceNumber, branchId, bookingId, driverId, vehicleId, vendorId, status, startDateTime, endDateTime',
      trips: 'id, referenceNumber, branchId, bookingId, customerId, driverId, vehicleId, vendorId, progressStatus, scheduledStart',
      tripSheets: 'id, referenceNumber, branchId, tripId, bookingId, driverId, vehicleId, status',
      odometerRecords: 'id, referenceNumber, vehicleId, tripId, recordedDate',
      fuelRecords: 'id, referenceNumber, branchId, vehicleId, driverId, tripId, fuelDate',
      maintenanceRecords: 'id, referenceNumber, branchId, vehicleId, status, startDate, expectedCompletionDate',
      invoices: 'id, referenceNumber, branchId, customerId, bookingId, tripId, status, invoiceDate',
      payments: 'id, referenceNumber, branchId, customerId, bookingId, invoiceId, paymentDate, method, collectedByDriverId',
      refunds: 'id, referenceNumber, branchId, customerId, bookingId, status',
      driverSettlements: 'id, referenceNumber, branchId, driverId, tripId, status',
      vendorSettlements: 'id, referenceNumber, branchId, vendorId, tripId, status',
      cashHandovers: 'id, referenceNumber, branchId, driverId, tripId, paymentId, status',
      expenses: 'id, referenceNumber, branchId, scope, category, tripId, vehicleId, driverId, status, expenseDate',
      supportTickets: 'id, referenceNumber, branchId, customerId, bookingId, category, priority, status',
      employees: 'id, referenceNumber, branchId, department, status',
      attendance: 'id, personType, personId, branchId, date, status',
      leaveRequests: 'id, referenceNumber, branchId, personType, personId, status, startDate, endDate',
      payrollRecords: 'id, referenceNumber, branchId, employeeId, month, status',
      feedback: 'id, referenceNumber, branchId, customerId, driverId, tripId, rating, status',
      notifications: 'id, dedupeKey, category, severity, read, dismissed, createdAt',
      activityLogs: 'id, timestamp, branchId, module, action, recordRef',
      counters: 'key',
      settings: 'id',
    });
  }
}

export const db = new PoeageFleetDB();

export async function nextReference(
  key: string,
  prefix: string,
  includeYear = true,
  padLength = 5
): Promise<string> {
  const year = new Date().getFullYear();
  return db.transaction('rw', db.counters, async () => {
    const existing = await db.counters.get(key);
    let seq = 1;
    if (existing) {
      seq = existing.seq + 1;
      await db.counters.put({ ...existing, seq, year: includeYear ? year : undefined });
    } else {
      await db.counters.put({
        key,
        prefix,
        year: includeYear ? year : undefined,
        seq,
        padLength,
      });
    }
    const num = String(seq).padStart(padLength, '0');
    return includeYear ? `${prefix}-${year}-${num}` : `${prefix}-${num}`;
  });
}

export async function logActivity(entry: {
  branchId: string;
  module: string;
  action: string;
  recordRef: string;
  actor: string;
  description: string;
}): Promise<void> {
  try {
    await db.activityLogs.add({
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `act-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    });
  } catch (err) {
    console.warn('Activity log write skipped:', err);
  }
}
