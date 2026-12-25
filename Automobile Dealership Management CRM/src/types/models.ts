import type { RoleId } from '@/config/roles';

export type VehicleCategory =
  | 'Hatchback'
  | 'Sedan'
  | 'Compact SUV'
  | 'SUV'
  | 'MPV'
  | 'Electric Car'
  | 'Luxury Car'
  | 'Motorcycle'
  | 'Scooter'
  | 'Electric Two-Wheeler'
  | 'Light Commercial Vehicle';

export type FuelType = 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid' | 'CNG';
export type TransmissionType = 'Manual' | 'Automatic' | 'CVT' | 'DCT' | 'AMT' | 'Single-Speed';

export type LeadStage =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Test Drive Scheduled'
  | 'Test Drive Completed'
  | 'Quotation Provided'
  | 'Negotiation'
  | 'Booking Confirmed'
  | 'Vehicle Delivered'
  | 'Won'
  | 'Lost';

export type LeadPriority = 'Hot' | 'Warm' | 'Cold';

export type LeadSource =
  | 'Showroom Walk-in'
  | 'Website Enquiry'
  | 'Telephone Enquiry'
  | 'Customer Referral'
  | 'Social Media Campaign'
  | 'Automobile Exhibition'
  | 'Corporate Enquiry'
  | 'Existing Customer';

export type LostReason =
  | 'Price Concern'
  | 'Selected Competitor'
  | 'Finance Not Proceeding'
  | 'Vehicle Unavailable'
  | 'Preferred Variant Unavailable'
  | 'Purchase Postponed'
  | 'Customer Not Interested'
  | 'Follow-up Unsuccessful'
  | 'Other Reason';

export type FollowUpType =
  | 'Phone Call'
  | 'Showroom Visit'
  | 'Email Discussion'
  | 'Quotation Discussion'
  | 'Test Drive Follow-up'
  | 'Finance Discussion'
  | 'Booking Follow-up'
  | 'Customer Retention';

export type FollowUpStatus =
  | 'Scheduled'
  | 'Due Today'
  | 'Completed'
  | 'Overdue'
  | 'Rescheduled'
  | 'Cancelled';

export type VehicleStockStatus =
  | 'Incoming'
  | 'Available'
  | 'Reserved'
  | 'Allocated'
  | 'Demo Vehicle'
  | 'In Transit'
  | 'Awaiting Inspection'
  | 'Ready for Delivery'
  | 'Delivered'
  | 'Under Service'
  | 'Damaged'
  | 'Quarantined'
  | 'Returned to Supplier';

export type IncomingStatus =
  | 'Ordered'
  | 'Allocation Pending'
  | 'Confirmed'
  | 'Dispatched'
  | 'In Transit'
  | 'Received'
  | 'Delayed'
  | 'Cancelled';

export type DemoVehicleStatus =
  | 'Available'
  | 'Test Drive Scheduled'
  | 'In Use'
  | 'Under Service'
  | 'Temporarily Unavailable'
  | 'Retired from Demo Use';

export type TestDriveStatus =
  | 'Requested'
  | 'Scheduled'
  | 'Confirmed'
  | 'In Progress'
  | 'Completed'
  | 'Rescheduled'
  | 'No Show'
  | 'Cancelled';

export type QuotationStatus =
  | 'Draft'
  | 'Issued'
  | 'Revised'
  | 'Under Negotiation'
  | 'Accepted'
  | 'Rejected'
  | 'Expired'
  | 'Converted to Booking'
  | 'Cancelled';

export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export type BookingStatus =
  | 'Draft'
  | 'Awaiting Booking Payment'
  | 'Confirmed'
  | 'Awaiting Vehicle Allocation'
  | 'Vehicle Allocated'
  | 'Finance Pending'
  | 'Ready for Processing'
  | 'Ready for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type SalesOrderStatus =
  | 'Draft'
  | 'Confirmed'
  | 'Vehicle Allocated'
  | 'Financial Clearance'
  | 'Documentation Complete'
  | 'Inspection Complete'
  | 'Ready for Delivery'
  | 'Delivered'
  | 'Closed'
  | 'On Hold'
  | 'Cancelled'
  | 'Returned';

export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Debit Card'
  | 'Credit Card'
  | 'Bank Transfer'
  | 'Cheque'
  | 'Recorded Finance Disbursement';

