import type { DemoRoleId } from '@/config/roles';

export type ID = string;
export type ISODate = string;
export type Paise = number; // Integer paise for deterministic monetary arithmetic

export interface BaseEntity {
  id: ID;
  createdAt: ISODate;
  updatedAt: ISODate;
  archived?: boolean;
}

export interface Branch extends BaseEntity {
  code: string;
  name: string;
  city: string;
  district: string;
  address: string;
  managerName: string;
  phone: string;
  workingHours: string;
  active: boolean;
}

export interface Warehouse extends BaseEntity {
  code: string;
  name: string;
  branchId: ID;
  city: string;
  type: 'Showroom Stockyard' | 'Equipment Warehouse' | 'Parts Distribution';
  active: boolean;
}

export interface Workshop extends BaseEntity {
  code: string;
  name: string;
  branchId: ID;
  address: string;
  active: boolean;
}

export interface WorkshopBay extends BaseEntity {
  code: string;
  workshopId: ID;
  branchId: ID;
  name: string;
  supportedCategories: string[];
  capacity: number;
  assignedMechanicId?: ID;
  status: 'Available' | 'Occupied' | 'Maintenance' | 'Inactive';
}

export interface Employee extends BaseEntity {
  employeeId: string;
  name: string;
  department: 'Administration' | 'Sales' | 'Workshop' | 'Field Service' | 'Inventory' | 'Procurement' | 'Accounts' | 'Delivery';
  designation: string;
  role: DemoRoleId;
  branchId: ID;
  workshopId?: ID;
  phone: string;
  email: string;
  joiningDate: ISODate;
  isTechnician: boolean;
  specializations: string[];
  serviceLocalities: string[];
  experienceYears?: number;
  workingHours: string;
  availability: 'Available' | 'On Leave' | 'Busy' | 'Off Duty';
  status: 'Active' | 'Inactive';
  notes?: string;
}

export interface AttendanceRecord extends BaseEntity {
  employeeId: ID;
  branchId: ID;
  date: string; // YYYY-MM-DD
  checkIn?: string;
  checkOut?: string;
  status: 'Present' | 'Absent' | 'Half Day' | 'Leave' | 'Holiday' | 'Weekly Off';
  workingHours: number;
  notes?: string;
}

export interface Customer extends BaseEntity {
  customerCode: string;
  name: string;
  businessName?: string;
  contactPerson: string;
  phone: string;
  email: string;
  village: string;
  taluk: string;
  district: string;
  state: string;
  postalCode: string;
  billingAddress: string;
  category: string;
  paymentTerms: string;
  assignedExecutiveId?: ID;
  branchId: ID;
  notes?: string;
  status: 'Active' | 'Archived';
}

export interface FarmProfile extends BaseEntity {
  farmRef: string;
  customerId: ID;
  farmName: string;
  village: string;
  district: string;
  landArea: number;
  areaUnit: 'Acres' | 'Hectares';
  crops: string[];
  irrigationType: 'Canal' | 'Borewell' | 'Drip' | 'Rainfed' | 'Mixed';
  existingEquipment?: string;
  machineryRequirements?: string;
  preferredLocality?: string;
  seasonalPeriods?: string;
  notes?: string;
}

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Requirement Recorded'
  | 'Demonstration Scheduled'
  | 'Quotation Prepared'
  | 'Negotiation'
  | 'Won'
  | 'Lost'
  | 'On Hold';

export interface Lead extends BaseEntity {
  leadCode: string;
  customerId?: ID;
  customerName: string;
  phone: string;
  village: string;
  taluk: string;
  district: string;
  customerCategory: string;
  farmSizeReported?: string;
  primaryCrop?: string;
  interestedCategory: string;
  preferredModel?: string;
  estimatedValuePaise: Paise;
  existingMachinery?: string;
  exchangeEnquiry: boolean;
  financingRequired: boolean;
  preferredDemoDate?: string;
  source: string;
  assignedExecutiveId?: ID;
  branchId: ID;
  nextFollowUp?: string;
  status: LeadStatus;
  notes?: string;
  followUps: Array<{ id: string; date: ISODate; note: string; by: string }>;
}

