export interface BaseRecord {
  id: string
  ref: string
  branchId: string
  status: string
  createdAt: string
  updatedAt: string
  createdBy: string
  updatedBy: string
  archivedAt?: string | null
}

export interface Branch {
  id: string
  ref: string
  name: string
  city: string
  address: string
  phone: string
  email: string
  managerName: string
  openingHours: string
  status: 'Active' | 'Inactive'
  createdAt: string
}

export interface Studio {
  id: string
  ref: string
  branchId: string
  name: string
  type: 'Main Yoga Hall' | 'Meditation Room' | 'Private Practice Room' | 'Multi-Purpose Hall'
  capacity: number
  facilities: string[]
  accessibility: string[]
  status: 'Active' | 'Maintenance' | 'Inactive'
  createdAt: string
}

export interface DemoUser {
  id: string
  name: string
  role: string
  roleKey: string
  branchId: string
  email: string
  avatarInitials: string
  linkedStudentId?: string
  linkedInstructorId?: string
}

export interface Enquiry extends BaseRecord {
  studentName: string
  phone: string
  email: string
  city: string
  interestedProgram: string
  preferredBatch: string
  experienceLevel: 'Beginner' | 'General' | 'Returning' | 'Senior-Friendly'
  timePreference: 'Morning' | 'Evening' | 'Weekend' | 'Flexible'
  subscriptionInterest: string
  privateSessionInterest: boolean
  trialRequired: boolean
  trialStatus: 'Not Scheduled' | 'Scheduled' | 'Attended' | 'Cancelled'
  source: 'Walk-In' | 'Telephone' | 'Website Reference' | 'Social Media' | 'Student Referral' | 'Corporate Program' | 'Workshop Visit' | 'Other'
  assignedExecutive: string
  nextFollowUp: string
  notes: string
  convertedStudentId?: string
  status: 'New' | 'Contacted' | 'Trial Scheduled' | 'Trial Completed' | 'Subscription Discussion' | 'Awaiting Enrollment' | 'Converted' | 'Lost' | 'Archived'
}

export interface TrialRegistration extends BaseRecord {
  enquiryId?: string
  studentName: string
  studentId?: string
  phone: string
  classOccurrenceId: string
  className: string
  trialType: 'Group Yoga Trial' | 'Beginner Orientation' | 'Meditation Introduction' | 'Private Introductory Session' | 'Studio Visit'
  scheduledDate: string
  startTime: string
  instructorId: string
  feePaise: number
  notes: string
  status: 'Scheduled' | 'Reserved' | 'Checked In' | 'Attended' | 'Follow-Up Required' | 'Converted' | 'Cancelled' | 'No-Show'
}

export type StudentCategory =
  | 'Prospect'
  | 'Trial Student'
  | 'New Student'
  | 'Regular Student'
  | 'Subscription Student'
  | 'Private Session Student'
  | 'Workshop Participant'
  | 'Inactive Student'

export interface Student extends BaseRecord {
  name: string
  phone: string
  email: string
  city: string
  preferredLanguage: 'English' | 'Tamil' | 'Hindi'
  category: StudentCategory
  experienceLevel: 'Beginner' | 'General' | 'Returning' | 'Senior-Friendly'
  preferredClassCategory: string
  preferredTime: 'Morning' | 'Evening' | 'Weekend' | 'Flexible'
  preferredBatchId?: string
  preferredInstructorId?: string
  accessibilityNotes?: string
  referralSource: string
  notes: string
  status: 'Active' | 'Inactive' | 'Frozen' | 'Archived'
}

export interface StudentGroup extends BaseRecord {
  name: string
  description: string
  groupType: 'Batch Cohort' | 'Corporate' | 'Family' | 'Community' | 'Workshop Alumni'
  studentIds: string[]
  coordinatorName: string
  status: 'Active' | 'Archived'
}