export type FinanceStatus =
  | 'Enquiry'
  | 'Estimate Provided'
  | 'Documentation Pending'
  | 'Application Recorded'
  | 'Under Review'
  | 'Demonstration Approval Recorded'
  | 'Rejected'
  | 'Disbursement Recorded'
  | 'Closed';

export type InsuranceStatus =
  | 'Quotation Requested'
  | 'Quotation Recorded'
  | 'Customer Selection Recorded'
  | 'Documentation Pending'
  | 'Demonstration Policy Recorded'
  | 'Cancelled'
  | 'Expired';

export type RegistrationStatus =
  | 'Not Started'
  | 'Documents Pending'
  | 'Checklist Completed'
  | 'Submitted — Demo'
  | 'Processing — Demo'
  | 'Completed — Demo'
  | 'On Hold';

export type PDIStatus =
  | 'Pending'
  | 'In Progress'
  | 'Passed'
  | 'Defect Identified'
  | 'Rework Required'
  | 'Reinspection Pending';

export type DeliveryStatus =
  | 'Pending'
  | 'Scheduled'
  | 'Ready'
  | 'Handover In Progress'
  | 'Delivered'
  | 'Rescheduled'
  | 'Cancelled';

export type AcquiredVehicleStatus =
  | 'Acquired'
  | 'Awaiting Inspection'
  | 'Awaiting Refurbishment'
  | 'Ready for Resale'
  | 'Assigned to Wholesale Disposal'
  | 'Sold'
  | 'Quarantined';

export type PurchaseOrderStatus =
  | 'Draft'
  | 'Approved'
  | 'Issued Locally'
  | 'Allocated'
  | 'Partially Received'
  | 'Fully Received'
  | 'Closed'
  | 'Cancelled';

export type TransferStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Dispatched'
  | 'In Transit'
  | 'Received'
  | 'Discrepancy Reported'
  | 'Cancelled';

export type ServiceStatus =
  | 'Requested'
  | 'Scheduled'
  | 'Checked In'
  | 'Under Service'
  | 'Ready'
  | 'Completed'
  | 'Cancelled';

export type JobCardStatus =
  | 'Received'
  | 'Awaiting Inspection'
  | 'Estimate Prepared'
  | 'Approval Recorded'
  | 'In Progress'
  | 'Awaiting Parts'
  | 'Quality Review'
  | 'Completed'
  | 'Closed';

export type ComplaintStatus =
  | 'Open'
  | 'Assigned'
  | 'Under Review'
  | 'Resolution Proposed'
  | 'Resolved'
  | 'Reopened'
  | 'Closed';

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface Branch extends BaseEntity {
  code: string;
  name: string;
  shortName: string;
  city: string;
  address: string;
  managerName: string;
  phone: string;
  email: string;
  businessHours: string;
  categories: VehicleCategory[];
  stockyards: string[];
  deliveryBays: string[];
  serviceAvailable: boolean;
  invoicePrefix: string;
  active: boolean;
}

export interface Staff extends BaseEntity {
  employeeId: string;
  name: string;
  role: RoleId;
  designation: string;
  branchId: string;
  department: string;
  phone: string;
  email: string;
  joiningDate: string;
  monthlyUnitTarget: number;
  monthlyRevenueTargetPaise: number;
  active: boolean;
}

export interface VehicleBrand extends BaseEntity {
  name: string;
  code: string;
  categories: VehicleCategory[];
  manufacturerRef: string;
  defaultWarrantyMonths: number;
  defaultServiceIntervalMonths: number;
  active: boolean;
}

export interface VehicleModel extends BaseEntity {
  brandId: string;
  name: string;
  code: string;
  category: VehicleCategory;
  modelYear: number;
  bodyType: string;
  fuelTypes: FuelType[];
  seatingCapacity: number;
  transmissions: TransmissionType[];
  description: string;
  imageUrl: string;
  gallery: string[];
  active: boolean;
}

