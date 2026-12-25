import type { UserRole } from '@/config/roles';

/** Monetary values are stored in integer paise (1 INR = 100 paise). */
export type Paise = number;

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
}

export interface Branch extends BaseEntity {
  code: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  managerName: string;
  workingHours: string;
  localities: string[];
  active: boolean;
}

export interface Warehouse extends BaseEntity {
  code: string;
  name: string;
  branchId: string;
  city: string;
  managerName: string;
  active: boolean;
}

export interface StaffMember extends BaseEntity {
  employeeId: string;
  name: string;
  department: string;
  designation: string;
  branchId: string;
  phone: string;
  email: string;
  joiningDate: string;
  reportingManager: string;
  workingHours: string;
  role: UserRole;
  status: 'Active' | 'On Leave' | 'Inactive';
  // Technician specific
  isTechnician: boolean;
  specializations?: string[];
  localities?: string[];
  experienceYears?: number;
  availabilityStatus?: 'Available' | 'On Job' | 'On Leave' | 'Off Duty';
  workingDays?: string;
}

export type CustomerCategory =
  | 'Residential'
  | 'Apartment Association'
  | 'Retail Store'
  | 'Restaurant'
  | 'Office'
  | 'Educational Institution'
  | 'Hospital'
  | 'Hotel'
  | 'Industrial Establishment'
  | 'Commercial Property';

export interface Customer extends BaseEntity {
  customerCode: string;
  name: string;
  businessName?: string;
  contactPerson: string;
  phone: string;
  altPhone?: string;
  email: string;
  billingAddress: string;
  city: string;
  locality: string;
  postalCode: string;
  category: CustomerCategory;
  branchId: string;
  preferredWindow: string;
  assignedCoordinatorId?: string;
  paymentTerms: string;
  notes?: string;
  active: boolean;
}

export type WaterSource =
  | 'Municipal Supply'
  | 'Borewell'
  | 'Tanker Supply'
  | 'Mixed Source'
  | 'Other Customer-Reported Source';

export interface CustomerLocation extends BaseEntity {
  locationCode: string;
  customerId: string;
  name: string;
  propertyCategory: string;
  address: string;
  city: string;
  locality: string;
  postalCode: string;
  contactPerson: string;
  phone: string;
  preferredWindow: string;
  waterSource: WaterSource;
  existingEquipmentNotes?: string;
  accessNotes?: string;
  active: boolean;
}

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Follow-up Scheduled'
  | 'Customer Visit Required'
  | 'Quotation Prepared'
  | 'Negotiation'
  | 'Won'
  | 'Lost'
  | 'On Hold';

export interface Lead extends BaseEntity {
  leadCode: string;
  customerName: string;
  companyName?: string;
  phone: string;
  email: string;
  city: string;
  locality: string;
  category: CustomerCategory;
  waterSource: WaterSource;
  hasExistingPurifier: boolean;
  requirementCategory: string;
  preferredProductCategory: string;
  estimatedValuePaise: Paise;
  installationRequired: boolean;
  serviceRequirement?: string;
  source: string;
  assignedExecutiveId?: string;
  branchId: string;
  followUpDate: string;
  status: LeadStatus;
  notes?: string;
  convertedCustomerId?: string;
}

export interface Product extends BaseEntity {
  sku: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  description: string;
  capacityLph?: string;
  unit: string;
  purchasePricePaise: Paise;
  sellingPricePaise: Paise;
  taxPercent: number;
  minStock: number;
  preferredSupplierId?: string;
  reminderIntervalDays?: number;
  warrantyMonths: number;
  serialTracked: boolean;
  isService: boolean;
  status: 'Active' | 'Discontinued';
}

export interface LineItem {
  id: string;
  productId?: string;
  description: string;
  quantity: number;
  unitPricePaise: Paise;
  discountPaise: Paise;
  taxPercent: number;
  covered?: boolean;
}

export type QuotationStatus =
  | 'Draft'
  | 'Under Review'
  | 'Issued'
  | 'Negotiation'
  | 'Approved'
  | 'Rejected'
  | 'Expired'
  | 'Converted';

