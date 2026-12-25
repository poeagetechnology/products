import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  AppNotification,
  AppSettings,
  Appointment,
  AttendanceRecord,
  Branch,
  ClinicProfile,
  Consultation,
  CreditNote,
  DentalChair,
  DentalChartRevision,
  DentalLabCase,
  DentalLaboratory,
  Dentist,
  Employee,
  Equipment,
  Expense,
  FollowUp,
  FeedbackTicket,
  ImplantCase,
  InstallmentPlan,
  InsuranceClaim,
  InventoryBatch,
  InventoryItem,
  Invoice,
  LeaveRequest,
  OrthodonticCase,
  Patient,
  PatientDocument,
  Payment,
  PayrollRecord,
  Prescription,
  ProcedureCatalogueItem,
  PurchaseOrder,
  ReferenceCounter,
  SterilizationRecord,
  StockMovement,
  Supplier,
  ToothRecord,
  TreatmentEstimate,
  TreatmentPlan,
  TreatmentPlanItem,
  TreatmentSession,
} from '@/types/models';

export class PoeageDentalDB extends Dexie {
  clinicProfiles!: Table<ClinicProfile, string>;
  branches!: Table<Branch, string>;
  referenceCounters!: Table<ReferenceCounter, string>;
  settings!: Table<AppSettings, string>;
  patients!: Table<Patient, string>;
  dentists!: Table<Dentist, string>;
  chairs!: Table<DentalChair, string>;
  appointments!: Table<Appointment, string>;
  consultations!: Table<Consultation, string>;
  chartRevisions!: Table<DentalChartRevision, string>;
  toothRecords!: Table<ToothRecord, string>;
  procedures!: Table<ProcedureCatalogueItem, string>;
  treatmentPlans!: Table<TreatmentPlan, string>;
  treatmentPlanItems!: Table<TreatmentPlanItem, string>;
  treatmentSessions!: Table<TreatmentSession, string>;
  orthodonticCases!: Table<OrthodonticCase, string>;
  implantCases!: Table<ImplantCase, string>;
  patientDocuments!: Table<PatientDocument, string>;
  prescriptions!: Table<Prescription, string>;
  followUps!: Table<FollowUp, string>;
  dentalLabs!: Table<DentalLaboratory, string>;
  labCases!: Table<DentalLabCase, string>;
  sterilizationRecords!: Table<SterilizationRecord, string>;
  equipment!: Table<Equipment, string>;
  estimates!: Table<TreatmentEstimate, string>;
  invoices!: Table<Invoice, string>;
  payments!: Table<Payment, string>;
  creditNotes!: Table<CreditNote, string>;
  installmentPlans!: Table<InstallmentPlan, string>;
  insuranceClaims!: Table<InsuranceClaim, string>;
  inventoryItems!: Table<InventoryItem, string>;
  inventoryBatches!: Table<InventoryBatch, string>;
  stockMovements!: Table<StockMovement, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  expenses!: Table<Expense, string>;
  employees!: Table<Employee, string>;
  attendance!: Table<AttendanceRecord, string>;
  leaveRequests!: Table<LeaveRequest, string>;
  payrollRecords!: Table<PayrollRecord, string>;
  feedbackTickets!: Table<FeedbackTicket, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;

  constructor(name = 'PoeageDentalClinicDemoDB') {
    super(name);
    this.version(1).stores({
      clinicProfiles: 'id',
      branches: 'id, code, status',
      referenceCounters: 'id',
      settings: 'id',
      patients: 'id, referenceNumber, branchId, fullName, status, registrationDate, preferredDentistId',
      dentists: 'id, referenceNumber, branchId, specialization, status',
      chairs: 'id, referenceNumber, branchId, code, status',
      appointments: 'id, referenceNumber, branchId, patientId, dentistId, chairId, date, status',
      consultations: 'id, referenceNumber, branchId, patientId, dentistId, appointmentId, visitDate, status',
      chartRevisions: 'id, referenceNumber, patientId, revisionNumber, status',
      toothRecords: 'id, chartRevisionId, patientId, toothNumber, statusLabel',
      procedures: 'id, referenceNumber, code, category, status',
      treatmentPlans: 'id, referenceNumber, branchId, patientId, dentistId, status',
      treatmentPlanItems: 'id, planId, patientId, status, toothNumber',
      treatmentSessions: 'id, referenceNumber, branchId, patientId, planId, planItemId, dentistId, chairId, sessionDate, status',
      orthodonticCases: 'id, referenceNumber, branchId, patientId, orthodontistId, status, nextFollowUpDate',
      implantCases: 'id, referenceNumber, branchId, patientId, dentistId, toothNumber, status',
      patientDocuments: 'id, referenceNumber, patientId, category, status',
      prescriptions: 'id, referenceNumber, branchId, patientId, dentistId, date, status',
      followUps: 'id, referenceNumber, branchId, patientId, dentistId, dueDate, status',
      dentalLabs: 'id, referenceNumber, city, status',
      labCases: 'id, referenceNumber, branchId, patientId, dentistId, labId, status, expectedDeliveryDate',
      sterilizationRecords: 'id, referenceNumber, branchId, equipmentReference, status',
      equipment: 'id, referenceNumber, branchId, category, chairId, nextServiceDate, status',
      estimates: 'id, referenceNumber, branchId, patientId, dentistId, planId, status',
      invoices: 'id, referenceNumber, branchId, patientId, dentistId, invoiceDate, status',
      payments: 'id, referenceNumber, branchId, patientId, invoiceId, paymentDate, method, status',
      creditNotes: 'id, referenceNumber, branchId, patientId, invoiceId',
      installmentPlans: 'id, referenceNumber, branchId, patientId, invoiceId, status',
      insuranceClaims: 'id, referenceNumber, branchId, patientId, invoiceId, status',
      inventoryItems: 'id, referenceNumber, sku, category, isMedicine, status',
      inventoryBatches: 'id, itemId, branchId, batchNumber, expiryDate, status',
      stockMovements: 'id, itemId, batchId, branchId, type, date',
      suppliers: 'id, referenceNumber, category, status',
      purchaseOrders: 'id, referenceNumber, branchId, supplierId, orderDate, status',
      expenses: 'id, referenceNumber, branchId, category, date, status',
      employees: 'id, referenceNumber, branchId, category, status',
      attendance: 'id, employeeId, branchId, date, status',
      leaveRequests: 'id, referenceNumber, employeeId, dentistId, branchId, startDate, endDate, status',
      payrollRecords: 'id, referenceNumber, employeeId, branchId, payPeriod, status',
      feedbackTickets: 'id, referenceNumber, branchId, patientId, category, status, date',
      notifications: 'id, category, read, dismissed, dedupeKey',
      activityLogs: 'id, timestamp, module, action, userRole',
    });
  }
}

export const db = new PoeageDentalDB();