export interface VehicleVariant extends BaseEntity {
  modelId: string;
  brandId: string;
  name: string;
  code: string;
  fuelType: FuelType;
  transmission: TransmissionType;
  engineSpec: string;
  batteryCapacity?: string;
  seatingCapacity: number;
  dimensions: string;
  bootSpace: string;
  colours: string[];
  exShowroomPricePaise: number;
  acquisitionCostPaise: number;
  warrantyMonths: number;
  features: string[];
  safetyFeatures: string[];
  comfortFeatures: string[];
  active: boolean;
}

export interface Customer extends BaseEntity {
  customerCode: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  category: 'Individual Buyer' | 'Existing Customer' | 'Corporate Customer' | 'Fleet Customer' | 'Referral Customer';
  preferredBrandId?: string;
  existingVehicle?: string;
  communicationPreference: 'Phone' | 'Email' | 'Showroom Visit';
  branchId: string;
  notes: string;
  active: boolean;
}

export interface Enquiry extends BaseEntity {
  enquiryNumber: string;
  customerId: string;
  customerName: string;
  phone: string;
  email: string;
  enquiryDate: string;
  vehicleCategory: VehicleCategory;
  brandId: string;
  modelId: string;
  variantId?: string;
  preferredColour: string;
  fuelPreference: FuelType;
  transmissionPreference: TransmissionType;
  budgetPaise: number;
  purchaseTimeline: 'Immediate' | 'Within 1 Month' | '1-3 Months' | '3-6 Months' | 'Exploring';
  paymentPreference: 'Cash' | 'Finance' | 'Exchange + Finance';
  exchangeRequired: boolean;
  testDriveRequested: boolean;
  source: LeadSource;
  consultantId: string;
  branchId: string;
  priority: LeadPriority;
  status: 'Open' | 'Converted to Lead' | 'Follow-up' | 'Closed';
  linkedLeadId?: string;
  nextFollowUpDate?: string;
  notes: string;
}

export interface SalesLead extends BaseEntity {
  leadRef: string;
  customerId: string;
  customerName: string;
  enquiryId?: string;
  brandId: string;
  modelId: string;
  variantId: string;
  preferredColour: string;
  budgetPaise: number;
  purchaseTimeline: 'Immediate' | 'Within 1 Month' | '1-3 Months' | '3-6 Months' | 'Exploring';
  source: LeadSource;
  consultantId: string;
  branchId: string;
  priority: LeadPriority;
  priorityScore: number;
  priorityReasons: string[];
  stage: LeadStage;
  stageChangedAt: string;
  nextFollowUpDate?: string;
  lastInteractionAt: string;
  estimatedValuePaise: number;
  probabilityPct: number;
  lostReason?: LostReason;
  lostDate?: string;
  competitorNote?: string;
  retentionPossible?: boolean;
  notes: string;
}

export interface LeadStageHistory extends BaseEntity {
  leadId: string;
  fromStage: LeadStage | 'Created';
  toStage: LeadStage;
  changedBy: string;
  note: string;
}

export interface FollowUp extends BaseEntity {
  leadId?: string;
  customerId: string;
  customerName: string;
  consultantId: string;
  branchId: string;
  date: string;
  time: string;
  type: FollowUpType;
  priority: LeadPriority;
  purpose: string;
  outcome?: string;
  nextAction?: string;
  status: FollowUpStatus;
  notes: string;
}

export interface VehicleStock extends BaseEntity {
  stockNumber: string;
  brandId: string;
  modelId: string;
  variantId: string;
  colour: string;
  modelYear: number;
  manufacturingMonth: string;
  demoVin: string;
  demoChassis: string;
  demoEngine: string;
  manufacturerRef: string;
  supplierId: string;
  purchaseInvoiceId?: string;
  acquisitionCostPaise: number;
  sellingPricePaise: number;
  receivingDate: string;
  branchId: string;
  stockyardLocation: string;
  condition: 'Excellent' | 'Good' | 'Minor Defect' | 'Damaged';
  odometerKm: number;
  keyCount: number;
  status: VehicleStockStatus;
  allocatedBookingId?: string;
  notes: string;
}

export interface VehicleMovement extends BaseEntity {
  movementRef: string;
  stockId: string;
  demoVin: string;
  type:
    | 'Opening Stock'
    | 'Purchase Receipt'
    | 'Vehicle Reservation'
    | 'Reservation Release'
    | 'Customer Allocation'
    | 'Allocation Release'
    | 'Transfer Dispatch'
    | 'Transfer Receipt'
    | 'Demo Vehicle Assignment'
    | 'Vehicle Delivery'
    | 'Sales Return'
    | 'Supplier Return'
    | 'Accessory Issue'
    | 'Damage Reclassification'
    | 'Approved Stock Adjustment';
  sourceBranchId?: string;
  destinationBranchId?: string;
  referenceDoc: string;
  staffName: string;
  notes: string;
}