export interface StudentFollowUp extends BaseRecord {
  studentId: string
  studentName: string
  subscriptionId?: string
  category:
    | 'Trial Class Follow-Up'
    | 'New Enrollment'
    | 'Subscription Renewal'
    | 'Unused Class Credits'
    | 'Frozen Subscription Resume'
    | 'Inactive Student'
    | 'Workshop Interest'
    | 'Private Session Enquiry'
    | 'Customer Feedback'
  scheduledDate: string
  assignedTo: string
  outcome: string
  nextFollowUp?: string
  notes: string
  status: 'Scheduled' | 'Completed' | 'Rescheduled' | 'Overdue' | 'Cancelled'
}

export interface Referral extends BaseRecord {
  referringStudentId: string
  referringStudentName: string
  referredStudentName: string
  referredStudentId?: string
  referralDate: string
  enrollmentSubscriptionId?: string
  benefitType: 'Class Credit' | 'Discount Coupon' | 'Workshop Credit'
  benefitValuePaise: number
  benefitCredits: number
  status: 'Pending' | 'Approved' | 'Rewarded' | 'Cancelled'
}

export type SubscriptionModel =
  | 'fixed_batch'
  | 'credit_based'
  | 'unlimited'
  | 'drop_in'
  | 'private_package'
  | 'family'
  | 'corporate'

export interface SubscriptionPlan {
  id: string
  ref: string
  name: string
  code: string
  description: string
  category: string
  model: SubscriptionModel
  durationValue: number
  durationUnit: 'days' | 'months' | 'years'
  pricePaise: number
  taxRatePercent: number
  eligibleBranchIds: string[]
  eligibleClassCategories: string[]
  classCredits: number
  creditRefreshFrequency: 'once' | 'monthly' | 'none'
  maxConcurrentReservations: number
  makeupAllowance: number
  freezeEligible: boolean
  maxFreezeDays: number
  familyLimit: number
  carryForwardCredits: boolean
  renewalPolicy: string
  cancellationPolicy: string
  status: 'Active' | 'Archived'
  createdAt: string
}

export type SubscriptionStatus =
  | 'Draft'
  | 'Pending Payment'
  | 'Scheduled Activation'
  | 'Active'
  | 'Frozen'
  | 'Expired'
  | 'Cancelled'

export interface Subscription extends BaseRecord {
  studentId: string
  studentName: string
  planId: string
  planSnapshot: SubscriptionPlan
  batchId?: string
  activationDate: string // inclusive YYYY-MM-DD
  expiryDate: string // exclusive YYYY-MM-DD
  totalCredits: number
  usedCredits: number
  reservedCredits: number
  makeupRemaining: number
  freezeDaysUsed: number
  beneficiaryStudentIds: string[]
  invoiceId?: string
  paymentStatus: 'Paid' | 'Partially Paid' | 'Pending' | 'Waived'
  autoRenewalReminder: boolean
  previousSubscriptionId?: string
  status: SubscriptionStatus
}

export interface SubscriptionRenewal extends BaseRecord {
  subscriptionId: string
  studentId: string
  studentName: string
  currentPlanName: string
  proposedPlanId: string
  proposedPlanName: string
  expiryDate: string
  unusedCredits: number
  renewalAmountPaise: number
  assignedTo: string
  followUpDate: string
  invoiceId?: string
  newSubscriptionId?: string
  status: 'Expiring Soon' | 'Renewal Discussion' | 'Pending Renewal Payment' | 'Renewed' | 'Expired' | 'Declined'
}

export interface SubscriptionFreeze extends BaseRecord {
  subscriptionId: string
  studentId: string
  studentName: string
  startDate: string
  endDate: string
  durationDays: number
  holdBatchSeat: boolean
  reason: string
  extensionApplied: boolean
  approvedBy?: string
  notes: string
  status: 'Requested' | 'Approved' | 'Active' | 'Completed' | 'Rejected' | 'Cancelled'
}

export interface SubscriptionChange extends BaseRecord {
  subscriptionId: string
  studentId: string
  studentName: string
  currentPlanId: string
  currentPlanName: string
  proposedPlanId: string
  proposedPlanName: string
  changeType: 'Immediate Upgrade' | 'Upgrade at Renewal' | 'Downgrade at Renewal' | 'Approved Exceptional Change' | 'Cancellation'
  effectiveDate: string
  adjustmentPaise: number
  refundEligiblePaise: number
  reason: string
  approvedBy?: string
  status: 'Requested' | 'Approved' | 'Applied' | 'Rejected' | 'Cancelled'
}

