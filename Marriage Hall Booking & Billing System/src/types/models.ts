// Core domain entity types for Poeage Marriage Hall Booking & Billing System.
// All monetary values are stored in INTEGER PAISE (₹1 = 100 paise).

export interface BaseEntity {
  id: string;
  refNo: string;
  branchId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  archivedAt?: string | null;
}

export type FunctionCategory =
  | 'Wedding'
  | 'Wedding Reception'
  | 'Engagement'
  | 'Muhurtham'
  | 'Seemantham'
  | 'Naming Ceremony'
  | 'Ayush Homam'
  | 'Birthday Celebration'
  | 'Anniversary'
  | 'Family Gathering'
  | 'Corporate Function'
  | 'Religious Function'
  | 'Educational Event'
  | 'Community Event'
  | 'Exhibition'
  | 'Other Private Function';

export type BookingSession =
  | 'Full Day'
  | 'Morning Session'
  | 'Evening Session'
  | 'Half Day'
  | 'Overnight'
  | 'Multi-Day';

export type BookingStatus =
  | 'Draft'
  | 'Tentative Hold'
  | 'Awaiting Advance'
  | 'Confirmed'
  | 'Preparation in Progress'
  | 'Ready for Handover'
  | 'Checked In'
  | 'Function in Progress'
  | 'Checked Out'
  | 'Completed'
  | 'Cancelled'
  | 'Archived';

export type PaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Refunded';

export type PaymentMethod =
  | 'Cash Recorded'
  | 'UPI Recorded'
  | 'Bank Transfer Recorded'
  | 'Cheque Recorded'
  | 'Card Payment Recorded'
  | 'Other Recorded Method';

