import Dexie, { type Table } from 'dexie';
import type {
  HospitalProfile,
  Branch,
  DemoUser,
  Department,
  Doctor,
  Patient,
  Appointment,
  Encounter,
  EmergencyVisit,
  Ward,
  Room,
  Bed,
  Admission,
  BedAssignment,
  NursingObservation,
  NursingTask,
  ShiftHandover,
  MedicalRecord,
  Prescription,
  Referral,
  LabTest,
  LabRequest,
  LabRequestItem,
  ImagingService,
  ImagingRequest,
  OperationTheatre,
  ProcedureBooking,
  DischargeRecord,
  InventoryItem,
  InventoryBatch,
  StockMovement,
  Supplier,
  PurchaseOrder,
  GoodsReceipt,
  SupplierBill,
  PharmacySale,
  PharmacyReturn,
  ServiceCatalogueItem,
  Invoice,
  Payment,
  PaymentAllocation,
  Refund,
  CreditNote,
  InsuranceProvider,
  InsuranceClaim,
  InsuranceSettlement,
  Expense,
  CashCounter,
  CashCounterSession,
  Employee,
  Shift,
  Attendance,
  LeaveRequest,
  PayrollRecord,
  Asset,
  MaintenanceTask,
  Ambulance,
  AmbulanceTrip,
  HousekeepingTask,
  FeedbackTicket,
  AppNotification,
  Attachment,
  ActivityLog,
  ReferenceCounter,
  AppSettings,
} from '@/types/models';

export const DB_SCHEMA_VERSION = 1;

export class PoeageHospitalDatabase extends Dexie {
  hospitalProfiles!: Table<HospitalProfile, string>;
  branches!: Table<Branch, string>;
  users!: Table<DemoUser, string>;
  departments!: Table<Department, string>;
  doctors!: Table<Doctor, string>;
  patients!: Table<Patient, string>;
  appointments!: Table<Appointment, string>;
  encounters!: Table<Encounter, string>;
  emergencyVisits!: Table<EmergencyVisit, string>;
  wards!: Table<Ward, string>;
  rooms!: Table<Room, string>;
  beds!: Table<Bed, string>;
  admissions!: Table<Admission, string>;
  bedAssignments!: Table<BedAssignment, string>;
  nursingObservations!: Table<NursingObservation, string>;
  nursingTasks!: Table<NursingTask, string>;
  shiftHandovers!: Table<ShiftHandover, string>;
  medicalRecords!: Table<MedicalRecord, string>;
  prescriptions!: Table<Prescription, string>;
  referrals!: Table<Referral, string>;
  labTests!: Table<LabTest, string>;
  labRequests!: Table<LabRequest, string>;
  labRequestItems!: Table<LabRequestItem, string>;
  imagingServices!: Table<ImagingService, string>;
  imagingRequests!: Table<ImagingRequest, string>;
  operationTheatres!: Table<OperationTheatre, string>;
  procedureBookings!: Table<ProcedureBooking, string>;
  dischargeRecords!: Table<DischargeRecord, string>;
  inventoryItems!: Table<InventoryItem, string>;
  inventoryBatches!: Table<InventoryBatch, string>;
  stockMovements!: Table<StockMovement, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  goodsReceipts!: Table<GoodsReceipt, string>;
  supplierBills!: Table<SupplierBill, string>;
  pharmacySales!: Table<PharmacySale, string>;
  pharmacyReturns!: Table<PharmacyReturn, string>;
  serviceCatalogue!: Table<ServiceCatalogueItem, string>;
  invoices!: Table<Invoice, string>;
  payments!: Table<Payment, string>;
  paymentAllocations!: Table<PaymentAllocation, string>;
  refunds!: Table<Refund, string>;
  creditNotes!: Table<CreditNote, string>;
  insuranceProviders!: Table<InsuranceProvider, string>;
  insuranceClaims!: Table<InsuranceClaim, string>;
  insuranceSettlements!: Table<InsuranceSettlement, string>;
  expenses!: Table<Expense, string>;
  cashCounters!: Table<CashCounter, string>;
  cashCounterSessions!: Table<CashCounterSession, string>;
  employees!: Table<Employee, string>;
  shifts!: Table<Shift, string>;
  attendance!: Table<Attendance, string>;
  leaveRequests!: Table<LeaveRequest, string>;
  payrollRecords!: Table<PayrollRecord, string>;
  assets!: Table<Asset, string>;
  maintenanceTasks!: Table<MaintenanceTask, string>;
  ambulances!: Table<Ambulance, string>;
  ambulanceTrips!: Table<AmbulanceTrip, string>;
  housekeepingTasks!: Table<HousekeepingTask, string>;
  feedbackTickets!: Table<FeedbackTicket, string>;
  notifications!: Table<AppNotification, string>;
  attachments!: Table<Attachment, string>;
  activityLogs!: Table<ActivityLog, string>;
  referenceCounters!: Table<ReferenceCounter, string>;
  appSettings!: Table<AppSettings, string>;

