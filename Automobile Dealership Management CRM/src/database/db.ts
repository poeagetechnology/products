import Dexie, { type Table } from 'dexie';
import type {
  AccessoryProduct,
  AcquiredVehicle,
  ActivityLog,
  AppSettings,
  Booking,
  BookingCancellation,
  Branch,
  CashCounterSession,
  Customer,
  CustomerComplaint,
  CustomerFeedback,
  DeliveryRecord,
  DemoVehicle,
  DiscountApproval,
  DocumentSequence,
  Enquiry,
  ExchangeCredit,
  ExchangeEnquiry,
  ExchangeEvaluation,
  Expense,
  FinancePartner,
  FinanceRequest,
  FollowUp,
  IncomingVehicle,
  InsuranceRecord,
  LeadStageHistory,
  LocalAttachment,
  NotificationItem,
  PaymentRecord,
  PDIRecord,
  PurchaseInvoice,
  PurchaseOrder,
  PurchaseReturn,
  Quotation,
  RegistrationRecord,
  RetentionActivity,
  SalesInvoice,
  SalesLead,
  SalesOrder,
  SalesTarget,
  ServiceAppointment,
  ServiceReminder,
  Staff,
  StockAudit,
  Supplier,
  SupplierPayment,
  TestDrive,
  VehicleBrand,
  VehicleModel,
  VehicleMovement,
  VehiclePreparation,
  VehicleReceipt,
  VehicleStock,
  VehicleTransfer,
  VehicleVariant,
  WarrantyRecord,
  WorkshopJobCard,
} from '@/types/models';

export class PoeageAutoDriveDB extends Dexie {
  settings!: Table<AppSettings, string>;
  sequences!: Table<DocumentSequence, string>;
  branches!: Table<Branch, string>;
  staff!: Table<Staff, string>;
  brands!: Table<VehicleBrand, string>;
  models!: Table<VehicleModel, string>;
  variants!: Table<VehicleVariant, string>;
  customers!: Table<Customer, string>;
  enquiries!: Table<Enquiry, string>;
  leads!: Table<SalesLead, string>;
  leadHistory!: Table<LeadStageHistory, string>;
  followUps!: Table<FollowUp, string>;
  vehicleStock!: Table<VehicleStock, string>;
  vehicleMovements!: Table<VehicleMovement, string>;
  incomingVehicles!: Table<IncomingVehicle, string>;
  demoVehicles!: Table<DemoVehicle, string>;
  testDrives!: Table<TestDrive, string>;
  quotations!: Table<Quotation, string>;
  discountApprovals!: Table<DiscountApproval, string>;
  bookings!: Table<Booking, string>;
  cancellations!: Table<BookingCancellation, string>;
  salesOrders!: Table<SalesOrder, string>;
  invoices!: Table<SalesInvoice, string>;
  payments!: Table<PaymentRecord, string>;
  accessories!: Table<AccessoryProduct, string>;
  salesTargets!: Table<SalesTarget, string>;
  financePartners!: Table<FinancePartner, string>;
  financeRequests!: Table<FinanceRequest, string>;
  insuranceRecords!: Table<InsuranceRecord, string>;
  registrationRecords!: Table<RegistrationRecord, string>;
  exchangeEnquiries!: Table<ExchangeEnquiry, string>;
  exchangeEvaluations!: Table<ExchangeEvaluation, string>;
  acquiredVehicles!: Table<AcquiredVehicle, string>;
  exchangeCredits!: Table<ExchangeCredit, string>;
  pdiRecords!: Table<PDIRecord, string>;
  preparations!: Table<VehiclePreparation, string>;
  deliveries!: Table<DeliveryRecord, string>;
  warranties!: Table<WarrantyRecord, string>;
  serviceAppointments!: Table<ServiceAppointment, string>;
  jobCards!: Table<WorkshopJobCard, string>;
  serviceReminders!: Table<ServiceReminder, string>;
  complaints!: Table<CustomerComplaint, string>;
  feedbacks!: Table<CustomerFeedback, string>;
  retentionActivities!: Table<RetentionActivity, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  vehicleReceipts!: Table<VehicleReceipt, string>;
  purchaseInvoices!: Table<PurchaseInvoice, string>;
  supplierPayments!: Table<SupplierPayment, string>;
  purchaseReturns!: Table<PurchaseReturn, string>;
  transfers!: Table<VehicleTransfer, string>;
  audits!: Table<StockAudit, string>;
  expenses!: Table<Expense, string>;
  cashSessions!: Table<CashCounterSession, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;
  attachments!: Table<LocalAttachment, string>;

