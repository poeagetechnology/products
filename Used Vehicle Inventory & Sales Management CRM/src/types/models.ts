export type UUID = string;

export type UserRole =
  | 'administrator'
  | 'business_owner'
  | 'showroom_manager'
  | 'acquisition_executive'
  | 'vehicle_evaluator'
  | 'inventory_manager'
  | 'refurbishment_coordinator'
  | 'sales_consultant'
  | 'documentation_executive'
  | 'accountant';

export type FuelType = 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid' | 'CNG';
export type TransmissionType = 'Manual' | 'Automatic' | 'CVT' | 'DCT' | 'AMT';
export type VehicleCategory =
  | 'Hatchback'
  | 'Sedan'
  | 'Compact SUV'
  | 'SUV'
  | 'MPV'
  | 'Luxury Car'
  | 'Electric Vehicle'
  | 'Motorcycle'
  | 'Scooter'
  | 'Commercial Vehicle';

export type ConditionGrade = 'A' | 'B' | 'C' | 'D' | 'Incomplete';

export type OwnershipClassification =
  | 'Dealership-Owned'
  | 'Consignment-Owned'
  | 'Customer-Owned for Service'
  | 'Inbound but Not Yet Acquired';

export type VehicleStatus =
  | 'Expected Acquisition'
  | 'Acquired'
  | 'Awaiting Inspection'
  | 'Under Inspection'
  | 'Awaiting Refurbishment'
  | 'Under Refurbishment'
  | 'Awaiting Quality Review'
  | 'Ready for Photography'
  | 'Ready for Sale'
  | 'Reserved'
  | 'Booking Confirmed'
  | 'Awaiting Delivery'
  | 'Sold'
  | 'In Transit'
  | 'Quarantined'
  | 'Returned'
  | 'Archived';

export type SellerSource =
  | 'Direct Seller'
  | 'Customer Referral'
  | 'Existing Customer Exchange'
  | 'Automobile Broker'
  | 'Fleet Operator'
  | 'Dealer Network'
  | 'Consignment Enquiry'
  | 'Demonstration Online Listing';

export type SellerCategory =
  | 'Individual Owner'
  | 'Fleet Owner'
  | 'Automobile Dealer'
  | 'Broker'
  | 'Corporate Seller'
  | 'Consignment Owner';

export interface Branch {
  id: UUID;
  code: string;
  name: string;
  city: string;
  address: string;
  managerName: string;
  contactPhone: string;
  contactEmail: string;
  businessHours: string;
  invoicePrefix: string;
  active: boolean;
}

export interface Stockyard {
  id: UUID;
  code: string;
  name: string;
  branchId: UUID;
  type: 'Showroom' | 'Refurbishment Yard' | 'Open Stockyard' | 'Premium Vault';
  capacity: number;
  responsibleStaffName: string;
  address: string;
  active: boolean;
}

export interface Staff {
  id: UUID;
  employeeId: string;
  name: string;
  role: UserRole;
  designation: string;
  branchId: UUID;
  department: string;
  specialisation: string;
  phone: string;
  email: string;
  active: boolean;
}

export interface VehicleBrandMaster {
  id: UUID;
  brand: string;
  model: string;
  variant: string;
  category: VehicleCategory;
  year: number;
  fuelType: FuelType;
  transmission: TransmissionType;
  engineSpec: string;
  seatingCapacity: number;
  bodyType: string;
  availableColors: string[];
  notes?: string;
}

export interface Seller {
  id: UUID;
  code: string;
  name: string;
  category: SellerCategory;
  phone: string;
  email: string;
  city: string;
  address: string;
  preferredPaymentMode: 'Bank Transfer' | 'Cheque' | 'Cash' | 'Mixed';
  notes?: string;
  active: boolean;
  createdAt: string;
}

export type SellerEnquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Vehicle Details Collected'
  | 'Inspection Scheduled'
  | 'Inspection Completed'
  | 'Valuation Prepared'
  | 'Offer Issued'
  | 'Negotiation'
  | 'Accepted'
  | 'Acquired'
  | 'On Hold'
  | 'Rejected'
  | 'Cancelled'
  | 'Closed';

