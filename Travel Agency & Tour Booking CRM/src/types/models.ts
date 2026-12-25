import type {
  CustomerCategory,
  LeadSource,
  PipelineStage,
  Priority,
  TravelCategory,
  UserRole,
} from '@/config/constants';

export interface BaseEntity {
  id: string;
  referenceNumber?: string;
  branchId: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  archivedAt?: string | null;
  status: string;
  revision?: number;
}

export interface AgencyProfile {
  id: string;
  companyName: string;
  displayName: string;
  businessType: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  phone: string;
  email: string;
  website: string;
  tagline: string;
  updatedAt: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  district: string;
  state: string;
  address: string;
  phone: string;
  workingHours: string;
  managerName: string;
  isPrimary: boolean;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface Employee extends BaseEntity {
  referenceNumber: string;
  name: string;
  designation: string;
  department: string;
  role: UserRole;
  joiningDate: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract';
  phone: string;
  email: string;
  basicSalary: number;
  allowances: number;
  commissionEligible: boolean;
  status: 'Active' | 'Inactive' | 'On Leave';
}

export interface Customer extends BaseEntity {
  referenceNumber: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  district: string;
  state: string;
  preferredLanguage: string;
  preferredDestinations: string[];
  travelPreferences: string;
  category: CustomerCategory;
  assignedConsultantId: string;
  notes: string;
  status: 'Active' | 'Archived';
}

export interface CorporateAccount extends BaseEntity {
  referenceNumber: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  creditLimit: number;
  paymentTermsDays: number;
  assignedConsultantId: string;
  contractedNotes: string;
  notes: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface Lead extends BaseEntity {
  referenceNumber: string;
  customerId?: string;
  customerName: string;
  phone: string;
  email: string;
  homeCity: string;
  destinationInterest: string;
  travelCategory: TravelCategory;
  travelMonth: string;
  preferredStartDate?: string;
  preferredEndDate?: string;
  adults: number;
  children: number;
  approxBudget: number;
  source: LeadSource;
  assignedConsultantId: string;
  priority: Priority;
  followUpDate: string;
  stage: PipelineStage;
  requirements: string;
  notes: string;
  lostReason?: string;
  enquiryId?: string;
  status: 'Active' | 'Converted' | 'Lost' | 'Archived';
}

export interface LeadActivity {
  id: string;
  leadId: string;
  type: string;
  description: string;
  fromStage?: string;
  toStage?: string;
  performedBy: string;
  timestamp: string;
}

export interface Enquiry extends BaseEntity {
  referenceNumber: string;
  leadId?: string;
  customerId: string;
  customerName: string;
  destination: string;
  alternativeDestinations: string;
  originCity: string;
  travelCategory: TravelCategory;
  startDate: string;
  endDate: string;
  flexibleDates: boolean;
  adults: number;
  children: number;
  infants: number;
  accommodationCategory: string;
  mealPlan: string;
  transportPreference: string;
  sightseeingPreferences: string;
  budgetMin: number;
  budgetMax: number;
  specialRequirements: string;
  assignedConsultantId: string;
  status:
    | 'Open'
    | 'Requirements Pending'
    | 'Requirements Collected'
    | 'Planning'
    | 'Quotation Preparing'
    | 'Quotation Ready'
    | 'Converted'
    | 'Closed';
}

export interface FollowUp extends BaseEntity {
  referenceNumber: string;
  entityType: 'Lead' | 'Enquiry' | 'Quotation' | 'Booking' | 'Customer';
  entityId: string;
  customerId?: string;
  customerName: string;
  relatedRef: string;
  assignedEmployeeId: string;
  followUpDate: string;
  followUpTime: string;
  category: string;
  discussionNotes: string;
  nextAction: string;
  priority: Priority;
  status:
    | 'Scheduled'
    | 'Due'
    | 'Overdue'
    | 'Contact Attempt Recorded'
    | 'Completed'
    | 'Rescheduled'
    | 'Cancelled';
}

export interface OperationsTask extends BaseEntity {
  referenceNumber: string;
  title: string;
  description: string;
  assignedEmployeeId: string;
  dueDate: string;
  priority: Priority;
  relatedEntityType?: string;
  relatedEntityId?: string;
  relatedRef?: string;
  category: string;
  notes: string;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
}

export interface Destination extends BaseEntity {
  name: string;
  country: string;
  region: string;
  scope: 'Domestic' | 'International';
  category: string;
  imageUrl: string;
  description: string;
  sampleAttractions: string[];
  supportedTourCategories: string[];
  typicalDuration: string;
  accentColor: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface TourPackage extends BaseEntity {
  referenceNumber: string;
  name: string;
  destinationId: string;
  destinationName: string;
  scope: 'Domestic' | 'International';
  category: TravelCategory;
  days: number;
  nights: number;
  minTravelers: number;
  maxTravelers: number;
  accommodationCategory: string;
  mealPlan: string;
  transportArrangement: string;
  baseEstimatedCost: number;
  adultPrice: number;
  childPrice: number;
  infantPrice: number;
  singleSupplement: number;
  inclusions: string[];
  exclusions: string[];
  cancellationPolicy: string;
  imageUrl: string;
  itineraryHighlights: string[];
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface ItineraryActivity {
  id: string;
  title: string;
  location: string;
  suggestedTime: string;
  description: string;
  duration: string;
  type: 'Sightseeing' | 'Transfer' | 'Meal' | 'Accommodation' | 'Excursion' | 'Free Time';
  costBasis: string;
  unitCost: number;
  applicableCount: number;
  included: boolean;
}

export interface ItineraryDay {
  id: string;
  dayNumber: number;
  date: string;
  location: string;
  title: string;
  description: string;
  arrivalNotes: string;
  departureNotes: string;
  hotelName: string;
  mealInclusions: string;
  notes: string;
  activities: ItineraryActivity[];
}

export interface CostComponent {
  id: string;
  itineraryId: string;
  category: string;
  supplierId?: string;
  supplierName: string;
  description: string;
  quantity: number;
  unitCost: number;
  durationMultiplier: number;
  currency: string;
  exchangeRate: number;
  costBasis: string;
  isOptional: boolean;
  notes: string;
}

export interface Itinerary extends BaseEntity {
  referenceNumber: string;
  name: string;
  customerId?: string;
  customerName?: string;
  enquiryId?: string;
  packageId?: string;
  destinationId: string;
  destinationName: string;
  originCity: string;
  startDate: string;
  endDate: string;
  adults: number;
  children: number;
  infants: number;
  accommodationPreference: string;
  mealPreference: string;
  assignedConsultantId: string;
  days: ItineraryDay[];
  costComponents: CostComponent[];
  proposedSellingPrice: number;
  isTemplate: boolean;
  status: 'Draft' | 'Ready' | 'Archived';
}

export interface Quotation extends BaseEntity {
  referenceNumber: string;
  parentQuotationId?: string;
  version: number;
  customerId: string;
  customerName: string;
  enquiryId?: string;
  itineraryId?: string;
  packageId?: string;
  destinationName: string;
  title: string;
  travelStartDate: string;
  travelEndDate: string;
  adults: number;
  children: number;
  infants: number;
  accommodationOption: string;
  estimatedSupplierCost: number;
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  depositRequired: number;
  validUntil: string;
  paymentTerms: string;
  cancellationConditions: string;
  inclusions: string[];
  exclusions: string[];
  notes: string;
  assignedConsultantId: string;
  convertedBookingId?: string;
  itinerarySnapshot?: ItineraryDay[];
  status:
    | 'Draft'
    | 'Approval Required'
    | 'Approved'
    | 'Shared — Demo'
    | 'Revision Requested'
    | 'Accepted — Demo'
    | 'Declined — Demo'
    | 'Expired'
    | 'Converted to Booking';
}

export interface Booking extends BaseEntity {
  referenceNumber: string;
  customerId: string;
  customerName: string;
  corporateAccountId?: string;
  quotationId?: string;
  packageId?: string;
  packageName: string;
  itineraryId?: string;
  departureId?: string;
  destinationName: string;
  scope: 'Domestic' | 'International';
  travelCategory: TravelCategory;
  bookingDate: string;
  departureDate: string;
  returnDate: string;
  adults: number;
  children: number;
  infants: number;
  totalTravelers: number;
  grossSellingAmount: number;
  discount: number;
  netSellingAmount: number;
  taxAmount: number;
  totalBookingValue: number;
  depositRequired: number;
  amountPaid: number;
  outstandingAmount: number;
  estimatedSupplierCost: number;
  confirmedSupplierCost: number;
  directExpenses: number;
  assignedConsultantId: string;
  assignedCoordinatorId?: string;
  supplierStatus: 'Pending' | 'In Progress' | 'Confirmed — Demo' | 'Completed';
  specialRequirements: string;
  status:
    | 'Draft'
    | 'Pending Deposit'
    | 'Tentative'
    | 'Confirmed'
    | 'Arrangements in Progress'
    | 'Ready for Departure'
    | 'Tour in Progress'
    | 'Completed'
    | 'Cancelled';
}

export interface Traveler extends BaseEntity {
  referenceNumber: string;
  bookingId: string;
  bookingRef: string;
  destinationName: string;
  departureDate: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  category: 'Adult' | 'Child' | 'Infant';
  nationality: string;
  phone: string;
  emergencyContact: string;
  roomGroupLabel: string;
  mealPreference: string;
  accessibilityNotes: string;
  documentStatus: string;
  status: 'Active' | 'Cancelled';
}

export interface Departure extends BaseEntity {
  referenceNumber: string;
  packageId: string;
  packageName: string;
  destinationName: string;
  originCity: string;
  departureDate: string;
  returnDate: string;
  minGroupSize: number;
  totalCapacity: number;
  confirmedTravelers: number;
  tentativeTravelers: number;
  availableCapacity: number;
  sellingPrice: number;
  coordinatorId: string;
  guideId?: string;
  vehicleId?: string;
  bookingDeadline: string;
  notes: string;
  status:
    | 'Planning'
    | 'Open for Booking — Demo'
    | 'Tentative'
    | 'Confirmed'
    | 'Fully Booked'
    | 'Preparing'
    | 'Departed'
    | 'Completed'
    | 'Cancelled';
}

export interface WaitlistEntry {
  id: string;
  departureId: string;
  customerId: string;
  customerName: string;
  travelerCount: number;
  requestedAt: string;
  status: 'Waiting' | 'Offered' | 'Confirmed' | 'Removed';
  notes: string;
}

export interface Supplier extends BaseEntity {
  referenceNumber: string;
  name: string;
  category: string;
  destinations: string[];
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  paymentTermsDays: number;
  currency: string;
  rating: number;
  notes: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface HotelPartner extends BaseEntity {
  referenceNumber: string;
  supplierId?: string;
  name: string;
  destinationName: string;
  starCategory: string;
  roomCategories: string[];
  baseRoomRate: number;
  mealPlans: string[];
  contactPerson: string;
  phone: string;
  email: string;
  cancellationConditions: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface HotelArrangement extends BaseEntity {
  referenceNumber: string;
  bookingId: string;
  bookingRef: string;
  hotelPartnerId: string;
  hotelName: string;
  destinationName: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  roomType: string;
  roomsCount: number;
  guestOccupancy: number;
  mealPlan: string;
  nightlyCost: number;
  totalSupplierCost: number;
  confirmationRef: string;
  notes: string;
  status:
    | 'Requested — Demo'
    | 'Awaiting Confirmation'
    | 'Confirmed — Demo'
    | 'Modification Required'
    | 'Cancelled'
    | 'Completed';
}

export interface RoomingGroup {
  id: string;
  bookingId: string;
  bookingRef: string;
  hotelArrangementId?: string;
  roomLabel: string;
  roomType: 'Single' | 'Twin' | 'Double' | 'Triple' | 'Family';
  capacity: number;
  travelerIds: string[];
  extraBed: boolean;
  notes: string;
}

export interface TransportArrangement extends BaseEntity {
  referenceNumber: string;
  bookingId: string;
  bookingRef: string;
  mode: 'Flight' | 'Train' | 'Bus' | 'Ground Transfer';
  operatorName: string;
  transportCode: string;
  fromLocation: string;
  toLocation: string;
  departureDateTime: string;
  arrivalDateTime: string;
  travelerCount: number;
  serviceClass: string;
  reservationRef: string;
  baggageOrSeatNotes: string;
  estimatedCost: number;
  confirmedCost: number;
  notes: string;
  status:
    | 'Planning'
    | 'Requested — Demo'
    | 'Awaiting Confirmation'
    | 'Confirmed — Demo'
    | 'Modified'
    | 'Cancelled'
    | 'Completed';
}

export interface Vehicle extends BaseEntity {
  referenceNumber: string;
  category: string;
  modelName: string;
  seatCapacity: number;
  supplierId?: string;
  supplierName: string;
  registrationPlaceholder: string;
  defaultDriverName: string;
  dailyPrice: number;
  fixedRoutePrice: number;
  status: 'Available' | 'Assigned' | 'Maintenance' | 'Inactive';
}

export interface Driver extends BaseEntity {
  referenceNumber: string;
  name: string;
  phone: string;
  licensePlaceholder: string;
  languages: string;
  supplierId?: string;
  status: 'Available' | 'Assigned' | 'On Leave';
}

export interface VehicleAssignment extends BaseEntity {
  referenceNumber: string;
  bookingId: string;
  bookingRef: string;
  vehicleId: string;
  vehicleName: string;
  driverId: string;
  driverName: string;
  pickupCity: string;
  dropLocation: string;
  startDate: string;
  endDate: string;
  travelerCount: number;
  contractedCost: number;
  notes: string;
  status:
    | 'Planned'
    | 'Awaiting Assignment'
    | 'Assigned'
    | 'Confirmed — Demo'
    | 'In Progress — Demo'
    | 'Completed'
    | 'Cancelled';
}

export interface Guide extends BaseEntity {
  referenceNumber: string;
  name: string;
  destinationName: string;
  languages: string[];
  supplierId?: string;
  phone: string;
  dailyFee: number;
  status: 'Available' | 'Assigned' | 'Inactive';
}

export interface GuideAssignment extends BaseEntity {
  referenceNumber: string;
  bookingId: string;
  bookingRef: string;
  guideId: string;
  guideName: string;
  coordinatorId: string;
  destinationName: string;
  startDate: string;
  endDate: string;
  contractedFee: number;
  notes: string;
  status: 'Planned' | 'Assigned' | 'Confirmed — Demo' | 'Completed' | 'Cancelled';
}

export interface TravelDocumentStatus extends BaseEntity {
  bookingId: string;
  bookingRef: string;
  travelerId?: string;
  travelerName: string;
  destinationName: string;
  category: string;
  requiredByDate: string;
  assignedExecutiveId: string;
  fictionalRef: string;
  notes: string;
  status:
    | 'Not Recorded'
    | 'Pending'
    | 'Received — Demo'
    | 'Under Administrative Review'
    | 'Reviewed — Demo'
    | 'Additional Information Recorded'
    | 'Completed'
    | 'Not Applicable';
}

export interface TravelVoucher extends BaseEntity {
  referenceNumber: string;
  bookingId: string;
  bookingRef: string;
  voucherType: string;
  travelerOrGroup: string;
  supplierName: string;
  serviceDescription: string;
  serviceDate: string;
  location: string;
  quantity: number;
  arrangementRef: string;
  notes: string;
  status: 'Draft' | 'Prepared' | 'Reviewed' | 'Issued — Demo' | 'Cancelled';
}

export interface SupplierServiceOrder extends BaseEntity {
  referenceNumber: string;
  bookingId: string;
  bookingRef: string;
  supplierId: string;
  supplierName: string;
  serviceCategory: string;
  description: string;
  startDate: string;
  endDate: string;
  quantity: number;
  unitCost: number;
  currency: string;
  exchangeRate: number;
  totalAgreedCost: number;
  paymentDueDate: string;
  confirmationRef: string;
  notes: string;
  status:
    | 'Draft'
    | 'Requested — Demo'
    | 'Awaiting Confirmation'
    | 'Confirmed — Demo'
    | 'Modification Required'
    | 'Completed'
    | 'Cancelled';
}

export interface SupplierBill extends BaseEntity {
  referenceNumber: string;
  supplierId: string;
  supplierName: string;
  serviceOrderId?: string;
  bookingId?: string;
  bookingRef?: string;
  serviceCategory: string;
  billDate: string;
  dueDate: string;
  totalAmount: number;
  amountPaid: number;
  outstandingAmount: number;
  notes: string;
  status: 'Pending' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled';
}

export interface SupplierPayment extends BaseEntity {
  referenceNumber: string;
  supplierId: string;
  supplierName: string;
  billId: string;
  billRef: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  transactionRef: string;
  notes: string;
  status: 'Recorded — Demo' | 'Cancelled';
}

export interface InvoiceLine {
  id: string;
  category: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  taxRate: number;
  lineTotal: number;
  taxAmount: number;
}

export interface Invoice extends BaseEntity {
  referenceNumber: string;
  customerId: string;
  customerName: string;
  bookingId: string;
  bookingRef: string;
  destinationName: string;
  invoiceDate: string;
  dueDate: string;
  lines: InvoiceLine[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  totalAmount: number;
  amountPaid: number;
  creditAdjusted: number;
  outstandingAmount: number;
  paymentTerms: string;
  notes: string;
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled' | 'Credited';
}

export interface Payment extends BaseEntity {
  referenceNumber: string;
  customerId: string;
  customerName: string;
  bookingId: string;
  bookingRef: string;
  invoiceId?: string;
  invoiceRef?: string;
  isDeposit: boolean;
  amount: number;
  paymentDate: string;
  method: string;
  transactionRef: string;
  notes: string;
  status: 'Recorded — Demo' | 'Reversed';
}

export interface Installment extends BaseEntity {
  bookingId: string;
  bookingRef: string;
  customerId: string;
  customerName: string;
  installmentNumber: number;
  label: string;
  dueDate: string;
  scheduledAmount: number;
  paidAmount: number;
  status: 'Upcoming' | 'Due' | 'Overdue' | 'Partially Paid' | 'Paid' | 'Cancelled';
}

export interface CancellationRecord extends BaseEntity {
  referenceNumber: string;
  bookingId: string;
  bookingRef: string;
  customerId: string;
  customerName: string;
  cancellationDate: string;
  reason: string;
  policyLabel: string;
  amountPaid: number;
  supplierCharges: number;
  adminFee: number;
  proposedCredit: number;
  proposedRefund: number;
  notes: string;
  status: 'Requested' | 'Under Review' | 'Approved' | 'Rejected' | 'Cancelled' | 'Closed';
}

export interface Refund extends BaseEntity {
  referenceNumber: string;
  cancellationId?: string;
  bookingId: string;
  bookingRef: string;
  customerId: string;
  customerName: string;
  amount: number;
  refundDate: string;
  method: string;
  reason: string;
  notes: string;
  status: 'Requested' | 'Under Review' | 'Approved' | 'Recorded — Demo' | 'Rejected' | 'Closed';
}

export interface Expense extends BaseEntity {
  referenceNumber: string;
  category: string;
  bookingId?: string;
  bookingRef?: string;
  isDirectBookingExpense: boolean;
  date: string;
  description: string;
  amount: number;
  payee: string;
  paymentMethod: string;
  receiptRef: string;
  notes: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Paid' | 'Cancelled';
}

export interface SalesTarget extends BaseEntity {
  employeeId: string;
  employeeName: string;
  period: string;
  leadTarget: number;
  bookingTarget: number;
  salesValueTarget: number;
  collectionTarget: number;
  status: 'Active' | 'Closed';
}

export interface CommissionRule {
  id: string;
  name: string;
  basis:
    | 'Fixed Per Booking'
    | 'Percent of Sales'
    | 'Percent of Gross Profit'
    | 'Percent of Collected';
  value: number;
  minBookingValue: number;
  isActive: boolean;
}

export interface CommissionRecord extends BaseEntity {
  referenceNumber: string;
  employeeId: string;
  employeeName: string;
  bookingId: string;
  bookingRef: string;
  ruleName: string;
  basisAmount: number;
  commissionAmount: number;
  period: string;
  notes: string;
  status: 'Estimated' | 'Pending Approval' | 'Approved' | 'Recorded Paid — Demo' | 'Cancelled';
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  branchId: string;
  date: string;
  checkIn: string;
  checkOut: string;
  shift: string;
  status: 'Present' | 'Absent' | 'Half Day' | 'Approved Leave' | 'Weekly Off' | 'Holiday';
  notes: string;
}

export interface LeaveRequest extends BaseEntity {
  employeeId: string;
  employeeName: string;
  leaveType: 'Casual Leave' | 'Sick Leave' | 'Earned Leave' | 'Unpaid Leave';
  startDate: string;
  endDate: string;
  reason: string;
  reviewerName: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
}

export interface PayrollRecord extends BaseEntity {
  referenceNumber: string;
  employeeId: string;
  employeeName: string;
  department: string;
  period: string;
  basicSalary: number;
  allowances: number;
  approvedCommissions: number;
  deductions: number;
  grossPay: number;
  netPay: number;
  status: 'Draft' | 'Approved' | 'Paid — Demo';
}

export interface CustomerFeedback extends BaseEntity {
  referenceNumber: string;
  customerId: string;
  customerName: string;
  bookingId: string;
  bookingRef: string;
  category: string;
  rating: number;
  feedbackText: string;
  assignedEmployeeId: string;
  resolutionNotes: string;
  status: 'Open' | 'Assigned' | 'Under Review' | 'Resolved' | 'Closed';
}

export interface AppNotification {
  id: string;
  dedupeKey: string;
  category: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  link?: string;
  isRead: boolean;
  isDismissed: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  branchId: string;
  module: string;
  action: string;
  relatedRef: string;
  userName: string;
  userRole: string;
  description: string;
}

export interface AppSettings {
  id: string;
  currency: string;
  locale: string;
  timezone: string;
  dateFormat: string;
  defaultTaxRate: number;
  defaultDepositPercent: number;
  minMarginThreshold: number;
  approvalDiscountPercent: number;
  quotationValidityDays: number;
  exchangeRates: Record<string, number>;
  prefixes: Record<string, string>;
  compactTables: boolean;
  updatedAt: string;
}

export interface ReferenceCounter {
  key: string;
  prefix: string;
  year: number;
  lastNumber: number;
}