export interface Quotation extends BaseEntity {
  quotationNumber: string;
  type: string;
  customerId: string;
  locationId?: string;
  leadId?: string;
  branchId: string;
  date: string;
  validUntil: string;
  salesExecutiveId?: string;
  items: LineItem[];
  installationChargePaise: Paise;
  transportChargePaise: Paise;
  subtotalPaise: Paise;
  discountPaise: Paise;
  taxPaise: Paise;
  totalPaise: Paise;
  paymentTerms: string;
  warrantyTerms: string;
  notes?: string;
  status: QuotationStatus;
  convertedToId?: string;
}

export type SalesOrderStatus =
  | 'Draft'
  | 'Confirmed'
  | 'Stock Reserved'
  | 'Awaiting Stock'
  | 'Ready for Delivery'
  | 'Delivered'
  | 'Installation Pending'
  | 'Completed'
  | 'Cancelled';

export interface SalesOrder extends BaseEntity {
  orderNumber: string;
  customerId: string;
  locationId?: string;
  quotationId?: string;
  branchId: string;
  warehouseId: string;
  orderDate: string;
  deliveryDate: string;
  items: LineItem[];
  installationRequired: boolean;
  assignedExecutiveId?: string;
  subtotalPaise: Paise;
  taxPaise: Paise;
  totalPaise: Paise;
  paymentTerms: string;
  status: SalesOrderStatus;
  notes?: string;
  invoiced?: boolean;
  stockReserved?: boolean;
  stockIssued?: boolean;
  installationRequestId?: string;
}

export type InstallationStatus =
  | 'Requested'
  | 'Awaiting Assignment'
  | 'Scheduled'
  | 'Equipment Ready'
  | 'Installation In Progress'
  | 'Review Pending'
  | 'Completed'
  | 'Rescheduled'
  | 'Cancelled';

export interface InstallationRequest extends BaseEntity {
  installCode: string;
  customerId: string;
  locationId: string;
  salesOrderId?: string;
  productId: string;
  brand: string;
  model: string;
  serialNumber: string;
  branchId: string;
  technicianId?: string;
  scheduledDate: string;
  appointmentWindow: string;
  chargePaise: Paise;
  authorizationNotes?: string;
  notes?: string;
  status: InstallationStatus;
  completedDate?: string;
  installedPurifierId?: string;
  workSummary?: string;
  checklistCompleted?: string[];
}

export type PurifierStatus =
  | 'Installed'
  | 'Under Service'
  | 'Replacement Pending'
  | 'Removed'
  | 'Retired';

export interface InstalledPurifier extends BaseEntity {
  assetCode: string;
  customerId: string;
  locationId: string;
  productId: string;
  brand: string;
  model: string;
  category: string;
  serialNumber: string;
  internalTag: string;
  capacity?: string;
  branchId: string;
  installationDate: string;
  installationRequestId?: string;
  technicianId?: string;
  warrantyStart: string;
  warrantyExpiry: string;
  waterSource: WaterSource;
  lastServiceDate?: string;
  nextServiceDate?: string;
  amcContractId?: string;
  status: PurifierStatus;
  notes?: string;
}

export interface SerializedEquipment extends BaseEntity {
  serialNumber: string;
  productId: string;
  brand: string;
  model: string;
  supplierId?: string;
  purchaseOrderId?: string;
  goodsReceiptId?: string;
  purchaseDate?: string;
  warehouseId?: string;
  salesOrderId?: string;
  installedPurifierId?: string;
  customerId?: string;
  warrantyExpiry?: string;
  status:
    | 'In Stock'
    | 'Reserved'
    | 'Issued'
    | 'Delivered'
    | 'Installed'
    | 'Under Service'
    | 'Replacement Pending'
    | 'Returned'
    | 'Returned to Supplier'
    | 'Retired';
}