export interface SellerEnquiry {
  id: UUID;
  reference: string;
  sellerId: UUID;
  sellerName: string;
  branchId: UUID;
  enquiryDate: string;
  city: string;
  brand: string;
  model: string;
  variant: string;
  category: VehicleCategory;
  manufacturingYear: number;
  registrationYear: number;
  fuelType: FuelType;
  transmission: TransmissionType;
  odometerKm: number;
  ownershipCount: number;
  expectedPrice: number;
  proposedOffer?: number;
  conditionDescription: string;
  reasonForSelling: string;
  preferredEvaluationDate: string;
  source: SellerSource;
  assignedExecutiveId: UUID;
  assignedExecutiveName: string;
  priority: 'Low' | 'Medium' | 'High';
  status: SellerEnquiryStatus;
  nextFollowUp?: string;
  notes?: string;
  vehicleId?: UUID;
  stageHistory: { stage: string; date: string; note?: string }[];
  createdAt: string;
}

export type InspectionItemStatus =
  | 'Satisfactory Observation'
  | 'Attention Required'
  | 'Not Checked'
  | 'Further Inspection Required';

export interface InspectionChecklistItem {
  id: string;
  section: 'Exterior' | 'Interior' | 'Mechanical' | 'Documentation';
  label: string;
  status: InspectionItemStatus;
  note?: string;
  estimatedRepairCost?: number;
}

export interface DamageAnnotation {
  id: UUID;
  view: 'front' | 'rear' | 'left' | 'right' | 'top';
  x: number; // 0..100 percentage
  y: number; // 0..100 percentage
  zone: string;
  issueType: 'Dent' | 'Scratch' | 'Paint Damage' | 'Corrosion' | 'Crack' | 'Other';
  severity: 'Minor' | 'Moderate' | 'Major';
  estimatedRepairAmount: number;
  note: string;
}

export interface InspectionAppointment {
  id: UUID;
  reference: string;
  enquiryId: UUID;
  sellerName: string;
  vehicleLabel: string;
  branchId: UUID;
  date: string;
  timeSlot: string;
  location: string;
  evaluatorId: UUID;
  evaluatorName: string;
  type: 'Showroom Evaluation' | 'Home Visit' | 'Stockyard Check';
  status: 'Requested' | 'Scheduled' | 'Confirmed' | 'Completed' | 'Rescheduled' | 'Cancelled' | 'No Show';
  notes?: string;
}

export interface VehicleInspection {
  id: UUID;
  reference: string;
  enquiryId?: UUID;
  vehicleId?: UUID;
  branchId: UUID;
  evaluatorName: string;
  inspectionDate: string;
  brand: string;
  model: string;
  variant: string;
  manufacturingYear: number;
  registrationYear: number;
  fuelType: FuelType;
  transmission: TransmissionType;
  demoRegRef: string;
  demoVinRef: string;
  odometerKm: number;
  ownershipCount: number;
  keyCount: number;
  items: InspectionChecklistItem[];
  damageAnnotations: DamageAnnotation[];
  completionPercent: number;
  categoryScores: {
    exterior: number;
    interior: number;
    mechanical: number;
    documentation: number;
  };
  overallScore: number;
  conditionGrade: ConditionGrade;
  overrideGrade?: ConditionGrade;
  overrideReason?: string;
  estimatedRefurbCost: number;
  recommendation: 'Acquire' | 'Acquire with Discount' | 'Further Review' | 'Decline';
  evaluatorNotes?: string;
  status: 'Draft' | 'Completed' | 'Approved';
}

export interface ComparableVehicle {
  id: UUID;
  brand: string;
  model: string;
  variant: string;
  manufacturingYear: number;
  odometerRange: string;
  odometerMid: number;
  fuelType: FuelType;
  transmission: TransmissionType;
  conditionGrade: Exclude<ConditionGrade, 'Incomplete'>;
  city: string;
  askingPrice: number;
  completedSalePrice?: number;
  observationDate: string;
  sourceDescription: string;
}

export interface VehicleValuation {
  id: UUID;
  reference: string;
  enquiryId?: UUID;
  inspectionId?: UUID;
  vehicleId?: UUID;
  brand: string;
  model: string;
  variant: string;
  manufacturingYear: number;
  odometerKm: number;
  conditionGrade: ConditionGrade;
  selectedComparableIds: UUID[];
  baselineComparableValue: number;
  ageAdjustment: number;
  odometerAdjustment: number;
  conditionAdjustment: number;
  estimatedRefurbishmentCost: number;
  estimatedSellingExpenses: number;
  targetGrossMargin: number;
  sellerExpectedPrice: number;
  indicativeResaleValue: number;
  suggestedAcquisitionCeiling: number;
  proposedPurchaseOffer: number;
  estimatedTotalInvestment: number;
  estimatedGrossProfit: number;
  explanation: string;
  status: 'Draft' | 'Awaiting Approval' | 'Approved' | 'Rejected';
  approvedBy?: string;
  createdAt: string;
}

