import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  AppNotification,
  AppSettings,
  Branch,
  Broker,
  Buyer,
  BuyerEnquiry,
  CashCounterSession,
  CommissionRecord,
  ComparableVehicle,
  ConsignmentAgreement,
  CustomerComplaint,
  DeliveryRecord,
  ExpenseRecord,
  FinanceRequest,
  FollowUp,
  InspectionAppointment,
  InsuranceRecord,
  ListingRecord,
  OwnershipTransfer,
  PaymentRecord,
  PriceRevision,
  PurchaseAgreement,
  PurchaseOffer,
  Quotation,
  SalesBooking,
  SalesInvoice,
  Seller,
  SellerEnquiry,
  SellerPayment,
  ServiceRequest,
  Staff,
  StockAudit,
  StockTransfer,
  Stockyard,
  TestDrive,
  VehicleAcquisition,
  VehicleBrandMaster,
  VehicleCostEntry,
  VehicleInspection,
  VehicleMovement,
  VehicleReservation,
  VehicleStock,
  VehicleValuation,
  WarrantyRecord,
  WorkshopJob,
  WorkshopPartner,
} from '@/types/models';

export class PoeageAutoVaultDB extends Dexie {
  settings!: Table<AppSettings, string>;
  branches!: Table<Branch, string>;
  stockyards!: Table<Stockyard, string>;
  staff!: Table<Staff, string>;
  vehicleMasters!: Table<VehicleBrandMaster, string>;
  sellers!: Table<Seller, string>;
  sellerEnquiries!: Table<SellerEnquiry, string>;
  inspectionAppointments!: Table<InspectionAppointment, string>;
  inspections!: Table<VehicleInspection, string>;
  comparables!: Table<ComparableVehicle, string>;
  valuations!: Table<VehicleValuation, string>;
  purchaseOffers!: Table<PurchaseOffer, string>;
  purchaseAgreements!: Table<PurchaseAgreement, string>;
  acquisitions!: Table<VehicleAcquisition, string>;
  sellerPayments!: Table<SellerPayment, string>;
  vehicles!: Table<VehicleStock, string>;
  movements!: Table<VehicleMovement, string>;
  stockTransfers!: Table<StockTransfer, string>;
  stockAudits!: Table<StockAudit, string>;
  workshopPartners!: Table<WorkshopPartner, string>;
  workshopJobs!: Table<WorkshopJob, string>;
  costEntries!: Table<VehicleCostEntry, string>;
  priceRevisions!: Table<PriceRevision, string>;
  listings!: Table<ListingRecord, string>;
  buyers!: Table<Buyer, string>;
  buyerEnquiries!: Table<BuyerEnquiry, string>;
  followUps!: Table<FollowUp, string>;
  testDrives!: Table<TestDrive, string>;
  quotations!: Table<Quotation, string>;
  reservations!: Table<VehicleReservation, string>;
  bookings!: Table<SalesBooking, string>;
  invoices!: Table<SalesInvoice, string>;
  payments!: Table<PaymentRecord, string>;
  financeRequests!: Table<FinanceRequest, string>;
  insuranceRecords!: Table<InsuranceRecord, string>;
  ownershipTransfers!: Table<OwnershipTransfer, string>;
  consignments!: Table<ConsignmentAgreement, string>;
  brokers!: Table<Broker, string>;
  commissions!: Table<CommissionRecord, string>;
  deliveries!: Table<DeliveryRecord, string>;
  warranties!: Table<WarrantyRecord, string>;
  serviceRequests!: Table<ServiceRequest, string>;
  complaints!: Table<CustomerComplaint, string>;
  expenses!: Table<ExpenseRecord, string>;
  cashCounters!: Table<CashCounterSession, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;

  constructor() {
    super('PoeageAutoVaultDB_v1');

    this.version(1).stores({
      settings: 'id',
      branches: 'id, code, city, active',
      stockyards: 'id, code, branchId, type',
      staff: 'id, employeeId, role, branchId, active',
      vehicleMasters: 'id, brand, model, category, fuelType',
      sellers: 'id, code, name, category, city',
      sellerEnquiries: 'id, reference, sellerId, branchId, status, source, enquiryDate',
      inspectionAppointments: 'id, reference, enquiryId, branchId, date, evaluatorId, status',
      inspections: 'id, reference, enquiryId, vehicleId, branchId, conditionGrade, status',
      comparables: 'id, brand, model, manufacturingYear, fuelType, conditionGrade, city',
      valuations: 'id, reference, enquiryId, inspectionId, vehicleId, status',
      purchaseOffers: 'id, reference, enquiryId, sellerId, status',
      purchaseAgreements: 'id, reference, offerId, sellerId, status',
      acquisitions: 'id, reference, sellerId, vehicleId, branchId, acquisitionDate',
      sellerPayments: 'id, voucherRef, sellerId, acquisitionId, paymentDate',
      vehicles: 'id, stockRef, brand, model, category, branchId, stockyardId, status, ownershipClass, conditionGrade, demoRegRef, demoVinRef',
      movements: 'id, reference, vehicleId, stockRef, date, type',
      stockTransfers: 'id, reference, vehicleId, sourceBranchId, destinationBranchId, status',
      stockAudits: 'id, reference, branchId, stockyardId, auditDate, status',
      workshopPartners: 'id, code, name, category, city',
      workshopJobs: 'id, reference, vehicleId, workshopId, branchId, status',
      costEntries: 'id, vehicleId, stockRef, date, category, classification, workshopJobId',
      priceRevisions: 'id, vehicleId, date, status',
      listings: 'id, vehicleId, channel, status',
      buyers: 'id, code, name, city',
      buyerEnquiries: 'id, reference, buyerId, branchId, status, enquiryDate',
      followUps: 'id, entityType, entityId, date, completed, priority',
      testDrives: 'id, reference, buyerId, vehicleId, branchId, date, status',
      quotations: 'id, reference, buyerId, vehicleId, branchId, status',
      reservations: 'id, reference, buyerId, vehicleId, status, expiryDate',
      bookings: 'id, reference, buyerId, vehicleId, branchId, status',
      invoices: 'id, invoiceNumber, buyerId, vehicleId, branchId, invoiceDate, status',
      payments: 'id, reference, direction, partyType, partyId, relatedId, branchId, date',
      financeRequests: 'id, reference, buyerId, status',
      insuranceRecords: 'id, reference, vehicleId, status',
      ownershipTransfers: 'id, reference, vehicleId, status',
      consignments: 'id, reference, ownerId, vehicleId, status',
      brokers: 'id, code, category, city',
      commissions: 'id, reference, recipientType, approvalStatus, paymentStatus',
      deliveries: 'id, reference, buyerId, vehicleId, branchId, deliveryDate, status',
      warranties: 'id, reference, vehicleId, status',
      serviceRequests: 'id, reference, stockRef, status',
      complaints: 'id, reference, category, priority, status',
      expenses: 'id, reference, date, branchId, category, classification',
      cashCounters: 'id, branchId, date, status',
      notifications: 'id, priority, category, read, dismissed',
      activityLogs: 'id, timestamp, module, actorRole',
    });
  }
}

export const db = new PoeageAutoVaultDB();

export async function logActivity(entry: Omit<ActivityLog, 'id' | 'timestamp'>) {
  await db.activityLogs.add({
    ...entry,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  });
}
