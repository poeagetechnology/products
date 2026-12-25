import type { PermissionAction, RoleId } from '@/config/roles';

export interface BaseEntity {
  id: string;
  referenceNumber: string;
  branchId: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  archivedAt?: string;
  revision: number;
}

export interface CompanyProfile {
  id: string;
  companyName: string;
  companyType: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  contact: string;
  email: string;
  invoiceDisplayName: string;
  gstPlaceholder: string;
  updatedAt: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  address: string;
  contact: string;
  workingHours: string;
  active: boolean;
  isPrimary?: boolean;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  roleId: RoleId;
  branchId: string;
  active: boolean;
  department: string;
}

export interface Customer extends BaseEntity {
  name: string;
  contact: string;
  alternateContact?: string;
  email: string;
  city: string;
  district: string;
  state: string;
  preferredLanguage: string;
  preferredCategoryId?: string;
  category:
    | 'Individual'
    | 'Family'
    | 'Repeat Customer'
    | 'Corporate Customer'
    | 'Travel Agent'
    | 'Hotel Partner'
    | 'Group Travel Organizer';
  corporateAccountId?: string;
  notes?: string;
  status: 'Active' | 'Archived';
}

export interface CorporateAccount extends BaseEntity {
  companyName: string;
  contactPerson: string;
  contact: string;
  email: string;
  city: string;
  accountManager: string;
  creditLimitPaise: number;
  billingCycle: 'Monthly' | 'Fortnightly' | 'Per-Trip';
  paymentTermsDays: number;
  notes?: string;
  status: 'Active' | 'Suspended' | 'Archived';
}

export interface CorporateContract extends BaseEntity {
  corporateAccountId: string;
  contractType:
    | 'Employee Pickup and Drop'
    | 'Monthly Vehicle Rental'
    | 'Executive Transportation'
    | 'Airport Transfer Contract'
    | 'Corporate Outstation Contract'
    | 'Per-Trip Corporate Rate';
  startDate: string;
  endDate: string;
  monthlyIncludedTrips: number;
  monthlyIncludedKm: number;
  fixedMonthlyPaise: number;
  perKmRatePaise: number;
  perTripRatePaise: number;
  extraKmRatePaise: number;
  billingCycle: 'Monthly' | 'Fortnightly' | 'Per-Trip';
  status: 'Active' | 'Expired' | 'Draft';
  notes?: string;
}

export type EnquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Fare Estimate Prepared'
  | 'Awaiting Confirmation'
  | 'Converted to Booking'
  | 'Lost'
  | 'Closed';

export interface CustomerEnquiry extends BaseEntity {
  customerId?: string;
  customerName: string;
  contact: string;
  pickupCity: string;
  dropCity: string;
  serviceTypeId: string;
  travelDate: string;
  vehicleCategoryId: string;
  passengers: number;
  budgetPaise?: number;
  assignedExecutive: string;
  source:
    | 'Walk-in'
    | 'Phone Enquiry — Demo'
    | 'WhatsApp Enquiry — Demo'
    | 'Website Enquiry — Demo'
    | 'Existing Customer'
    | 'Corporate Client'
    | 'Referral'
    | 'Travel Agent';
  followUpDate: string;
  notes?: string;
  status: EnquiryStatus;
  convertedBookingId?: string;
}

export type FareCalculationMethod =
  | 'distance_based'
  | 'round_trip_daily'
  | 'hourly_package'
  | 'fixed_route'
  | 'multi_city'
  | 'corporate_contract';

export interface ServiceType {
  id: string;
  code: string;
  name: string;
  description: string;
  fareMethod: FareCalculationMethod;
  applicableCategoryIds: string[];
  minChargePaise: number;
  includedKm: number;
  includedHours: number;
  cancellationFeePercent: number;
  active: boolean;
  displayOrder: number;
}