export interface ClassCreditTransaction extends BaseRecord {
  studentId: string
  studentName: string
  subscriptionId: string
  type:
    | 'Issued'
    | 'Reserved'
    | 'Reservation Released'
    | 'Redeemed'
    | 'Restored'
    | 'Expired'
    | 'Carried Forward'
    | 'Approved Adjustment'
  eligibleCategory: string
  quantity: number // positive for issued/released/restored, negative for reserved/redeemed/expired
  issueDate: string
  expiryDate?: string
  reservationId?: string
  attendanceId?: string
  notes: string
  status: 'Active' | 'Completed' | 'Reversed'
}

export interface YogaClass {
  id: string
  ref: string
  name: string
  category: string
  description: string
  experienceLevel: 'Beginner' | 'All Levels' | 'Gentle' | 'General'
  durationMinutes: number
  prepMinutes: number
  cleaningMinutes: number
  requiredSkill: string
  requiredStudioType: string
  defaultCapacity: number
  creditCost: number
  dropInPricePaise: number
  eligibleBranchIds: string[]
  status: 'Active' | 'Inactive'
}

export interface Batch extends BaseRecord {
  name: string
  yogaClassId: string
  category: string
  instructorId: string
  studioId: string
  startDate: string
  endDate?: string
  daysOfWeek: number[] // 0=Sun..6=Sat
  startTime: string // HH:mm
  durationMinutes: number
  prepMinutes: number
  cleaningMinutes: number
  maxCapacity: number
  fixedSeats: number
  flexibleSeats: number
  enrolledStudentIds: string[]
  notes: string
  status: 'Draft' | 'Active' | 'Temporarily Suspended' | 'Full' | 'Completed' | 'Archived'
}

export interface ClassOccurrence extends BaseRecord {
  batchId?: string
  batchName?: string
  yogaClassId: string
  className: string
  category: string
  mode: 'In-Studio' | 'Online Demonstration' | 'Hybrid Demonstration'
  date: string // YYYY-MM-DD
  startTime: string // HH:mm
  endTime: string // HH:mm
  durationMinutes: number
  instructorId: string
  substituteInstructorId?: string
  studioId: string
  capacity: number
  reservedCount: number
  checkedInCount: number
  waitlistCount: number
  onlineCapacity?: number
  demoSessionRef?: string
  notes: string
  status: 'Upcoming' | 'Registration Open' | 'Ready to Start' | 'In Progress' | 'Completed' | 'Cancelled'
  cancellationReason?: string
}

export interface ClassReservation extends BaseRecord {
  classOccurrenceId: string
  studentId: string
  studentName: string
  subscriptionId?: string
  eligibilityType: 'Fixed Batch' | 'Class Credit' | 'Unlimited' | 'Drop-In' | 'Make-Up' | 'Trial'
  creditCost: number
  makeupEntitlementId?: string
  reservationDate: string
  notes: string
  status: 'Requested' | 'Reserved' | 'Confirmed' | 'Waitlisted' | 'Checked In' | 'Attended' | 'No-Show' | 'Cancelled'
}

export interface WaitingListEntry extends BaseRecord {
  classOccurrenceId: string
  studentId: string
  studentName: string
  subscriptionId?: string
  queuePosition: number
  requestedAt: string
  promotionDeadline?: string
  status: 'Waiting' | 'Promotion Offered Locally' | 'Confirmation Pending' | 'Promoted' | 'Declined' | 'Expired' | 'Cancelled'
}

export interface ClassAttendance extends BaseRecord {
  classOccurrenceId: string
  reservationId?: string
  studentId: string
  studentName: string
  date: string
  attendanceStatus: 'Expected' | 'Present' | 'Late' | 'Absent' | 'Excused' | 'No-Show' | 'Cancelled'
  creditRedeemed: boolean
  notes: string
  status: 'Recorded' | 'Corrected'
}