export interface PurifierComponent extends BaseEntity {
  recordCode: string;
  purifierId: string;
  customerId: string;
  category:
    | 'Sediment Filter'
    | 'Pre-Filter'
    | 'Activated Carbon Filter'
    | 'Post-Carbon Filter'
    | 'RO Membrane'
    | 'UF Membrane'
    | 'UV Lamp'
    | 'Mineral Cartridge'
    | 'Other Manufacturer-Specified Component';
  productId?: string;
  componentIdentifier?: string;
  installedDate: string;
  reminderIntervalDays: number;
  nextReviewDate: string;
  workOrderId?: string;
  warrantyExpiry?: string;
  coveredByAmc: boolean;
  recordedCondition: string;
  estimatedChargePaise: Paise;
  assignedTechnicianId?: string;
  status:
    | 'Upcoming'
    | 'Due for Review'
    | 'Appointment Scheduled'
    | 'Replacement Recorded'
    | 'Overdue Review'
    | 'Deferred'
    | 'Not Applicable';
  deferralReason?: string;
  notes?: string;
}

export interface ServiceObservation extends BaseEntity {
  observationCode: string;
  customerId: string;
  purifierId: string;
  workOrderId?: string;
  date: string;
  recordedById: string;
  reportedConcern: string;
  inletTdsManual?: number;
  outletTdsManual?: number;
  waterPressureNote: string;
  flowObservation: string;
  equipmentCondition: string;
  reviewRequired: boolean;
  notes?: string;
}

export type ServiceRequestStatus =
  | 'Open'
  | 'Awaiting Assignment'
  | 'Scheduled'
  | 'In Progress'
  | 'Awaiting Spare Parts'
  | 'Awaiting Customer'
  | 'Review Required'
  | 'Resolved'
  | 'Closed'
  | 'Cancelled';

export type PriorityLevel = 'Low' | 'Normal' | 'High' | 'Urgent';

export interface ServiceRequest extends BaseEntity {
  ticketNumber: string;
  customerId: string;
  locationId: string;
  purifierId?: string;
  branchId: string;
  category: string;
  reportedComplaint: string;
  priority: PriorityLevel;
  receivedAt: string;
  preferredAppointment?: string;
  coordinatorId?: string;
  technicianId?: string;
  warrantyId?: string;
  amcContractId?: string;
  estimatedChargePaise: Paise;
  status: ServiceRequestStatus;
  workOrderId?: string;
  resolutionNotes?: string;
  resolvedAt?: string;
  notes?: string;
}

export type WorkOrderStatus =
  | 'Created'
  | 'Assigned'
  | 'Scheduled'
  | 'In Progress'
  | 'Awaiting Parts'
  | 'Completed'
  | 'Reviewed'
  | 'Cancelled';

export interface WorkOrderMaterial {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPricePaise: Paise;
  unitCostPaise: Paise;
  coveredByAmc: boolean;
  source: 'Warehouse' | 'Technician Stock';
  consumed: boolean;
}

export interface WorkOrder extends BaseEntity {
  workOrderNumber: string;
  type:
    | 'New Installation'
    | 'General Service'
    | 'Corrective Maintenance'
    | 'Preventive Maintenance'
    | 'Filter Replacement'
    | 'Membrane Replacement'
    | 'AMC Service'
    | 'Warranty Service'
    | 'Equipment Replacement'
    | 'Customer Visit';
  sourceType?: 'ServiceRequest' | 'Installation' | 'Maintenance' | 'FilterReview' | 'Manual';
  sourceId?: string;
  customerId: string;
  locationId: string;
  purifierId?: string;
  branchId: string;
  technicianId?: string;
  amcContractId?: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  workScope: string;
  labourChargePaise: Paise;
  visitChargePaise: Paise;
  labourCovered: boolean;
  materials: WorkOrderMaterial[];
  status: WorkOrderStatus;
  priority: PriorityLevel;
  startedAt?: string;
  completedAt?: string;
  completionSummary?: string;
  checklistCompleted?: string[];
  followUpRequired?: boolean;
  invoiced?: boolean;
  entitlementDeducted?: boolean;
  notes?: string;
}