export interface EquipmentDemonstration extends BaseEntity {
  demoCode: string;
  customerId: ID;
  farmId?: ID;
  leadId?: ID;
  productId: ID;
  machineryUnitId?: ID;
  assignedExecutiveId?: ID;
  operatorId?: ID;
  branchId: ID;
  demoDate: string; // YYYY-MM-DD
  windowStart: string; // HH:mm
  windowEnd: string; // HH:mm
  location: string;
  requirements?: string;
  feedback?: string;
  followUpDate?: string;
  status: 'Requested' | 'Scheduled' | 'Assigned' | 'Completed' | 'Rescheduled' | 'Cancelled' | 'Follow-up Required';
  notes?: string;
}

export interface Product extends BaseEntity {
  sku: string;
  name: string;
  type: 'machinery' | 'implement' | 'spare_part';
  category: string;
  brand: string;
  model: string;
  horsepower?: number;
  capacity?: string;
  powerType?: string;
  driveType?: string;
  dimensions?: string;
  attachmentSpec?: string;
  compatibleProductIds?: ID[];
  description: string;
  unit: string;
  purchasePricePaise: Paise;
  sellingPricePaise: Paise;
  taxPercent: number;
  warrantyMonths: number;
  serialTracked: boolean;
  requiresEngineChassis: boolean;
  reorderLevel: number;
  preferredSupplierId?: ID;
  active: boolean;
}

export type MachineryStockStatus =
  | 'Available'
  | 'Reserved'
  | 'Demonstration Unit'
  | 'Inspection Pending'
  | 'Ready for Delivery'
  | 'Sold and Delivered'
  | 'Under Service'
  | 'Returned'
  | 'Retired';

export interface MachineryStockUnit extends BaseEntity {
  unitCode: string;
  productId: ID;
  branchId: ID;
  warehouseId: ID;
  serialNumber: string;
  engineNumber?: string;
  chassisNumber?: string;
  supplierId?: ID;
  purchaseOrderId?: ID;
  goodsReceiptId?: ID;
  purchaseDate: string;
  purchaseCostPaise: Paise;
  sellingPricePaise: Paise;
  condition: 'New' | 'Used Exchange' | 'Demo Fleet';
  status: MachineryStockStatus;
  reservationId?: ID;
  salesOrderId?: ID;
  customerId?: ID;
  assetId?: ID;
  notes?: string;
}

export interface EquipmentReservation extends BaseEntity {
  reservationCode: string;
  customerId: ID;
  salesOrderId?: ID;
  machineryUnitId: ID;
  warehouseId: ID;
  branchId: ID;
  reservationDate: string;
  expiryDate: string;
  bookingAmountPaise: Paise;
  assignedExecutiveId?: ID;
  status: 'Active' | 'Expiring Soon' | 'Fulfilled' | 'Released' | 'Cancelled';
  notes?: string;
}

export interface QuotationLineItem {
  id: string;
  productId?: ID;
  description: string;
  quantity: number;
  unitPricePaise: Paise;
  discountPaise: Paise;
  taxPercent: number;
  totalPaise: Paise;
}

export interface Quotation extends BaseEntity {
  quotationCode: string;
  revision: number;
  type:
    | 'New Tractor Sale'
    | 'Agricultural Machinery Sale'
    | 'Implements Package'
    | 'Spare Parts Sale'
    | 'Service Estimate'
    | 'Equipment Replacement'
    | 'Maintenance Package'
    | 'AMC Contract';
  customerId: ID;
  farmId?: ID;
  leadId?: ID;
  demoId?: ID;
  branchId: ID;
  quotationDate: string;
  validUntil: string;
  assignedExecutiveId?: ID;
  items: QuotationLineItem[];
  subtotalPaise: Paise;
  discountPaise: Paise;
  taxPaise: Paise;
  transportChargePaise: Paise;
  otherChargePaise: Paise;
  exchangeAllowancePaise: Paise;
  totalPaise: Paise;
  paymentTerms: string;
  warrantySummary?: string;
  status: 'Draft' | 'Under Review' | 'Issued' | 'Negotiation' | 'Approved' | 'Rejected' | 'Expired' | 'Converted';
  convertedOrderId?: ID;
  notes?: string;
}

