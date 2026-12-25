import type { DemoRoleId } from '@/config/roles';

export interface BaseEntity {
  id: string;
  ref?: string;
  branchId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  archivedAt?: string;
}

export interface Branch extends BaseEntity {
  name: string;
  code: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  openingTime: string; // HH:mm
  closingTime: string; // HH:mm
  workingDays: number[]; // 0=Sun..6=Sat
  isMain: boolean;
  status: 'Active' | 'Inactive';
}

export interface DemoUser extends BaseEntity {
  name: string;
  email: string;
  roleId: DemoRoleId;
  employeeId?: string;
  avatarInitials: string;
  status: 'Active' | 'Inactive';
}

export interface Customer extends BaseEntity {
  ref: string; // CUS-0001
  name: string;
  phone: string; // masked
  email: string;
  city: string;
  preferredBranchId: string;
  preferredBeauticianId?: string;
  preferredServices: string[];
  communicationPreference: 'Phone' | 'In-Person' | 'Email' | 'No Contact';
  celebrationDate?: string; // optional fictional MM-DD
  loyaltyPoints: number;
  notes: string;
  tags: string[];
  status: 'Active' | 'Inactive' | 'VIP' | 'Archived';
}

export interface CustomerPreference {
  id: string;
  customerId: string;
  preferredHairstyle: string;
  preferredMakeupStyle: string;
  colourPreference: string;
  preferredProductCategory: string;
  fragrancePreference: string;
  comfortPreferences: string;
  productsToAvoid: string;
  notes: string;
  updatedAt: string;
}

export interface CustomerConsultation extends BaseEntity {
  customerId: string;
  appointmentId?: string;
  beauticianId: string;
  requestedService: string;
  desiredAppearance: string;
  productPreferences: string;
  agreedScope: string;
  notes: string;
  approvedLocally: boolean;
  status: 'Draft' | 'Completed';
}

export type EnquiryCategory =
  | 'Bridal Makeup'
  | 'Engagement Makeup'
  | 'Reception Makeup'
  | 'Party Makeup'
  | 'Regular Beauty Services'
  | 'Hair Styling'
  | 'Beauty Package'
  | 'Membership'
  | 'Group Booking';

export interface CustomerEnquiry extends BaseEntity {
  ref: string; // ENQ-2026-0001
  customerName: string;
  customerId?: string;
  phone: string;
  category: EnquiryCategory;
  preferredDate: string;
  requestedService: string;
  estimatedBudgetPaise: number;
  assignedExecutiveId: string;
  nextFollowUpDate: string;
  source: string;
  notes: string;
  lostReason?: string;
  convertedAppointmentId?: string;
  convertedBridalId?: string;
  status:
    | 'New'
    | 'Contacted'
    | 'Consultation Scheduled'
    | 'Quotation Prepared'
    | 'Follow-Up Pending'
    | 'Negotiation'
    | 'Converted'
    | 'Lost'
    | 'Archived';
}

export interface CustomerFollowUp extends BaseEntity {
  customerId?: string;
  enquiryId?: string;
  customerName: string;
  assignedToId: string;
  followUpDate: string;
  purpose: string;
  channel: 'Phone Note' | 'In-Studio' | 'Draft Email' | 'Draft Message';
  outcome?: string;
  notes: string;
  status: 'Pending' | 'Completed' | 'Rescheduled' | 'Cancelled';
}

export interface CustomerFeedback extends BaseEntity {
  customerId: string;
  appointmentId?: string;
  serviceId?: string;
  employeeId?: string;
  serviceRating: number; // 1-5
  staffRating: number; // 1-5
  studioRating: number; // 1-5
  overallRating: number; // 1-5
  comment: string;
  followUpRequired: boolean;
  internalResponse?: string;
  status: 'New' | 'Reviewed' | 'Follow-Up Pending' | 'Resolved' | 'Archived';
}

