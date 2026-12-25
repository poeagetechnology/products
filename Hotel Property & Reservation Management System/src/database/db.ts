import Dexie, { type Table } from 'dexie';
import type {
  Property,
  Building,
  Floor,
  RoomType,
  Room,
  RoomBlock,
  Guest,
  Reservation,
  ReservationHistory,
  GroupBooking,
  WaitlistEntry,
  RatePlan,
  SeasonalRate,
  PackageOffer,
  Stay,
  RoomTransfer,
  HousekeepingTask,
  LinenItem,
  LaundryRecord,
  LostFoundRecord,
  MaintenanceTicket,
  Equipment,
  MenuItem,
  RestaurantTable,
  RestaurantOrder,
  RoomServiceOrder,
  GuestRequest,
  Amenity,
  AmenityBooking,
  EventVenue,
  EventBooking,
  CorporateAccount,
  TravelAgent,
  Folio,
  FolioCharge,
  Invoice,
  Payment,
  DepositAllocation,
  CashierSession,
  NightAuditRecord,
  InventoryItem,
  StockMovement,
  Supplier,
  PurchaseOrder,
  Expense,
  Employee,
  AttendanceRecord,
  LeaveRequest,
  PayrollRecord,
  GuestFeedback,
  AppNotification,
  ActivityLog,
  ReferenceCounter,
  AppSettings,
} from '@/types/models';

export const DB_NAME = 'PoeageHotelPMSDB';
export const DB_VERSION = 1;

export class PoeageHotelDatabase extends Dexie {
  properties!: Table<Property, string>;
  buildings!: Table<Building, string>;
  floors!: Table<Floor, string>;
  roomTypes!: Table<RoomType, string>;
  rooms!: Table<Room, string>;
  roomBlocks!: Table<RoomBlock, string>;
  guests!: Table<Guest, string>;
  reservations!: Table<Reservation, string>;
  reservationHistory!: Table<ReservationHistory, string>;
  groupBookings!: Table<GroupBooking, string>;
  waitlist!: Table<WaitlistEntry, string>;
  ratePlans!: Table<RatePlan, string>;
  seasonalRates!: Table<SeasonalRate, string>;
  packages!: Table<PackageOffer, string>;
  stays!: Table<Stay, string>;
  roomTransfers!: Table<RoomTransfer, string>;
  housekeepingTasks!: Table<HousekeepingTask, string>;
  linenItems!: Table<LinenItem, string>;
  laundryRecords!: Table<LaundryRecord, string>;
  lostFound!: Table<LostFoundRecord, string>;
  maintenanceTickets!: Table<MaintenanceTicket, string>;
  equipment!: Table<Equipment, string>;
  menuItems!: Table<MenuItem, string>;
  restaurantTables!: Table<RestaurantTable, string>;
  restaurantOrders!: Table<RestaurantOrder, string>;
  roomServiceOrders!: Table<RoomServiceOrder, string>;
  guestRequests!: Table<GuestRequest, string>;
  amenities!: Table<Amenity, string>;
  amenityBookings!: Table<AmenityBooking, string>;
  eventVenues!: Table<EventVenue, string>;
  eventBookings!: Table<EventBooking, string>;
  corporateAccounts!: Table<CorporateAccount, string>;
  travelAgents!: Table<TravelAgent, string>;
  folios!: Table<Folio, string>;
  folioCharges!: Table<FolioCharge, string>;
  invoices!: Table<Invoice, string>;
  payments!: Table<Payment, string>;
  depositAllocations!: Table<DepositAllocation, string>;
  cashierSessions!: Table<CashierSession, string>;
  nightAudits!: Table<NightAuditRecord, string>;
  inventoryItems!: Table<InventoryItem, string>;
  stockMovements!: Table<StockMovement, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  expenses!: Table<Expense, string>;
  employees!: Table<Employee, string>;
  attendance!: Table<AttendanceRecord, string>;
  leaveRequests!: Table<LeaveRequest, string>;
  payroll!: Table<PayrollRecord, string>;
  guestFeedback!: Table<GuestFeedback, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;
  referenceCounters!: Table<ReferenceCounter, string>;
  settings!: Table<AppSettings, string>;

