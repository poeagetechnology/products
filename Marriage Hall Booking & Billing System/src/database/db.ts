import Dexie, { type Table } from 'dexie';
import type {
  Branch,
  Hall,
  Facility,
  BookingPackage,
  HallTariff,
  SpecialDate,
  Customer,
  Enquiry,
  FollowUp,
  Quotation,
  Booking,
  BookingHold,
  BookingAgreement,
  BookingReschedule,
  BookingCancellation,
  BookingPaymentMilestone,
  GuestRoom,
  RoomReservation,
  GuestGroup,
  ParkingArea,
  FunctionChecklistItem,
  DecorationAssignment,
  CateringArrangement,
  ServiceCatalogueItem,
  BookingService,
  Equipment,
  EquipmentAllocation,
  KitchenConsumable,
  UtilityMeter,
  UtilityReading,
  MaintenanceRecord,
  HousekeepingTask,
  Vendor,
  VendorBooking,
  PurchaseOrder,
  Employee,
  DutyAssignment,
  AttendanceRecord,
  StaffPayment,
  Invoice,
  CustomerPayment,
  SecurityDeposit,
  RefundRecord,
  Expense,
  VendorBill,
  VendorPayment,
  HandoverRecord,
  CheckoutRecord,
  DocumentRecord,
  NotificationItem,
  ActivityLog,
  SequenceCounter,
  AppSettings,
} from '@/types/models';