export interface SalesOrder extends BaseEntity {
  orderCode: string;
  customerId: ID;
  farmId?: ID;
  quotationId?: ID;
  branchId: ID;
  warehouseId: ID;
  orderDate: string;
  expectedDeliveryDate: string;
  assignedExecutiveId?: ID;
  items: QuotationLineItem[];
  allocatedUnitIds: ID[];
  subtotalPaise: Paise;
  discountPaise: Paise;
  taxPaise: Paise;
  transportChargePaise: Paise;
  exchangeCreditPaise: Paise;
  totalPaise: Paise;
  paymentTerms: string;
  financingRecordId?: ID;
  subsidyRecordId?: ID;
  status:
    | 'Draft'
    | 'Confirmed'
    | 'Reservation Pending'
    | 'Machinery Reserved'
    | 'Awaiting Stock'
    | 'Documentation Pending'
    | 'Inspection Pending'
    | 'Ready for Delivery'
    | 'Partially Delivered'
    | 'Delivered'
    | 'Completed'
    | 'Cancelled';
  notes?: string;
}

export interface ExchangeEnquiry extends BaseEntity {
  exchangeCode: string;
  customerId: ID;
  branchId: ID;
  equipmentType: string;
  reportedBrand: string;
  reportedModel: string;
  year: number;
  enginePlaceholder?: string;
  chassisPlaceholder?: string;
  recordedHours: number;
  reportedCondition: 'Good' | 'Fair' | 'Needs Work' | 'Unknown';
  proposedAllowancePaise: Paise;
  approvedAllowancePaise: Paise;
  relatedQuotationId?: ID;
  receivedUnitId?: ID;
  creditPosted: boolean;
  status: 'Requested' | 'Assessment Pending' | 'Review Required' | 'Offer Prepared' | 'Accepted' | 'Rejected' | 'Received' | 'Closed';
  notes?: string;
}

export interface FinancingRecord extends BaseEntity {
  financingCode: string;
  customerId: ID;
  salesOrderId?: ID;
  branchId: ID;
  machineryReference: string;
  lenderName: string; // Fictional
  requestedAmountPaise: Paise;
  customerContributionPaise: Paise;
  applicationRef: string;
  coordinatorId?: ID;
  applicationDate: string;
  nextFollowUp?: string;
  checklist: Array<{ item: string; done: boolean }>;
  status:
    | 'Not Required'
    | 'Documents Pending'
    | 'Ready for Submission'
    | 'Submitted — Demo Record'
    | 'Under Review'
    | 'Clarification Required'
    | 'Recorded Approval'
    | 'Recorded Rejection'
    | 'Recorded Disbursement'
    | 'Closed';
  notes?: string;
}

export interface SubsidyRecord extends BaseEntity {
  subsidyCode: string;
  customerId: ID;
  farmId?: ID;
  salesOrderId?: ID;
  branchId: ID;
  machineryReference: string;
  schemeName: string; // Fictional
  hypotheticalAmountPaise: Paise;
  applicationRef: string;
  eligibilityNotes?: string;
  coordinatorId?: ID;
  followUpDate?: string;
  checklist: Array<{ item: string; done: boolean }>;
  status:
    | 'Not Applicable'
    | 'Eligibility Review Required'
    | 'Documentation Pending'
    | 'Ready for Submission'
    | 'Submitted — Demo Record'
    | 'Under Review'
    | 'Recorded Approval'
    | 'Recorded Rejection'
    | 'Recorded Disbursement'
    | 'Closed';
  notes?: string;
}

export interface InspectionRecord extends BaseEntity {
  pdiCode: string;
  salesOrderId: ID;
  machineryUnitId: ID;
  branchId: ID;
  inspectorId?: ID;
  inspectionDate: string;
  checklist: Array<{ label: string; checked: boolean }>;
  observations?: string;
  outstandingWork?: string;
  reportRef?: string;
  status: 'Required' | 'Scheduled' | 'In Progress' | 'Review Required' | 'Recorded Complete' | 'Hold' | 'Cancelled';
  notes?: string;
}