export interface Appointment extends BaseEntity {
  title: string;
  category:
    | 'Installation'
    | 'Service Visit'
    | 'Filter Replacement'
    | 'Preventive Maintenance'
    | 'Warranty Visit'
    | 'AMC Visit'
    | 'Replacement Visit';
  customerId: string;
  locationId: string;
  purifierId?: string;
  technicianId: string;
  branchId: string;
  sourceId?: string;
  date: string;
  startTime: string;
  endTime: string;
  priority: PriorityLevel;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Rescheduled' | 'Cancelled';
  notes?: string;
}

export interface MaintenanceOccurrence extends BaseEntity {
  maintenanceCode: string;
  customerId: string;
  purifierId: string;
  amcContractId?: string;
  frequency: 'Monthly' | 'Every Two Months' | 'Quarterly' | 'Half-Yearly' | 'Annually' | 'Custom Interval';
  scheduledDate: string;
  completedDate?: string;
  technicianId?: string;
  appointmentWindow: string;
  coveredComponents: string[];
  workOrderId?: string;
  status: 'Upcoming' | 'Due' | 'Scheduled' | 'In Progress' | 'Completed' | 'Overdue' | 'Deferred' | 'Cancelled';
  notes?: string;
}

export interface ServicePackage extends BaseEntity {
  code: string;
  name: string;
  category: string;
  includedLabour: boolean;
  includedComponents: string[];
  excludedComponents: string[];
  includedVisits: number;
  durationMonths: number;
  pricePaise: Paise;
  applicableCategories: string[];
  terms: string;
  active: boolean;
}

export interface AMCContract extends BaseEntity {
  contractNumber: string;
  customerId: string;
  locationIds: string[];
  purifierIds: string[];
  branchId: string;
  planName: string;
  planCategory:
    | 'Service-Only AMC'
    | 'Basic Maintenance AMC'
    | 'Filter-Inclusive AMC'
    | 'Comprehensive AMC'
    | 'Commercial Maintenance AMC'
    | 'Multi-Purifier AMC'
    | 'Custom Contract';
  startDate: string;
  expiryDate: string;
  contractAmountPaise: Paise;
  billingFrequency: 'Annual' | 'Half-Yearly' | 'Quarterly';
  includedVisits: number;
  completedVisits: number;
  maintenanceFrequency: 'Monthly' | 'Every Two Months' | 'Quarterly' | 'Half-Yearly' | 'Annually';
  labourCovered: boolean;
  componentAllowances: Array<{ category: string; allowedQty: number; usedQty: number }>;
  excludedItems: string[];
  renewalReminderDays: number;
  coordinatorId?: string;
  previousContractId?: string;
  renewedContractId?: string;
  paymentStatus: 'Unpaid' | 'Partially Paid' | 'Paid';
  status: 'Draft' | 'Active' | 'Expiring Soon' | 'Expired' | 'Suspended' | 'Cancelled' | 'Renewed';
  notes?: string;
}

export interface Subscription extends BaseEntity {
  subscriptionCode: string;
  customerId: string;
  purifierId: string;
  branchId: string;
  planName: string;
  billingInterval: 'Monthly' | 'Quarterly' | 'Annual';
  startDate: string;
  endDate?: string;
  recurringAmountPaise: Paise;
  includedServices: string;
  nextBillingDate: string;
  nextServiceDate: string;
  lastBilledPeriod?: string;
  status: 'Draft' | 'Active' | 'Paused' | 'Payment Due' | 'Expired' | 'Cancelled';
  notes?: string;
}

export interface WarrantyRecord extends BaseEntity {
  warrantyCode: string;
  category: string;
  customerId: string;
  purifierId: string;
  productId: string;
  serialNumber: string;
  supplierId?: string;
  startDate: string;
  expiryDate: string;
  terms: string;
  exclusions: string;
  status: 'Active' | 'Expiring Soon' | 'Expired' | 'Claim Requested' | 'Claim In Progress' | 'Claim Resolved';
  claimNotes?: string;
}