  constructor(name = 'PoeageHospitalErpDB') {
    super(name);
    this.version(DB_SCHEMA_VERSION).stores({
      hospitalProfiles: 'id',
      branches: 'id, code, status',
      users: 'id, username, role, status',
      departments: 'id, code, name, branchId, status',
      doctors: 'id, code, name, departmentId, branchId, status',
      patients: 'id, referenceNumber, fullName, mobile, dateOfBirth, branchId, status, registrationDate',
      appointments: 'id, referenceNumber, patientId, doctorId, departmentId, branchId, appointmentDate, status',
      encounters: 'id, referenceNumber, patientId, doctorId, departmentId, branchId, visitDate, status',
      emergencyVisits: 'id, referenceNumber, patientId, doctorId, branchId, arrivalDateTime, status',
      wards: 'id, code, name, category, branchId, status',
      rooms: 'id, wardId, roomNumber, branchId, status',
      beds: 'id, bedNumber, wardId, roomId, branchId, status, currentAdmissionId',
      admissions: 'id, referenceNumber, patientId, doctorId, departmentId, wardId, bedId, branchId, admissionDateTime, status',
      bedAssignments: 'id, admissionId, patientId, wardId, bedId, status',
      nursingObservations: 'id, admissionId, patientId, recordedAt',
      nursingTasks: 'id, admissionId, patientId, wardId, branchId, status, dueDateTime',
      shiftHandovers: 'id, wardId, handoverDate, branchId',
      medicalRecords: 'id, patientId, encounterId, admissionId, recordType, recordDate, status',
      prescriptions: 'id, referenceNumber, patientId, encounterId, admissionId, doctorId, branchId, prescriptionDate, status',
      referrals: 'id, referenceNumber, patientId, referringDoctorId, branchId, referralDate, status',
      labTests: 'id, code, name, category, status',
      labRequests: 'id, referenceNumber, sampleId, patientId, doctorId, encounterId, admissionId, branchId, requestDate, status',
      labRequestItems: 'id, labRequestId, labTestId, status',
      imagingServices: 'id, code, name, category, status',
      imagingRequests: 'id, referenceNumber, patientId, doctorId, encounterId, admissionId, branchId, status',
      operationTheatres: 'id, code, name, branchId, status',
      procedureBookings: 'id, referenceNumber, patientId, admissionId, doctorId, theatreId, bookingDate, branchId, status',
      dischargeRecords: 'id, referenceNumber, admissionId, patientId, doctorId, wardId, branchId, dischargeDateTime, status',
      inventoryItems: 'id, sku, name, kind, category, storeLocation, branchId, status',
      inventoryBatches: 'id, itemId, batchNumber, expiryDate, storeLocation, branchId, status',
      stockMovements: 'id, itemId, batchId, movementType, movementDate, branchId, referenceId',
      suppliers: 'id, code, name, category, city, status',
      purchaseOrders: 'id, referenceNumber, supplierId, destinationStore, orderDate, branchId, status',
      goodsReceipts: 'id, referenceNumber, purchaseOrderId, supplierId, receivedDate, branchId',
      supplierBills: 'id, referenceNumber, supplierId, purchaseOrderId, status, dueDate',
      pharmacySales: 'id, referenceNumber, patientId, prescriptionId, saleDate, branchId, status',
      pharmacyReturns: 'id, referenceNumber, pharmacySaleId, returnDate, branchId',
      serviceCatalogue: 'id, code, name, category, departmentId, status',
      invoices: 'id, referenceNumber, patientId, encounterId, admissionId, branchId, invoiceDate, status',
      payments: 'id, referenceNumber, patientId, invoiceId, branchId, paymentDate, counterSessionId, status',
      paymentAllocations: 'id, paymentId, invoiceId, status',
      refunds: 'id, referenceNumber, paymentId, invoiceId, patientId, refundDate, branchId',
      creditNotes: 'id, referenceNumber, invoiceId, patientId, creditDate, branchId',
      insuranceProviders: 'id, code, name, type, status',
      insuranceClaims: 'id, referenceNumber, patientId, admissionId, invoiceId, providerId, branchId, status',
      insuranceSettlements: 'id, claimId, invoiceId, settlementDate',
      expenses: 'id, referenceNumber, category, departmentId, branchId, expenseDate, status',
      cashCounters: 'id, code, name, branchId, status',
      cashCounterSessions: 'id, counterId, branchId, openedAt, status',
      employees: 'id, referenceNumber, name, staffCategory, departmentId, branchId, shiftId, status',
      shifts: 'id, name, type, status',
      attendance: 'id, employeeId, attendanceDate, branchId, status',
      leaveRequests: 'id, employeeId, doctorId, startDate, endDate, branchId, status',
      payrollRecords: 'id, employeeId, payPeriod, branchId, status',
      assets: 'id, referenceNumber, name, category, departmentId, branchId, nextMaintenanceDate, status',
      maintenanceTasks: 'id, assetId, scheduledDate, branchId, status',
      ambulances: 'id, vehicleNumber, branchId, status',
      ambulanceTrips: 'id, referenceNumber, ambulanceId, patientId, scheduledDateTime, branchId, status',
      housekeepingTasks: 'id, referenceNumber, wardId, bedId, branchId, status, dueAt',
      feedbackTickets: 'id, referenceNumber, patientId, departmentId, category, branchId, status, submittedDate',
      notifications: 'id, dedupeKey, category, read, dismissed, branchId, createdAt',
      attachments: 'id, entityType, entityId, uploadedAt',
      activityLogs: 'id, timestamp, module, action, recordId, branchId, role',
      referenceCounters: 'key',
      appSettings: 'id',
    });
  }
}

export const db = new PoeageHospitalDatabase();