export interface DeliveryRecord extends BaseEntity {
  deliveryCode: string;
  salesOrderId: ID;
  customerId: ID;
  farmId?: ID;
  branchId: ID;
  machineryUnitId: ID;
  deliveryDate: string;
  coordinatorId?: ID;
  transportRef?: string;
  pdiId?: ID;
  includedAccessories?: string;
  warrantyMonths: number;
  handoverNotes?: string;
  status: 'Planned' | 'Documentation Pending' | 'Ready' | 'Dispatched' | 'Delivered' | 'Handover Recorded' | 'Cancelled';
  assetId?: ID;
}

export interface CustomerEquipmentAsset extends BaseEntity {
  assetCode: string;
  customerId: ID;
  farmId?: ID;
  productId: ID;
  machineryUnitId?: ID;
  deliveryId?: ID;
  branchId: ID;
  category: string;
  brand: string;
  model: string;
  serialNumber: string;
  engineNumber?: string;
  chassisNumber?: string;
  deliveryDate: string;
  recordedHours: number;
  warrantyStart: string;
  warrantyExpiry: string;
  lastServiceDate?: string;
  nextMaintenanceDate?: string;
  nextMaintenanceHours?: number;
  status: 'Active' | 'Under Service' | 'Replacement Pending' | 'Ownership Transfer Recorded' | 'Retired';
  notes?: string;
}

export interface OperatingHourRecord extends BaseEntity {
  assetId: ID;
  recordedHours: number;
  previousHours: number;
  readingDate: string;
  sourceLabel: 'Fictional Customer Report' | 'Recorded Workshop Reading' | 'Manually Entered Demonstration Data';
  recordedBy: string;
  jobCardId?: ID;
  isCorrection: boolean;
  correctionApproved?: boolean;
  notes?: string;
}

export interface ServiceRequest extends BaseEntity {
  ticketCode: string;
  customerId: ID;
  assetId: ID;
  farmId?: ID;
  branchId: ID;
  category: string;
  reportedConcern: string;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  recordedHours: number;
  preferredDate?: string;
  mode: 'Workshop' | 'Field Service';
  assignedCoordinatorId?: ID;
  warrantyId?: ID;
  amcContractId?: ID;
  estimatedChargePaise: Paise;
  status:
    | 'Open'
    | 'Awaiting Review'
    | 'Assigned'
    | 'Scheduled'
    | 'In Progress'
    | 'Awaiting Spare Parts'
    | 'Awaiting Customer Approval'
    | 'Resolved'
    | 'Closed'
    | 'Cancelled';
  notes?: string;
}

export interface WorkshopJobTask {
  id: string;
  description: string;
  assignedMechanicId?: ID;
  status: 'Pending' | 'In Progress' | 'Completed';
  labourPaise: Paise;
}

export interface WorkshopJobCard extends BaseEntity {
  jobCode: string;
  customerId: ID;
  assetId: ID;
  serviceRequestId?: ID;
  branchId: ID;
  workshopId: ID;
  bayId?: ID;
  mechanicId?: ID;
  receivedDate: string;
  expectedCompletionDate: string;
  completedDate?: string;
  recordedHours: number;
  reportedComplaint: string;
  approvedWorkScope?: string;
  estimatedLabourPaise: Paise;
  estimatedPartsPaise: Paise;
  actualLabourPaise: Paise;
  actualPartsPaise: Paise;
  warrantyCovered: boolean;
  amcContractId?: ID;
  tasks: WorkshopJobTask[];
  consumedParts: Array<{ productId: ID; quantity: number; unitCostPaise: Paise; billable: boolean }>;
  completionNotes?: string;
  invoicedId?: ID;
  status:
    | 'Received'
    | 'Assessment Pending'
    | 'Estimate Prepared'
    | 'Awaiting Approval'
    | 'Approved'
    | 'In Progress'
    | 'Awaiting Parts'
    | 'Review Pending'
    | 'Ready for Collection'
    | 'Delivered'
    | 'Closed'
    | 'Cancelled';
  notes?: string;
}