export interface ServiceCategory {
  id: string;
  name: string;
  code: string;
  description: string;
  color: string;
  sortOrder: number;
  status: 'Active' | 'Inactive';
}

export interface ServiceItem extends BaseEntity {
  ref: string; // SRV-0001
  name: string;
  categoryId: string;
  description: string;
  durationMin: number;
  prepBufferMin: number;
  cleanupBufferMin: number;
  requiredSkill: string;
  staffCount: number;
  requiredStationType: string;
  basePricePaise: number;
  promoPricePaise?: number;
  taxRatePct: number;
  commissionEligible: boolean;
  commissionRatePct: number;
  popular?: boolean;
  status: 'Active' | 'Temporarily Unavailable' | 'Seasonal' | 'Inactive' | 'Archived';
}

export interface ServicePriceRule extends BaseEntity {
  serviceId: string;
  ruleName: string;
  category:
    | 'Standard'
    | 'Senior Beautician'
    | 'Premium Artist'
    | 'Branch-Specific'
    | 'Weekend'
    | 'Special Occasion'
    | 'Promotional';
  staffTier?: string;
  effectiveFrom: string;
  effectiveTo: string;
  applicableDays: number[]; // 0-6
  ratePaise: number;
  discountEligible: boolean;
  priority: number;
  status: 'Active' | 'Inactive';
}

export interface ConsumptionRecipe {
  id: string;
  serviceId: string;
  productId: string;
  quantity: number;
  unit: string;
  required: boolean;
  status: 'Active' | 'Inactive';
}

export type AppointmentStatus =
  | 'Draft'
  | 'Requested'
  | 'Tentative'
  | 'Confirmed'
  | 'Arrived'
  | 'Waiting'
  | 'In Service'
  | 'Partially Completed'
  | 'Completed'
  | 'No-Show'
  | 'Cancelled';

export type AppointmentSource =
  | 'Reception'
  | 'Walk-In'
  | 'Telephone Enquiry'
  | 'Existing Customer Referral'
  | 'Social Media Reference'
  | 'Bridal Enquiry'
  | 'Internal Booking';

export interface Appointment extends BaseEntity {
  ref: string; // APT-2026-0001
  customerId: string;
  date: string; // yyyy-MM-dd
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  totalDurationMin: number;
  primaryBeauticianId: string;
  primaryStationId?: string;
  source: AppointmentSource;
  estimatedTotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  depositRequiredPaise: number;
  depositPaidPaise: number;
  invoiceId?: string;
  paymentStatus: 'Unpaid' | 'Deposit Paid' | 'Partially Paid' | 'Paid' | 'Refunded';
  notes: string;
  cancelReason?: string;
  rescheduleCount: number;
  status: AppointmentStatus;
}

export interface AppointmentServiceLine {
  id: string;
  appointmentId: string;
  serviceId: string;
  serviceName: string;
  employeeId: string;
  stationId?: string;
  plannedStart: string; // HH:mm
  plannedDurationMin: number;
  prepBufferMin: number;
  cleanupBufferMin: number;
  actualStart?: string;
  actualEnd?: string;
  quotedRatePaise: number;
  discountPaise: number;
  taxRatePct: number;
  customerPackageId?: string;
  isPackageRedemption: boolean;
  sortOrder: number;
  status: 'Scheduled' | 'Waiting' | 'In Progress' | 'Completed' | 'Cancelled' | 'Skipped';
  notes?: string;
}

export interface WalkInQueueEntry extends BaseEntity {
  ref: string; // WLQ-2026-0001
  queueNumber: number;
  customerId?: string;
  customerName: string;
  phone: string;
  serviceIds: string[];
  estimatedDurationMin: number;
  arrivalTime: string; // ISO
  preferredBeauticianId?: string;
  assignedBeauticianId?: string;
  priority: 'Normal' | 'VIP' | 'Urgent';
  notes: string;
  convertedAppointmentId?: string;
  status: 'Waiting' | 'Called' | 'Assigned' | 'In Service' | 'Completed' | 'Left Without Service' | 'Cancelled';
}