export interface RMARequest extends BaseEntity {
  rmaNumber: string;
  customerId: string;
  purifierId?: string;
  productId: string;
  originalSerial?: string;
  replacementProductId?: string;
  replacementSerial?: string;
  supplierId?: string;
  serviceRequestId?: string;
  warrantyId?: string;
  reason: string;
  requestedResolution: string;
  returnDate: string;
  chargeable: boolean;
  status:
    | 'Requested'
    | 'Under Review'
    | 'Approved'
    | 'Awaiting Return'
    | 'Returned to Supplier'
    | 'Awaiting Replacement'
    | 'Replacement Received'
    | 'Replacement Installed'
    | 'Rejected'
    | 'Closed';
  notes?: string;
}

export interface InventoryBalance extends BaseEntity {
  productId: string;
  warehouseId: string;
  onHandQty: number;
  reservedQty: number;
  avgCostPaise: Paise;
  lastMovementDate: string;
}

export interface TechnicianStock extends BaseEntity {
  technicianId: string;
  productId: string;
  assignedQty: number;
  reservedQty: number;
  consumedQty: number;
  returnedQty: number;
  damagedQty: number;
  lastReplenishmentDate: string;
}

export interface StockMovement extends BaseEntity {
  movementCode: string;
  type:
    | 'Opening Stock'
    | 'Purchase Receipt'
    | 'Service Reservation'
    | 'Warehouse Issue'
    | 'Technician Transfer'
    | 'Work Order Consumption'
    | 'Unused Part Return'
    | 'Warranty Replacement'
    | 'Supplier Return'
    | 'Warehouse Transfer'
    | 'Approved Adjustment';
  productId: string;
  warehouseId?: string;
  technicianId?: string;
  quantity: number; // positive in, negative out
  unitCostPaise: Paise;
  referenceType?: string;
  referenceCode?: string;
  date: string;
  notes?: string;
}

export interface MaterialIssueReturn extends BaseEntity {
  referenceCode: string;
  kind: 'Issue' | 'Return';
  warehouseId: string;
  technicianId: string;
  productId: string;
  quantity: number;
  condition?: 'Usable' | 'Damaged';
  date: string;
  issuedBy: string;
  reason?: string;
  status: 'Posted' | 'Pending' | 'Cancelled';
}

export interface StockTransfer extends BaseEntity {
  transferNumber: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  productId: string;
  quantity: number;
  requestedDate: string;
  expectedDate: string;
  requestedBy: string;
  approvedBy?: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'In Transit' | 'Received' | 'Cancelled';
  notes?: string;
}

export interface StockAdjustment extends BaseEntity {
  adjustmentCode: string;
  warehouseId: string;
  productId: string;
  quantityChange: number;
  reason: string;
  requestedBy: string;
  approvedBy?: string;
  date: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  notes?: string;
}

export interface Supplier extends BaseEntity {
  supplierCode: string;
  name: string;
  category: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  taxRef: string;
  paymentTerms: string;
  leadTimeDays: number;
  preferred: boolean;
  notes?: string;
}

export interface PurchaseOrder extends BaseEntity {
  poNumber: string;
  supplierId: string;
  warehouseId: string;
  orderDate: string;
  expectedDate: string;
  items: Array<{
    id: string;
    productId: string;
    orderedQty: number;
    receivedQty: number;
    unitPricePaise: Paise;
    taxPercent: number;
  }>;
  transportChargePaise: Paise;
  totalPaise: Paise;
  paymentTerms: string;
  status:
    | 'Draft'
    | 'Pending Approval'
    | 'Approved'
    | 'Ordered'
    | 'Partially Received'
    | 'Fully Received'
    | 'Cancelled';
  notes?: string;
}

export interface GoodsReceipt extends BaseEntity {
  grnNumber: string;
  purchaseOrderId: string;
  supplierId: string;
  warehouseId: string;
  receiptDate: string;
  supplierInvoiceRef: string;
  items: Array<{
    productId: string;
    orderedQty: number;
    receivedQty: number;
    acceptedQty: number;
    rejectedQty: number;
    unitCostPaise: Paise;
    serialNumbers?: string[];
  }>;
  totalPaise: Paise;
  paidPaise: Paise;
  notes?: string;
  status: 'Posted' | 'Reversed';
}