export interface PurchaseOffer {
  id: UUID;
  reference: string;
  enquiryId: UUID;
  sellerId: UUID;
  sellerName: string;
  inspectionId?: UUID;
  valuationId?: UUID;
  vehicleLabel: string;
  sellerExpectedPrice: number;
  initialOfferAmount: number;
  revisedOfferAmount: number;
  estimatedRefurbishment: number;
  expectedSellingPrice: number;
  estimatedMargin: number;
  validityDate: string;
  status: 'Draft' | 'Awaiting Approval' | 'Offered' | 'Negotiation' | 'Accepted' | 'Rejected' | 'Expired' | 'Converted to Acquisition';
  revisions: { date: string; amount: number; by: string; note: string }[];
  notes?: string;
  createdAt: string;
}

export interface PurchaseAgreement {
  id: UUID;
  reference: string;
  offerId: UUID;
  sellerId: UUID;
  sellerName: string;
  vehicleLabel: string;
  agreedAmount: number;
  paymentSchedule: string;
  handoverDate: string;
  includedAccessories: string;
  status: 'Draft' | 'Reviewed' | 'Acknowledged' | 'Converted';
  notes?: string;
  createdAt: string;
}

export interface VehicleAcquisition {
  id: UUID;
  reference: string;
  sellerId: UUID;
  sellerName: string;
  enquiryId?: UUID;
  agreementId?: UUID;
  inspectionId?: UUID;
  valuationId?: UUID;
  vehicleId: UUID;
  branchId: UUID;
  stockyardId: UUID;
  agreedAmount: number;
  brokerageAmount: number;
  initialDirectExpenses: number;
  amountPaid: number;
  acquisitionDate: string;
  physicalReceiptDate: string;
  documentationStatus: string;
  conditionGrade: ConditionGrade;
  source: SellerSource;
  notes?: string;
}

export interface SellerPayment {
  id: UUID;
  voucherRef: string;
  sellerId: UUID;
  sellerName: string;
  acquisitionId: UUID;
  acquisitionRef: string;
  amount: number;
  paymentDate: string;
  paymentMethod: 'Bank Transfer' | 'Cheque' | 'Cash' | 'UPI (Demo)';
  demoTransactionRef: string;
  notes?: string;
}

export interface VehiclePhoto {
  id: UUID;
  category:
    | 'Front'
    | 'Rear'
    | 'Front Three-Quarter'
    | 'Rear Three-Quarter'
    | 'Left Side'
    | 'Right Side'
    | 'Dashboard'
    | 'Front Seats'
    | 'Rear Seats'
    | 'Boot'
    | 'Wheel'
    | 'Damage Detail';
  url: string;
  isPrimary?: boolean;
  label?: string;
}

export interface VehicleStock {
  id: UUID;
  stockRef: string;
  brand: string;
  model: string;
  variant: string;
  category: VehicleCategory;
  manufacturingYear: number;
  registrationYear: number;
  color: string;
  fuelType: FuelType;
  transmission: TransmissionType;
  odometerKm: number;
  ownershipCount: number;
  demoRegRef: string;
  demoVinRef: string;
  ownershipClass: OwnershipClassification;
  status: VehicleStatus;
  source: SellerSource;
  sellerId?: UUID;
  sellerName?: string;
  acquisitionId?: UUID;
  acquisitionRef?: string;
  acquisitionDate: string;
  readyForSaleDate?: string;
  soldDate?: string;
  branchId: UUID;
  stockyardId: UUID;
  conditionGrade: ConditionGrade;
  acquisitionCost: number;
  brokerageCost: number;
  refurbishmentCost: number;
  otherAttributableCosts: number;
  expectedSellingExpenses: number;
  askingPrice: number;
  minApprovedPrice: number;
  documentationStatus: 'Pending' | 'In Progress' | 'Complete — Demo' | 'Issues Noted';
  thumbnailUrl: string;
  photos: VehiclePhoto[];
  features: string[];
  conditionDisclosure: string;
  enquiryCount: number;
  testDriveCount: number;
  assignedStaffName?: string;
  consignmentAgreementId?: UUID;
  notes?: string;
  isFeaturedFixture?: boolean;
}