export interface Branch extends BaseEntity {
  name: string;
  city: string;
  state: string;
  address: string;
  phone: string;
  email: string;
  managerName: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface Hall extends BaseEntity {
  name: string;
  category: string;
  location: string;
  floorAreaSqFt: number;
  seatingCapacity: number;
  diningCapacity: number;
  floatingCapacity: number;
  guestRoomCount: number;
  dressingRoomCount: number;
  kitchenAvailable: boolean;
  stageDimensions: string;
  airConditioned: boolean;
  generatorAvailable: boolean;
  parkingCapacity: number;
  liftAvailable: boolean;
  accessible: boolean;
  soundSystem: boolean;
  furnitureIncluded: boolean;
  openingTime: string;
  closingTime: string;
  setupBufferMinutes: number;
  cleaningBufferMinutes: number;
  baseRentalPaise: number;
  extraHourRatePaise: number;
  description: string;
  notes?: string;
  status: 'Active' | 'Temporarily Unavailable' | 'Under Maintenance' | 'Closed' | 'Archived';
}

export interface Facility extends BaseEntity {
  hallId: string;
  name: string;
  category: string;
  usageType: 'Exclusive' | 'Shared';
  capacity: number;
  includedInBase: boolean;
  additionalChargePaise: number;
  setupBufferMinutes: number;
  cleaningBufferMinutes: number;
  condition: 'Good' | 'Fair' | 'Maintenance Required';
  status: 'Available' | 'Occupied' | 'Maintenance' | 'Unavailable';
  notes?: string;
}

export interface BookingPackage extends BaseEntity {
  name: string;
  applicableHallIds: string[];
  functionCategories: FunctionCategory[];
  sessionType: BookingSession;
  includedHours: number;
  includedFacilityNames: string[];
  includedServices: string[];
  includedGuestRooms: number;
  basePricePaise: number;
  extraHourRatePaise: number;
  taxPercent: number;
  terms: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface HallTariff extends BaseEntity {
  hallId: string;
  name: string;
  tariffType: string;
  effectiveFrom: string;
  effectiveTo: string;
  applicableDays: 'All' | 'Weekday' | 'Weekend';
  sessionType: BookingSession;
  baseRentalPaise: number;
  extraHourRatePaise: number;
  minHours: number;
  maxHours: number;
  taxPercent: number;
  priority: number;
  status: 'Active' | 'Inactive';
}

export interface SpecialDate extends BaseEntity {
  date: string;
  category:
    | 'Owner-Configured Muhurtham Date'
    | 'High-Demand Date'
    | 'Wedding Season'
    | 'Festival Holiday'
    | 'Public Holiday'
    | 'Special Tariff Date'
    | 'Hall Closure'
    | 'Maintenance Period';
  label: string;
  hallIds: string[];
  pricingMultiplier: number;
  overrideRatePaise?: number;
  demandLevel: 'High' | 'Very High' | 'Normal' | 'Blocked';
  notes?: string;
  status: 'Active' | 'Archived';
}

export interface Customer extends BaseEntity {
  name: string;
  type: 'Individual' | 'Family' | 'Business' | 'Institution' | 'Wedding Planner' | 'Event Organizer';
  contactPerson: string;
  phone: string;
  alternatePhone?: string;
  email: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  taxRef?: string;
  preferredMethod: 'Phone' | 'Email' | 'In Person' | 'SMS';
  notes?: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface Enquiry extends BaseEntity {
  customerId?: string;
  customerName: string;
  phone: string;
  email?: string;
  city: string;
  functionType: FunctionCategory;
  proposedDate: string;
  session: BookingSession;
  expectedGuests: number;
  preferredHallId: string;
  budgetPaise: number;
  guestRoomsNeeded: number;
  cateringNeeded: boolean;
  decorationNeeded: boolean;
  source: string;
  assignedTo: string;
  nextFollowUpDate?: string;
  remarks?: string;
  convertedBookingId?: string;
  status:
    | 'New'
    | 'Contacted'
    | 'Site Visit Scheduled'
    | 'Availability Checked'
    | 'Quotation Prepared'
    | 'Follow-Up Pending'
    | 'Negotiation'
    | 'Tentative Hold'
    | 'Converted'
    | 'Lost'
    | 'Archived';
}

export interface FollowUp extends BaseEntity {
  enquiryId?: string;
  customerId?: string;
  customerName: string;
  type: string;
  scheduledDate: string;
  scheduledTime: string;
  assignedTo: string;
  contactMethod: 'Phone' | 'In Person' | 'Email';
  purpose: string;
  outcome?: string;
  nextFollowUpDate?: string;
  notes?: string;
  status: 'Scheduled' | 'Completed' | 'Rescheduled' | 'Overdue' | 'Cancelled';
}

export interface Quotation extends BaseEntity {
  version: number;
  enquiryId?: string;
  customerId: string;
  customerName: string;
  hallId: string;
  packageId?: string;
  functionType: FunctionCategory;
  functionDate: string;
  session: BookingSession;
  expectedGuests: number;
  issueDate: string;
  validUntil: string;
  rentalAmountPaise: number;
  packageAmountPaise: number;
  roomChargesPaise: number;
  decorationChargesPaise: number;
  utilityChargesPaise: number;
  discountPaise: number;
  taxPercent: number;
  taxAmountPaise: number;
  totalPaise: number;
  advanceRequiredPaise: number;
  depositRequiredPaise: number;
  terms: string;
  convertedBookingId?: string;
  status: 'Draft' | 'Internal Review' | 'Ready' | 'Shared Manually' | 'Approved' | 'Rejected' | 'Expired' | 'Converted';
}

export interface Booking extends BaseEntity {
  customerId: string;
  customerName: string;
  enquiryId?: string;
  quotationId?: string;
  hallId: string;
  packageId?: string;
  packageName?: string;
  functionName: string;
  functionType: FunctionCategory;
  brideName?: string;
  groomName?: string;
  session: BookingSession;
  functionDate: string; // YYYY-MM-DD
  setupStart: string; // ISO DateTime
  handoverAt: string; // ISO DateTime
  functionStart: string; // ISO DateTime
  functionEnd: string; // ISO DateTime
  checkoutAt: string; // ISO DateTime
  cleaningEnd: string; // ISO DateTime
  expectedGuests: number;
  assignedManager: string;
  // Pricing snapshot (in paise)
  rentalAmountPaise: number;
  packageAmountPaise: number;
  servicesAmountPaise: number;
  extraHoursPaise: number;
  discountPaise: number;
  taxPercent: number;
  taxAmountPaise: number;
  totalPaise: number;
  requiredAdvancePaise: number;
  requiredDepositPaise: number;
  // Computed/cached financial display fields updated by repository transactions
  recordedAdvancePaise: number;
  paidAmountPaise: number;
  balancePaise: number;
  paymentStatus: PaymentStatus;
  readinessScore: number;
  notes?: string;
  status: BookingStatus;
  version: number;
}

export interface BookingHold extends BaseEntity {
  bookingId?: string;
  customerId: string;
  customerName: string;
  enquiryId?: string;
  hallId: string;
  functionType: FunctionCategory;
  functionDate: string;
  session: BookingSession;
  intervalStart: string;
  intervalEnd: string;
  createdAtISO: string;
  expiresAt: string;
  quotationValuePaise: number;
  advanceRequiredPaise: number;
  assignedTo: string;
  notes?: string;
  status: 'Active Hold' | 'Awaiting Advance' | 'Extended' | 'Expired' | 'Converted' | 'Released' | 'Cancelled';
}

export interface BookingAgreement extends BaseEntity {
  bookingId: string;
  customerName: string;
  hallName: string;
  functionDate: string;
  version: number;
  totalPaise: number;
  advanceRequiredPaise: number;
  depositRequiredPaise: number;
  cancellationTerms: string;
  handoverTerms: string;
  notes?: string;
  status: 'Draft' | 'Prepared' | 'Customer Review' | 'Approval Recorded' | 'Active' | 'Revised' | 'Completed' | 'Cancelled';
}

export interface BookingReschedule extends BaseEntity {
  bookingId: string;
  customerName: string;
  previousHallId: string;
  previousDate: string;
  proposedHallId: string;
  proposedDate: string;
  proposedSession: BookingSession;
  reason: string;
  priceDiffPaise: number;
  status: 'Requested' | 'Approved' | 'Rejected' | 'Completed';
}

export interface BookingCancellation extends BaseEntity {
  bookingId: string;
  customerName: string;
  requestedDate: string;
  effectiveDate: string;
  reason: string;
  originalAmountPaise: number;
  recordedPaymentsPaise: number;
  cancellationFeePaise: number;
  refundableAmountPaise: number;
  depositBalancePaise: number;
  status: 'Requested' | 'Pending Review' | 'Approved' | 'Rejected' | 'Cancelled' | 'Settlement Pending' | 'Settled';
}

export interface BookingPaymentMilestone extends BaseEntity {
  bookingId: string;
  name: string;
  percent: number;
  amountPaise: number;
  dueDate: string;
  paidPaise: number;
  balancePaise: number;
  requiredBefore?: string;
  status: 'Pending' | 'Partially Fulfilled' | 'Fulfilled' | 'Overdue' | 'Cancelled';
}

export interface GuestRoom extends BaseEntity {
  hallId: string;
  roomNumber: string;
  name: string;
  floor: string;
  category:
    | 'Bridal Suite'
    | 'Groom Suite'
    | 'Deluxe Guest Room'
    | 'Standard AC Room'
    | 'Standard Non-AC Room'
    | 'Family Room'
    | 'Staff Accommodation';
  bedCapacity: number;
  maxOccupancy: number;
  airConditioned: boolean;
  defaultRatePaise: number;
  extraBedRatePaise: number;
  cleaningBufferMinutes: number;
  status: 'Available' | 'Reserved' | 'Occupied' | 'Cleaning' | 'Under Maintenance' | 'Out of Service';
}

export interface RoomReservation extends BaseEntity {
  bookingId: string;
  roomId: string;
  guestGroupName: string;
  occupants: number;
  checkIn: string;
  checkOut: string;
  includedInPackage: boolean;
  ratePaise: number;
  extraBedCount: number;
  extraChargesPaise: number;
  notes?: string;
  status: 'Requested' | 'Reserved' | 'Checked In' | 'Checked Out' | 'Cancelled';
}

export interface GuestGroup extends BaseEntity {
  bookingId: string;
  groupName: string;
  coordinatorName: string;
  estimatedGuests: number;
  confirmedGuests: number;
  arrivalSchedule: string;
  diningArrangement: string;
  parkingNeeded: number;
  notes?: string;
  status: 'Planned' | 'Arrived' | 'Departed';
}

export interface ParkingArea extends BaseEntity {
  hallId: string;
  name: string;
  vehicleType: 'Two-Wheeler' | 'Car' | 'Van' | 'Mini Bus' | 'Bus' | 'Service Vehicle';
  capacity: number;
  reservedCount: number;
  allocationType: 'Shared' | 'Exclusive';
  status: 'Available' | 'Full' | 'Maintenance';
}

export interface FunctionChecklistItem extends BaseEntity {
  bookingId: string;
  hallId: string;
  title: string;
  category: string;
  assignedTo: string;
  dueDate: string;
  dueTime: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  mandatory: boolean;
  weight: number;
  notes?: string;
  status: 'Pending' | 'Assigned' | 'In Progress' | 'Waiting' | 'Completed' | 'Blocked' | 'Cancelled';
}

export interface DecorationAssignment extends BaseEntity {
  bookingId: string;
  hallId: string;
  category: string;
  designName: string;
  providerName: string;
  includedInPackage: boolean;
  setupDate: string;
  quotedPaise: number;
  approvedPaise: number;
  notes?: string;
  status: 'Requested' | 'Quotation Pending' | 'Design Review' | 'Approved' | 'Vendor Confirmed Internally' | 'Setup in Progress' | 'Completed' | 'Removed' | 'Cancelled';
}

export interface CateringArrangement extends BaseEntity {
  bookingId: string;
  hallId: string;
  model: 'In-House Catering' | 'External Caterer' | 'Customer-Arranged Catering' | 'Kitchen Rental Only';
  catererName: string;
  mealType: string;
  serviceDate: string;
  expectedPlates: number;
  confirmedPlates: number;
  actualServedPlates?: number;
  perPlateRatePaise: number;
  fixedFeePaise: number;
  includedInPackage: boolean;
  totalBillablePaise: number;
  menuNotes?: string;
  status: 'Requested' | 'Menu Discussion' | 'Approved' | 'Scheduled' | 'Preparation' | 'Service in Progress' | 'Completed' | 'Cancelled';
}

export interface ServiceCatalogueItem extends BaseEntity {
  name: string;
  category: string;
  billingUnit: 'Per Hour' | 'Per Day' | 'Per Session' | 'Per Unit' | 'Per Room' | 'Per Plate' | 'Per kWh' | 'Fixed Charge';
  defaultRatePaise: number;
  taxPercent: number;
  status: 'Active' | 'Inactive';
}

export interface BookingService extends BaseEntity {
  bookingId: string;
  serviceName: string;
  category: string;
  quantity: number;
  includedQty: number;
  chargeableQty: number;
  unitRatePaise: number;
  discountPaise: number;
  taxPercent: number;
  totalPaise: number;
  invoiced: boolean;
  status: 'Approved' | 'Pending' | 'Delivered' | 'Cancelled';
}

export interface Equipment extends BaseEntity {
  hallId: string;
  name: string;
  category: 'Furniture' | 'Dining and Serving' | 'Kitchen' | 'Electrical and Audio' | 'General Facilities';
  trackingType: 'Quantity' | 'Serialized' | 'Consumable';
  totalQty: number;
  serviceableQty: number;
  reservedQty: number;
  issuedQty: number;
  damagedQty: number;
  maintenanceQty: number;
  minStock: number;
  unit: string;
  rentalRatePaise: number;
  purchaseCostPaise: number;
  status: 'Active' | 'Low Stock' | 'Maintenance' | 'Archived';
}

export interface EquipmentAllocation extends BaseEntity {
  bookingId: string;
  hallId: string;
  equipmentId: string;
  equipmentName: string;
  requiredQty: number;
  issuedQty: number;
  returnedQty: number;
  damagedQty: number;
  missingQty: number;
  assignedTo: string;
  ratePaise: number;
  notes?: string;
  status: 'Requested' | 'Reserved' | 'Issued' | 'Partially Returned' | 'Returned' | 'Discrepancy' | 'Cancelled';
}

export interface KitchenConsumable extends BaseEntity {
  hallId: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minStock: number;
  unitCostPaise: number;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
}

export interface UtilityMeter extends BaseEntity {
  hallId: string;
  meterType: 'Hall Electricity Meter' | 'Dining Hall Electricity Meter' | 'Air-Conditioning Meter' | 'Generator Usage Meter' | 'Water Meter';
  unit: string;
  currentReading: number;
  ratePerUnitPaise: number;
  status: 'Active' | 'Maintenance' | 'Replaced';
}

export interface UtilityReading extends BaseEntity {
  bookingId: string;
  hallId: string;
  meterId: string;
  meterType: string;
  openingReading: number;
  closingReading: number;
  includedUnits: number;
  consumedUnits: number;
  chargeableUnits: number;
  ratePerUnitPaise: number;
  totalChargePaise: number;
  recordedBy: string;
  invoiced: boolean;
  notes?: string;
  status: 'Opening Recorded' | 'Closed' | 'Invoiced';
}

export interface MaintenanceRecord extends BaseEntity {
  hallId: string;
  equipmentId?: string;
  targetName: string;
  category: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  assignedTechnician: string;
  scheduledDate: string;
  estimatedCostPaise: number;
  actualCostPaise: number;
  blocksAvailability: boolean;
  status: 'Reported' | 'Scheduled' | 'In Progress' | 'Awaiting Parts' | 'Completed' | 'Cancelled';
}

export interface HousekeepingTask extends BaseEntity {
  bookingId?: string;
  hallId: string;
  roomId?: string;
  targetName: string;
  category: string;
  assignedStaff: string;
  scheduledDate: string;
  dueTime: string;
  durationMinutes: number;
  notes?: string;
  status: 'Scheduled' | 'Assigned' | 'In Progress' | 'Completed' | 'Inspection Pending' | 'Rework Required' | 'Approved';
}

export interface Vendor extends BaseEntity {
  name: string;
  category: string;
  city: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  paymentTerms: string;
  rating: number;
  totalBilledPaise: number;
  outstandingPaise: number;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface VendorBooking extends BaseEntity {
  bookingId: string;
  vendorId: string;
  vendorName: string;
  service: string;
  scheduledDate: string;
  agreedAmountPaise: number;
  advancePaidPaise: number;
  coordinator: string;
  status: 'Draft' | 'Requested' | 'Pending Confirmation' | 'Confirmation Recorded' | 'Service in Progress' | 'Delivered' | 'Cancelled';
}

export interface PurchaseOrder extends BaseEntity {
  vendorId: string;
  vendorName: string;
  hallId: string;
  bookingId?: string;
  orderDate: string;
  expectedDelivery: string;
  itemSummary: string;
  quantity: number;
  unitRatePaise: number;
  taxPercent: number;
  totalPaise: number;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered Manually' | 'Partially Received' | 'Received' | 'Closed' | 'Cancelled';
}

export interface Employee extends BaseEntity {
  name: string;
  department: string;
  designation: string;
  hallId: string;
  phone: string;
  joiningDate: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Event-Based';
  defaultShift: 'Morning' | 'Evening' | 'Full Day' | 'Night';
  dailyRatePaise: number;
  status: 'Active' | 'On Leave' | 'Inactive' | 'Archived';
}

export interface DutyAssignment extends BaseEntity {
  employeeId: string;
  employeeName: string;
  bookingId?: string;
  hallId: string;
  dutyCategory: string;
  shiftDate: string;
  shiftStart: string;
  shiftEnd: string;
  breakMinutes: number;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
}

export interface AttendanceRecord extends BaseEntity {
  employeeId: string;
  employeeName: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  breakMinutes: number;
  workingHours: number;
  remarks?: string;
  status: 'Present' | 'Late' | 'Absent' | 'Partial Shift' | 'Leave' | 'Not Marked';
}

export interface StaffPayment extends BaseEntity {
  employeeId: string;
  employeeName: string;
  periodLabel: string;
  bookingId?: string;
  daysWorked: number;
  baseAmountPaise: number;
  allowancePaise: number;
  totalPaise: number;
  paidPaise: number;
  paymentDate?: string;
  paymentMethod?: PaymentMethod;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Partially Recorded' | 'Paid Recorded' | 'Cancelled';
}

export interface Invoice extends BaseEntity {
  bookingId: string;
  customerId: string;
  customerName: string;
  hallId: string;
  invoiceType:
    | 'Booking Advance Invoice'
    | 'Hall Rental Invoice'
    | 'Package Invoice'
    | 'Additional Service Invoice'
    | 'Milestone Invoice'
    | 'Final Function Invoice'
    | 'Cancellation Charge Invoice';
  issueDate: string;
  dueDate: string;
  lineItems: Array<{ description: string; qty: number; ratePaise: number; amountPaise: number; sourceRef?: string }>;
  subtotalPaise: number;
  discountPaise: number;
  taxPercent: number;
  taxAmountPaise: number;
  totalPaise: number;
  paidPaise: number;
  balancePaise: number;
  notes?: string;
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Void';
}

export interface CustomerPayment extends BaseEntity {
  customerId: string;
  customerName: string;
  bookingId?: string;
  invoiceId?: string;
  paymentType: 'Advance' | 'Invoice Payment';
  paymentDate: string;
  amountPaise: number;
  allocatedPaise: number;
  method: PaymentMethod;
  txRef: string;
  receivedBy: string;
  purpose: string;
  notes?: string;
  status: 'Recorded' | 'Partially Allocated' | 'Fully Allocated' | 'Partially Refunded' | 'Refunded' | 'Reversed';
}

export interface SecurityDeposit extends BaseEntity {
  bookingId: string;
  customerId: string;
  customerName: string;
  requiredPaise: number;
  receivedPaise: number;
  deductionsPaise: number;
  refundedPaise: number;
  balancePaise: number;
  receiptDate?: string;
  method?: PaymentMethod;
  purpose: string;
  notes?: string;
  status:
    | 'Not Required'
    | 'Pending Collection'
    | 'Partially Received'
    | 'Held'
    | 'Inspection Pending'
    | 'Settlement Approved'
    | 'Partially Refunded'
    | 'Refunded'
    | 'Closed';
}

export interface RefundRecord extends BaseEntity {
  bookingId: string;
  customerId: string;
  customerName: string;
  category:
    | 'Booking Cancellation Refund'
    | 'Excess Payment Refund'
    | 'Advance Refund'
    | 'Security Deposit Refund'
    | 'Approved Service Adjustment';
  sourceRef: string;
  availablePaise: number;
  requestedPaise: number;
  approvedPaise: number;
  refundDate?: string;
  method?: PaymentMethod;
  txRef?: string;
  reason: string;
  status: 'Requested' | 'Under Review' | 'Approved' | 'Rejected' | 'Refund Recorded' | 'Reversed';
}

export interface Expense extends BaseEntity {
  hallId: string;
  bookingId?: string;
  category: string;
  description: string;
  payeeName: string;
  expenseDate: string;
  amountPaise: number;
  method: PaymentMethod;
  sourceDocRef?: string;
  approvalStatus: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Void';
  paymentStatus: 'Unpaid' | 'Partially Recorded' | 'Paid Recorded';
  notes?: string;
  status: 'Active' | 'Void';
}

export interface VendorBill extends BaseEntity {
  vendorId: string;
  vendorName: string;
  hallId: string;
  bookingId?: string;
  poRef?: string;
  billDate: string;
  dueDate: string;
  description: string;
  amountPaise: number;
  taxPercent: number;
  totalPaise: number;
  paidPaise: number;
  balancePaise: number;
  status: 'Draft' | 'Under Review' | 'Approved' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Void';
}

export interface VendorPayment extends BaseEntity {
  vendorId: string;
  vendorName: string;
  billId?: string;
  paymentDate: string;
  amountPaise: number;
  method: PaymentMethod;
  txRef: string;
  notes?: string;
  status: 'Recorded' | 'Reversed';
}

export interface HandoverRecord extends BaseEntity {
  bookingId: string;
  hallId: string;
  coordinatorName: string;
  arrivalTime: string;
  handoverTime: string;
  readinessScore: number;
  openingReadingNotes: string;
  exceptionNotes?: string;
  assignedManager: string;
  status: 'Pending' | 'Inspection in Progress' | 'Ready' | 'Handed Over' | 'Exception Recorded';
}

export interface CheckoutRecord extends BaseEntity {
  bookingId: string;
  hallId: string;
  actualEndTime: string;
  checkoutTime: string;
  roomsCheckedOut: boolean;
  equipmentReconciled: boolean;
  closingUtilityNotes: string;
  extraHours: number;
  damageNotes?: string;
  damageChargePaise: number;
  managerNotes?: string;
  status: 'Pending' | 'Inspection in Progress' | 'Settlement Pending' | 'Completed';
}

export interface DocumentRecord extends BaseEntity {
  name: string;
  category: string;
  bookingId?: string;
  customerId?: string;
  fileType: string;
  sizeBytes: number;
  version: number;
  uploadedBy: string;
  notes?: string;
  status: 'Active' | 'Archived';
}

export interface NotificationItem extends BaseEntity {
  title: string;
  message: string;
  category: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  linkPath?: string;
  read: boolean;
  status: 'Active' | 'Dismissed';
}

export interface ActivityLog extends BaseEntity {
  module: string;
  action: string;
  recordRef: string;
  summary: string;
  userRole: string;
  reason?: string;
  status: 'Logged';
}

export interface SequenceCounter {
  key: string;
  prefix: string;
  year: number;
  value: number;
}

export interface AppSettings {
  id: string; // 'default'
  businessName: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  taxRef: string;
  defaultTaxPercent: number;
  defaultSetupBufferMinutes: number;
  defaultCleaningBufferMinutes: number;
  holdExpiryHours: number;
  defaultAdvancePercent: number;
  defaultDepositPaise: number;
  currency: string;
  timezone: string;
  updatedAt: string;
}