  constructor(name = DB_NAME) {
    super(name);
    this.version(DB_VERSION).stores({
      properties: 'id, code, status',
      buildings: 'id, propertyId, code',
      floors: 'id, propertyId, buildingId, floorNumber',
      roomTypes: 'id, propertyId, code, status',
      rooms: 'id, propertyId, buildingId, floorId, roomTypeId, roomNumber, status, housekeepingStatus, maintenanceStatus',
      roomBlocks: 'id, propertyId, roomId, startDate, endDate, status',
      guests: 'id, referenceNumber, fullName, city, category, corporateAccountId, status',
      reservations: 'id, referenceNumber, propertyId, guestId, groupBookingId, roomTypeId, assignedRoomId, checkInDate, checkOutDate, status, bookingSource',
      reservationHistory: 'id, reservationId, propertyId, createdAt',
      groupBookings: 'id, referenceNumber, propertyId, checkInDate, checkOutDate, status',
      waitlist: 'id, referenceNumber, propertyId, roomTypeId, checkInDate, status',
      ratePlans: 'id, propertyId, code, status',
      seasonalRates: 'id, propertyId, startDate, endDate, status',
      packages: 'id, propertyId, code, status',
      stays: 'id, referenceNumber, propertyId, reservationId, guestId, roomId, folioId, status, checkInDate, expectedCheckOutDate',
      roomTransfers: 'id, propertyId, stayId, fromRoomId, toRoomId, transferDate',
      housekeepingTasks: 'id, referenceNumber, propertyId, roomId, status, scheduledDate, assignedEmployeeId',
      linenItems: 'id, propertyId, category',
      laundryRecords: 'id, referenceNumber, propertyId, status, stayId',
      lostFound: 'id, referenceNumber, propertyId, status',
      maintenanceTickets: 'id, referenceNumber, propertyId, roomId, status, priority',
      equipment: 'id, propertyId, code, status',
      menuItems: 'id, propertyId, code, category, outlet, status, available',
      restaurantTables: 'id, propertyId, tableNumber, outlet, status',
      restaurantOrders: 'id, referenceNumber, propertyId, status, businessDate, stayId, tableId',
      roomServiceOrders: 'id, referenceNumber, propertyId, stayId, status',
      guestRequests: 'id, referenceNumber, propertyId, stayId, status, category',
      amenities: 'id, propertyId, code, category, status',
      amenityBookings: 'id, referenceNumber, propertyId, amenityId, bookingDate, status',
      eventVenues: 'id, propertyId, status',
      eventBookings: 'id, referenceNumber, propertyId, venueId, eventDate, status',
      corporateAccounts: 'id, code, propertyId, status',
      travelAgents: 'id, code, propertyId, status',
      folios: 'id, referenceNumber, propertyId, stayId, reservationId, guestId, corporateAccountId, status, folioType',
      folioCharges: 'id, folioId, propertyId, businessDate, category, [folioId+sourceType+sourceId]',
      invoices: 'id, referenceNumber, propertyId, folioId, reservationId, guestId, status, invoiceDate',
      payments: 'id, referenceNumber, propertyId, folioId, invoiceId, reservationId, paymentType, paymentDate, businessDate',
      depositAllocations: 'id, propertyId, depositPaymentId, folioId',
      cashierSessions: 'id, referenceNumber, propertyId, businessDate, status',
      nightAudits: 'id, referenceNumber, propertyId, businessDate',
      inventoryItems: 'id, propertyId, code, category, status, supplierId',
      stockMovements: 'id, propertyId, itemId, movementType, createdAt',
      suppliers: 'id, code, status',
      purchaseOrders: 'id, referenceNumber, propertyId, supplierId, status, orderDate',
      expenses: 'id, referenceNumber, propertyId, category, approvalStatus, paymentStatus, expenseDate',
      employees: 'id, referenceNumber, propertyId, department, status',
      attendance: 'id, propertyId, employeeId, date, [employeeId+date]',
      leaveRequests: 'id, propertyId, employeeId, startDate, endDate, status',
      payroll: 'id, referenceNumber, propertyId, employeeId, payPeriod, [employeeId+payPeriod], status',
      guestFeedback: 'id, referenceNumber, propertyId, status, rating',
      notifications: 'id, propertyId, dedupeKey, category, read, dismissed',
      activityLogs: 'id, propertyId, module, businessDate, createdAt',
      referenceCounters: 'key',
      settings: 'id',
    });
  }
}

export const db = new PoeageHotelDatabase();