export interface BridalBooking extends BaseEntity {
  ref: string; // BRD-2026-0001
  customerId: string;
  brideDisplayName: string;
  weddingDate: string;
  primaryFunctionType: string;
  venueType: 'Studio' | 'Venue';
  venueLocation: string;
  leadArtistId: string;
  assistantIds: string[];
  packageId?: string;
  makeupStyle: string;
  hairstylingNotes: string;
  sareeDrapingRequired: boolean;
  trialRequired: boolean;
  travelBufferMin: number;
  travelChargePaise: number;
  quotedAmountPaise: number;
  advanceRequiredPaise: number;
  advancePaidPaise: number;
  invoiceId?: string;
  notes: string;
  status:
    | 'Enquiry'
    | 'Consultation'
    | 'Quotation Prepared'
    | 'Awaiting Advance'
    | 'Tentative'
    | 'Confirmed'
    | 'Trial Scheduled'
    | 'Preparation'
    | 'In Service'
    | 'Completed'
    | 'Cancelled';
}

export interface BridalFunction {
  id: string;
  bridalBookingId: string;
  name: string; // Engagement, Muhurtham, Reception, etc.
  date: string;
  startTime: string; // HH:mm
  completionDeadline: string; // HH:mm
  venue: string;
  artistId: string;
  assistantIds: string[];
  travelBufferMin: number;
  serviceList: string[];
  kitNotes: string;
  amountPaise: number;
  status: 'Planned' | 'Confirmed' | 'In Progress' | 'Completed' | 'Cancelled';
}

export interface BridalQuotation extends BaseEntity {
  ref: string; // BQ-2026-0001
  customerId: string;
  bridalBookingId?: string;
  enquiryId?: string;
  title: string;
  eventDate: string;
  venueType: 'Studio' | 'Venue';
  leadArtistId: string;
  version: number;
  items: {
    description: string;
    qty: number;
    ratePaise: number;
    amountPaise: number;
  }[];
  travelChargePaise: number;
  trialChargePaise: number;
  discountPaise: number;
  taxRatePct: number;
  taxPaise: number;
  totalPaise: number;
  requiredAdvancePaise: number;
  validUntil: string;
  inclusions: string;
  exclusions: string;
  terms: string;
  status:
    | 'Draft'
    | 'Internal Review'
    | 'Ready'
    | 'Shared Manually'
    | 'Under Negotiation'
    | 'Approved'
    | 'Rejected'
    | 'Expired'
    | 'Converted';
}

export interface BridalTrial extends BaseEntity {
  bridalBookingId: string;
  customerId: string;
  date: string;
  startTime: string;
  durationMin: number;
  artistId: string;
  stationId?: string;
  styleReference: string;
  hairstylePreference: string;
  sareeDrapingRequired: boolean;
  includedInPackage: boolean;
  trialChargePaise: number;
  feedback: string;
  selectedStyleNotes: string;
  status: 'Requested' | 'Scheduled' | 'In Progress' | 'Completed' | 'Rescheduled' | 'Cancelled';
}