export interface FieldServiceWorkOrder extends BaseEntity {
  fwoCode: string;
  customerId: ID;
  assetId: ID;
  serviceRequestId?: ID;
  branchId: ID;
  locality: string;
  reportedConcern: string;
  technicianId?: ID;
  scheduledDate: string;
  windowStart: string;
  windowEnd: string;
  workScope?: string;
  travelExpensePaise: Paise;
  estimatedChargePaise: Paise;
  consumedParts: Array<{ productId: ID; quantity: number; unitCostPaise: Paise }>;
  status: 'Requested' | 'Assigned' | 'Scheduled' | 'In Progress' | 'Awaiting Equipment' | 'Completed' | 'Reviewed' | 'Cancelled';
  notes?: string;
}

export interface MaintenanceSchedule extends BaseEntity {
  planCode: string;
  assetId: ID;
  planName: string;
  branchId: ID;
  technicianId?: ID;
  manufacturerRef?: string;
  lastServiceDate?: string;
  lastServiceHours: number;
  nextReviewDate: string;
  nextReviewHours: number;
  reminderDays: number;
  status: 'Upcoming' | 'Due for Review' | 'Scheduled' | 'In Progress' | 'Completed' | 'Overdue Review' | 'Deferred' | 'Cancelled';
  notes?: string;
}

export interface ServicePackage extends BaseEntity {
  packageCode: string;
  name: string;
  category: string;
  applicableCategories: string[];
  includedLabour: string;
  coveredParts: string;
  exclusions: string;
  includedVisits: number;
  validityMonths: number;
  pricePaise: Paise;
  terms: string;
  active: boolean;
}

export interface AMCContract extends BaseEntity {
  amcCode: string;
  customerId: ID;
  branchId: ID;
  assetIds: ID[];
  planName: 'Essential Machinery Care' | 'Professional Farm Care' | 'Agricultural Fleet Care' | 'Custom Equipment Care';
  startDate: string;
  expiryDate: string;
  includedVisits: number;
  usedVisits: number;
  labourCovered: boolean;
  partsAllowancePaise: Paise;
  usedPartsPaise: Paise;
  exclusions: string;
  contractAmountPaise: Paise;
  paymentTerms: string;
  coordinatorId?: ID;
  status: 'Draft' | 'Active' | 'Expiring Soon' | 'Expired' | 'Suspended' | 'Cancelled' | 'Renewed';
  notes?: string;
}

export interface WarrantyClaim extends BaseEntity {
  claimCode: string;
  customerId: ID;
  assetId: ID;
  jobCardId?: ID;
  supplierId?: ID;
  branchId: ID;
  warrantyCategory:
    | 'Machinery Product Warranty'
    | 'Engine Warranty'
    | 'Transmission Warranty'
    | 'Agricultural Implement Warranty'
    | 'Replacement Component Warranty'
    | 'Recorded Service Workmanship Coverage';
  reportedConcern: string;
  recordedHours: number;
  claimDate: string;
  requestedResolution: string;
  status:
    | 'Requested'
    | 'Under Review'
    | 'Submitted — Demo Record'
    | 'Recorded Approval'
    | 'Recorded Rejection'
    | 'Awaiting Parts'
    | 'Resolved'
    | 'Closed';
  notes?: string;
}

export interface RMARequest extends BaseEntity {
  rmaCode: string;
  customerId: ID;
  assetId: ID;
  jobCardId?: ID;
  warrantyClaimId?: ID;
  supplierId?: ID;
  branchId: ID;
  originalItem: string;
  originalSerial?: string;
  recordedIssue: string;
  requestedResolution: string;
  returnDate: string;
  replacementItem?: string;
  replacementSerial?: string;
  status:
    | 'Requested'
    | 'Review Pending'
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
  productId: ID;
  warehouseId: ID;
  branchId: ID;
  onHandQty: number;
  reservedQty: number;
  workshopIssuedQty: number;
  mechanicHeldQty: number;
  inTransitQty: number;
  avgCostPaise: Paise;
  lastMovementAt: ISODate;
}