export interface IncomingVehicle extends BaseEntity {
  purchaseOrderId: string;
  poNumber: string;
  brandId: string;
  modelId: string;
  variantId: string;
  colour: string;
  orderedQty: number;
  receivedQty: number;
  expectedDispatchDate: string;
  expectedArrivalDate: string;
  allocationRef: string;
  branchId: string;
  status: IncomingStatus;
  notes: string;
}

export interface DemoVehicle extends BaseEntity {
  stockId?: string;
  brandId: string;
  modelId: string;
  variantId: string;
  colour: string;
  branchId: string;
  demoRegRef: string;
  odometerKm: number;
  serviceStatus: 'OK' | 'Due Soon' | 'Under Service';
  status: DemoVehicleStatus;
  conditionNotes: string;
}

export interface TestDrive extends BaseEntity {
  testDriveRef: string;
  customerId: string;
  customerName: string;
  leadId?: string;
  modelId: string;
  variantId: string;
  demoVehicleId: string;
  consultantId: string;
  branchId: string;
  date: string;
  time: string;
  durationMins: number;
  status: TestDriveStatus;
  acknowledgementChecked: boolean;
  feedback?: string;
  interestedVariantId?: string;
  purchaseLikelihood?: 'High' | 'Medium' | 'Low';
  quotationRequested?: boolean;
  notes: string;
}

export interface Quotation extends BaseEntity {
  quotationNumber: string;
  revision: number;
  customerId: string;
  customerName: string;
  leadId?: string;
  brandId: string;
  modelId: string;
  variantId: string;
  colour: string;
  branchId: string;
  consultantId: string;
  exShowroomPaise: number;
  dealerDiscountPaise: number;
  registrationChargePaise: number;
  insuranceEstimatePaise: number;
  accessoriesPaise: number;
  extendedWarrantyPaise: number;
  additionalChargesPaise: number;
  taxPaise: number;
  exchangeCreditEstimatePaise: number;
  onRoadPricePaise: number;
  validUntil: string;
  estimatedDeliveryDays: number;
  paymentPreference: 'Cash' | 'Finance' | 'Exchange + Finance';
  status: QuotationStatus;
  accessoryIds: string[];
  terms: string;
  notes: string;
}

export interface DiscountApproval extends BaseEntity {
  approvalRef: string;
  customerId: string;
  customerName: string;
  leadId?: string;
  quotationId: string;
  quotationNumber: string;
  type:
    | 'Dealer discount'
    | 'Additional exchange benefit'
    | 'Promotional discount'
    | 'Complimentary accessory'
    | 'Special pricing'
    | 'Corporate customer pricing';
  requestedAmountPaise: number;
  thresholdPaise: number;
  estimatedMarginImpactPct: number;
  requestedBy: string;
  approverName?: string;
  reason: string;
  decisionNotes?: string;
  branchId: string;
  status: ApprovalStatus;
}

export interface Booking extends BaseEntity {
  bookingNumber: string;
  customerId: string;
  customerName: string;
  leadId?: string;
  quotationId?: string;
  brandId: string;
  modelId: string;
  variantId: string;
  colour: string;
  branchId: string;
  consultantId: string;
  bookingDate: string;
  expectedDeliveryDate: string;
  agreedOnRoadPaise: number;
  bookingAmountPaise: number;
  advancePaidPaise: number;
  paymentMethod: PaymentMethod;
  financeRequired: boolean;
  exchangeRequired: boolean;
  allocatedStockId?: string;
  allocatedDemoVin?: string;
  status: BookingStatus;
  specialRequirements: string;
}

export interface BookingCancellation extends BaseEntity {
  cancellationRef: string;
  bookingId: string;
  bookingNumber: string;
  customerId: string;
  customerName: string;
  branchId: string;
  cancellationDate: string;
  reason: string;
  originalAmountPaise: number;
  policyDeductionPaise: number;
  refundAmountPaise: number;
  refundMethod: PaymentMethod;
  approvedBy: string;
  status: ApprovalStatus;
  notes: string;
}