export interface VehicleMovement {
  id: UUID;
  reference: string;
  vehicleId: UUID;
  stockRef: string;
  date: string;
  origin: string;
  destination: string;
  type:
    | 'Acquisition Receipt'
    | 'Consignment Receipt'
    | 'Inspection Transfer'
    | 'Workshop Transfer'
    | 'Refurbishment Return'
    | 'Showroom Transfer'
    | 'Reservation'
    | 'Reservation Release'
    | 'Customer Allocation'
    | 'Delivery'
    | 'Sales Return'
    | 'Consignment Return'
    | 'Approved Adjustment';
  documentRef?: string;
  staffName: string;
  notes?: string;
}

export interface StockTransfer {
  id: UUID;
  reference: string;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  sourceBranchId: UUID;
  destinationBranchId: UUID;
  transferDate: string;
  expectedReceiptDate: string;
  responsibleStaff: string;
  conditionBefore: string;
  conditionAtReceipt?: string;
  transferExpense: number;
  status: 'Draft' | 'Approved' | 'Dispatched' | 'In Transit' | 'Received' | 'Discrepancy Reported' | 'Cancelled';
  notes?: string;
}

export interface StockAudit {
  id: UUID;
  reference: string;
  branchId: UUID;
  stockyardId: UUID;
  auditDate: string;
  auditorName: string;
  expectedCount: number;
  verifiedCount: number;
  missingCount: number;
  discrepancyCount: number;
  status: 'In Progress' | 'Completed' | 'Approved';
  notes?: string;
}

export interface WorkshopPartner {
  id: UUID;
  code: string;
  name: string;
  category:
    | 'Automobile Service Workshop'
    | 'Bodywork Specialist'
    | 'Vehicle Detailing Centre'
    | 'Upholstery Workshop'
    | 'Automotive Electrical Workshop'
    | 'Tyre Service Centre';
  city: string;
  contactName: string;
  phone: string;
  paymentTerms: string;
  active: boolean;
  notes?: string;
}

export interface WorkshopJob {
  id: UUID;
  reference: string;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  branchId: UUID;
  workshopId: UUID;
  workshopName: string;
  coordinatorName: string;
  workCategory: string;
  description: string;
  plannedStartDate: string;
  expectedCompletionDate: string;
  actualCompletionDate?: string;
  estimatedPartsCost: number;
  estimatedLabourCost: number;
  estimatedCost: number;
  actualCost: number;
  status:
    | 'Planned'
    | 'Assigned'
    | 'Awaiting Estimate'
    | 'Approved'
    | 'In Progress'
    | 'Awaiting Parts'
    | 'Quality Review'
    | 'Rework Required'
    | 'Completed'
    | 'Cancelled';
  postedToCostLedger: boolean;
  notes?: string;
}

export interface VehicleCostEntry {
  id: UUID;
  vehicleId: UUID;
  stockRef: string;
  date: string;
  category:
    | 'Acquisition Purchase'
    | 'Acquisition Brokerage'
    | 'Transportation'
    | 'Repair Parts'
    | 'Labour'
    | 'Detailing'
    | 'Painting'
    | 'Upholstery'
    | 'Inspection'
    | 'Direct Selling Expense'
    | 'Other Approved Direct Costs';
  classification: 'Capitalised' | 'Direct Selling' | 'Operating';
  description: string;
  amount: number;
  supplierName: string;
  workshopJobId?: UUID;
  paymentStatus: 'Estimated' | 'Approved' | 'Posted' | 'Paid';
  paymentMethod?: string;
}

export interface PriceRevision {
  id: UUID;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  date: string;
  previousPrice: number;
  newPrice: number;
  reason: string;
  requestedBy: string;
  approvedBy?: string;
  status: 'Pending Approval' | 'Approved' | 'Rejected';
}

export interface ListingRecord {
  id: UUID;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  channel: 'Showroom Display' | 'Company Website' | 'Classified Marketplace' | 'Social Media' | 'Dealer Network' | 'Broker Network';
  preparedDate: string;
  demoListingRef: string;
  enquiryCount: number;
  status: 'Draft' | 'Ready for Publishing' | 'Marked Published — Demo' | 'Paused' | 'Sold' | 'Archived';
  notes?: string;
}

