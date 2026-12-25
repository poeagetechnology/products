import type { PermissionKey, RoleId } from '@/config/roles';

// ==================== COMMON ====================
export type MetalType = 'GOLD' | 'SILVER' | 'PLATINUM';

export type PricingMethod = 'WEIGHT_BASED' | 'FIXED_PRICE';

export type WastageMethod =
  | 'NONE'
  | 'PERCENT_OF_NET'
  | 'FIXED_WEIGHT_MG'
  | 'FIXED_AMOUNT';

export type MakingChargeMethod =
  | 'NONE'
  | 'PERCENT_OF_METAL'
  | 'PER_GRAM'
  | 'FIXED_PER_PIECE'
  | 'FIXED_PER_LINE';

export type PaymentMethodType =
  | 'CASH'
  | 'UPI'
  | 'DEBIT_CARD'
  | 'CREDIT_CARD'
  | 'BANK_TRANSFER'
  | 'CHEQUE';

export type JewelleryStatus =
  | 'AVAILABLE'
  | 'RESERVED'
  | 'SOLD'
  | 'IN_TRANSIT'
  | 'UNDER_REPAIR'
  | 'UNDER_JOB_WORK'
  | 'DAMAGED'
  | 'QUARANTINED'
  | 'ARCHIVED';

// ==================== APPLICATION & MASTERS ====================
export interface AppSettings {
  id: string;
  businessName: string;
  businessTagline: string;
  address: string;
  phone: string;
  email: string;
  registrationNote: string;
  taxIdPlaceholder: string;
  businessHours: string;
  invoiceNotes: string;
  defaultRateBasis: '24K_BASE' | 'DIRECT';
  autoPurityConversion: boolean;
  allowRateOverride: boolean;
  defaultMakingChargeMethod: MakingChargeMethod;
  defaultWastageMethod: WastageMethod;
  invoicePrefix: string;
  estimatePrefix: string;
  receiptPrefix: string;
  poPrefix: string;
  grnPrefix: string;
  exchangePrefix: string;
  returnPrefix: string;
  transferPrefix: string;
  auditPrefix: string;
  customOrderPrefix: string;
  repairPrefix: string;
  jobWorkPrefix: string;
  advancePrefix: string;
  expensePrefix: string;
  roundingPolicy: 'NONE' | 'NEAREST_RUPEE';
  defaultPaymentMode: PaymentMethodType;
  defaultPaymentTermsDays: number;
  discountApprovalThresholdPercent: number;
  taxLabel: string;
  taxRatePercent: number;
  taxInclusive: boolean;
  taxDisplayMode: 'INTRA_STATE' | 'INTER_STATE';
  makingChargeTaxRatePercent: number;
  weightPrecisionDecimals: number;
  barcodeFormat: 'CODE128' | 'EAN13';
  skuPrefix: string;
  stockAgeingThresholdDays: number;
  reorderThresholdDefault: number;
  stockAdjustmentToleranceMg: number;
  workshopVarianceToleranceMg: number;
  defaultReservationDays: number;
  orderDeliveryReminderDays: number;
  repairReminderDays: number;
  enableSavingsPlanModule: boolean;
  enableNotifications: Record<string, boolean>;
  customRolePermissions?: Partial<Record<RoleId, PermissionKey[]>>;
  updatedAt: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  shortName: string;
  city: string;
  address: string;
  businessHours: string;
  managerName: string;
  phone: string;
  invoicePrefix: string;
  counters: string[];
  active: boolean;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  employeeCode: string;
  name: string;
  roleId: RoleId;
  designation: string;
  branchId: string;
  counter?: string;
  phone: string;
  email: string;
  joiningDate: string;
  active: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  code: string;
  name: string;
  parentId?: string;
  defaultMetal: MetalType;
  defaultPurityId: string;
  defaultPricingMethod: PricingMethod;
  defaultMakingChargeMethod: MakingChargeMethod;
  defaultMakingChargeValue: number; // paise for fixed/per-gram, percent*100 (bps) for percent
  defaultWastageMethod: WastageMethod;
  defaultWastageValue: number; // bps for %, mg for fixed weight, paise for fixed amount
  reorderThreshold: number;
  description?: string;
  active: boolean;
  createdAt: string;
}