export interface MakeupEntitlement extends BaseRecord {
  studentId: string
  studentName: string
  originalClassOccurrenceId: string
  originalClassName: string
  subscriptionId: string
  reason: 'Instructor Cancelled Class' | 'Studio Closure' | 'Equipment or Facility Issue' | 'Approved Student Absence' | 'Configured Subscription Benefit'
  quantity: number
  issueDate: string
  expiryDate: string
  replacementClassOccurrenceId?: string
  approvedBy?: string
  status: 'Requested' | 'Approved' | 'Available' | 'Reserved' | 'Redeemed' | 'Expired' | 'Cancelled'
}

export interface PrivateSessionPackage {
  id: string
  ref: string
  name: string
  sessionCount: number
  durationMinutes: number
  validityDays: number
  pricePaise: number
  description: string
  status: 'Active' | 'Inactive'
}

export interface PrivateSession extends BaseRecord {
  studentId: string
  studentName: string
  instructorId: string
  studioId: string
  packageId?: string
  date: string
  startTime: string
  endTime: string
  category: string
  feePaise: number
  creditRedeemed: boolean
  notes: string
  status: 'Requested' | 'Confirmed' | 'Checked In' | 'In Progress' | 'Completed' | 'Cancelled' | 'No-Show'
}

export interface CorporateClient extends BaseRecord {
  name: string
  coordinatorName: string
  phone: string
  email: string
  location: string
  estimatedParticipants: number
  billingTerms: string
  relationshipManager: string
  status: 'Active' | 'Prospect' | 'Inactive'
}

export interface CorporateProgram extends BaseRecord {
  clientId: string
  clientName: string
  programName: string
  instructorId: string
  startDate: string
  endDate: string
  frequency: string
  locationType: 'On-Site' | 'Studio-Based' | 'Hybrid Demo'
  travelBufferMinutes: number
  participantCapacity: number
  contractValuePaise: number
  sessionsCompleted: number
  totalSessions: number
  status: 'Enquiry' | 'Proposal Prepared' | 'Confirmed Internally' | 'Scheduled' | 'Active' | 'Completed' | 'Cancelled'
}

export interface Workshop extends BaseRecord {
  name: string
  category: string
  description: string
  date: string
  startTime: string
  endTime: string
  instructorId: string
  studioId: string
  capacity: number
  registeredCount: number
  feePaise: number
  memberDiscountPaise: number
  includedMaterials: string
  status: 'Draft' | 'Registration Open' | 'Full' | 'Confirmed' | 'In Progress' | 'Completed' | 'Cancelled'
}

export interface WorkshopRegistration extends BaseRecord {
  workshopId: string
  workshopName: string
  studentId: string
  studentName: string
  registrationDate: string
  pricePaidPaise: number
  invoiceId?: string
  paymentStatus: 'Paid' | 'Pending'
  attendanceStatus: 'Expected' | 'Present' | 'Absent' | 'Cancelled'
  status: 'Confirmed' | 'Cancelled'
}

export interface RetreatProgram extends BaseRecord {
  name: string
  location: string
  startDate: string
  endDate: string
  coordinatorName: string
  instructorIds: string[]
  capacity: number
  registeredCount: number
  feePaise: number
  advancePaise: number
  itinerarySummary: string
  accommodationNotes: string
  status: 'Planning' | 'Registration Open' | 'Confirmed Internally' | 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled'
}

export interface Instructor extends BaseRecord {
  name: string
  employeeRef: string
  category:
    | 'Lead Yoga Instructor'
    | 'General Yoga Instructor'
    | 'Beginner Class Instructor'
    | 'Meditation Facilitator'
    | 'Private Session Instructor'
    | 'Corporate Yoga Instructor'
    | 'Visiting Instructor'
    | 'Workshop Facilitator'
  eligibleBranchIds: string[]
  employmentType: 'Full-Time' | 'Part-Time' | 'Visiting'
  skills: string[]
  workingHours: string
  classFeePaise: number
  privateSessionFeePaise: number
  monthlyRetainerPaise: number
  phone: string
  email: string
  notes: string
  status: 'Active' | 'On Leave' | 'Inactive'
}

