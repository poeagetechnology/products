import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  AgencyProfile,
  AppNotification,
  AppSettings,
  AttendanceRecord,
  Booking,
  Branch,
  CancellationRecord,
  CommissionRecord,
  CommissionRule,
  CorporateAccount,
  Customer,
  CustomerFeedback,
  Departure,
  Destination,
  Driver,
  Employee,
  Enquiry,
  Expense,
  FollowUp,
  Guide,
  GuideAssignment,
  HotelArrangement,
  HotelPartner,
  Installment,
  Invoice,
  Itinerary,
  Lead,
  LeadActivity,
  LeaveRequest,
  OperationsTask,
  Payment,
  PayrollRecord,
  Quotation,
  ReferenceCounter,
  Refund,
  RoomingGroup,
  SalesTarget,
  Supplier,
  SupplierBill,
  SupplierPayment,
  SupplierServiceOrder,
  TourPackage,
  TransportArrangement,
  TravelDocumentStatus,
  Traveler,
  TravelVoucher,
  Vehicle,
  VehicleAssignment,
  WaitlistEntry,
} from '@/types/models';

export class PoeageTravelDatabase extends Dexie {
  agencyProfiles!: Table<AgencyProfile, string>;
  branches!: Table<Branch, string>;
  employees!: Table<Employee, string>;
  customers!: Table<Customer, string>;
  corporateAccounts!: Table<CorporateAccount, string>;
  leads!: Table<Lead, string>;
  leadActivities!: Table<LeadActivity, string>;
  enquiries!: Table<Enquiry, string>;
  followUps!: Table<FollowUp, string>;
  tasks!: Table<OperationsTask, string>;
  destinations!: Table<Destination, string>;
  packages!: Table<TourPackage, string>;
  itineraries!: Table<Itinerary, string>;
  quotations!: Table<Quotation, string>;
  bookings!: Table<Booking, string>;
  travelers!: Table<Traveler, string>;
  departures!: Table<Departure, string>;
  waitlist!: Table<WaitlistEntry, string>;
  suppliers!: Table<Supplier, string>;
  hotelPartners!: Table<HotelPartner, string>;
  hotelArrangements!: Table<HotelArrangement, string>;
  roomingGroups!: Table<RoomingGroup, string>;
  transportArrangements!: Table<TransportArrangement, string>;
  vehicles!: Table<Vehicle, string>;
  drivers!: Table<Driver, string>;
  vehicleAssignments!: Table<VehicleAssignment, string>;
  guides!: Table<Guide, string>;
  guideAssignments!: Table<GuideAssignment, string>;
  documentStatuses!: Table<TravelDocumentStatus, string>;
  vouchers!: Table<TravelVoucher, string>;
  supplierOrders!: Table<SupplierServiceOrder, string>;
  supplierBills!: Table<SupplierBill, string>;
  supplierPayments!: Table<SupplierPayment, string>;
  invoices!: Table<Invoice, string>;
  payments!: Table<Payment, string>;
  installments!: Table<Installment, string>;
  cancellations!: Table<CancellationRecord, string>;
  refunds!: Table<Refund, string>;
  expenses!: Table<Expense, string>;
  salesTargets!: Table<SalesTarget, string>;
  commissionRules!: Table<CommissionRule, string>;
  commissions!: Table<CommissionRecord, string>;
  attendance!: Table<AttendanceRecord, string>;
  leaveRequests!: Table<LeaveRequest, string>;
  payroll!: Table<PayrollRecord, string>;
  feedback!: Table<CustomerFeedback, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;
  settings!: Table<AppSettings, string>;
  counters!: Table<ReferenceCounter, string>;

  constructor() {
    super('poeage-travel-crm-db');
    this.version(1).stores({
      agencyProfiles: 'id',
      branches: 'id, code, status',
      employees: 'id, referenceNumber, branchId, department, role, status',
      customers: 'id, referenceNumber, branchId, category, name, status',
      corporateAccounts: 'id, referenceNumber, branchId, companyName, status',
      leads: 'id, referenceNumber, branchId, stage, priority, assignedConsultantId, destinationInterest, status, followUpDate',
      leadActivities: 'id, leadId, timestamp',
      enquiries: 'id, referenceNumber, branchId, customerId, leadId, status, destination',
      followUps: 'id, referenceNumber, branchId, entityId, assignedEmployeeId, followUpDate, status',
      tasks: 'id, referenceNumber, branchId, assignedEmployeeId, dueDate, status, priority',
      destinations: 'id, name, scope, category, status',
      packages: 'id, referenceNumber, destinationId, scope, category, status',
      itineraries: 'id, referenceNumber, branchId, customerId, enquiryId, destinationId, status',
      quotations: 'id, referenceNumber, branchId, customerId, enquiryId, itineraryId, status, validUntil',
      bookings: 'id, referenceNumber, branchId, customerId, corporateAccountId, quotationId, packageId, departureId, status, departureDate, bookingDate',
      travelers: 'id, referenceNumber, bookingId, branchId, category, status',
      departures: 'id, referenceNumber, branchId, packageId, departureDate, status',
      waitlist: 'id, departureId, customerId, status',
      suppliers: 'id, referenceNumber, category, status',
      hotelPartners: 'id, referenceNumber, destinationName, status',
      hotelArrangements: 'id, referenceNumber, bookingId, hotelPartnerId, status, checkInDate',
      roomingGroups: 'id, bookingId, hotelArrangementId',
      transportArrangements: 'id, referenceNumber, bookingId, mode, status',
      vehicles: 'id, referenceNumber, category, status',
      drivers: 'id, referenceNumber, status',
      vehicleAssignments: 'id, referenceNumber, bookingId, vehicleId, driverId, startDate, endDate, status',
      guides: 'id, referenceNumber, destinationName, status',
      guideAssignments: 'id, referenceNumber, bookingId, guideId, startDate, endDate, status',
      documentStatuses: 'id, bookingId, travelerId, category, status, requiredByDate',
      vouchers: 'id, referenceNumber, bookingId, voucherType, status',
      supplierOrders: 'id, referenceNumber, bookingId, supplierId, status, paymentDueDate',
      supplierBills: 'id, referenceNumber, supplierId, bookingId, status, dueDate',
      supplierPayments: 'id, referenceNumber, supplierId, billId, paymentDate',
      invoices: 'id, referenceNumber, branchId, customerId, bookingId, status, invoiceDate, dueDate',
      payments: 'id, referenceNumber, branchId, customerId, bookingId, invoiceId, paymentDate',
      installments: 'id, bookingId, customerId, dueDate, status',
      cancellations: 'id, referenceNumber, bookingId, customerId, status',
      refunds: 'id, referenceNumber, bookingId, customerId, status',
      expenses: 'id, referenceNumber, branchId, category, bookingId, date, status',
      salesTargets: 'id, employeeId, branchId, period',
      commissionRules: 'id, isActive',
      commissions: 'id, referenceNumber, employeeId, bookingId, period, status',
      attendance: 'id, employeeId, branchId, date, status',
      leaveRequests: 'id, employeeId, branchId, startDate, endDate, status',
      payroll: 'id, referenceNumber, employeeId, period, status',
      feedback: 'id, referenceNumber, customerId, bookingId, category, status',
      notifications: 'id, dedupeKey, category, isRead, isDismissed, createdAt',
      activityLogs: 'id, timestamp, branchId, module, relatedRef',
      settings: 'id',
      counters: 'key',
    });
  }
}

export const db = new PoeageTravelDatabase();