export interface StockMovement extends BaseEntity {
  productId: ID;
  warehouseId: ID;
  branchId: ID;
  movementType:
    | 'Opening Stock'
    | 'Purchase Receipt'
    | 'Machinery Delivery'
    | 'Workshop Issue'
    | 'Mechanic Transfer'
    | 'Material Consumption'
    | 'Unused Material Return'
    | 'Supplier Return'
    | 'Customer Return'
    | 'Stock Transfer'
    | 'Replacement Issue'
    | 'Approved Adjustment';
  quantityDelta: number;
  unitCostPaise: Paise;
  referenceType: string;
  referenceCode: string;
  byUser: string;
  notes?: string;
}

export interface MechanicStockAssignment extends BaseEntity {
  mechanicId: ID;
  productId: ID;
  warehouseId: ID;
  assignedQty: number;
  reservedQty: number;
  consumedQty: number;
  returnedQty: number;
  lastReplenishmentAt: ISODate;
}

export interface MaterialRequest extends BaseEntity {
  requestCode: string;
  referenceType: 'Workshop Job' | 'Field Service' | 'Mechanic Replenishment';
  referenceId?: ID;
  referenceCode?: string;
  requestedById: ID;
  warehouseId: ID;
  branchId: ID;
  productId: ID;
  quantity: number;
  issuedQty: number;
  requiredDate: string;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  status: 'Draft' | 'Submitted' | 'Approved' | 'Partially Fulfilled' | 'Fulfilled' | 'Rejected' | 'Cancelled';
  notes?: string;
}

export interface MaterialIssue extends BaseEntity {
  issueCode: string;
  materialRequestId?: ID;
  type: 'Issue' | 'Return' | 'Damaged';
  warehouseId: ID;
  branchId: ID;
  productId: ID;
  quantity: number;
  targetType: 'Job Card' | 'Mechanic';
  targetId: ID;
  targetCode: string;
  issuedDate: string;
  byUser: string;
  notes?: string;
}

export interface StockTransfer extends BaseEntity {
  transferCode: string;
  fromWarehouseId: ID;
  toWarehouseId: ID;
  productId: ID;
  quantity: number;
  machineryUnitId?: ID;
  dispatchDate: string;
  expectedReceiptDate: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'In Transit' | 'Received' | 'Cancelled';
  notes?: string;
}

export interface StockAdjustment extends BaseEntity {
  adjustmentCode: string;
  warehouseId: ID;
  branchId: ID;
  productId: ID;
  quantityDelta: number;
  reason: 'Opening Correction' | 'Physical Discrepancy' | 'Damaged Equipment' | 'Approved Write-off' | 'Recorded Stock Correction';
  approvedBy?: string;
  adjustmentDate: string;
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
  warrantySupport?: string;
  preferred: boolean;
  notes?: string;
  active: boolean;
}

export interface PurchaseOrder extends BaseEntity {
  poCode: string;
  supplierId: ID;
  warehouseId: ID;
  branchId: ID;
  orderDate: string;
  expectedDate: string;
  items: Array<{
    productId: ID;
    quantity: number;
    receivedQty: number;
    unitCostPaise: Paise;
    taxPercent: number;
  }>;
  subtotalPaise: Paise;
  taxPaise: Paise;
  transportPaise: Paise;
  totalPaise: Paise;
  paymentTerms: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered' | 'Partially Received' | 'Fully Received' | 'Cancelled';
  notes?: string;
}

export interface GoodsReceipt extends BaseEntity {
  grnCode: string;
  purchaseOrderId: ID;
  supplierId: ID;
  warehouseId: ID;
  branchId: ID;
  receiptDate: string;
  supplierInvoiceRef?: string;
  items: Array<{
    productId: ID;
    orderedQty: number;
    receivedQty: number;
    acceptedQty: number;
    rejectedQty: number;
    unitCostPaise: Paise;
    serialNumber?: string;
    engineNumber?: string;
    chassisNumber?: string;
  }>;
  totalValuePaise: Paise;
  observations?: string;
}

export interface PurchaseReturn extends BaseEntity {
  returnCode: string;
  goodsReceiptId: ID;
  supplierId: ID;
  warehouseId: ID;
  productId: ID;
  quantity: number;
  reason: string;
  returnDate: string;
  creditAmountPaise: Paise;
  status: 'Draft' | 'Approved' | 'Dispatched' | 'Credited' | 'Closed';
  notes?: string;
}