export interface InstructorSubstitution extends BaseRecord {
  classOccurrenceId: string
  className: string
  classDate: string
  originalInstructorId: string
  substituteInstructorId: string
  reason: string
  approvedBy?: string
  status: 'Requested' | 'Under Review' | 'Approved' | 'Rejected' | 'Implemented' | 'Cancelled'
}

export interface StaffMember extends BaseRecord {
  name: string
  department: string
  designation: string
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract'
  phone: string
  email: string
  joiningDate: string
  shiftSchedule: string
  monthlySalaryPaise: number
  reportingManager: string
  status: 'Active' | 'On Leave' | 'Inactive'
}

export interface StaffAttendance extends BaseRecord {
  staffId: string
  staffName: string
  date: string
  scheduledShift: string
  checkIn?: string
  checkOut?: string
  hoursWorked: number
  attendanceStatus: 'Present' | 'Late' | 'Absent' | 'On Leave' | 'Half Day'
  status: 'Recorded'
}

export interface LeaveRequest extends BaseRecord {
  staffId: string
  staffName: string
  isInstructor: boolean
  leaveType: 'Casual' | 'Planned' | 'Personal' | 'Festival'
  startDate: string
  endDate: string
  reason: string
  affectedClassCount: number
  approvedBy?: string
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled'
}

export interface InstructorCompensation extends BaseRecord {
  instructorId: string
  instructorName: string
  sourceType: 'Group Class' | 'Private Session' | 'Workshop' | 'Corporate' | 'Monthly Retainer'
  sourceRef: string
  date: string
  durationHours: number
  ratePaise: number
  amountPaise: number
  paidPaise: number
  approvalStatus: 'Pending Approval' | 'Approved' | 'Paid' | 'Cancelled'
  status: 'Pending' | 'Approved' | 'Paid' | 'Cancelled'
}

export interface StaffPayment extends BaseRecord {
  payeeId: string
  payeeName: string
  payeeType: 'Instructor' | 'Staff'
  period: string
  amountPayablePaise: number
  paidPaise: number
  paymentDate: string
  paymentMethod: 'Bank Transfer Recorded' | 'Cash Recorded' | 'UPI Recorded'
  transactionRef: string
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Partially Recorded' | 'Paid Recorded' | 'Cancelled'
}

export interface Equipment extends BaseRecord {
  name: string
  category:
    | 'Yoga Mats'
    | 'Yoga Blocks'
    | 'Yoga Straps'
    | 'Bolsters'
    | 'Cushions'
    | 'Chairs'
    | 'Studio Accessories'
  totalQty: number
  serviceableQty: number
  reservedQty: number
  cleaningQty: number
  maintenanceQty: number
  unitCostPaise: number
  storageLocation: string
  condition: 'Excellent' | 'Good' | 'Fair' | 'Needs Service'
  status: 'Available' | 'Low Availability' | 'Maintenance'
}

export interface ResourceAllocation extends BaseRecord {
  classOccurrenceId: string
  className: string
  equipmentId: string
  equipmentName: string
  quantity: number
  startTime: string
  endTime: string
  date: string
  status: 'Reserved' | 'Issued' | 'Returned' | 'Cleaning'
}

export interface CleaningTask extends BaseRecord {
  studioId: string
  studioName: string
  relatedClassOccurrenceId?: string
  category:
    | 'Practice Hall Cleaning'
    | 'Yoga Mat Cleaning'
    | 'Prop Organization'
    | 'Meditation Room Preparation'
    | 'Private Session Room Preparation'
    | 'Equipment Inspection'
    | 'Washroom Cleaning'
    | 'General Studio Maintenance'
  scheduledDate: string
  dueTime: string
  assignedTo: string
  notes: string
  status: 'Scheduled' | 'Assigned' | 'In Progress' | 'Completed' | 'Inspection Pending' | 'Rework Required' | 'Cancelled'
}

export interface MaintenanceRecord extends BaseRecord {
  studioId?: string
  equipmentId?: string
  assetName: string
  issueDescription: string
  scheduledDate: string
  estimatedCostPaise: number
  vendorName: string
  priority: 'Low' | 'Medium' | 'High'
  status: 'Open' | 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled'
}