export interface SalesOrder extends BaseEntity {
  orderNumber: string;
  bookingId: string;
  customerId: string;
  customerName: string;
  branchId: string;
  consultantId: string;
  stockId?: string;
  demoVin?: string;
  modelId: string;
  variantId: string;
  approvedTotalPaise: number;
  accessoriesTotalPaise: number;
  warrantyPaise: number;
  exchangeCreditPaise: number;
  advanceAdjustedPaise: number;
  financeRef?: string;
  insuranceRef?: string;
  expectedDeliveryDate: string;
  status: SalesOrderStatus;
}

export interface SalesInvoice extends BaseEntity {
  invoiceNumber: string;
  salesOrderId?: string;
  bookingId: string;
  customerId: string;
  customerName: string;
  branchId: string;
  consultantId: string;
  stockId: string;
  demoVin: string;
  modelId: string;
  variantId: string;
  colour: string;
  invoiceDate: string;
  dueDate: string;
  exShowroomPaise: number;
  discountPaise: number;
  accessoriesPaise: number;
  registrationPaise: number;
  insurancePaise: number;
  warrantyPaise: number;
  netSalesPaise: number;
  taxPaise: number;
  totalPaise: number;
  acquisitionCostPaise: number;
  advanceAllocatedPaise: number;
  exchangeCreditAllocatedPaise: number;
  amountPaidPaise: number;
  outstandingPaise: number;
  status: 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Reversed';
  notes: string;
}

export interface PaymentRecord extends BaseEntity {
  paymentRef: string;
  customerId: string;
  customerName: string;
  invoiceId?: string;
  bookingId?: string;
  branchId: string;
  date: string;
  method: PaymentMethod;
  kind: 'Customer Payment' | 'Booking Advance' | 'Booking Refund' | 'Finance Settlement';
  amountPaise: number;
  transactionRef: string;
  receivedBy: string;
  notes: string;
}

export interface AccessoryProduct extends BaseEntity {
  sku: string;
  name: string;
  category: string;
  compatibleCategories: VehicleCategory[];
  purchaseCostPaise: number;
  sellingPricePaise: number;
  quantity: number;
  branchId: string;
  warehouse: string;
  warrantyMonths: number;
  active: boolean;
}

export interface SalesTarget extends BaseEntity {
  month: string; // YYYY-MM
  branchId: string;
  consultantId: string;
  category?: VehicleCategory;
  unitTarget: number;
  revenueTargetPaise: number;
  accessoryTargetPaise: number;
  notes: string;
}

export interface FinancePartner extends BaseEntity {
  code: string;
  name: string;
  category: string;
  contactPerson: string;
  phone: string;
  supportedCategories: VehicleCategory[];
  indicativeRatePct: number;
  tenureOptionsMonths: number[];
  notes: string;
  active: boolean;
}

export interface FinanceRequest extends BaseEntity {
  requestRef: string;
  customerId: string;
  customerName: string;
  bookingId?: string;
  partnerId: string;
  branchId: string;
  vehiclePricePaise: number;
  downPaymentPaise: number;
  loanAmountPaise: number;
  interestRatePct: number;
  tenureMonths: number;
  estimatedEmiPaise: number;
  applicationDate: string;
  docsComplete: boolean;
  executiveName: string;
  status: FinanceStatus;
  notes: string;
}

export interface InsuranceRecord extends BaseEntity {
  policyRef: string;
  customerId: string;
  customerName: string;
  bookingId?: string;
  modelId: string;
  variantId: string;
  branchId: string;
  providerName: string;
  coverageCategory: 'Comprehensive' | 'Third-Party' | 'Zero-Depreciation (Demo)';
  quotedPremiumPaise: number;
  addOns: string;
  quotationDate: string;
  startDate?: string;
  expiryDate?: string;
  executiveName: string;
  status: InsuranceStatus;
  notes: string;
}

export interface RegistrationRecord extends BaseEntity {
  regRef: string;
  customerId: string;
  customerName: string;
  bookingId: string;
  stockId?: string;
  demoChassis: string;
  branchId: string;
  feeEstimatePaise: number;
  coordinatorName: string;
  checklistComplete: boolean;
  demoRegNumber?: string;
  expectedCompletionDate: string;
  status: RegistrationStatus;
  notes: string;
}