export interface Buyer {
  id: UUID;
  code: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  budgetMin: number;
  budgetMax: number;
  preferredCategories: VehicleCategory[];
  preferredBrands: string[];
  preferredFuel: FuelType[];
  preferredTransmission: TransmissionType[];
  minYear?: number;
  maxOdometerKm?: number;
  minConditionGrade?: Exclude<ConditionGrade, 'Incomplete'>;
  preferredBranchId?: UUID;
  financeRequired: boolean;
  exchangeRequired: boolean;
  notes?: string;
  createdAt: string;
}

export type BuyerEnquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Vehicles Suggested'
  | 'Test Drive Scheduled'
  | 'Negotiation'
  | 'Quotation Issued'
  | 'Reserved'
  | 'Booked'
  | 'Sold'
  | 'Lost';

export interface BuyerEnquiry {
  id: UUID;
  reference: string;
  buyerId: UUID;
  buyerName: string;
  branchId: UUID;
  enquiryDate: string;
  budgetMin: number;
  budgetMax: number;
  preferredBrand: string;
  preferredModel?: string;
  category: VehicleCategory;
  preferredFuel: FuelType | 'Any';
  preferredTransmission: TransmissionType | 'Any';
  minYear: number;
  maxOdometerKm: number;
  financeRequired: boolean;
  exchangeRequired: boolean;
  purchaseTimeline: 'Immediate' | 'Within 15 Days' | 'Within 30 Days' | '1-3 Months';
  leadSource: string;
  assignedConsultantName: string;
  followUpDate: string;
  status: BuyerEnquiryStatus;
  interestedVehicleId?: UUID;
  notes?: string;
}

export interface FollowUp {
  id: UUID;
  entityType: 'Buyer' | 'Seller';
  entityId: UUID;
  entityName: string;
  vehicleLabel?: string;
  consultantName: string;
  date: string;
  type: 'Call' | 'Showroom Visit' | 'Video Call' | 'Inspection Reminder' | 'Delivery Check';
  priority: 'Low' | 'Medium' | 'High';
  outcome?: string;
  nextAction?: string;
  completed: boolean;
  notes?: string;
}

export interface TestDrive {
  id: UUID;
  reference: string;
  buyerId: UUID;
  buyerName: string;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  branchId: UUID;
  consultantName: string;
  date: string;
  timeSlot: string;
  durationMinutes: number;
  status: 'Requested' | 'Scheduled' | 'Confirmed' | 'Completed' | 'Rescheduled' | 'No Show' | 'Cancelled';
  feedback?: string;
  purchaseInterest?: 'High' | 'Medium' | 'Low';
  notes?: string;
}

export interface Quotation {
  id: UUID;
  reference: string;
  buyerId: UUID;
  buyerName: string;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  branchId: UUID;
  consultantName: string;
  date: string;
  validityDate: string;
  askingPrice: number;
  negotiatedPrice: number;
  discount: number;
  additionalCharges: number;
  accessoryCharges: number;
  warrantyCharge: number;
  transferEstimate: number;
  exchangeCreditEstimate: number;
  demoTaxRate: number;
  demoTaxAmount: number;
  finalQuotedAmount: number;
  status: 'Draft' | 'Issued' | 'Revised' | 'Negotiation' | 'Accepted' | 'Rejected' | 'Expired' | 'Converted';
  approvalRequired: boolean;
  approvalStatus?: 'Pending' | 'Approved' | 'Rejected';
  approvedBy?: string;
  notes?: string;
}

export interface VehicleReservation {
  id: UUID;
  reference: string;
  buyerId: UUID;
  buyerName: string;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  reservationDate: string;
  expiryDate: string;
  reservationAmount: number;
  agreedPrice: number;
  consultantName: string;
  status: 'Active' | 'Converted to Booking' | 'Expired' | 'Released' | 'Cancelled';
  notes?: string;
}

export interface SalesBooking {
  id: UUID;
  reference: string;
  buyerId: UUID;
  buyerName: string;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  branchId: UUID;
  quotationId?: UUID;
  bookingDate: string;
  agreedSellingPrice: number;
  bookingAdvance: number;
  financePreference: 'Cash' | 'Loan Required' | 'Partial Finance';
  exchangeRequired: boolean;
  expectedDeliveryDate: string;
  consultantName: string;
  status:
    | 'Draft'
    | 'Payment Pending'
    | 'Confirmed'
    | 'Vehicle Reserved'
    | 'Finance Pending'
    | 'Documentation Pending'
    | 'Ready for Delivery'
    | 'Delivered'
    | 'Cancelled';
  notes?: string;
}