export interface MetalPurity {
  id: string;
  metal: MetalType;
  code: string;
  displayName: string;
  fineness: number; // e.g. 999, 916, 750, 585, 925, 950
  weightUnit: 'g';
  rateSource: 'BASE_DERIVED' | 'MANUAL';
  defaultBillingNote?: string;
  active: boolean;
  createdAt: string;
}

export interface MetalRate {
  id: string;
  metal: MetalType;
  purityId: string;
  purityLabel: string;
  fineness: number;
  ratePerGramPaise: number;
  previousRatePerGramPaise: number;
  effectiveDate: string; // YYYY-MM-DD
  effectiveTime: string; // HH:mm
  branchId: string; // 'ALL' for global
  updatedBy: string;
  note?: string;
  isActive: boolean;
  isManualOverride?: boolean;
  createdAt: string;
}

// ==================== INVENTORY ====================
export interface StoneDetail {
  stoneType: string;
  count: number;
  caratMct: number; // millicarats (1 ct = 1000 mct = 200 mg)
  clarity?: string;
  colour?: string;
  cut?: string;
  shape?: string;
  costPaise: number;
  sellingValuePaise: number;
  certificateRef?: string;
}

export interface JewelleryItem {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  categoryId: string;
  subCategoryName?: string;
  designNumber?: string;
  collection?: string;
  brandOrSupplierRef?: string;
  description?: string;
  metal: MetalType;
  purityId: string;
  purityLabel: string;
  fineness: number;
  grossWeightMg: number;
  stoneWeightMg: number; // converted from stone carat or manual mg
  otherWeightMg: number; // non-metal component weight
  netWeightMg: number; // gross - stone - other
  fineWeightMg: number; // net * fineness / 1000
  isBulk: boolean;
  quantity: number; // always 1 for unique tagged items
  stones: StoneDetail[];
  hallmarkRef?: string; // illustrative demo only
  certificateRef?: string; // illustrative demo only
  supplierItemCode?: string;
  purchaseRef?: string;
  supplierId?: string;
  acquisitionCostPaise: number;
  pricingMethod: PricingMethod;
  metalRateOverridePaise?: number;
  makingChargeMethod: MakingChargeMethod;
  makingChargeValue: number; // paise or bps (1% = 100 bps)
  wastageMethod: WastageMethod;
  wastageValue: number; // bps, mg, or paise
  fixedSellingPricePaise?: number;
  discountEligible: boolean;
  taxRatePercent: number;
  branchId: string;
  counter?: string;
  trayLocation?: string;
  purchaseDate?: string;
  stockEntryDate: string;
  status: JewelleryStatus;
  condition?: 'EXCELLENT' | 'GOOD' | 'NEEDS_POLISH' | 'DAMAGED';
  imageUrl?: string;
  notes?: string;
  reservedByCustomerId?: string;
  reservationId?: string;
  soldInvoiceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GemstoneLot {
  id: string;
  stoneCode: string;
  stoneType: string;
  classification: 'DIAMOND' | 'PRECIOUS' | 'SEMI_PRECIOUS' | 'PEARL';
  shape: string;
  cut: string;
  caratMct: number; // available millicarats
  originalCaratMct: number;
  colour: string;
  clarity: string;
  quantity: number;
  costPerCaratPaise: number;
  sellingValuePerCaratPaise: number;
  totalAcquisitionCostPaise: number;
  supplierId?: string;
  certificateNotes?: string;
  branchId: string;
  storageLocation?: string;
  status: 'AVAILABLE' | 'ALLOCATED' | 'LOW_STOCK' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
}

export type StockMovementType =
  | 'OPENING_STOCK'
  | 'PURCHASE_RECEIPT'
  | 'SALES_ISSUE'
  | 'SALES_RETURN_RECEIPT'
  | 'PURCHASE_RETURN'
  | 'RESERVATION'
  | 'RESERVATION_RELEASE'
  | 'TRANSFER_DISPATCH'
  | 'TRANSFER_RECEIPT'
  | 'WORKSHOP_ISSUE'
  | 'WORKSHOP_RETURN'
  | 'PRODUCTION_RECEIPT'
  | 'EXCHANGE_RECEIPT'
  | 'STOCK_ADJUSTMENT'
  | 'DAMAGE_RECLASSIFICATION'
  | 'REFINING_ADJUSTMENT';

export interface StockMovement {
  id: string;
  movementNumber: string;
  timestamp: string;
  itemId?: string;
  itemSku: string;
  itemName: string;
  metal: MetalType;
  purityLabel: string;
  weightMg: number;
  quantity: number;
  originLocation: string;
  destinationLocation: string;
  movementType: StockMovementType;
  referenceDoc: string;
  branchId: string;
  performedBy: string;
  notes?: string;
}

export type TransferStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'DISPATCHED'
  | 'IN_TRANSIT'
  | 'PARTIALLY_RECEIVED'
  | 'RECEIVED'
  | 'CANCELLED'
  | 'DISCREPANCY';

export interface StockTransferItem {
  itemId: string;
  sku: string;
  name: string;
  metal: MetalType;
  purityLabel: string;
  netWeightMg: number;
  acquisitionCostPaise: number;
  received?: boolean;
  discrepancyNote?: string;
}

export interface StockTransfer {
  id: string;
  transferNumber: string;
  fromBranchId: string;
  toBranchId: string;
  items: StockTransferItem[];
  transferDate: string;
  expectedReceiptDate: string;
  receivedDate?: string;
  responsibleStaff: string;
  reason: string;
  status: TransferStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockAuditLine {
  itemId: string;
  sku: string;
  name: string;
  metal: MetalType;
  purityLabel: string;
  expectedWeightMg: number;
  measuredWeightMg: number;
  varianceMg: number;
  verified: boolean;
  discrepancyReason?: string;
}

export interface StockAudit {
  id: string;
  auditNumber: string;
  branchId: string;
  auditDate: string;
  categoryFilter?: string;
  metalFilter?: MetalType | 'ALL';
  storageLocation?: string;
  assignedStaff: string;
  auditType: 'FULL' | 'CYCLE' | 'HIGH_VALUE' | 'SPOT';
  status: 'PLANNED' | 'IN_PROGRESS' | 'UNDER_REVIEW' | 'RECONCILED' | 'CLOSED' | 'CANCELLED';
  lines: StockAuditLine[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== SALES & BILLING ====================
export interface Customer {
  id: string;
  customerCode: string;
  name: string;
  phone: string;
  email?: string;
  city: string;
  address?: string;
  category: 'RETAIL' | 'REGULAR' | 'PREMIUM' | 'WEDDING' | 'WHOLESALE' | 'CORPORATE';
  preferredChannel?: 'PHONE' | 'EMAIL' | 'IN_STORE';
  occasionDate?: string;
  creditLimitPaise: number;
  notes?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceLineSnapshot {
  id: string;
  itemId: string;
  sku: string;
  barcode: string;
  name: string;
  categoryName: string;
  metal: MetalType;
  purityLabel: string;
  fineness: number;
  pricingMethod: PricingMethod;
  grossWeightMg: number;
  stoneWeightMg: number;
  otherWeightMg: number;
  netWeightMg: number;
  fineWeightMg: number;
  appliedMetalRatePaise: number; // per gram
  metalAmountPaise: number;
  wastageMethod: WastageMethod;
  wastageValue: number;
  wastageWeightMg: number;
  wastageAmountPaise: number;
  makingChargeMethod: MakingChargeMethod;
  makingChargeValue: number;
  makingChargeAmountPaise: number;
  stoneAmountPaise: number;
  additionalChargePaise: number;
  grossLineAmountPaise: number;
  lineDiscountType: 'PERCENT' | 'FIXED';
  lineDiscountValue: number; // bps or paise
  lineDiscountAmountPaise: number;
  invoiceDiscountAllocPaise: number;
  taxableAmountPaise: number;
  taxRatePercent: number;
  taxAmountPaise: number;
  lineTotalPaise: number;
  acquisitionCostSnapshotPaise: number;
  returned?: boolean;
}

export type InvoiceStatus =
  | 'DRAFT'
  | 'FINALISED'
  | 'PARTIALLY_RETURNED'
  | 'FULLY_RETURNED'
  | 'VOIDED';

export type PaymentStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'REFUND_DUE';

export interface SalesInvoice {
  id: string;
  invoiceNumber: string;
  billingDate: string;
  dueDate: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  branchId: string;
  salespersonName: string;
  lines: InvoiceLineSnapshot[];
  metalValuePaise: number;
  wastageValuePaise: number;
  makingChargeValuePaise: number;
  stoneValuePaise: number;
  additionalChargePaise: number;
  subtotalPaise: number;
  lineDiscountTotalPaise: number;
  invoiceDiscountType: 'PERCENT' | 'FIXED';
  invoiceDiscountValue: number;
  invoiceDiscountPaise: number;
  taxableAmountPaise: number;
  taxLabel: string;
  taxRatePercent: number;
  taxAmountPaise: number;
  roundingAdjustmentPaise: number;
  invoiceTotalPaise: number;
  paymentReceivedPaise: number;
  exchangeCreditAppliedPaise: number;
  advanceCreditAppliedPaise: number;
  returnCreditPaise: number;
  outstandingPaise: number;
  totalAcquisitionCostPaise: number;
  paymentStatus: PaymentStatus;
  invoiceStatus: InvoiceStatus;
  notes?: string;
  estimateId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Estimate {
  id: string;
  estimateNumber: string;
  estimateDate: string;
  expiryDate: string;
  customerId: string;
  customerName: string;
  branchId: string;
  salespersonName: string;
  lines: InvoiceLineSnapshot[];
  metalValuePaise: number;
  makingChargeValuePaise: number;
  wastageValuePaise: number;
  discountPaise: number;
  taxAmountPaise: number;
  estimatedTotalPaise: number;
  status: 'DRAFT' | 'ISSUED' | 'ACCEPTED' | 'EXPIRED' | 'CONVERTED' | 'CANCELLED';
  convertedInvoiceId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  receiptNumber: string;
  paymentDate: string;
  direction: 'IN' | 'OUT'; // IN = customer receipt/advance, OUT = refund/supplier payment
  partyType: 'CUSTOMER' | 'SUPPLIER';
  partyId: string;
  partyName: string;
  referenceDocType: 'INVOICE' | 'ADVANCE' | 'PURCHASE_INVOICE' | 'RETURN' | 'REPAIR' | 'CUSTOM_ORDER' | 'SAVINGS';
  referenceDocId?: string;
  referenceDocNumber?: string;
  method: PaymentMethodType;
  amountPaise: number;
  referenceNo?: string;
  branchId: string;
  receivedBy: string;
  notes?: string;
  createdAt: string;
}

export interface SalesReturn {
  id: string;
  returnNumber: string;
  returnDate: string;
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  branchId: string;
  returnedLines: {
    lineId: string;
    itemId: string;
    sku: string;
    name: string;
    taxableAmountPaise: number;
    taxAmountPaise: number;
    refundAmountPaise: number;
    acquisitionCostSnapshotPaise: number;
    disposition: 'RESTOCK' | 'QUARANTINE' | 'REPAIR';
  }[];
  returnReason: string;
  policyDeductionPaise: number;
  totalRefundPaise: number;
  settlementMethod: 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'STORE_CREDIT';
  status: 'COMPLETED' | 'CANCELLED';
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface DiscountApproval {
  id: string;
  requestNumber: string;
  requestDate: string;
  transactionRef: string;
  requestedBy: string;
  requestedDiscountPercent: number;
  requestedDiscountPaise: number;
  applicableLimitPercent: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  approverName?: string;
  decisionNotes?: string;
  branchId: string;
  createdAt: string;
}

// ==================== OLD GOLD EXCHANGE ====================
export type ExchangeStatus =
  | 'DRAFT'
  | 'EVALUATED'
  | 'AWAITING_APPROVAL'
  | 'APPROVED'
  | 'CREDIT_AVAILABLE'
  | 'PARTIALLY_ALLOCATED'
  | 'FULLY_ALLOCATED'
  | 'CANCELLED';

export interface GoldExchange {
  id: string;
  exchangeNumber: string;
  exchangeDate: string;
  customerId: string;
  customerName: string;
  branchId: string;
  description: string;
  metal: MetalType;
  claimedPurityLabel: string;
  assessedPurityLabel: string;
  assessedFineness: number;
  grossWeightMg: number;
  nonMetalWeightMg: number;
  acceptedNetWeightMg: number;
  fineWeightMg: number;
  ratePurityBasis: 'FINE_24K' | 'ASSESSED_PURITY';
  buyingRatePerGramPaise: number;
  grossValuationPaise: number;
  deductionPercent: number;
  deductionAmountPaise: number;
  additionalChargePaise: number;
  calculatedValuePaise: number;
  approvedValuePaise: number;
  allocatedAmountPaise: number;
  availableCreditPaise: number;
  evaluatorName: string;
  condition: string;
  status: ExchangeStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== PURCHASES ====================
export interface Supplier {
  id: string;
  supplierCode: string;
  name: string;
  contactPerson: string;
  supplierType: 'MANUFACTURER' | 'WHOLESALER' | 'BULLION_DEALER' | 'GEMSTONE_MERCHANT' | 'ARTISAN';
  city: string;
  address?: string;
  phone: string;
  email?: string;
  supportedMetals: MetalType[];
  paymentTermsDays: number;
  creditLimitPaise: number;
  taxRefPlaceholder?: string;
  openingBalancePaise: number;
  active: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrderLine {
  id: string;
  categoryName: string;
  designRef?: string;
  metal: MetalType;
  purityLabel: string;
  fineness: number;
  orderedQty: number;
  receivedQty: number;
  estimatedGrossWeightMg: number;
  estimatedNetWeightMg: number;
  quotedRatePaise: number;
  makingChargePaise: number;
  stoneChargePaise: number;
  lineTotalPaise: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  branchId: string;
  orderDate: string;
  expectedDeliveryDate: string;
  lines: PurchaseOrderLine[];
  estimatedAmountPaise: number;
  taxAmountPaise: number;
  totalAmountPaise: number;
  paymentTermsDays: number;
  status: 'DRAFT' | 'APPROVED' | 'ISSUED' | 'PARTIALLY_RECEIVED' | 'FULLY_RECEIVED' | 'CLOSED' | 'CANCELLED';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GoodsReceipt {
  id: string;
  grnNumber: string;
  poId?: string;
  poNumber?: string;
  supplierId: string;
  supplierName: string;
  supplierDeliveryRef: string;
  receiptDate: string;
  branchId: string;
  items: {
    id: string;
    name: string;
    categoryId: string;
    metal: MetalType;
    purityId: string;
    purityLabel: string;
    fineness: number;
    receivedQty: number;
    acceptedQty: number;
    rejectedQty: number;
    grossWeightMg: number;
    stoneWeightMg: number;
    netWeightMg: number;
    acquisitionCostPaise: number;
    registeredItemIds?: string[];
  }[];
  inspectionResult: 'ACCEPTED' | 'PARTIAL' | 'REJECTED';
  status: 'PENDING_INSPECTION' | 'INSPECTED' | 'STOCK_REGISTERED';
  invoicedPurchaseId?: string;
  notes?: string;
  createdAt: string;
}

export interface PurchaseInvoice {
  id: string;
  purchaseNumber: string;
  supplierInvoiceRef: string;
  supplierId: string;
  supplierName: string;
  grnId?: string;
  grnNumber?: string;
  branchId: string;
  invoiceDate: string;
  dueDate: string;
  subtotalPaise: number;
  discountPaise: number;
  taxAmountPaise: number;
  totalAmountPaise: number;
  paidAmountPaise: number;
  returnAdjustmentPaise: number;
  outstandingPaise: number;
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseReturn {
  id: string;
  returnNumber: string;
  returnDate: string;
  purchaseInvoiceId: string;
  purchaseNumber: string;
  supplierId: string;
  supplierName: string;
  branchId: string;
  itemDescription: string;
  weightMg: number;
  reason: string;
  amountPaise: number;
  settlementMethod: 'SUPPLIER_CREDIT' | 'REFUND';
  status: 'COMPLETED' | 'CANCELLED';
  createdAt: string;
}

// ==================== CUSTOMER OPERATIONS ====================
export interface Reservation {
  id: string;
  reservationNumber: string;
  customerId: string;
  customerName: string;
  itemId: string;
  itemSku: string;
  itemName: string;
  branchId: string;
  reservationDate: string;
  expiryDate: string;
  quotedAmountPaise: number;
  advanceAmountPaise: number;
  salespersonName: string;
  status: 'ACTIVE' | 'COMPLETED' | 'EXPIRED' | 'RELEASED' | 'CANCELLED';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type CustomOrderStage =
  | 'ENQUIRY'
  | 'ESTIMATE'
  | 'CONFIRMED'
  | 'DESIGN_APPROVED'
  | 'MATERIAL_ALLOCATED'
  | 'IN_PRODUCTION'
  | 'QUALITY_INSPECTION'
  | 'READY_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CLOSED'
  | 'ON_HOLD'
  | 'CANCELLED'
  | 'REWORK_REQUIRED';

export interface CustomOrder {
  id: string;
  orderNumber: string;
  orderDate: string;
  expectedDeliveryDate: string;
  customerId: string;
  customerName: string;
  branchId: string;
  categoryName: string;
  designDescription: string;
  metal: MetalType;
  purityLabel: string;
  estimatedGrossWeightMg: number;
  estimatedNetWeightMg: number;
  actualNetWeightMg?: number;
  stoneRequirements?: string;
  sizeSpec?: string;
  estimatedRatePaise: number;
  estimatedMakingPaise: number;
  quotedAmountPaise: number;
  actualAmountPaise?: number;
  advanceAmountPaise: number;
  goldsmithId?: string;
  goldsmithName?: string;
  stage: CustomOrderStage;
  specialInstructions?: string;
  linkedInvoiceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAdvance {
  id: string;
  advanceNumber: string;
  receiptDate: string;
  customerId: string;
  customerName: string;
  branchId: string;
  receivedAmountPaise: number;
  allocatedAmountPaise: number;
  refundedAmountPaise: number;
  availableBalancePaise: number;
  paymentMethod: PaymentMethodType;
  linkedDocType?: 'CUSTOM_ORDER' | 'RESERVATION' | 'GENERAL';
  linkedDocRef?: string;
  status: 'AVAILABLE' | 'PARTIALLY_ALLOCATED' | 'FULLY_ALLOCATED' | 'REFUNDED';
  notes?: string;
  createdAt: string;
}

export interface SavingsPlan {
  id: string;
  name: string;
  durationMonths: number;
  suggestedInstalmentPaise: number;
  allowedCategory: string;
  terms: string;
  active: boolean;
}

export interface SavingsEnrolment {
  id: string;
  enrolmentNumber: string;
  customerId: string;
  customerName: string;
  planId: string;
  planName: string;
  branchId: string;
  enrolmentDate: string;
  monthlyAmountPaise: number;
  totalInstalments: number;
  paidInstalments: number;
  accumulatedPaise: number;
  redeemedPaise: number;
  status: 'ACTIVE' | 'MATURED' | 'REDEEMED' | 'CANCELLED';
  notes?: string;
  createdAt: string;
}

// ==================== WORKSHOP ====================
export type RepairStatus =
  | 'RECEIVED'
  | 'UNDER_INSPECTION'
  | 'ESTIMATE_PENDING'
  | 'APPROVED'
  | 'IN_REPAIR'
  | 'QUALITY_CHECK'
  | 'READY_FOR_COLLECTION'
  | 'DELIVERED'
  | 'CANCELLED';

export interface RepairOrder {
  id: string;
  repairNumber: string;
  customerId: string;
  customerName: string;
  branchId: string;
  description: string;
  metal: MetalType;
  purityLabel: string;
  receivedGrossWeightMg: number;
  completedGrossWeightMg?: number;
  existingDamage?: string;
  stoneCount: number;
  serviceRequired: string;
  estimatedChargePaise: number;
  actualChargePaise?: number;
  advancePaise: number;
  goldsmithId?: string;
  goldsmithName?: string;
  receivedDate: string;
  expectedDeliveryDate: string;
  deliveredDate?: string;
  status: RepairStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Goldsmith {
  id: string;
  goldsmithCode: string;
  name: string;
  workshopName: string;
  city: string;
  phone: string;
  specialisation: string;
  supportedMetals: MetalType[];
  makingAgreement: string;
  expectedTurnaroundDays: number;
  payableChargesPaise: number;
  active: boolean;
  notes?: string;
  createdAt: string;
}

export interface JobWorkOrder {
  id: string;
  jobNumber: string;
  customOrderId?: string;
  customOrderNumber?: string;
  goldsmithId: string;
  goldsmithName: string;
  branchId: string;
  metal: MetalType;
  purityLabel: string;
  fineness: number;
  issuedNetWeightMg: number;
  issuedFineWeightMg: number;
  expectedFinishedWeightMg: number;
  expectedLossMg: number;
  actualFinishedWeightMg?: number;
  unusedMetalReturnedMg?: number;
  scrapRecoveredMg?: number;
  recordedLossMg?: number;
  unexplainedVarianceMg?: number;
  workshopChargesPaise: number;
  issueDate: string;
  expectedCompletionDate: string;
  completedDate?: string;
  status: 'ISSUED' | 'IN_PROGRESS' | 'COMPLETED' | 'VARIANCE_REVIEW' | 'CANCELLED';
  instructions?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkshopMetalMovement {
  id: string;
  movementDate: string;
  jobWorkId: string;
  jobNumber: string;
  goldsmithId: string;
  goldsmithName: string;
  movementType: 'ISSUE' | 'FINISHED_RECEIPT' | 'UNUSED_RETURN' | 'SCRAP_RECOVERY' | 'PROCESS_LOSS';
  metal: MetalType;
  purityLabel: string;
  fineness: number;
  netWeightMg: number;
  fineWeightMg: number;
  notes?: string;
}

// ==================== FINANCE & ADMIN ====================
export type ExpenseCategory =
  | 'Rent'
  | 'Salaries'
  | 'Electricity'
  | 'Showroom Maintenance'
  | 'Packaging'
  | 'Security Services'
  | 'Marketing'
  | 'Office Expenses'
  | 'Transportation'
  | 'Workshop Operating Expenses'
  | 'Equipment Maintenance'
  | 'Miscellaneous';

export interface Expense {
  id: string;
  expenseNumber: string;
  expenseDate: string;
  branchId: string;
  category: ExpenseCategory;
  description: string;
  amountPaise: number;
  paymentMethod: PaymentMethodType;
  payee: string;
  referenceNo?: string;
  status: 'DRAFT' | 'APPROVED' | 'PAID' | 'REVERSED';
  capitalised: boolean;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface CashCounterSession {
  id: string;
  sessionNumber: string;
  branchId: string;
  counterName: string;
  cashierName: string;
  openedAt: string;
  closedAt?: string;
  openingCashPaise: number;
  cashSalesPaise: number;
  cashAdvancesPaise: number;
  cashOtherReceiptsPaise: number;
  cashRefundsPaise: number;
  cashExpensesPaise: number;
  cashSupplierPaymentsPaise: number;
  expectedClosingCashPaise: number;
  countedCashPaise?: number;
  variancePaise?: number;
  digitalReceiptsPaise: number;
  status: 'OPEN' | 'CLOSING_PENDING' | 'CLOSED' | 'RECONCILED';
  notes?: string;
  reviewedBy?: string;
}

export interface AppNotification {
  id: string;
  category:
    | 'LOW_STOCK'
    | 'EXPIRING_RESERVATION'
    | 'OVERDUE_RECEIVABLE'
    | 'OVERDUE_PAYABLE'
    | 'PENDING_RECEIPT'
    | 'UPCOMING_DELIVERY'
    | 'REPAIR_READY'
    | 'PENDING_APPROVAL'
    | 'WORKSHOP_VARIANCE'
    | 'OUTDATED_RATE'
    | 'CASH_COUNTER'
    | 'AUDIT_DISCREPANCY';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  message: string;
  linkTo: string;
  dedupeKey: string;
  read: boolean;
  dismissed: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  userName: string;
  roleId: RoleId;
  action: string;
  module: string;
  entityRef: string;
  branchId: string;
  previousSummary?: string;
  updatedSummary?: string;
  reason?: string;
}

export interface DocumentSequence {
  key: string; // e.g. 'INVOICE', 'ESTIMATE', 'SKU', 'BARCODE'
  prefix: string;
  nextValue: number;
}
