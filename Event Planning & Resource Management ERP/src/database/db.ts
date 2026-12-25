import Dexie, { type Table } from 'dexie';
import type {
  Branch, DemoUser, Client, ClientContact, Lead, LeadActivity,
  Quotation, Contract, EventRecord, EventTemplate, EventMilestone,
  EventTask, TaskComment, RunOfShowSegment, EventIncident, EventChangeRequest,
  EventRisk, Venue, VenueReservation, FloorPlan, Guest, SeatingZone,
  SeatAssignment, Warehouse, Equipment, ResourceReservation, EquipmentDispatch,
  EquipmentReturn, MaintenanceRecord, Vehicle, TransportTrip, Vendor,
  VendorQuote, VendorBooking, PurchaseOrder, GoodsReceipt, Employee,
  Freelancer, CrewAssignment, AttendanceRecord, TimesheetRecord, StaffPayment,
  EventBudget, Invoice, ClientPayment, Expense, VendorBill, VendorPayment,
  EventReview, DocumentRecord, NotificationItem, ActivityLog, AppSettings,
  SequenceCounter,
} from '@/types/erp';

export class PoeageErpDatabase extends Dexie {
  branches!: Table<Branch, string>;
  demoUsers!: Table<DemoUser, string>;
  clients!: Table<Client, string>;
  clientContacts!: Table<ClientContact, string>;
  leads!: Table<Lead, string>;
  leadActivities!: Table<LeadActivity, string>;
  quotations!: Table<Quotation, string>;
  contracts!: Table<Contract, string>;
  events!: Table<EventRecord, string>;
  eventTemplates!: Table<EventTemplate, string>;
  eventMilestones!: Table<EventMilestone, string>;
  eventTasks!: Table<EventTask, string>;
  taskComments!: Table<TaskComment, string>;
  eventSegments!: Table<RunOfShowSegment, string>;
  eventIncidents!: Table<EventIncident, string>;
  eventChangeRequests!: Table<EventChangeRequest, string>;
  eventRisks!: Table<EventRisk, string>;
  venues!: Table<Venue, string>;
  venueReservations!: Table<VenueReservation, string>;
  floorPlans!: Table<FloorPlan, string>;
  guests!: Table<Guest, string>;
  seatingZones!: Table<SeatingZone, string>;
  seatAssignments!: Table<SeatAssignment, string>;
  warehouses!: Table<Warehouse, string>;
  equipment!: Table<Equipment, string>;
  resourceReservations!: Table<ResourceReservation, string>;
  dispatches!: Table<EquipmentDispatch, string>;
  equipmentReturns!: Table<EquipmentReturn, string>;
  maintenanceRecords!: Table<MaintenanceRecord, string>;
  vehicles!: Table<Vehicle, string>;
  transportTrips!: Table<TransportTrip, string>;
  vendors!: Table<Vendor, string>;
  vendorQuotes!: Table<VendorQuote, string>;
  vendorBookings!: Table<VendorBooking, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  goodsReceipts!: Table<GoodsReceipt, string>;
  employees!: Table<Employee, string>;
  freelancers!: Table<Freelancer, string>;
  crewAssignments!: Table<CrewAssignment, string>;
  attendance!: Table<AttendanceRecord, string>;
  timesheets!: Table<TimesheetRecord, string>;
  staffPayments!: Table<StaffPayment, string>;
  eventBudgets!: Table<EventBudget, string>;
  invoices!: Table<Invoice, string>;
  clientPayments!: Table<ClientPayment, string>;
  expenses!: Table<Expense, string>;
  vendorBills!: Table<VendorBill, string>;
  vendorPayments!: Table<VendorPayment, string>;
  eventReviews!: Table<EventReview, string>;
  documents!: Table<DocumentRecord, string>;
  attachmentBlobs!: Table<{ id: string; blob: Blob; mimeType: string; fileName: string }, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;
  settings!: Table<AppSettings, string>;
  sequenceCounters!: Table<SequenceCounter, string>;