export interface ExchangeEnquiry extends BaseEntity {
  exchangeRef: string;
  customerId: string;
  customerName: string;
  desiredModelId: string;
  existingBrand: string;
  existingModel: string;
  existingVariant: string;
  year: number;
  fuelType: FuelType;
  transmission: TransmissionType;
  odometerKm: number;
  ownerCount: number;
  condition: 'Excellent' | 'Good' | 'Average' | 'Needs Repair';
  expectedValuePaise: number;
  evaluationDate?: string;
  evaluatorName: string;
  branchId: string;
  status: 'Enquiry' | 'Scheduled' | 'Evaluated' | 'Approved' | 'Rejected';
  notes: string;
}

export interface ExchangeEvaluation extends BaseEntity {
  evaluationRef: string;
  exchangeEnquiryId: string;
  customerId: string;
  customerName: string;
  vehicleLabel: string;
  branchId: string;
  baselineValuePaise: number;
  ageAdjustmentPaise: number;
  conditionAdjustmentPaise: number;
  refurbishmentEstimatePaise: number;
  approvedValuePaise: number;
  exteriorGrade: 'A' | 'B' | 'C' | 'D';
  interiorGrade: 'A' | 'B' | 'C' | 'D';
  tyreCondition: string;
  serviceHistoryAvailable: boolean;
  evaluatorName: string;
  managerApproved: boolean;
  evaluationDate: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  notes: string;
}

export interface AcquiredVehicle extends BaseEntity {
  exchangeRef: string;
  customerId: string;
  brand: string;
  model: string;
  variant: string;
  year: number;
  demoIdentifier: string;
  acquisitionValuePaise: number;
  conditionGrade: 'A' | 'B' | 'C' | 'D';
  refurbishmentEstimatePaise: number;
  branchId: string;
  disposition: 'Retail Resale' | 'Wholesale Disposal';
  status: AcquiredVehicleStatus;
}

export interface ExchangeCredit extends BaseEntity {
  creditRef: string;
  customerId: string;
  customerName: string;
  exchangeRef: string;
  acquiredVehicleId: string;
  approvedAmountPaise: number;
  allocatedAmountPaise: number;
  remainingBalancePaise: number;
  allocatedInvoiceId?: string;
  branchId: string;
  status: 'Available' | 'Partially Allocated' | 'Fully Allocated';
}

export interface PDIChecklistItem {
  group: 'Exterior' | 'Interior' | 'Documentation & Equipment' | 'Functional Checks';
  item: string;
  passed: boolean;
  note?: string;
}

export interface PDIRecord extends BaseEntity {
  pdiNumber: string;
  stockId: string;
  bookingId?: string;
  demoVin: string;
  branchId: string;
  inspectionDate: string;
  inspectorName: string;
  odometerKm: number;
  checklist: PDIChecklistItem[];
  defectNotes: string;
  status: PDIStatus;
}

export interface VehiclePreparation extends BaseEntity {
  prepRef: string;
  stockId: string;
  bookingId: string;
  demoVin: string;
  branchId: string;
  assignedStaff: string;
  deliveryBay: string;
  plannedDate: string;
  tasks: { name: string; done: boolean }[];
  status: 'Pending' | 'In Progress' | 'Completed';
  notes: string;
}

export interface DeliveryRecord extends BaseEntity {
  deliveryRef: string;
  bookingId: string;
  customerId: string;
  customerName: string;
  stockId: string;
  demoVin: string;
  modelId: string;
  variantId: string;
  invoiceId?: string;
  branchId: string;
  coordinatorName: string;
  consultantId: string;
  deliveryBay: string;
  scheduledDate: string;
  scheduledTime: string;
  actualDeliveryDate?: string;
  odometerKm?: number;
  keyCountHandedOver?: number;
  acknowledgementChecked: boolean;
  status: DeliveryStatus;
  notes: string;
}