export interface ServicePackage extends BaseEntity {
  ref: string; // PKG-0001
  name: string;
  description: string;
  items: { serviceId: string; serviceName: string; quantity: number }[];
  pricePaise: number;
  validityDays: number;
  transferable: boolean;
  discountEligible: boolean;
  cancellationRule: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface CustomerPackage extends BaseEntity {
  customerId: string;
  packageId: string;
  packageName: string;
  purchaseDate: string;
  activationDate: string;
  expiryDate: string;
  priceSnapshotPaise: number;
  invoiceId?: string;
  paymentStatus: 'Paid' | 'Partially Paid' | 'Unpaid';
  sessions: {
    serviceId: string;
    serviceName: string;
    total: number;
    reserved: number;
    redeemed: number;
  }[];
  status: 'Active' | 'Exhausted' | 'Expired' | 'Cancelled';
}

export interface PackageRedemption {
  id: string;
  customerPackageId: string;
  customerId: string;
  serviceId: string;
  serviceName: string;
  appointmentId?: string;
  employeeId?: string;
  quantity: number;
  redeemedAt: string;
  notes?: string;
  status: 'Reserved' | 'Redeemed' | 'Released';
}

export interface MembershipPlan {
  id: string;
  code: string;
  name: string;
  durationDays: number;
  feePaise: number;
  discountPct: number;
  loyaltyMultiplier: number;
  includedSessionsNote: string;
  benefits: string[];
  color: string;
  status: 'Active' | 'Inactive';
}

export interface CustomerMembership extends BaseEntity {
  ref: string; // MBR-0001
  customerId: string;
  planId: string;
  planName: string;
  purchaseDate: string;
  activationDate: string;
  expiryDate: string;
  paidAmountPaise: number;
  discountPctSnapshot: number;
  invoiceId?: string;
  status: 'Pending Activation' | 'Active' | 'Expiring Soon' | 'Expired' | 'Cancelled';
}

export interface Employee extends BaseEntity {
  ref: string; // EMP-0001
  name: string;
  designation: string;
  department: string;
  category:
    | 'Salon Manager'
    | 'Receptionist'
    | 'Senior Beautician'
    | 'Junior Beautician'
    | 'Makeup Artist'
    | 'Bridal Makeup Artist'
    | 'Hair Stylist'
    | 'Nail Technician'
    | 'Beauty Assistant'
    | 'Product Sales Executive'
    | 'Cashier'
    | 'Inventory Executive'
    | 'Housekeeping Staff';
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Freelance';
  phone: string;
  email: string;
  joiningDate: string;
  experienceTier: 'Assistant' | 'Junior' | 'Standard' | 'Senior' | 'Lead Artist';
  skills: string[];
  defaultShiftStart: string; // HH:mm
  defaultShiftEnd: string; // HH:mm
  breakStart: string;
  breakEnd: string;
  baseSalaryPaise: number;
  serviceCommissionPct: number;
  retailCommissionPct: number;
  bridalCommissionPct: number;
  status: 'Active' | 'On Leave' | 'Inactive' | 'Archived';
}

export interface EmployeeSkill {
  id: string;
  employeeId: string;
  skillName: string;
  proficiency: 'Assistant' | 'Junior' | 'Standard' | 'Senior' | 'Lead Artist';
  supervisorApproved: boolean;
  effectiveDate: string;
  notes?: string;
  status: 'Active' | 'Inactive';
}

export interface StaffShift {
  id: string;
  employeeId: string;
  branchId: string;
  date: string;
  startTime: string;
  endTime: string;
  breakStart?: string;
  breakEnd?: string;
  roleLabel: string;
  notes?: string;
  status: 'Scheduled' | 'Completed' | 'On Leave' | 'Off';
}

export interface ServiceStation extends BaseEntity {
  ref: string; // STA-0001
  name: string;
  category:
    | 'Hair Styling Chair'
    | 'Hair Wash Station'
    | 'Facial Room'
    | 'Beauty Treatment Bed'
    | 'Makeup Chair'
    | 'Bridal Makeup Room'
    | 'Manicure Station'
    | 'Pedicure Station'
    | 'Private Consultation Area';
  exclusive: boolean;
  capacity: number;
  cleanupBufferMin: number;
  maintenanceNotes?: string;
  status: 'Available' | 'Reserved' | 'In Use' | 'Cleaning' | 'Maintenance' | 'Out of Service';
}

export interface AttendanceRecord extends BaseEntity {
  employeeId: string;
  date: string;
  scheduledCheckIn: string;
  actualCheckIn?: string;
  actualCheckOut?: string;
  breakMinutes: number;
  workingMinutes: number;
  status: 'Present' | 'Late' | 'Absent' | 'Half Day' | 'Leave' | 'Off Day' | 'Not Marked';
  notes?: string;
}

export interface CommissionEntry extends BaseEntity {
  employeeId: string;
  sourceType: 'Service' | 'Retail' | 'Bridal' | 'Package Redemption';
  sourceRef: string;
  invoiceId?: string;
  appointmentId?: string;
  description: string;
  eligibleBasePaise: number;
  ratePct: number;
  commissionPaise: number;
  date: string;
  status: 'Estimated' | 'Earned' | 'Pending Approval' | 'Approved' | 'Paid Recorded' | 'Adjusted' | 'Reversed';
}

export interface StaffTip extends BaseEntity {
  employeeId: string;
  invoiceId?: string;
  appointmentId?: string;
  customerId?: string;
  amountPaise: number;
  method: 'Cash Recorded' | 'UPI Recorded' | 'Card Recorded';
  date: string;
  paidOut: boolean;
  notes?: string;
  status: 'Recorded' | 'Paid Out' | 'Reversed';
}

export interface StaffPayment extends BaseEntity {
  ref: string;
  employeeId: string;
  periodLabel: string;
  baseAmountPaise: number;
  commissionAmountPaise: number;
  tipAmountPaise: number;
  adjustmentPaise: number;
  totalPaise: number;
  date: string;
  method: 'Cash Recorded' | 'UPI Recorded' | 'Bank Transfer Recorded';
  txnRef: string;
  notes?: string;
  status: 'Draft' | 'Approved' | 'Paid Recorded';
}

export interface ProductCategory {
  id: string;
  name: string;
  status: 'Active' | 'Inactive';
}

export interface Product extends BaseEntity {
  ref: string; // PRD-0001
  sku: string;
  barcode?: string;
  name: string;
  categoryId: string;
  productType: 'Retail' | 'Professional' | 'Dual-Use' | 'Consumable' | 'Reusable Tool';
  brand: string;
  description: string;
  purchaseUnit: string;
  baseUnit: string;
  conversionFactor: number; // 1 purchaseUnit = conversionFactor baseUnits
  currentStock: number; // in baseUnit
  reorderLevel: number;
  purchaseCostPaise: number; // per baseUnit or display unit
  retailPricePaise: number;
  taxRatePct: number;
  batchTracking: boolean;
  expiryTracking: boolean;
  supplierId?: string;
  earliestExpiry?: string;
  status: 'Active' | 'Low Stock' | 'Out of Stock' | 'Inactive' | 'Archived';
}

export interface ProductBatch extends BaseEntity {
  ref: string; // BAT-0001
  productId: string;
  supplierId?: string;
  receiptDate: string;
  mfgDate?: string;
  expiryDate?: string;
  receivedQty: number;
  availableQty: number;
  unitCostPaise: number;
  storageLocation: string;
  status: 'Available' | 'Near Expiry' | 'Expired' | 'Quarantined' | 'Depleted' | 'Archived';
}

export type StockMovementType =
  | 'Opening Stock'
  | 'Purchase Receipt'
  | 'Retail Sale'
  | 'Service Consumption'
  | 'Transfer Out'
  | 'Transfer In'
  | 'Customer Return Accepted'
  | 'Supplier Return'
  | 'Damaged Stock'
  | 'Expired Stock'
  | 'Approved Adjustment';

export interface StockMovement extends BaseEntity {
  productId: string;
  batchId?: string;
  movementType: StockMovementType;
  quantity: number; // positive for inflow, negative for outflow
  unit: string;
  unitCostPaise: number;
  sourceRef: string;
  date: string;
  notes?: string;
  status: 'Completed';
}

export interface StockConsumptionRecord extends BaseEntity {
  appointmentId: string;
  serviceId: string;
  employeeId: string;
  productId: string;
  batchId?: string;
  quantity: number;
  unit: string;
  costPaise: number;
  date: string;
  reason?: string;
  status: 'Recorded' | 'Reversed';
}

export interface StockTransfer extends BaseEntity {
  ref: string;
  sourceBranchId: string;
  destinationBranchId: string;
  items: { productId: string; productName: string; batchId?: string; requestedQty: number; receivedQty: number; unit: string }[];
  dispatchDate: string;
  receiptDate?: string;
  responsibleEmployeeId: string;
  notes?: string;
  status: 'Draft' | 'Requested' | 'Approved' | 'Dispatched' | 'Partially Received' | 'Received' | 'Cancelled';
}

export interface StockAdjustment extends BaseEntity {
  ref: string;
  productId: string;
  batchId?: string;
  systemQty: number;
  countedQty: number;
  diffQty: number;
  reason:
    | 'Physical Count Difference'
    | 'Damaged Product'
    | 'Expired Product'
    | 'Misrecorded Quantity'
    | 'Supplier Discrepancy'
    | 'Approved Correction';
  date: string;
  notes?: string;
  status: 'Draft' | 'Submitted' | 'Pending Approval' | 'Approved' | 'Rejected';
}

export interface Supplier extends BaseEntity {
  ref: string; // SUP-0001
  name: string;
  companyName: string;
  category: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  taxRef?: string;
  paymentTerms: string;
  rating: number;
  notes?: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface PurchaseOrder extends BaseEntity {
  ref: string; // PO-2026-0001
  supplierId: string;
  orderDate: string;
  expectedDeliveryDate: string;
  items: {
    productId: string;
    productName: string;
    orderedQty: number;
    receivedQty: number;
    unit: string;
    ratePaise: number;
    taxRatePct: number;
    totalPaise: number;
  }[];
  subtotalPaise: number;
  taxPaise: number;
  deliveryChargePaise: number;
  totalPaise: number;
  terms?: string;
  notes?: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered Manually' | 'Partially Received' | 'Received' | 'Closed' | 'Cancelled';
}

export interface GoodsReceipt extends BaseEntity {
  ref: string; // GRN-2026-0001
  purchaseOrderId: string;
  supplierId: string;
  receiptDate: string;
  items: {
    productId: string;
    productName: string;
    receivedQty: number;
    acceptedQty: number;
    rejectedQty: number;
    batchRef: string;
    expiryDate?: string;
    unitCostPaise: number;
  }[];
  remarks?: string;
  status: 'Draft' | 'Under Inspection' | 'Partially Accepted' | 'Accepted' | 'Rejected' | 'Closed';
}

export interface SupplierBill extends BaseEntity {
  ref: string;
  supplierId: string;
  purchaseOrderId?: string;
  goodsReceiptId?: string;
  billDate: string;
  dueDate: string;
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  paidPaise: number;
  notes?: string;
  status: 'Draft' | 'Under Review' | 'Approved' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Void';
}

export interface SupplierPayment extends BaseEntity {
  ref: string;
  supplierId: string;
  billIds: string[];
  amountPaise: number;
  date: string;
  method: 'Cash Recorded' | 'UPI Recorded' | 'Bank Transfer Recorded';
  txnRef: string;
  notes?: string;
  status: 'Recorded' | 'Reversed';
}

export interface InvoiceItem {
  id: string;
  itemType: 'Service' | 'Product' | 'Package' | 'Membership' | 'Bridal' | 'Voucher';
  itemId: string;
  description: string;
  employeeId?: string;
  batchId?: string;
  qty: number;
  ratePaise: number;
  discountPaise: number;
  taxRatePct: number;
  taxPaise: number;
  lineTotalPaise: number;
  isPackageRedemption?: boolean;
  customerPackageId?: string;
}

export type InvoiceType =
  | 'Beauty Service'
  | 'Retail Product'
  | 'Combined'
  | 'Bridal Booking'
  | 'Package Purchase'
  | 'Membership'
  | 'Additional Service';

export interface Invoice extends BaseEntity {
  ref: string; // INV-2026-0001
  customerId: string;
  appointmentId?: string;
  bridalBookingId?: string;
  invoiceType: InvoiceType;
  invoiceDate: string;
  dueDate: string;
  items: InvoiceItem[];
  serviceSubtotalPaise: number;
  productSubtotalPaise: number;
  discountPaise: number;
  appliedPromoCode?: string;
  membershipDiscountPaise: number;
  loyaltyRedeemedPoints: number;
  loyaltyDiscountPaise: number;
  taxPaise: number;
  tipPaise: number;
  grandTotalPaise: number;
  advanceAllocatedPaise: number;
  voucherAllocatedPaise: number;
  paidPaise: number;
  balancePaise: number;
  notes?: string;
  voidReason?: string;
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Void';
}

export type PaymentMethod =
  | 'Cash Recorded'
  | 'UPI Recorded'
  | 'Card Recorded'
  | 'Bank Transfer Recorded'
  | 'Gift Voucher Redemption'
  | 'Existing Advance Allocation'
  | 'Other Recorded Method';

export interface CustomerPayment extends BaseEntity {
  ref: string; // PMT-2026-0001 or ADV-2026-0001
  customerId: string;
  invoiceId?: string;
  appointmentId?: string;
  bridalBookingId?: string;
  paymentKind: 'Invoice Payment' | 'Appointment Deposit' | 'Bridal Advance' | 'Package Payment' | 'Membership Payment';
  amountPaise: number;
  date: string;
  method: PaymentMethod;
  txnRef: string;
  remarks?: string;
  status: 'Recorded' | 'Partially Allocated' | 'Allocated' | 'Partially Refunded' | 'Refunded' | 'Reversed';
}

export interface GiftVoucher extends BaseEntity {
  ref: string; // GFT-0001
  code: string;
  voucherType: 'Fixed Value' | 'Service-Specific' | 'Promotional';
  purchasedByCustomerId?: string;
  recipientName: string;
  initialValuePaise: number;
  remainingValuePaise: number;
  issueDate: string;
  expiryDate: string;
  restrictions?: string;
  status: 'Draft' | 'Active' | 'Partially Redeemed' | 'Redeemed' | 'Expired' | 'Cancelled';
}

export interface Promotion extends BaseEntity {
  name: string;
  couponCode: string;
  discountType: 'Percentage' | 'Fixed Amount';
  discountValue: number; // pct or paise
  category:
    | 'Service Category'
    | 'Membership'
    | 'First Visit'
    | 'Bundle'
    | 'Seasonal'
    | 'Retail';
  startDate: string;
  endDate: string;
  minInvoicePaise: number;
  maxDiscountPaise: number;
  usageLimit: number;
  usedCount: number;
  combinableWithMembership: boolean;
  status: 'Draft' | 'Scheduled' | 'Active' | 'Expired' | 'Disabled';
}

export interface LoyaltyLedgerEntry {
  id: string;
  customerId: string;
  transactionType: 'Earned' | 'Redeemed' | 'Expired' | 'Adjusted' | 'Reversed';
  sourceRef: string;
  points: number; // positive earned, negative redeemed/reversed
  date: string;
  notes: string;
}

export interface RefundRecord extends BaseEntity {
  ref: string; // RFD-2026-0001
  customerId: string;
  invoiceId?: string;
  appointmentId?: string;
  paymentId?: string;
  category:
    | 'Appointment Cancellation'
    | 'Bridal Booking Cancellation'
    | 'Excess Payment'
    | 'Service Charge Adjustment'
    | 'Retail Product Return'
    | 'Reversed Sale'
    | 'Package Cancellation Adjustment'
    | 'Membership Adjustment';
  reason: string;
  eligibleAmountPaise: number;
  approvedAmountPaise: number;
  date: string;
  method: PaymentMethod;
  txnRef: string;
  restockEligible?: boolean;
  returnedProductId?: string;
  returnedQty?: number;
  packagingCondition?: 'Sealed' | 'Opened' | 'Damaged' | 'Expired';
  notes?: string;
  status: 'Requested' | 'Under Review' | 'Approved' | 'Rejected' | 'Refund Recorded' | 'Reversed';
}

export interface Expense extends BaseEntity {
  ref: string; // EXP-2026-0001
  date: string;
  category:
    | 'Rent'
    | 'Electricity'
    | 'Water'
    | 'Staff Costs'
    | 'Cosmetics and Consumables'
    | 'Cleaning Supplies'
    | 'Maintenance'
    | 'Advertising'
    | 'Bridal Travel'
    | 'Equipment Purchase'
    | 'Office Expenses'
    | 'Professional Services'
    | 'General Expenses';
  description: string;
  relatedRef?: string;
  supplierId?: string;
  employeeId?: string;
  amountPaise: number;
  method: PaymentMethod;
  receiptRef?: string;
  approvalStatus: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Void';
  paymentStatus: 'Unpaid' | 'Partially Recorded' | 'Paid Recorded';
  notes?: string;
}

export interface CashClosingRecord extends BaseEntity {
  date: string;
  cashierId: string;
  openingCashPaise: number;
  cashCollectionsPaise: number;
  cashRefundsPaise: number;
  cashExpensesPaise: number;
  expectedClosingCashPaise: number;
  countedCashPaise: number;
  variancePaise: number;
  varianceReason?: string;
  upiTotalPaise: number;
  cardTotalPaise: number;
  bankTransferTotalPaise: number;
  notes?: string;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Closed' | 'Reopened';
}

export interface AppDocument extends BaseEntity {
  ref: string;
  title: string;
  category: string;
  relatedCustomerId?: string;
  relatedRef?: string;
  fileType: string;
  fileSizeBytes?: number;
  version: number;
  notes?: string;
  blobData?: Blob;
  status: 'Active' | 'Archived';
}

export interface AppNotification {
  id: string;
  branchId: string;
  type:
    | 'Upcoming Appointment'
    | 'Walk-In Waiting'
    | 'Staff Conflict'
    | 'Bridal Reminder'
    | 'Deposit Due'
    | 'Package Expiry'
    | 'Membership Renewal'
    | 'Customer Follow-Up'
    | 'Low Stock'
    | 'Near-Expiry Product'
    | 'Supplier Payment Due'
    | 'Commission Approval'
    | 'Refund Approval'
    | 'Pending Daily Closing';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  title: string;
  message: string;
  linkPath?: string;
  dedupeKey?: string;
  read: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  roleName: string;
  branchId: string;
  module: string;
  recordRef: string;
  action: string;
  summary: string;
  reason?: string;
}

export interface SequenceCounter {
  key: string;
  value: number;
}

export interface AppSettings {
  id: string; // 'singleton'
  businessName: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  taxRegNumber: string;
  currency: 'INR';
  timezone: 'Asia/Kolkata';
  dateFormat: 'dd/MM/yyyy';
  defaultTaxRatePct: number;
  appointmentIntervalMin: number;
  defaultPrepBufferMin: number;
  defaultCleanupBufferMin: number;
  waitingAlertThresholdMin: number;
  tentativeExpiryHours: number;
  nearExpiryThresholdDays: number;
  loyaltyEarnPer100Paise: number; // points earned per ₹100
  loyaltyPointValuePaise: number; // value of 1 point in paise
  loyaltyMinRedeemPoints: number;
  maxReceptionistDiscountPct: number;
  theme: 'light' | 'dark' | 'system';
  tableDensity: 'comfortable' | 'compact';
  invoicePrefix: string;
  receiptPrefix: string;
  demoSeedVersion: number;
  updatedAt: string;
}