export interface PurchaseReturn extends BaseEntity {
  returnNumber: string;
  goodsReceiptId: string;
  supplierId: string;
  warehouseId: string;
  productId: string;
  quantity: number;
  creditAmountPaise: Paise;
  returnDate: string;
  reason: string;
  status: 'Draft' | 'Posted';
}

export interface SupplierPayment extends BaseEntity {
  paymentRef: string;
  supplierId: string;
  goodsReceiptId?: string;
  date: string;
  amountPaise: Paise;
  method: 'Bank Transfer' | 'UPI' | 'Cheque' | 'Cash' | 'Card';
  transactionRef?: string;
  notes?: string;
}

export type InvoiceStatus =
  | 'Draft'
  | 'Issued'
  | 'Unpaid'
  | 'Partially Paid'
  | 'Paid'
  | 'Overdue'
  | 'Voided';

export interface Invoice extends BaseEntity {
  invoiceNumber: string;
  sourceCategory:
    | 'Purifier Sale'
    | 'Installation'
    | 'Service Visit'
    | 'Filter Replacement'
    | 'AMC Contract'
    | 'Subscription'
    | 'Equipment Replacement'
    | 'Spare Parts';
  sourceId?: string;
  customerId: string;
  locationId?: string;
  purifierId?: string;
  branchId: string;
  invoiceDate: string;
  dueDate: string;
  items: LineItem[];
  subtotalPaise: Paise;
  discountPaise: Paise;
  coveredDiscountPaise: Paise;
  taxPaise: Paise;
  roundOffPaise: Paise;
  totalPaise: Paise;
  paidPaise: Paise;
  creditPaise: Paise;
  paymentTerms: string;
  status: InvoiceStatus;
  notes?: string;
}

export interface CustomerPayment extends BaseEntity {
  paymentRef: string;
  customerId: string;
  date: string;
  amountPaise: Paise;
  method: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque' | 'Card' | 'Other';
  transactionRef?: string;
  allocations: Array<{ invoiceId: string; amountPaise: Paise }>;
  recordedBy: string;
  notes?: string;
  reversed?: boolean;
}

export interface Expense extends BaseEntity {
  expenseRef: string;
  date: string;
  category: string;
  amountPaise: Paise;
  branchId: string;
  employeeId?: string;
  customerId?: string;
  workOrderId?: string;
  method: 'Cash' | 'UPI' | 'Bank Transfer' | 'Card';
  description: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Posted';
}

export interface AttendanceRecord extends BaseEntity {
  employeeId: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  status: 'Present' | 'Absent' | 'Half Day' | 'Leave' | 'Holiday' | 'Weekly Off';
  hoursWorked: number;
  notes?: string;
  approved: boolean;
}

export interface AppDocument extends BaseEntity {
  docCode: string;
  title: string;
  category: string;
  relatedType?: string;
  relatedId?: string;
  relatedCode?: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl?: string; // local demonstration attachment
  notes?: string;
}

export interface AppNotification extends BaseEntity {
  title: string;
  message: string;
  category: 'Service' | 'Filter' | 'AMC' | 'Inventory' | 'Finance' | 'Installation' | 'Warranty' | 'System';
  priority: PriorityLevel;
  relatedPath?: string;
  read: boolean;
  dismissed: boolean;
  dedupeKey?: string;
}

export interface ActivityLog extends BaseEntity {
  timestamp: string;
  userName: string;
  role: string;
  module: string;
  action: string;
  recordRef: string;
  description: string;
  path?: string;
}

export interface NumberSequence {
  prefix: string;
  nextValue: number;
}

export interface AppSettings {
  id: 'default';
  businessName: string;
  businessAddress: string;
  businessPhone: string;
  businessEmail: string;
  taxRef: string;
  website: string;
  currency: string;
  defaultTaxPercent: number;
  defaultPaymentTerms: string;
  workingHoursStart: string;
  workingHoursEnd: string;
  defaultFilterReminderDays: number;
  amcRenewalLeadDays: number;
  dateFormat: string;
  timeFormat: '12h' | '24h';
  tableDensity: 'compact' | 'comfortable';
}