export interface InvoiceItem {
  id: string
  description: string
  quantity: number
  unitRatePaise: number
  discountPaise: number
  taxRatePercent: number
  totalPaise: number
}

export interface Invoice extends BaseRecord {
  studentId?: string
  corporateClientId?: string
  partyName: string
  invoiceType:
    | 'New Subscription'
    | 'Subscription Renewal'
    | 'Subscription Upgrade'
    | 'Class Pass Purchase'
    | 'Private Session Package'
    | 'Drop-In Class'
    | 'Meditation Program'
    | 'Corporate Program'
    | 'Workshop Registration'
    | 'Retreat Program'
    | 'Retail Product Sale'
  relatedRef?: string
  issueDate: string
  dueDate: string
  items: InvoiceItem[]
  subtotalPaise: number
  discountPaise: number
  taxPaise: number
  grandTotalPaise: number
  paidPaise: number
  notes: string
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Void'
}

export interface StudentPayment extends BaseRecord {
  studentId?: string
  partyName: string
  invoiceId?: string
  invoiceRef?: string
  paymentDate: string
  amountPaise: number
  allocatedPaise: number
  method: 'Cash Recorded' | 'UPI Recorded' | 'Bank Transfer Recorded' | 'Card Payment Recorded' | 'Other Recorded Method'
  transactionRef: string
  receivedBy: string
  isAdvance: boolean
  notes: string
  status: 'Recorded' | 'Reversed'
}

export interface RefundRecord extends BaseRecord {
  studentId: string
  studentName: string
  invoiceId?: string
  paymentId?: string
  category:
    | 'Subscription Cancellation'
    | 'Cancelled Workshop'
    | 'Cancelled Private Session'
    | 'Excess Payment'
    | 'Approved Service Adjustment'
    | 'Retail Product Return'
  requestedPaise: number
  approvedPaise: number
  refundDate: string
  method: 'Cash Recorded' | 'UPI Recorded' | 'Bank Transfer Recorded'
  reason: string
  approvedBy?: string
  status: 'Requested' | 'Under Review' | 'Approved' | 'Rejected' | 'Refund Recorded' | 'Reversed'
}

export interface Offer extends BaseRecord {
  name: string
  couponCode: string
  offerType:
    | 'First Subscription Offer'
    | 'Renewal Offer'
    | 'Family Enrollment Offer'
    | 'Corporate Group Offer'
    | 'Workshop Early Registration'
    | 'Student Referral Benefit'
    | 'Off-Peak Batch Offer'
    | 'Seasonal Subscription Offer'
  discountType: 'percentage' | 'fixed'
  discountValue: number // percent or paise
  maxDiscountPaise: number
  validFrom: string
  validTo: string
  usageLimit: number
  usedCount: number
  status: 'Active' | 'Expired' | 'Inactive'
}

export interface CashClosing extends BaseRecord {
  closingDate: string
  openingCashPaise: number
  subscriptionCashPaise: number
  privateCashPaise: number
  workshopCashPaise: number
  retailCashPaise: number
  refundsPaise: number
  cashExpensesPaise: number
  expectedCashPaise: number
  countedCashPaise: number
  differencePaise: number
  notes: string
  closedBy: string
  status: 'Open' | 'Submitted' | 'Review Required' | 'Closed' | 'Reopened'
}

export interface Expense extends BaseRecord {
  date: string
  category:
    | 'Studio Rent'
    | 'Electricity'
    | 'Water'
    | 'Instructor Compensation'
    | 'Staff Compensation'
    | 'Yoga Mats and Props'
    | 'Equipment Maintenance'
    | 'Cleaning Supplies'
    | 'Workshop Expenses'
    | 'Corporate Program Expenses'
    | 'Travel'
    | 'General Advertising'
    | 'Internet'
    | 'Office Supplies'
    | 'General Operating Expenses'
  description: string
  vendorOrPayee: string
  amountPaise: number
  paymentMethod: 'Bank Transfer Recorded' | 'Cash Recorded' | 'UPI Recorded'
  approvalStatus: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Void'
  paymentStatus: 'Pending' | 'Paid'
  status: 'Draft' | 'Approved' | 'Paid' | 'Rejected' | 'Void'
}