export interface ServiceLocation {
  id: string;
  code: string;
  city: string;
  district: string;
  state: string;
  category: 'City' | 'Airport' | 'Railway Station' | 'Tourist Spot' | 'Interstate';
  pickupEnabled: boolean;
  dropEnabled: boolean;
  branchIds: string[];
  serviceTypeIds: string[];
  active: boolean;
}

export interface RouteRecord {
  id: string;
  code: string;
  origin: string;
  destination: string;
  distanceKm: number;
  estimatedDurationMinutes: number;
  intermediateCities: string[];
  tollEstimatePaise: number;
  permitEstimatePaise: number;
  minFarePaise: number;
  allowReverse: boolean;
  applicableCategoryIds: string[];
  isPopular: boolean;
  notes?: string;
  active: boolean;
  sourceLabel: string;
}

export interface VehicleCategory {
  id: string;
  code: string;
  name: string;
  description: string;
  seatingCapacity: number;
  luggageDescription: string;
  acLabel: string;
  defaultOneWayRatePaise: number;
  defaultRoundTripRatePaise: number;
  driverAllowancePerDayPaise: number;
  minDailyKm: number;
  active: boolean;
  displayOrder: number;
}

export type VehicleStatus =
  | 'Available'
  | 'Reserved'
  | 'Assigned'
  | 'On Trip'
  | 'Maintenance'
  | 'Administratively Blocked'
  | 'Inactive'
  | 'Retired';

export type OwnershipType =
  | 'Company Owned'
  | 'Leased Vehicle'
  | 'Contracted Vehicle'
  | 'Vendor Vehicle';

export interface Vehicle extends BaseEntity {
  fleetId: string;
  vehicleIdentifier: string; // fictional registration-style identifier
  categoryId: string;
  make: string;
  model: string;
  year: number;
  seatingCapacity: number;
  fuelType: 'Diesel' | 'Petrol' | 'CNG' | 'Electric' | 'Hybrid';
  acLabel: string;
  ownershipType: OwnershipType;
  vendorId?: string;
  currentOdometerKm: number;
  operatingCostPerKmPaise: number;
  purchaseDate?: string;
  purchaseAmountPaise?: number;
  currentDriverId?: string;
  status: VehicleStatus;
  notes?: string;
}

export interface DocumentRecord extends BaseEntity {
  entityType: 'driver' | 'vehicle';
  entityId: string;
  entityName: string;
  category: string;
  fictionalRef: string;
  dateRecorded: string;
  renewalDueDate: string;
  status:
    | 'Not Recorded'
    | 'Pending Review'
    | 'Recorded — Demo'
    | 'Approaching Renewal'
    | 'Renewal Due'
    | 'Archived';
  notes?: string;
}

export type DriverEmploymentType =
  | 'Company Employee'
  | 'Contract Driver'
  | 'Independent Partner'
  | 'Vendor Driver';

export type DriverStatus =
  | 'Available'
  | 'Reserved'
  | 'Assigned'
  | 'On Trip'
  | 'Off Duty'
  | 'On Leave'
  | 'Administratively Unavailable'
  | 'Inactive';

export type DriverPaymentModel =
  | 'fixed_trip'
  | 'per_km'
  | 'percentage'
  | 'daily_allowance'
  | 'salaried_incentive';

export interface Driver extends BaseEntity {
  name: string;
  contact: string;
  email: string;
  city: string;
  employmentType: DriverEmploymentType;
  vendorId?: string;
  supportedCategoryIds: string[];
  preferredCategoryId?: string;
  experienceDescription: string;
  preferredAreas: string[];
  shift: 'Morning' | 'Evening' | 'Night' | 'Flexible';
  paymentModel: DriverPaymentModel;
  paymentRatePaise: number; // fixed/perKm/daily or percentage basis points (e.g. 1500 = 15%)
  emergencyContactPlaceholder: string;
  status: DriverStatus;
  notes?: string;
  ratingAvg?: number;
}