export interface SupplierPayment extends BaseEntity {
  paymentCode: string;
  supplierId: ID;
  branchId: ID;
  paymentDate: string;
  amountPaise: Paise;
  method: 'Bank Transfer' | 'Cheque' | 'UPI' | 'Cash' | 'Other';
  reference?: string;
  purchaseOrderId?: ID;
  notes?: string;
}

export interface Invoice extends BaseEntity {
  invoiceCode: string;
  type: 'Machinery Sale' | 'Implements' | 'Spare Parts' | 'Workshop Service' | 'Field Service' | 'AMC Contract' | 'Replacement';
  customerId: ID;
  branchId: ID;
  sourceType?: 'SalesOrder' | 'JobCard' | 'FieldService' | 'AMC' | 'Manual';
  sourceId?: ID;
  sourceCode?: string;
  invoiceDate: string;
  dueDate: string;
  items: QuotationLineItem[];
  subtotalPaise: Paise;
  discountPaise: Paise;
  taxPaise: Paise;
  exchangeCreditPaise: Paise;
  roundOffPaise: Paise;
  totalPaise: Paise;
  paidPaise: Paise;
  creditNotePaise: Paise;
  paymentTerms: string;
  status: 'Draft' | 'Issued' | 'Unpaid' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Voided';
  notes?: string;
}

export interface CustomerPayment extends BaseEntity {
  paymentCode: string;
  customerId: ID;
  branchId: ID;
  paymentDate: string;
  amountPaise: Paise;
  method: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque' | 'Recorded Third-Party Payment' | 'Other';
  reference?: string;
  isAdvance: boolean;
  allocations: Array<{ invoiceId: ID; amountPaise: Paise }>;
  reversed?: boolean;
  notes?: string;
}

export interface Expense extends BaseEntity {
  expenseCode: string;
  date: string;
  category: string;
  amountPaise: Paise;
  branchId: ID;
  employeeId?: ID;
  relatedRefType?: string;
  relatedRefCode?: string;
  paymentMethod: 'Cash' | 'UPI' | 'Bank Transfer' | 'Card' | 'Reimbursement';
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  posted: boolean;
  notes?: string;
}

export interface SeasonalPlan extends BaseEntity {
  planCode: string;
  seasonName: string;
  startDate: string;
  endDate: string;
  branchId: ID;
  district: string;
  cropTag: string;
  machineryCategory: string;
  expectedDemoDemand: number;
  historicalSalesRef: number;
  targetStockQty: number;
  requiredServiceStaff: number;
  promotionalActivity?: string;
  notes?: string;
}

export interface NotificationItem extends BaseEntity {
  category: 'Sales' | 'Machinery' | 'Service' | 'Inventory' | 'Finance' | 'AMC' | 'Warranty' | 'System';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  read: boolean;
  dismissed: boolean;
  relatedPath?: string;
  dedupeKey?: string;
}

export interface DocumentRecord extends BaseEntity {
  docCode: string;
  category: string;
  title: string;
  relatedType?: string;
  relatedCode?: string;
  relatedPath?: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
  notes?: string;
}

export interface ActivityLog extends BaseEntity {
  timestamp: ISODate;
  user: string;
  role: string;
  module: string;
  action: string;
  entityCode?: string;
  description: string;
  relatedPath?: string;
}

export interface NumberSequence {
  prefix: string;
  nextValue: number;
}

export interface ApplicationSettings {
  id: string;
  businessName: string;
  contactPhone: string;
  contactEmail: string;
  address: string;
  website: string;
  taxReference: string;
  currency: string;
  defaultTaxPercent: number;
  quotationValidityDays: number;
  reservationExpiryDays: number;
  discountApprovalThresholdPercent: number;
  defaultPaymentTerms: string;
  workingDays: string[];
  workingHoursStart: string;
  workingHoursEnd: string;
  defaultAppointmentMinutes: number;
  dateFormat: string;
  timezone: string;
  demoBannerEnabled: boolean;
  roundOffPolicy: 'nearest_rupee' | 'none';
  updatedAt: ISODate;
}