  constructor() {
    super('PoeageAutoDriveDB');
    this.version(1).stores({
      settings: 'id',
      sequences: 'prefix',
      branches: 'id, code, active',
      staff: 'id, employeeId, role, branchId, active',
      brands: 'id, code, name, active',
      models: 'id, brandId, code, category, active',
      variants: 'id, modelId, brandId, code, fuelType, active',
      customers: 'id, customerCode, name, phone, branchId, category',
      enquiries: 'id, enquiryNumber, customerId, branchId, consultantId, status, enquiryDate',
      leads: 'id, leadRef, customerId, branchId, consultantId, stage, priority, nextFollowUpDate',
      leadHistory: 'id, leadId, createdAt',
      followUps: 'id, leadId, customerId, consultantId, branchId, date, status',
      vehicleStock: 'id, stockNumber, &demoVin, &demoChassis, brandId, modelId, variantId, branchId, status, receivingDate',
      vehicleMovements: 'id, movementRef, stockId, demoVin, type, createdAt',
      incomingVehicles: 'id, purchaseOrderId, branchId, status, expectedArrivalDate',
      demoVehicles: 'id, branchId, modelId, status, demoRegRef',
      testDrives: 'id, testDriveRef, customerId, demoVehicleId, consultantId, branchId, date, status',
      quotations: 'id, quotationNumber, customerId, leadId, branchId, consultantId, status',
      discountApprovals: 'id, approvalRef, quotationId, branchId, status',
      bookings: 'id, bookingNumber, customerId, branchId, consultantId, status, bookingDate, allocatedStockId',
      cancellations: 'id, cancellationRef, bookingId, branchId, status',
      salesOrders: 'id, orderNumber, bookingId, customerId, branchId, status',
      invoices: 'id, invoiceNumber, bookingId, customerId, branchId, consultantId, invoiceDate, status',
      payments: 'id, paymentRef, customerId, invoiceId, bookingId, branchId, date, kind',
      accessories: 'id, sku, category, branchId, active',
      salesTargets: 'id, month, branchId, consultantId',
      financePartners: 'id, code, active',
      financeRequests: 'id, requestRef, customerId, bookingId, branchId, status',
      insuranceRecords: 'id, policyRef, customerId, bookingId, branchId, status',
      registrationRecords: 'id, regRef, customerId, bookingId, branchId, status',
      exchangeEnquiries: 'id, exchangeRef, customerId, branchId, status',
      exchangeEvaluations: 'id, evaluationRef, exchangeEnquiryId, branchId, status',
      acquiredVehicles: 'id, exchangeRef, branchId, status',
      exchangeCredits: 'id, creditRef, customerId, branchId, status',
      pdiRecords: 'id, pdiNumber, stockId, bookingId, branchId, status',
      preparations: 'id, prepRef, stockId, bookingId, branchId, status',
      deliveries: 'id, deliveryRef, bookingId, stockId, customerId, branchId, scheduledDate, status',
      warranties: 'id, warrantyRef, customerId, stockId, branchId, status, endDate',
      serviceAppointments: 'id, appointmentRef, customerId, branchId, date, status',
      jobCards: 'id, jobCardRef, customerId, branchId, status',
      serviceReminders: 'id, reminderRef, customerId, branchId, nextServiceDate, status',
      complaints: 'id, complaintNumber, customerId, branchId, status, priority',
      feedbacks: 'id, feedbackRef, customerId, branchId, feedbackDate',
      retentionActivities: 'id, activityRef, customerId, branchId, dueDate, status',
      suppliers: 'id, code, type, active',
      purchaseOrders: 'id, poNumber, supplierId, branchId, status',
      vehicleReceipts: 'id, receiptNumber, purchaseOrderId, branchId, demoVin',
      purchaseInvoices: 'id, invoiceNumber, supplierId, branchId, status, dueDate',
      supplierPayments: 'id, paymentRef, supplierId, purchaseInvoiceId, branchId, date',
      purchaseReturns: 'id, returnRef, supplierId, stockId, branchId, status',
      transfers: 'id, transferRef, stockId, sourceBranchId, destinationBranchId, status',
      audits: 'id, auditNumber, branchId, status',
      expenses: 'id, expenseRef, branchId, date, category',
      cashSessions: 'id, sessionRef, branchId, date, status',
      notifications: 'id, category, priority, branchId, read, dismissed, dedupeKey',
      activityLogs: 'id, module, branchId, createdAt',
      attachments: 'id, entityType, entityId',
    });
  }
}

export const db = new PoeageAutoDriveDB();

export async function nextDocNumber(prefix: string): Promise<string> {
  return db.transaction('rw', db.sequences, async () => {
    const seq = await db.sequences.get(prefix);
    const num = seq ? seq.nextNumber : 1;
    await db.sequences.put({ prefix, nextNumber: num + 1 });
    return `${prefix}-${String(num).padStart(4, '0')}`;
  });
}

export async function logActivity(entry: {
  userName: string;
  role: ActivityLog['role'];
  action: string;
  module: string;
  reference: string;
  branchId: string;
  notes?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  await db.activityLogs.add({
    id: `act_${crypto.randomUUID()}`,
    createdAt: now,
    updatedAt: now,
    userName: entry.userName,
    role: entry.role,
    action: entry.action,
    module: entry.module,
    reference: entry.reference,
    branchId: entry.branchId,
    notes: entry.notes ?? '',
  });
}
