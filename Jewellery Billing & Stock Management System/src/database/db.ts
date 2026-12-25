import Dexie, { type Table } from 'dexie';
import type {
  AppSettings,
  Branch,
  StaffMember,
  Category,
  MetalPurity,
  MetalRate,
  JewelleryItem,
  GemstoneLot,
  StockMovement,
  StockTransfer,
  StockAudit,
  Customer,
  SalesInvoice,
  Estimate,
  PaymentRecord,
  SalesReturn,
  DiscountApproval,
  GoldExchange,
  Supplier,
  PurchaseOrder,
  GoodsReceipt,
  PurchaseInvoice,
  PurchaseReturn,
  Reservation,
  CustomOrder,
  CustomerAdvance,
  SavingsPlan,
  SavingsEnrolment,
  RepairOrder,
  Goldsmith,
  JobWorkOrder,
  WorkshopMetalMovement,
  Expense,
  CashCounterSession,
  AppNotification,
  ActivityLog,
  DocumentSequence,
} from '@/types';

export class PoeageJewelleryDB extends Dexie {
  settings!: Table<AppSettings, string>;
  branches!: Table<Branch, string>;
  staff!: Table<StaffMember, string>;
  categories!: Table<Category, string>;
  metalPurities!: Table<MetalPurity, string>;
  metalRates!: Table<MetalRate, string>;
  jewelleryItems!: Table<JewelleryItem, string>;
  gemstoneLots!: Table<GemstoneLot, string>;
  stockMovements!: Table<StockMovement, string>;
  stockTransfers!: Table<StockTransfer, string>;
  stockAudits!: Table<StockAudit, string>;
  customers!: Table<Customer, string>;
  salesInvoices!: Table<SalesInvoice, string>;
  estimates!: Table<Estimate, string>;
  payments!: Table<PaymentRecord, string>;
  salesReturns!: Table<SalesReturn, string>;
  discountApprovals!: Table<DiscountApproval, string>;
  goldExchanges!: Table<GoldExchange, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  goodsReceipts!: Table<GoodsReceipt, string>;
  purchaseInvoices!: Table<PurchaseInvoice, string>;
  purchaseReturns!: Table<PurchaseReturn, string>;
  reservations!: Table<Reservation, string>;
  customOrders!: Table<CustomOrder, string>;
  customerAdvances!: Table<CustomerAdvance, string>;
  savingsPlans!: Table<SavingsPlan, string>;
  savingsEnrolments!: Table<SavingsEnrolment, string>;
  repairOrders!: Table<RepairOrder, string>;
  goldsmiths!: Table<Goldsmith, string>;
  jobWorkOrders!: Table<JobWorkOrder, string>;
  workshopMovements!: Table<WorkshopMetalMovement, string>;
  expenses!: Table<Expense, string>;
  cashCounterSessions!: Table<CashCounterSession, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;
  sequences!: Table<DocumentSequence, string>;

  constructor() {
    super('PoeageJewelleryDemoDB');
    this.version(1).stores({
      settings: 'id',
      branches: 'id, code, active',
      staff: 'id, employeeCode, roleId, branchId, active',
      categories: 'id, code, defaultMetal, parentId, active',
      metalPurities: 'id, metal, code, active',
      metalRates: 'id, metal, purityId, effectiveDate, branchId, isActive',
      jewelleryItems:
        'id, sku, barcode, categoryId, metal, purityId, branchId, status, supplierId, stockEntryDate',
      gemstoneLots: 'id, stoneCode, classification, branchId, status',
      stockMovements: 'id, movementNumber, itemId, movementType, branchId, timestamp',
      stockTransfers: 'id, transferNumber, fromBranchId, toBranchId, status',
      stockAudits: 'id, auditNumber, branchId, status',
      customers: 'id, customerCode, name, city, category, active',
      salesInvoices:
        'id, invoiceNumber, billingDate, customerId, branchId, paymentStatus, invoiceStatus',
      estimates: 'id, estimateNumber, customerId, branchId, status',
      payments: 'id, receiptNumber, paymentDate, direction, partyType, partyId, branchId, method',
      salesReturns: 'id, returnNumber, invoiceId, customerId, branchId, returnDate',
      discountApprovals: 'id, requestNumber, status, branchId',
      goldExchanges: 'id, exchangeNumber, customerId, branchId, status, exchangeDate',
      suppliers: 'id, supplierCode, name, supplierType, active',
      purchaseOrders: 'id, poNumber, supplierId, branchId, status',
      goodsReceipts: 'id, grnNumber, poId, supplierId, branchId, status',
      purchaseInvoices: 'id, purchaseNumber, supplierId, branchId, status, invoiceDate',
      purchaseReturns: 'id, returnNumber, purchaseInvoiceId, supplierId, branchId',
      reservations: 'id, reservationNumber, customerId, itemId, branchId, status',
      customOrders: 'id, orderNumber, customerId, branchId, stage, expectedDeliveryDate',
      customerAdvances: 'id, advanceNumber, customerId, branchId, status',
      savingsPlans: 'id, name, active',
      savingsEnrolments: 'id, enrolmentNumber, customerId, planId, branchId, status',
      repairOrders: 'id, repairNumber, customerId, branchId, status, expectedDeliveryDate',
      goldsmiths: 'id, goldsmithCode, active',
      jobWorkOrders: 'id, jobNumber, goldsmithId, branchId, status',
      workshopMovements: 'id, jobWorkId, goldsmithId, movementDate',
      expenses: 'id, expenseNumber, expenseDate, branchId, category, status',
      cashCounterSessions: 'id, sessionNumber, branchId, status, openedAt',
      notifications: 'id, category, priority, read, dismissed, dedupeKey',
      activityLogs: 'id, timestamp, module, branchId, roleId',
      sequences: 'key',
    });
  }
}

export const db = new PoeageJewelleryDB();

/**
 * Safely increment and return the next sequential document number inside a Dexie transaction
 */
export async function nextDocNumber(key: string, defaultPrefix: string, pad = 5): Promise<string> {
  const existing = await db.sequences.get(key);
  if (!existing) {
    await db.sequences.put({ key, prefix: defaultPrefix, nextValue: 2 });
    return `${defaultPrefix}-${String(1).padStart(pad, '0')}`;
  }
  const num = existing.nextValue;
  await db.sequences.put({ ...existing, nextValue: num + 1 });
  return `${existing.prefix}-${String(num).padStart(pad, '0')}`;
}

export async function logActivity(entry: Omit<ActivityLog, 'id' | 'timestamp'>): Promise<void> {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await db.activityLogs.add({
    ...entry,
    id,
    timestamp: new Date().toISOString(),
  });
}