export interface Vendor extends BaseEntity {
  companyName: string;
  contactPerson: string;
  contact: string;
  email: string;
  city: string;
  serviceLocations: string[];
  supportedCategoryIds: string[];
  settlementModel: 'fixed' | 'per_km' | 'percentage' | 'fixed_plus_extras';
  commissionPercent: number;
  ratePaise: number;
  paymentTermsDays: number;
  notes?: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface Tariff {
  id: string;
  code: string;
  name: string;
  serviceTypeId: string;
  vehicleCategoryId: string;
  branchId?: string;
  routeId?: string;
  effectiveFrom: string;
  effectiveTo?: string;
  pricingMethod: FareCalculationMethod;
  perKmRatePaise: number;
  fixedFarePaise: number;
  minBillableKm: number;
  minFarePaise: number;
  minDailyKm: number;
  driverAllowancePaise: number;
  extraKmRatePaise: number;
  extraHourRatePaise: number;
  nightChargePaise: number;
  taxRatePercent: number;
  active: boolean;
}

export interface LocalRentalPackage {
  id: string;
  code: string;
  name: string;
  vehicleCategoryId: string;
  includedHours: number;
  includedKm: number;
  packageFarePaise: number;
  extraKmRatePaise: number;
  extraHourRatePaise: number;
  active: boolean;
}

export interface AdditionalChargeRule {
  id: string;
  code: string;
  name: string;
  basis: 'fixed' | 'per_km' | 'per_hour' | 'per_day' | 'percentage';
  amountPaise: number;
  requiresApproval: boolean;
  active: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'fixed' | 'percentage';
  value: number; // paise if fixed, percent (0-100) if percentage
  maxDiscountPaise: number;
  minBookingValuePaise: number;
  validFrom: string;
  validTo: string;
  usageLimit: number;
  usedCount: number;
  active: boolean;
}

export interface FareBreakdownSnapshot {
  tariffId?: string;
  tariffCode?: string;
  pricingMethod: FareCalculationMethod;
  estimatedKm: number;
  billableKm: number;
  rentalDays: number;
  includedKm: number;
  includedHours: number;
  extraKm: number;
  extraHours: number;
  baseFarePaise: number;
  packageFarePaise: number;
  extraKmChargePaise: number;
  extraHourChargePaise: number;
  driverAllowancePaise: number;
  tollEstimatePaise: number;
  parkingEstimatePaise: number;
  permitEstimatePaise: number;
  nightChargePaise: number;
  waitingChargePaise: number;
  otherChargePaise: number;
  subtotalPaise: number;
  discountPaise: number;
  couponCode?: string;
  taxRatePercent: number;
  taxPaise: number;
  totalPaise: number;
  ratePerKmPaise: number;
  sourceLabel: string;
  calculatedAt: string;
}

export interface FareEstimate extends BaseEntity {
  customerId?: string;
  customerName: string;
  serviceTypeId: string;
  vehicleCategoryId: string;
  pickupLocation: string;
  dropLocation: string;
  stops: string[];
  pickupDate: string;
  pickupTime: string;
  returnDate?: string;
  passengers: number;
  estimatedKm: number;
  estimatedHours: number;
  rentalDays: number;
  breakdown: FareBreakdownSnapshot;
  status: 'Draft' | 'Sent — Demo' | 'Converted' | 'Expired';
  convertedBookingId?: string;
  notes?: string;
}

export type BookingStatus =
  | 'Draft'
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Pending Assignment'
  | 'Assigned'
  | 'Trip Started'
  | 'Trip Completed'
  | 'Billing Pending'
  | 'Closed'
  | 'Cancelled'
  | 'No Show';

export type TripProgressStatus =
  | 'Driver Assigned'
  | 'Assignment Accepted — Demo'
  | 'Driver En Route — Demo'
  | 'Driver Arrived — Demo'
  | 'Customer Pickup Recorded'
  | 'Trip Started'
  | 'Trip in Progress — Demo'
  | 'Drop-off Recorded'
  | 'Trip Completed'
  | 'Final Fare Pending'
  | 'Billing Completed';

export interface BookingHistoryItem {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  note: string;
}

export interface Booking extends BaseEntity {
  customerId: string;
  customerName: string;
  customerContact: string;
  corporateAccountId?: string;
  enquiryId?: string;
  estimateId?: string;
  serviceTypeId: string;
  serviceTypeName: string;
  pickupCity: string;
  pickupAddress: string;
  dropCity: string;
  dropAddress: string;
  stops: string[];
  pickupDateTime: string;
  returnDateTime?: string;
  estimatedDurationMinutes: number;
  rentalDays: number;
  passengers: number;
  luggageDescription?: string;
  vehicleCategoryId: string;
  vehicleCategoryName: string;
  acPreference: string;
  routeId?: string;
  estimatedKm: number;
  tariffSnapshot: FareBreakdownSnapshot;
  estimatedFarePaise: number;
  advanceRequiredPaise: number;
  advancePaidPaise: number;
  paymentMethodPreference: PaymentMethod;
  billingArrangement: 'Immediate' | 'Corporate Credit' | 'Pay After Trip';
  source: string;
  bookingExecutive: string;
  priority: 'Standard' | 'High' | 'VIP — Demo';
  assignedDriverId?: string;
  assignedDriverName?: string;
  assignedVehicleId?: string;
  assignedVehicleIdentifier?: string;
  assignedVendorId?: string;
  assignedVendorName?: string;
  tripId?: string;
  status: BookingStatus;
  notes?: string;
  isException?: boolean;
  exceptionReason?: string;
  history: BookingHistoryItem[];
}

export interface TripSegment {
  id: string;
  order: number;
  date: string;
  startCity: string;
  destinationCity: string;
  intermediateStops: string;
  distanceKm: number;
  durationMinutes: number;
  overnightLocation?: string;
  notes?: string;
}

export interface TripItinerary extends BaseEntity {
  bookingId?: string;
  customerId: string;
  customerName: string;
  startingCity: string;
  startDate: string;
  endDate: string;
  vehicleCategoryId: string;
  driverId?: string;
  plannedDays: number;
  totalDistanceKm: number;
  estimatedFarePaise: number;
  segments: TripSegment[];
  status: 'Draft' | 'Confirmed' | 'Completed';
  notes?: string;
}

export interface Assignment extends BaseEntity {
  bookingId: string;
  bookingRef: string;
  driverId?: string;
  driverName?: string;
  vehicleId?: string;
  vehicleIdentifier?: string;
  vendorId?: string;
  vendorName?: string;
  startDateTime: string;
  endDateTime: string;
  pickupCity: string;
  dropCity: string;
  agreedVendorFarePaise?: number;
  status:
    | 'Proposed'
    | 'Assigned'
    | 'Accepted — Demo'
    | 'Reassignment Required'
    | 'In Progress'
    | 'Completed'
    | 'Cancelled';
  notes?: string;
}

export interface TripStatusEntry {
  status: TripProgressStatus;
  timestamp: string;
  actor: string;
  note?: string;
}

export interface Trip extends BaseEntity {
  bookingId: string;
  bookingRef: string;
  customerId: string;
  customerName: string;
  serviceTypeId: string;
  serviceTypeName: string;
  pickupCity: string;
  dropCity: string;
  scheduledStart: string;
  scheduledEnd: string;
  actualStart?: string;
  actualEnd?: string;
  driverId?: string;
  driverName?: string;
  vehicleId?: string;
  vehicleIdentifier?: string;
  vendorId?: string;
  vendorName?: string;
  startOdometerKm?: number;
  endOdometerKm?: number;
  recordedDistanceKm: number;
  recordedDurationMinutes: number;
  waitingMinutes: number;
  tollPaise: number;
  parkingPaise: number;
  permitPaise: number;
  otherExtraPaise: number;
  driverAllowancePaise: number;
  estimatedFarePaise: number;
  finalFarePaise: number;
  finalNetFarePaise: number;
  finalTaxPaise: number;
  finalizedAt?: string;
  invoiceId?: string;
  progressStatus: TripProgressStatus;
  statusHistory: TripStatusEntry[];
  hasException?: boolean;
  exceptionNote?: string;
  notes?: string;
}

export interface TripSheet extends BaseEntity {
  tripId: string;
  tripRef: string;
  bookingId: string;
  bookingRef: string;
  driverId?: string;
  driverName?: string;
  vehicleId?: string;
  vehicleIdentifier?: string;
  startDateTime: string;
  endDateTime?: string;
  startOdometerKm: number;
  endOdometerKm?: number;
  recordedDistanceKm: number;
  recordedHours: number;
  waitingMinutes: number;
  tollPaise: number;
  parkingPaise: number;
  permitPaise: number;
  fuelExpensePaise: number;
  driverAllowancePaise: number;
  routeSummary: string;
  status: 'Active' | 'Completed' | 'Verified';
  notes?: string;
}

export interface OdometerRecord extends BaseEntity {
  vehicleId: string;
  vehicleIdentifier: string;
  tripId?: string;
  readingKm: number;
  previousReadingKm: number;
  type: 'Trip Start' | 'Trip End' | 'Fuel Fill' | 'Maintenance' | 'Correction';
  recordedDate: string;
  notes?: string;
}

export interface FuelRecord extends BaseEntity {
  vehicleId: string;
  vehicleIdentifier: string;
  driverId?: string;
  driverName?: string;
  tripId?: string;
  fuelDate: string;
  fuelType: 'Diesel' | 'Petrol' | 'CNG' | 'Electric';
  quantityLiters: number;
  unitPricePaise: number;
  totalAmountPaise: number;
  odometerKm: number;
  fullTank: boolean;
  stationPlaceholder: string;
  receiptRef: string;
  notes?: string;
}

export interface MaintenanceRecord extends BaseEntity {
  vehicleId: string;
  vehicleIdentifier: string;
  category:
    | 'Routine Service'
    | 'Engine Service'
    | 'Tyre Replacement'
    | 'Brake Service'
    | 'Electrical Work'
    | 'Air Conditioning'
    | 'Battery Replacement'
    | 'General Repair'
    | 'Administrative Inspection Record';
  issueDescription: string;
  odometerKm: number;
  workshopName: string;
  startDate: string;
  expectedCompletionDate: string;
  completedDate?: string;
  estimatedCostPaise: number;
  finalCostPaise: number;
  blockVehicle: boolean;
  status:
    | 'Requested'
    | 'Scheduled'
    | 'In Progress'
    | 'Awaiting Parts'
    | 'Completed'
    | 'Closed'
    | 'Cancelled';
  notes?: string;
}

export interface InvoiceLine {
  id: string;
  description: string;
  quantity: number;
  unitPricePaise: number;
  discountPaise: number;
  amountPaise: number;
}

export interface Invoice extends BaseEntity {
  customerId: string;
  customerName: string;
  bookingId?: string;
  bookingRef?: string;
  tripId?: string;
  tripRef?: string;
  serviceTypeName: string;
  invoiceDate: string;
  dueDate: string;
  lines: InvoiceLine[];
  subtotalPaise: number;
  discountPaise: number;
  taxRatePercent: number;
  taxPaise: number;
  totalPaise: number;
  paidPaise: number;
  creditPaise: number;
  outstandingPaise: number;
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled' | 'Credited';
  notes?: string;
}

export type PaymentMethod =
  | 'Cash — Demo'
  | 'UPI — Simulated'
  | 'Card — Simulated'
  | 'Bank Transfer — Simulated'
  | 'Customer Advance'
  | 'Corporate Credit';

export interface Payment extends BaseEntity {
  customerId: string;
  customerName: string;
  bookingId?: string;
  bookingRef?: string;
  invoiceId?: string;
  invoiceRef?: string;
  amountPaise: number;
  paymentDate: string;
  method: PaymentMethod;
  collectedBy: string;
  collectedByDriverId?: string;
  isAdvance?: boolean;
  transactionRef: string;
  notes?: string;
  status: 'Recorded — Demo' | 'Allocated' | 'Refunded';
}

export interface Refund extends BaseEntity {
  customerId: string;
  customerName: string;
  bookingId: string;
  bookingRef: string;
  invoiceId?: string;
  cancellationReason: string;
  recordedPaymentPaise: number;
  cancellationChargePaise: number;
  refundAmountPaise: number;
  requestDate: string;
  status: 'Requested' | 'Under Review' | 'Approved' | 'Recorded — Demo' | 'Rejected' | 'Closed';
  notes?: string;
}

export interface DriverSettlement extends BaseEntity {
  driverId: string;
  driverName: string;
  tripId?: string;
  tripRef?: string;
  periodStart: string;
  periodEnd: string;
  paymentModel: DriverPaymentModel;
  eligibleBasePaise: number;
  earningsPaise: number;
  reimbursementsPaise: number;
  advancesAllocatedPaise: number;
  deductionsPaise: number;
  netPayablePaise: number;
  paidPaise: number;
  status: 'Estimated' | 'Pending Review' | 'Approved' | 'Partially Paid' | 'Recorded Paid — Demo' | 'Cancelled';
  notes?: string;
}

export interface VendorSettlement extends BaseEntity {
  vendorId: string;
  vendorName: string;
  tripId?: string;
  tripRef?: string;
  periodStart: string;
  periodEnd: string;
  agreedFarePaise: number;
  approvedExtrasPaise: number;
  commissionDeductionPaise: number;
  netPayablePaise: number;
  paidPaise: number;
  status: 'Estimated' | 'Pending Review' | 'Approved' | 'Partially Paid' | 'Recorded Paid — Demo' | 'Cancelled';
  notes?: string;
}

export interface CashHandover extends BaseEntity {
  driverId: string;
  driverName: string;
  tripId?: string;
  tripRef?: string;
  paymentId?: string;
  paymentRef?: string;
  collectedAmountPaise: number;
  approvedExpenseAdjPaise: number;
  expectedHandoverPaise: number;
  handedOverPaise: number;
  variancePaise: number;
  handoverDate: string;
  receivedBy: string;
  status: 'Pending' | 'Partially Reconciled' | 'Reconciled';
  notes?: string;
}

export interface Expense extends BaseEntity {
  scope: 'Trip' | 'General';
  category:
    | 'Fuel'
    | 'Toll'
    | 'Parking'
    | 'Permit'
    | 'Driver Allowance'
    | 'Vehicle Maintenance'
    | 'Insurance Administration'
    | 'Office Rent'
    | 'Salaries'
    | 'Marketing'
    | 'Vendor Services'
    | 'Communication'
    | 'Other Operating Expenses';
  bookingId?: string;
  tripId?: string;
  driverId?: string;
  vehicleId?: string;
  vendorId?: string;
  expenseDate: string;
  amountPaise: number;
  paymentMethod: PaymentMethod;
  receiptRef: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Paid' | 'Cancelled';
  notes?: string;
}

export interface SupportTicket extends BaseEntity {
  customerId?: string;
  customerName: string;
  bookingId?: string;
  bookingRef?: string;
  tripId?: string;
  category:
    | 'Booking Modification'
    | 'Driver Reassignment'
    | 'Vehicle Reassignment'
    | 'Pickup Coordination'
    | 'Fare Clarification'
    | 'Payment Query'
    | 'Cancellation'
    | 'Lost Item'
    | 'General Customer Complaint'
    | 'Administrative Incident Record';
  description: string;
  assignedEmployee: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  dueDate: string;
  resolutionNotes?: string;
  status: 'Open' | 'Assigned' | 'In Progress' | 'Awaiting Information' | 'Resolved' | 'Closed';
}

export interface Employee extends BaseEntity {
  name: string;
  designation: string;
  department:
    | 'Booking'
    | 'Dispatch'
    | 'Operations'
    | 'Fleet'
    | 'Driver Coordination'
    | 'Vendor Management'
    | 'Finance'
    | 'Customer Support'
    | 'Administration';
  employmentType: 'Full-Time' | 'Contract' | 'Part-Time';
  joiningDate: string;
  contact: string;
  email: string;
  shift: 'Morning' | 'Evening' | 'Night' | 'General';
  basicSalaryPaise: number;
  allowancesPaise: number;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface AttendanceRecord {
  id: string;
  personType: 'employee' | 'driver';
  personId: string;
  personName: string;
  branchId: string;
  date: string;
  shift: string;
  checkIn?: string;
  checkOut?: string;
  status: 'Present' | 'Absent' | 'Half Day' | 'Approved Leave' | 'Weekly Off' | 'Holiday' | 'Not Recorded';
  notes?: string;
}

export interface LeaveRequest extends BaseEntity {
  personType: 'employee' | 'driver';
  personId: string;
  personName: string;
  leaveType: 'Casual Leave' | 'Sick Leave' | 'Planned Leave' | 'Emergency Leave';
  startDate: string;
  endDate: string;
  reason: string;
  reviewer?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
}

export interface PayrollRecord extends BaseEntity {
  employeeId: string;
  employeeName: string;
  department: string;
  month: string; // YYYY-MM
  basicSalaryPaise: number;
  allowancesPaise: number;
  incentivesPaise: number;
  deductionsPaise: number;
  grossPayPaise: number;
  netPayPaise: number;
  status: 'Draft' | 'Approved' | 'Recorded Paid — Demo';
  paidDate?: string;
}

export interface CustomerFeedback extends BaseEntity {
  customerId: string;
  customerName: string;
  tripId?: string;
  tripRef?: string;
  driverId?: string;
  driverName?: string;
  vehicleId?: string;
  rating: number; // 1-5
  category:
    | 'Booking Experience'
    | 'Pickup Coordination'
    | 'Vehicle Comfort'
    | 'Driver Communication'
    | 'Trip Experience'
    | 'Fare Transparency'
    | 'Customer Support'
    | 'Overall Service';
  feedbackText: string;
  reviewer?: string;
  status: 'New' | 'Reviewed' | 'Follow-up Required' | 'Closed';
}

export interface AppNotification {
  id: string;
  dedupeKey: string;
  category:
    | 'Dispatch'
    | 'Trip'
    | 'Fleet'
    | 'Document'
    | 'Finance'
    | 'Support'
    | 'System';
  severity: 'info' | 'warning' | 'danger' | 'success';
  title: string;
  message: string;
  targetRoute: string;
  createdAt: string;
  read: boolean;
  dismissed: boolean;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  branchId: string;
  module: string;
  action: string;
  recordRef: string;
  actor: string;
  description: string;
}

export interface ReferenceCounter {
  key: string;
  prefix: string;
  year?: number;
  seq: number;
  padLength: number;
}

export interface AppSettings {
  id: string;
  currency: 'INR';
  locale: 'en-IN';
  timezone: 'Asia/Kolkata';
  distanceUnit: 'km';
  dateFormat: 'DD/MM/YYYY';
  timeFormat: '12h' | '24h';
  defaultTaxRatePercent: number;
  pickupBufferMinutes: number;
  turnaroundBufferMinutes: number;
  defaultAdvancePercent: number;
  allowConflictOverride: boolean;
  autoGenerateNotifications: boolean;
  customPermissionMatrix?: Record<RoleId, PermissionAction[]>;
  updatedAt: string;
}