export interface SalesInvoice {
  id: UUID;
  invoiceNumber: string;
  buyerId: UUID;
  buyerName: string;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  branchId: UUID;
  bookingId?: UUID;
  invoiceDate: string;
  sellingAmount: number;
  discount: number;
  additionalCharges: number;
  demoTaxAmount: number;
  invoiceTotal: number;
  allocatedCredits: number; // advance + exchange credit
  amountPaid: number;
  outstandingBalance: number;
  // Snapshot for immutable profitability
  acquisitionCostSnapshot: number;
  capitalisedCostSnapshot: number;
  directSellingExpenseSnapshot: number;
  conditionDisclosureSnapshot: string;
  ownershipClassSnapshot: OwnershipClassification;
  status: 'Issued' | 'Partially Paid' | 'Paid' | 'Reversed';
  notes?: string;
}

export interface PaymentRecord {
  id: UUID;
  reference: string;
  direction: 'Incoming' | 'Outgoing';
  partyType: 'Buyer' | 'Seller' | 'Workshop' | 'Consignment Owner' | 'Broker';
  partyId: UUID;
  partyName: string;
  relatedRef: string;
  relatedId: UUID;
  branchId: UUID;
  date: string;
  amount: number;
  method: 'Bank Transfer' | 'Cash' | 'Cheque' | 'UPI (Demo)' | 'Finance Settlement';
  category: 'Invoice Payment' | 'Booking Advance' | 'Seller Payment' | 'Workshop Payment' | 'Owner Settlement' | 'Commission' | 'Refund';
  notes?: string;
}

export interface FinanceRequest {
  id: UUID;
  reference: string;
  buyerId: UUID;
  buyerName: string;
  vehicleLabel: string;
  bookingId?: UUID;
  partnerName: string;
  sellingAmount: number;
  downPayment: number;
  requestedAmount: number;
  annualInterestRate: number;
  tenureMonths: number;
  estimatedEmi: number;
  status:
    | 'Enquiry'
    | 'Estimate Provided'
    | 'Documentation Pending'
    | 'Application Recorded'
    | 'Under Review — Demo'
    | 'Approval Recorded — Demo'
    | 'Settlement Recorded — Demo'
    | 'Rejected'
    | 'Closed';
  assignedExecutive: string;
  notes?: string;
}

export interface InsuranceRecord {
  id: UUID;
  reference: string;
  buyerName: string;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  providerName: string;
  policyCategory: 'Comprehensive' | 'Third-Party' | 'Zero-Dep (Demo)';
  premium: number;
  quotationDate: string;
  startDate?: string;
  expiryDate?: string;
  status:
    | 'Enquiry'
    | 'Quotation Recorded'
    | 'Selection Recorded'
    | 'Documentation Pending'
    | 'Demonstration Policy Recorded'
    | 'Expired'
    | 'Cancelled';
}

export interface OwnershipTransfer {
  id: UUID;
  reference: string;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  originalSellerName: string;
  buyerName: string;
  invoiceRef?: string;
  demoRegRef: string;
  coordinatorName: string;
  initiationDate: string;
  expectedCompletionDate: string;
  completedDate?: string;
  pendingItems: string[];
  status:
    | 'Not Started'
    | 'Documentation Pending'
    | 'Checklist Completed'
    | 'Application Recorded — Demo'
    | 'Processing — Demo'
    | 'Completed — Demo'
    | 'On Hold';
  notes?: string;
}

export interface ConsignmentAgreement {
  id: UUID;
  reference: string;
  ownerId: UUID;
  ownerName: string;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  agreementDate: string;
  expiryDate: string;
  ownerExpectedNet: number;
  approvedListingPrice: number;
  commissionMethod: 'Percentage' | 'Fixed';
  commissionValue: number; // % or ₹
  reimbursableExpenses: number;
  status: 'Draft' | 'Active' | 'Listed' | 'Reserved' | 'Sold' | 'Settlement Pending' | 'Settled' | 'Expired' | 'Returned to Owner' | 'Cancelled';
  settlementPaid?: number;
  notes?: string;
}

export interface Broker {
  id: UUID;
  code: string;
  name: string;
  category: 'Vehicle Sourcing Broker' | 'Buyer Referral Broker' | 'Consignment Broker' | 'Dealer Network Partner';
  city: string;
  phone: string;
  defaultCommissionType: 'Percentage' | 'Fixed';
  defaultCommissionValue: number;
  active: boolean;
  notes?: string;
}