export interface WarrantyRecord extends BaseEntity {
  warrantyRef: string;
  customerId: string;
  customerName: string;
  stockId: string;
  demoVin: string;
  modelId: string;
  invoiceId?: string;
  branchId: string;
  provider: string;
  startDate: string;
  endDate: string;
  extended: boolean;
  coverageTerms: string;
  status: 'Active' | 'Expired' | 'Claim Registered' | 'Claim Resolved' | 'Cancelled';
}

export interface ServiceAppointment extends BaseEntity {
  appointmentRef: string;
  customerId: string;
  customerName: string;
  stockId?: string;
  demoVin: string;
  modelId: string;
  branchId: string;
  category:
    | 'Scheduled Maintenance'
    | 'General Inspection'
    | 'Customer Complaint'
    | 'Accessory Inspection'
    | 'Warranty Assessment'
    | 'Other Service';
  date: string;
  time: string;
  advisorName: string;
  reportedConcerns: string;
  status: ServiceStatus;
}

export interface WorkshopJobCard extends BaseEntity {
  jobCardRef: string;
  appointmentId?: string;
  customerId: string;
  customerName: string;
  demoVin: string;
  modelId: string;
  branchId: string;
  technicianName: string;
  reportedConcern: string;
  observations: string;
  partsCostPaise: number;
  labourCostPaise: number;
  estimatedTotalPaise: number;
  completionDate?: string;
  status: JobCardStatus;
}

export interface ServiceReminder extends BaseEntity {
  reminderRef: string;
  customerId: string;
  customerName: string;
  demoVin: string;
  modelId: string;
  branchId: string;
  lastServiceDate: string;
  nextServiceDate: string;
  assignedStaff: string;
  status: 'Upcoming' | 'Due Today' | 'Overdue' | 'Scheduled' | 'Completed';
}

export interface CustomerComplaint extends BaseEntity {
  complaintNumber: string;
  customerId: string;
  customerName: string;
  demoVin?: string;
  branchId: string;
  category:
    | 'Delivery Delay'
    | 'Sales Communication'
    | 'Documentation'
    | 'Product Concern'
    | 'Accessory Issue'
    | 'Service Experience'
    | 'Payment Query';
  description: string;
  reportedDate: string;
  priority: LeadPriority;
  assignedExecutive: string;
  targetResolutionDate: string;
  resolutionNotes?: string;
  status: ComplaintStatus;
}

export interface CustomerFeedback extends BaseEntity {
  feedbackRef: string;
  customerId: string;
  customerName: string;
  modelId: string;
  branchId: string;
  salesRating: number;
  testDriveRating: number;
  deliveryRating: number;
  serviceRating: number;
  comments: string;
  feedbackDate: string;
}

export interface RetentionActivity extends BaseEntity {
  activityRef: string;
  customerId: string;
  customerName: string;
  branchId: string;
  type:
    | 'Post-delivery follow-up'
    | 'Service reminder'
    | 'Warranty expiry reminder'
    | 'Vehicle anniversary'
    | 'Upgrade enquiry'
    | 'Referral opportunity';
  dueDate: string;
  assignedStaff: string;
  status: 'Scheduled' | 'Completed' | 'Overdue';
  notes: string;
}

export interface Supplier extends BaseEntity {
  code: string;
  name: string;
  type:
    | 'Vehicle Manufacturer'
    | 'Regional Distributor'
    | 'Vehicle Wholesaler'
    | 'Accessory Supplier'
    | 'Spare-Part Supplier';
  supportedBrands: string[];
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  paymentTermsDays: number;
  leadTimeDays: number;
  openingBalancePaise: number;
  active: boolean;
}

export interface PurchaseOrder extends BaseEntity {
  poNumber: string;
  supplierId: string;
  branchId: string;
  brandId: string;
  modelId: string;
  variantId: string;
  colour: string;
  quantity: number;
  receivedQty: number;
  unitCostPaise: number;
  freightPaise: number;
  taxPaise: number;
  totalPaise: number;
  orderDate: string;
  expectedDate: string;
  status: PurchaseOrderStatus;
  notes: string;
}

export interface VehicleReceipt extends BaseEntity {
  receiptNumber: string;
  purchaseOrderId: string;
  supplierId: string;
  branchId: string;
  receiptDate: string;
  modelId: string;
  variantId: string;
  colour: string;
  demoVin: string;
  demoChassis: string;
  acquisitionCostPaise: number;
  condition: 'Accepted' | 'Minor Defect' | 'Quarantined';
  stockId?: string;
  notes: string;
}