  constructor() {
    super('poeage_event_erp_db_v1');
    this.version(1).stores({
      branches: 'id, code, city, status',
      demoUsers: 'id, roleId, branchId, status',
      clients: 'id, refNumber, name, category, city, branchId, status',
      clientContacts: 'id, clientId',
      leads: 'id, refNumber, status, pipelineStage, assignedExecutiveId, branchId, preferredDate',
      leadActivities: 'id, leadId, createdAt',
      quotations: 'id, refNumber, clientId, leadId, eventId, status, branchId',
      contracts: 'id, refNumber, clientId, eventId, status, branchId',
      events: 'id, refNumber, clientId, venueId, eventManagerId, category, status, startDate, endDate, branchId',
      eventTemplates: 'id, category, status',
      eventMilestones: 'id, eventId, ownerId, dueDate, status',
      eventTasks: 'id, refNumber, eventId, assignedToId, dueDate, priority, status, branchId',
      taskComments: 'id, taskId, createdAt',
      eventSegments: 'id, eventId, sequence, status',
      eventIncidents: 'id, refNumber, eventId, severity, status',
      eventChangeRequests: 'id, refNumber, eventId, status',
      eventRisks: 'id, refNumber, eventId, score, status',
      venues: 'id, refNumber, name, category, city, status',
      venueReservations: 'id, refNumber, venueId, eventId, eventStart, eventEnd, status',
      floorPlans: 'id, venueId, eventId, status',
      guests: 'id, refNumber, eventId, category, rsvpStatus, checkedIn, status',
      seatingZones: 'id, eventId',
      seatAssignments: 'id, eventId, zoneId, guestId, status',
      warehouses: 'id, code, city, status',
      equipment: 'id, refNumber, name, category, trackingType, warehouseId, status',
      resourceReservations: 'id, refNumber, eventId, equipmentId, startDate, endDate, status, hasConflict',
      dispatches: 'id, refNumber, eventId, warehouseId, status',
      equipmentReturns: 'id, refNumber, dispatchId, eventId, status',
      maintenanceRecords: 'id, refNumber, equipmentId, scheduledStart, status',
      vehicles: 'id, refNumber, vehicleType, status',
      transportTrips: 'id, refNumber, eventId, vehicleId, status',
      vendors: 'id, refNumber, name, city, status',
      vendorQuotes: 'id, refNumber, eventId, vendorId, status, selected',
      vendorBookings: 'id, refNumber, eventId, vendorId, status',
      purchaseOrders: 'id, refNumber, eventId, vendorId, status',
      goodsReceipts: 'id, refNumber, purchaseOrderId, vendorId, eventId, status',
      employees: 'id, refNumber, department, designation, branchId, availability, status',
      freelancers: 'id, refNumber, category, city, availability, status',
      crewAssignments: 'id, refNumber, eventId, personId, personType, shiftStart, shiftEnd, status, hasConflict',
      attendance: 'id, date, personId, eventId, status',
      timesheets: 'id, refNumber, personId, eventId, workDate, status',
      staffPayments: 'id, refNumber, personId, eventId, status',
      eventBudgets: 'id, refNumber, eventId, version, status',
      invoices: 'id, refNumber, clientId, eventId, dueDate, status, branchId',
      clientPayments: 'id, refNumber, clientId, eventId, recordedDate, status',
      expenses: 'id, refNumber, eventId, category, expenseDate, approvalStatus, paymentStatus',
      vendorBills: 'id, refNumber, vendorId, eventId, dueDate, status',
      vendorPayments: 'id, refNumber, vendorId, eventId, recordedDate, status',
      eventReviews: 'id, eventId, status',
      documents: 'id, refNumber, category, eventId, clientId, vendorId, status',
      attachmentBlobs: 'id',
      notifications: 'id, dedupeKey, category, priority, isRead, createdAt',
      activityLogs: 'id, timestamp, module, recordRef, actionType',
      settings: 'id',
      sequenceCounters: 'prefix',
    });
  }
}

export const db = new PoeageErpDatabase();

/** Generate a persistent unique human-readable reference number */
export async function nextRef(prefix: string, includeYear = true): Promise<string> {
  const year = new Date().getFullYear();
  return db.transaction('rw', db.sequenceCounters, async () => {
    const key = includeYear ? `${prefix}-${year}` : prefix;
    const existing = await db.sequenceCounters.get(key);
    const nextNum = existing ? existing.current + 1 : 1;
    await db.sequenceCounters.put({ prefix: key, year, current: nextNum });
    const padded = String(nextNum).padStart(4, '0');
    return includeYear ? `${prefix}-${year}-${padded}` : `${prefix}-${padded}`;
  });
}

/** Log a local demonstration activity entry */
export async function logActivity(entry: Omit<ActivityLog, 'id' | 'timestamp'>): Promise<void> {
  const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
  await db.activityLogs.add({
    id,
    timestamp: new Date().toISOString(),
    ...entry,
  });
}