export interface CommissionRecord {
  id: UUID;
  reference: string;
  recipientType: 'Broker' | 'Sales Consultant';
  recipientName: string;
  relatedRef: string;
  commissionType: 'Acquisition' | 'Sales' | 'Consignment';
  basisAmount: number;
  commissionAmount: number;
  earnedDate: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  paymentStatus: 'Unpaid' | 'Paid';
  notes?: string;
}

export interface DeliveryRecord {
  id: UUID;
  reference: string;
  buyerId: UUID;
  buyerName: string;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  invoiceRef?: string;
  branchId: UUID;
  deliveryDate: string;
  timeSlot: string;
  coordinatorName: string;
  odometerAtHandover: number;
  keysHandedOver: number;
  includedAccessories: string;
  status: 'Pending' | 'Scheduled' | 'Ready' | 'Handover In Progress' | 'Delivered' | 'Rescheduled' | 'Cancelled';
  notes?: string;
}

export interface WarrantyRecord {
  id: UUID;
  reference: string;
  buyerName: string;
  vehicleId: UUID;
  stockRef: string;
  vehicleLabel: string;
  invoiceRef: string;
  category: string;
  durationMonths: number;
  startDate: string;
  expiryDate: string;
  coverageDescription: string;
  status: 'Active' | 'Expired' | 'Claimed';
}

export interface ServiceRequest {
  id: UUID;
  reference: string;
  customerName: string;
  vehicleLabel: string;
  stockRef: string;
  reportedConcern: string;
  requestDate: string;
  assignedStaff: string;
  warrantyRef?: string;
  status: 'Registered' | 'Under Review' | 'Inspection Scheduled' | 'Resolution Proposed' | 'In Service' | 'Resolved' | 'Closed';
  notes?: string;
}

export interface CustomerComplaint {
  id: UUID;
  reference: string;
  customerName: string;
  vehicleLabel: string;
  category:
    | 'Vehicle Condition Concern'
    | 'Documentation Delay'
    | 'Delivery Experience'
    | 'Payment Issue'
    | 'Warranty Question'
    | 'Service Concern';
  priority: 'Low' | 'Medium' | 'High';
  reportedDate: string;
  assignedStaff: string;
  resolutionDeadline: string;
  resolutionNotes?: string;
  status: 'Open' | 'Investigating' | 'Resolved' | 'Closed';
}

export interface ExpenseRecord {
  id: UUID;
  reference: string;
  date: string;
  branchId: UUID;
  category: string;
  vehicleId?: UUID;
  stockRef?: string;
  description: string;
  amount: number;
  paymentMethod: 'Bank Transfer' | 'Cash' | 'Cheque' | 'UPI (Demo)';
  payee: string;
  classification: 'Capitalised' | 'Direct Selling' | 'Operating';
  approvalStatus: 'Pending' | 'Approved';
}

export interface CashCounterSession {
  id: UUID;
  branchId: UUID;
  cashierName: string;
  date: string;
  openingCash: number;
  cashCollections: number;
  cashAdvances: number;
  cashSellerPayments: number;
  cashWorkshopPayments: number;
  cashExpenses: number;
  cashRefunds: number;
  expectedClosingCash: number;
  countedCash?: number;
  variance?: number;
  status: 'Open' | 'Closed';
  notes?: string;
}

export interface AppNotification {
  id: UUID;
  title: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low';
  category: 'Acquisition' | 'Inventory' | 'Refurbishment' | 'Sales' | 'Documentation' | 'Finance';
  route: string;
  createdAt: string;
  read: boolean;
  dismissed: boolean;
}

export interface ActivityLog {
  id: UUID;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  module: string;
  action: string;
  entityRef?: string;
  details: string;
}

export interface AppSettings {
  id: string;
  companyName: string;
  businessTagline: string;
  contactEmail: string;
  contactPhone: string;
  demoTaxRate: number;
  targetGrossMarginPct: number;
  purchaseApprovalThreshold: number;
  minMarginApprovalPct: number;
  reservationDurationDays: number;
  ageingWarningDays: number;
  ageingCriticalDays: number;
  stockRefPrefix: string;
  invoicePrefix: string;
  currencySymbol: string;
  dateFormat: string;
}