export class PoeageHallDatabase extends Dexie {
  branches!: Table<Branch, string>;
  halls!: Table<Hall, string>;
  facilities!: Table<Facility, string>;
  bookingPackages!: Table<BookingPackage, string>;
  hallTariffs!: Table<HallTariff, string>;
  specialDates!: Table<SpecialDate, string>;
  customers!: Table<Customer, string>;
  enquiries!: Table<Enquiry, string>;
  followUps!: Table<FollowUp, string>;
  quotations!: Table<Quotation, string>;
  bookings!: Table<Booking, string>;
  bookingHolds!: Table<BookingHold, string>;
  bookingAgreements!: Table<BookingAgreement, string>;
  bookingReschedules!: Table<BookingReschedule, string>;
  bookingCancellations!: Table<BookingCancellation, string>;
  bookingPaymentMilestones!: Table<BookingPaymentMilestone, string>;
  guestRooms!: Table<GuestRoom, string>;
  roomReservations!: Table<RoomReservation, string>;
  guestGroups!: Table<GuestGroup, string>;
  parkingAreas!: Table<ParkingArea, string>;
  functionChecklists!: Table<FunctionChecklistItem, string>;
  decorationAssignments!: Table<DecorationAssignment, string>;
  cateringArrangements!: Table<CateringArrangement, string>;
  serviceCatalogue!: Table<ServiceCatalogueItem, string>;
  bookingServices!: Table<BookingService, string>;
  equipment!: Table<Equipment, string>;
  equipmentAllocations!: Table<EquipmentAllocation, string>;
  kitchenConsumables!: Table<KitchenConsumable, string>;
  utilityMeters!: Table<UtilityMeter, string>;
  utilityReadings!: Table<UtilityReading, string>;
  maintenanceRecords!: Table<MaintenanceRecord, string>;
  housekeepingTasks!: Table<HousekeepingTask, string>;
  vendors!: Table<Vendor, string>;
  vendorBookings!: Table<VendorBooking, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  employees!: Table<Employee, string>;
  dutyAssignments!: Table<DutyAssignment, string>;
  attendance!: Table<AttendanceRecord, string>;
  staffPayments!: Table<StaffPayment, string>;
  invoices!: Table<Invoice, string>;
  customerPayments!: Table<CustomerPayment, string>;
  securityDeposits!: Table<SecurityDeposit, string>;
  refunds!: Table<RefundRecord, string>;
  expenses!: Table<Expense, string>;
  vendorBills!: Table<VendorBill, string>;
  vendorPayments!: Table<VendorPayment, string>;
  handoverRecords!: Table<HandoverRecord, string>;
  checkoutRecords!: Table<CheckoutRecord, string>;
  documents!: Table<DocumentRecord, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;
  sequenceCounters!: Table<SequenceCounter, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('PoeageMarriageHallDB');
    this.version(1).stores({
      branches: 'id, refNo, city, status',
      halls: 'id, refNo, branchId, status',
      facilities: 'id, refNo, branchId, hallId, usageType, status',
      bookingPackages: 'id, refNo, branchId, sessionType, status',
      hallTariffs: 'id, refNo, branchId, hallId, sessionType, status',
      specialDates: 'id, refNo, date, category, status',
      customers: 'id, refNo, branchId, type, city, status',
      enquiries: 'id, refNo, branchId, preferredHallId, proposedDate, status',
      followUps: 'id, refNo, branchId, enquiryId, customerId, scheduledDate, status',
      quotations: 'id, refNo, branchId, customerId, hallId, functionDate, status',
      bookings: 'id, refNo, branchId, customerId, hallId, functionDate, status, paymentStatus',
      bookingHolds: 'id, refNo, branchId, hallId, functionDate, expiresAt, status',
      bookingAgreements: 'id, refNo, branchId, bookingId, status',
      bookingReschedules: 'id, refNo, branchId, bookingId, status',
      bookingCancellations: 'id, refNo, branchId, bookingId, status',
      bookingPaymentMilestones: 'id, refNo, branchId, bookingId, dueDate, status',
      guestRooms: 'id, refNo, branchId, hallId, category, status',
      roomReservations: 'id, refNo, branchId, bookingId, roomId, status',
      guestGroups: 'id, refNo, branchId, bookingId, status',
      parkingAreas: 'id, refNo, branchId, hallId, status',
      functionChecklists: 'id, refNo, branchId, bookingId, hallId, dueDate, status',
      decorationAssignments: 'id, refNo, branchId, bookingId, hallId, status',
      cateringArrangements: 'id, refNo, branchId, bookingId, hallId, serviceDate, status',
      serviceCatalogue: 'id, refNo, category, status',
      bookingServices: 'id, refNo, branchId, bookingId, status',
      equipment: 'id, refNo, branchId, hallId, category, status',
      equipmentAllocations: 'id, refNo, branchId, bookingId, equipmentId, status',
      kitchenConsumables: 'id, refNo, branchId, hallId, status',
      utilityMeters: 'id, refNo, branchId, hallId, meterType, status',
      utilityReadings: 'id, refNo, branchId, bookingId, meterId, status',
      maintenanceRecords: 'id, refNo, branchId, hallId, scheduledDate, status',
      housekeepingTasks: 'id, refNo, branchId, bookingId, hallId, roomId, scheduledDate, status',
      vendors: 'id, refNo, branchId, category, city, status',
      vendorBookings: 'id, refNo, branchId, bookingId, vendorId, status',
      purchaseOrders: 'id, refNo, branchId, vendorId, hallId, status',
      employees: 'id, refNo, branchId, hallId, department, status',
      dutyAssignments: 'id, refNo, branchId, employeeId, bookingId, shiftDate, status',
      attendance: 'id, refNo, branchId, employeeId, date, status',
      staffPayments: 'id, refNo, branchId, employeeId, bookingId, status',
      invoices: 'id, refNo, branchId, bookingId, customerId, hallId, issueDate, status',
      customerPayments: 'id, refNo, branchId, customerId, bookingId, invoiceId, paymentType, paymentDate, status',
      securityDeposits: 'id, refNo, branchId, bookingId, customerId, status',
      refunds: 'id, refNo, branchId, bookingId, customerId, status',
      expenses: 'id, refNo, branchId, hallId, bookingId, category, expenseDate, status',
      vendorBills: 'id, refNo, branchId, vendorId, hallId, bookingId, billDate, status',
      vendorPayments: 'id, refNo, branchId, vendorId, billId, paymentDate, status',
      handoverRecords: 'id, refNo, branchId, bookingId, hallId, status',
      checkoutRecords: 'id, refNo, branchId, bookingId, hallId, status',
      documents: 'id, refNo, branchId, category, bookingId, status',
      notifications: 'id, refNo, branchId, category, priority, read, status',
      activityLogs: 'id, refNo, branchId, module, recordRef, createdAt',
      sequenceCounters: 'key',
      settings: 'id',
    });
  }
}

export const db = new PoeageHallDatabase();