export interface PurchaseInvoice extends BaseEntity {
  invoiceNumber: string;
  supplierId: string;
  supplierInvoiceRef: string;
  receiptRef?: string;
  branchId: string;
  invoiceDate: string;
  dueDate: string;
  amountPaise: number;
  taxPaise: number;
  totalPaise: number;
  paidPaise: number;
  outstandingPaise: number;
  status: 'Open' | 'Partially Paid' | 'Paid' | 'Overdue';
}

export interface SupplierPayment extends BaseEntity {
  paymentRef: string;
  supplierId: string;
  purchaseInvoiceId?: string;
  branchId: string;
  date: string;
  method: PaymentMethod;
  amountPaise: number;
  reference: string;
  notes: string;
}

export interface PurchaseReturn extends BaseEntity {
  returnRef: string;
  supplierId: string;
  stockId: string;
  demoVin: string;
  branchId: string;
  returnDate: string;
  reason: string;
  adjustmentPaise: number;
  approvedBy: string;
  status: 'Pending' | 'Approved' | 'Completed';
}

export interface VehicleTransfer extends BaseEntity {
  transferRef: string;
  stockId: string;
  demoVin: string;
  sourceBranchId: string;
  destinationBranchId: string;
  transferDate: string;
  expectedReceiptDate: string;
  responsibleStaff: string;
  reason: string;
  status: TransferStatus;
}

export interface StockAudit extends BaseEntity {
  auditNumber: string;
  branchId: string;
  stockyard: string;
  auditDate: string;
  staffName: string;
  expectedCount: number;
  verifiedCount: number;
  missingCount: number;
  discrepancyNotes: string;
  status: 'Draft' | 'Completed' | 'Approved';
}

export interface Expense extends BaseEntity {
  expenseRef: string;
  branchId: string;
  date: string;
  category:
    | 'Showroom Rent'
    | 'Staff Salaries'
    | 'Electricity'
    | 'Marketing'
    | 'Vehicle Transportation'
    | 'Vehicle Preparation'
    | 'Showroom Maintenance'
    | 'Office Expenses'
    | 'Equipment Maintenance'
    | 'Demo Vehicle Expenses'
    | 'Service Centre Expenses'
    | 'Customer Hospitality';
  description: string;
  amountPaise: number;
  method: PaymentMethod;
  payee: string;
  approved: boolean;
  notes: string;
}

export interface CashCounterSession extends BaseEntity {
  sessionRef: string;
  branchId: string;
  date: string;
  cashierName: string;
  openingBalancePaise: number;
  cashReceiptsPaise: number;
  cashRefundsPaise: number;
  cashExpensesPaise: number;
  expectedClosingPaise: number;
  countedClosingPaise?: number;
  variancePaise?: number;
  status: 'Open' | 'Closed';
  notes: string;
}

export interface NotificationItem extends BaseEntity {
  category:
    | 'Leads'
    | 'Follow-ups'
    | 'Test Drives'
    | 'Bookings'
    | 'Inventory'
    | 'Finance'
    | 'Deliveries'
    | 'After-Sales'
    | 'Accounts';
  priority: LeadPriority;
  title: string;
  message: string;
  linkTo: string;
  branchId: string;
  dedupeKey: string;
  read: boolean;
  dismissed: boolean;
}

export interface ActivityLog extends BaseEntity {
  userName: string;
  role: RoleId;
  action: string;
  module: string;
  reference: string;
  branchId: string;
  notes: string;
}

export interface AppSettings {
  id: string;
  dealershipName: string;
  tagline: string;
  defaultTaxRatePct: number;
  defaultRegistrationPct: number;
  defaultInsurancePct: number;
  discountApprovalThresholdPct: number;
  defaultBookingAdvancePaise: number;
  cancellationDeductionPct: number;
  stockAgeingWarningDays: number;
  stockAgeingCriticalDays: number;
  quotationValidityDays: number;
  defaultEmiRatePct: number;
  defaultEmiTenureMonths: number;
  updatedAt: string;
}

export interface LocalAttachment extends BaseEntity {
  entityType: string;
  entityId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
}

export interface DocumentSequence {
  prefix: string;
  nextNumber: number;
}