export interface Product extends BaseRecord {
  sku: string
  name: string
  category:
    | 'Yoga Mats'
    | 'Yoga Blocks'
    | 'Yoga Straps'
    | 'Bolsters'
    | 'Meditation Cushions'
    | 'Yoga Mat Bags'
    | 'Towels'
    | 'Water Bottles'
    | 'Yoga Apparel'
    | 'General Studio Accessories'
    | 'Cleaning Consumables'
  brand: string
  stockQty: number
  minStock: number
  reorderQty: number
  purchaseCostPaise: number
  retailPricePaise: number
  storageLocation: string
  isConsumable: boolean
  status: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Archived'
}

export interface Supplier extends BaseRecord {
  name: string
  categories: string[]
  contactPerson: string
  phone: string
  email: string
  city: string
  paymentTerms: string
  status: 'Active' | 'Inactive'
}

export interface PurchaseOrder extends BaseRecord {
  supplierId: string
  supplierName: string
  orderDate: string
  expectedDelivery: string
  items: { productId: string; productName: string; quantity: number; unitCostPaise: number; receivedQty: number }[]
  totalPaise: number
  notes: string
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered Manually' | 'Partially Received' | 'Received' | 'Closed' | 'Cancelled'
}

export interface GoodsReceipt extends BaseRecord {
  purchaseOrderId: string
  purchaseOrderRef: string
  supplierName: string
  receiptDate: string
  acceptedQty: number
  rejectedQty: number
  totalValuePaise: number
  condition: string
  status: 'Received' | 'Partial'
}

export interface StockTransfer extends BaseRecord {
  productId: string
  productName: string
  sourceBranchId: string
  destinationBranchId: string
  quantity: number
  transferDate: string
  notes: string
  status: 'Requested' | 'Dispatched' | 'Received' | 'Cancelled'
}

export interface SupplierBill extends BaseRecord {
  supplierId: string
  supplierName: string
  purchaseOrderRef?: string
  billDate: string
  dueDate: string
  totalPaise: number
  paidPaise: number
  notes: string
  status: 'Draft' | 'Approved' | 'Partially Paid' | 'Paid' | 'Overdue'
}

export interface SupplierPayment extends BaseRecord {
  supplierId: string
  supplierName: string
  billId: string
  billRef: string
  paymentDate: string
  amountPaise: number
  method: 'Bank Transfer Recorded' | 'UPI Recorded' | 'Cash Recorded'
  transactionRef: string
  status: 'Recorded' | 'Reversed'
}

export interface AppNotification extends BaseRecord {
  title: string
  message: string
  category:
    | 'Upcoming Class'
    | 'Class Cancellation'
    | 'Instructor Substitution'
    | 'Waiting List Promotion'
    | 'Subscription Expiry'
    | 'Renewal Reminder'
    | 'Make-Up Credit'
    | 'Workshop'
    | 'Invoice'
    | 'Studio Maintenance'
    | 'Low Stock'
    | 'Cash Closing'
  priority: 'Low' | 'Medium' | 'High'
  isRead: boolean
  linkPath?: string
  status: 'Unread' | 'Read'
}

export interface StudioDocument extends BaseRecord {
  title: string
  category: string
  relatedEntityRef?: string
  fileName: string
  mimeType: string
  sizeBytes: number
  description: string
  version: number
  blobData?: Blob
  status: 'Active' | 'Archived'
}

export interface ActivityLog {
  id: string
  timestamp: string
  userName: string
  module: string
  recordRef: string
  action: string
  summary: string
  branchId: string
}

export interface AppSettings {
  id: string
  studioDisplayName: string
  address: string
  phone: string
  email: string
  taxRef: string
  currency: string
  timezone: string
  defaultTaxRate: number
  defaultGraceDays: number
  defaultWaitlistHoldHours: number
  defaultPrepMinutes: number
  defaultCleaningMinutes: number
  renewalReminderDays: number
  tableDensity: 'comfortable' | 'compact'
  defaultCalendarView: 'week' | 'day' | 'agenda'
}

export interface SequenceCounter {
  key: string
  prefix: string
  value: number
}
