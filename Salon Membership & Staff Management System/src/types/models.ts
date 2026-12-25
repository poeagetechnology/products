export interface BaseEntity {
  id: string;
  refNumber: string;
  branchId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  archivedAt?: string | null;
}

export interface Branch extends BaseEntity {
  name: string;
  city: string;
  address: string;
  phoneMasked: string;
  email: string;
  managerEmployeeId?: string;
  openingHours: string;
  stationCapacity: number;
  operatingDays: string;
  status: 'Active' | 'Inactive' | 'Maintenance';
}

export interface MembershipPlan extends BaseEntity {
  name: string;
  code: string;
  description: string;
  category: 'Individual' | 'Premium' | 'Annual' | 'Family' | 'Corporate';
  durationMonths: number;
  pricePaise: number;
  serviceDiscountPct: number;
  retailDiscountPct: number;
  maxBeneficiaries: number;
  freezeEligible: boolean;
  maxFreezeDays: number;
  carryForwardAllowed: boolean;
  bookingPreference: 'Standard' | 'Priority' | 'VIP';
  eligibleBranchIds: string[];
  creditsIncluded: number;
  creditDescription: string;
  status: 'Draft' | 'Active' | 'Inactive' | 'Archived';
}

export interface PlanBenefit extends BaseEntity {
  planId: string;
  name: string;
  benefitType:
    | 'Fixed Service Credits'
    | 'Monthly Service Credits'
    | 'Percentage Service Discount'
    | 'Fixed Service Discount'
    | 'Retail Product Discount'
    | 'Complimentary Service'
    | 'Booking Preference'
    | 'Family Benefit'
    | 'Renewal Bonus';
  eligibleCategory: string;
  allowedQuantity: number;
  refreshFrequency: 'One-Time' | 'Monthly' | 'Quarterly' | 'Annual';
  validityRule: string;
  stackingAllowed: boolean;
  status: 'Active' | 'Inactive';
}

export type MembershipStatus =
  | 'Draft'
  | 'Pending Payment'
  | 'Scheduled Activation'
  | 'Active'
  | 'Frozen'
  | 'Expired'
  | 'Cancelled';

export interface Membership extends BaseEntity {
  customerId: string;
  planId: string;
  planSnapshotName: string;
  planSnapshotPricePaise: number;
  planSnapshotDurationMonths: number;
  planSnapshotServiceDiscountPct: number;
  planSnapshotRetailDiscountPct: number;
  planSnapshotFreezeEligible: boolean;
  planSnapshotMaxFreezeDays: number;
  planSnapshotCarryForward: boolean;
  isFamily: boolean;
  maxBeneficiaries: number;
  activationDate: string;
  expiryDate: string;
  originalExpiryDate: string;
  totalCreditsIssued: number;
  availableCredits: number;
  reservedCredits: number;
  redeemedCredits: number;
  expiredCredits: number;
  freezeDaysUsed: number;
  extensionDaysApplied: number;
  paidAmountPaise: number;
  outstandingAmountPaise: number;
  paymentStatus: 'Paid' | 'Partial' | 'Pending' | 'Refunded';
  renewalStatus: 'None' | 'Expiring Soon' | 'Discussion' | 'Renewed' | 'Not Renewing' | 'Expired';
  preferredStylistId?: string;
  assignedExecId?: string;
  lastVisitDate?: string;
  notes?: string;
  status: MembershipStatus;
}

export interface MembershipRenewal extends BaseEntity {
  membershipId: string;
  customerId: string;
  previousPlanId: string;
  proposedPlanId: string;
  expiryDate: string;
  proposedStartDate: string;
  renewalAmountPaise: number;
  discountPaise: number;
  carryForwardCredits: number;
  assignedEmployeeId?: string;
  lastFollowUpDate?: string;
  notes?: string;
  status:
    | 'Expiring Today'
    | 'Expiring in 7 Days'
    | 'Expiring in 15 Days'
    | 'Expiring in 30 Days'
    | 'Expired Recently'
    | 'Renewal Discussion'
    | 'Renewal Pending Payment'
    | 'Renewed'
    | 'Not Renewing';
}

export interface MembershipChange extends BaseEntity {
  membershipId: string;
  customerId: string;
  fromPlanId: string;
  toPlanId: string;
  changeType: 'Immediate Upgrade' | 'Scheduled Upgrade' | 'Downgrade at Renewal' | 'Exceptional Downgrade';
  requestedDate: string;
  effectiveDate: string;
  adjustmentPaise: number; // positive = additional payable, negative = credit
  pricingMethod: 'Fixed Fee' | 'Prorated Value' | 'At Renewal';
  approvedBy?: string;
  reason: string;
  status: 'Requested' | 'Approved' | 'Applied' | 'Rejected' | 'Cancelled';
}

export interface MembershipFreeze extends BaseEntity {
  membershipId: string;
  customerId: string;
  startDate: string;
  endDate: string;
  freezeDays: number;
  reasonCategory: 'Travel' | 'Personal Schedule' | 'Relocation' | 'Seasonal Break' | 'Other';
  extensionApplied: boolean;
  requestedBy: string;
  approvedBy?: string;
  notes?: string;
  status: 'Requested' | 'Approved' | 'Active' | 'Completed' | 'Rejected' | 'Cancelled';
}

export interface MembershipBeneficiary extends BaseEntity {
  membershipId: string;
  name: string;
  relationship: 'Spouse' | 'Child' | 'Parent' | 'Sibling' | 'Household Member';
  allocatedCreditLimit: number;
  usedCredits: number;
  authorizedCategories: string[];
  status: 'Active' | 'Removed';
}

export interface CreditTransaction extends BaseEntity {
  membershipId: string;
  customerId: string;
  beneficiaryId?: string;
  serviceId?: string;
  serviceName: string;
  appointmentId?: string;
  txType: 'Issued' | 'Reserved' | 'Released' | 'Redeemed' | 'Restored' | 'Expired' | 'Transferred' | 'Adjustment';
  quantity: number; // positive integer
  balanceAfter: number;
  issuedDate: string;
  expiryDate?: string;
  cycleKey?: string; // idempotency key for periodic grants
  notes?: string;
  status: 'Posted' | 'Void';
}

export interface MemberCheckIn extends BaseEntity {
  membershipId?: string;
  customerId: string;
  appointmentId?: string;
  checkInTime: string;
  serviceRequested: string;
  assignedStaffId?: string;
  notes?: string;
  status: 'Checked In' | 'In Service' | 'Completed' | 'Cancelled';
}

export interface Customer extends BaseEntity {
  name: string;
  phoneMasked: string;
  email: string;
  city: string;
  preferredLanguage: 'English' | 'Tamil' | 'Hindi';
  preferredStylistId?: string;
  segment:
    | 'New Customers'
    | 'Active Members'
    | 'Frequent Visitors'
    | 'Premium Customers'
    | 'Membership Expiring Soon'
    | 'Recently Expired Members'
    | 'Inactive Members'
    | 'High-Value Customers'
    | 'Package-Only Customers'
    | 'Retail-Only Customers'
    | 'Walk-In Customers';
  referralSource: string;
  commPreference: 'In-Person' | 'Phone Reminder (Demo)' | 'Email (Demo)' | 'No Promotion';
  totalVisits: number;
  totalSpentPaise: number;
  outstandingPaise: number;
  advanceBalancePaise: number;
  loyaltyPoints: number;
  lastVisitDate?: string;
  preferences?: string;
  notes?: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface CustomerFollowUp extends BaseEntity {
  customerId: string;
  membershipId?: string;
  appointmentId?: string;
  category:
    | 'Welcome Follow-Up'
    | 'First-Visit Follow-Up'
    | 'Membership Renewal'
    | 'Expired Membership'
    | 'Unused Credits Reminder'
    | 'Frozen Membership Resume'
    | 'Membership Upgrade Discussion'
    | 'Customer Satisfaction'
    | 'Appointment Rescheduling'
    | 'Inactive Customer Recovery';
  assignedEmployeeId: string;
  scheduledDate: string;
  scheduledTime: string;
  outcome?: string;
  nextFollowUpDate?: string;
  notes?: string;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Rescheduled' | 'Overdue' | 'Cancelled';
}

export interface CustomerFeedback extends BaseEntity {
  customerId: string;
  membershipId?: string;
  appointmentId?: string;
  serviceId?: string;
  employeeId?: string;
  overallRating: number; // 1-5
  serviceSatisfaction: number; // 1-5
  staffExperience: number; // 1-5
  cleanlinessRating: number; // 1-5
  comments: string;
  followUpRequired: boolean;
  status: 'Received' | 'Under Review' | 'Follow-Up Required' | 'Resolved' | 'Archived';
}

export interface SalonService extends BaseEntity {
  name: string;
  category: 'Hair Services' | 'Grooming' | 'Beauty Services' | 'Relaxation Services';
  description: string;
  durationMinutes: number;
  prepMinutes: number;
  cleanupMinutes: number;
  requiredSkill: string;
  requiredStationCategory: string;
  basePricePaise: number;
  taxPct: number;
  commissionPct: number;
  eligibleForCredits: boolean;
  status: 'Active' | 'Inactive';
}

export interface ServicePackage extends BaseEntity {
  name: string;
  description: string;
  serviceIds: string[];
  totalSessions: number;
  pricePaise: number;
  validityDays: number;
  status: 'Active' | 'Inactive';
}

export interface CustomerPackage extends BaseEntity {
  customerId: string;
  packageId: string;
  packageName: string;
  activationDate: string;
  expiryDate: string;
  initialCredits: number;
  reservedCredits: number;
  redeemedCredits: number;
  remainingCredits: number;
  paidAmountPaise: number;
  status: 'Active' | 'Exhausted' | 'Expired' | 'Cancelled';
}

export interface Appointment extends BaseEntity {
  customerId: string;
  membershipId?: string;
  serviceId: string;
  serviceName: string;
  employeeId: string;
  stationId?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  estimatedPricePaise: number;
  discountPaise: number;
  creditsReserved: number;
  creditsRedeemed: number;
  billingStatus: 'Unbilled' | 'Credit Covered' | 'Invoiced' | 'Paid';
  notes?: string;
  status:
    | 'Draft'
    | 'Pending Confirmation'
    | 'Confirmed'
    | 'Checked In'
    | 'Waiting'
    | 'In Progress'
    | 'Completed'
    | 'Cancelled'
    | 'No-Show';
}

export interface WalkInItem extends BaseEntity {
  queueNumber: number;
  customerId: string;
  customerName: string;
  membershipStatus: string;
  arrivalTime: string;
  requestedService: string;
  serviceId?: string;
  preferredStaffId?: string;
  assignedStaffId?: string;
  estimatedDurationMin: number;
  estimatedWaitMin: number;
  priority: 'Standard' | 'Member Priority';
  notes?: string;
  status: 'Waiting' | 'Assigned' | 'In Service' | 'Completed' | 'Left' | 'Cancelled';
}

export interface Employee extends BaseEntity {
  name: string;
  department: 'Styling' | 'Grooming' | 'Beauty' | 'Wellness' | 'Membership & Front Desk' | 'Management' | 'Operations';
  designation: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract';
  eligibleBranchIds: string[];
  phoneMasked: string;
  email: string;
  joiningDate: string;
  skills: string[];
  compensationType: 'Fixed + Commission' | 'Fixed Monthly' | 'Hourly + Commission';
  baseSalaryPaise: number;
  commissionPlanId?: string;
  dutyStatus: 'On Duty' | 'Break' | 'Off Duty' | 'On Leave';
  rating: number;
  notes?: string;
  status: 'Active' | 'Inactive' | 'On Leave';
}

export interface EmployeeSkill extends BaseEntity {
  employeeId: string;
  skillCategory: string;
  level: 'Trainee' | 'Junior' | 'Standard' | 'Senior' | 'Specialist';
  assessmentDate: string;
  trainerName: string;
  approvalStatus: 'Approved' | 'Pending Review';
  status: 'Active' | 'Archived';
}

export interface EmployeeShift extends BaseEntity {
  employeeId: string;
  date: string;
  shiftType: 'Morning' | 'Afternoon' | 'Evening' | 'Full-Day' | 'Weekend Shift' | 'Split Shift';
  startTime: string;
  endTime: string;
  breakMinutes: number;
  roleRequired: string;
  notes?: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled' | 'Leave Conflict';
}

export interface AttendanceRecord extends BaseEntity {
  employeeId: string;
  date: string;
  shiftType: string;
  checkIn?: string;
  checkOut?: string;
  breakMinutes: number;
  actualHours: number;
  approvedHours: number;
  remarks?: string;
  status: 'Present' | 'Late' | 'Absent' | 'Half-Day' | 'Approved Leave' | 'Holiday' | 'Not Marked';
}

export interface LeaveRequest extends BaseEntity {
  employeeId: string;
  leaveType: 'Casual Leave' | 'Sick Leave' | 'Personal Leave' | 'Holiday Leave' | 'Compensatory Leave' | 'Unpaid Leave';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  affectedAppointmentsCount: number;
  approvedBy?: string;
  notes?: string;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Cancelled';
}

export interface ShiftSwap extends BaseEntity {
  originalEmployeeId: string;
  replacementEmployeeId: string;
  shiftId: string;
  date: string;
  reason: string;
  acknowledged: boolean;
  approvedBy?: string;
  status: 'Requested' | 'Under Review' | 'Approved' | 'Rejected' | 'Implemented' | 'Cancelled';
}

export interface StaffTarget extends BaseEntity {
  employeeId: string;
  category:
    | 'Service Revenue'
    | 'Retail Revenue'
    | 'Membership Enrollments'
    | 'Membership Renewals'
    | 'Completed Appointments'
    | 'Customer Follow-Ups'
    | 'Training Completion';
  targetValue: number;
  achievedValue: number;
  startDate: string;
  endDate: string;
  incentivePaise: number;
  status: 'Draft' | 'Active' | 'Achieved' | 'Not Achieved' | 'Reviewed' | 'Closed';
}

export interface TrainingProgram extends BaseEntity {
  title: string;
  category: string;
  trainer: string;
  scheduledDate: string;
  durationHours: number;
  enrolledEmployeeIds: string[];
  completedEmployeeIds: string[];
  objective: string;
  status: 'Planned' | 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
}

export interface CommissionPlan extends BaseEntity {
  name: string;
  applicableDesignation: string;
  commissionType:
    | 'Fixed Per Service'
    | 'Percentage of Net Service Sales'
    | 'Retail Product Commission'
    | 'Membership Enrollment Commission'
    | 'Membership Renewal Commission'
    | 'Package Sales Commission';
  ratePct: number;
  fixedAmountPaise: number;
  thresholdPaise: number;
  effectiveFrom: string;
  status: 'Active' | 'Inactive';
}

export interface CommissionRecord extends BaseEntity {
  employeeId: string;
  sourceRef: string;
  sourceType: 'Service' | 'Retail' | 'Membership Enrollment' | 'Membership Renewal' | 'Package';
  eligibleAmountPaise: number;
  ratePct: number;
  commissionAmountPaise: number;
  paidAmountPaise: number;
  outstandingAmountPaise: number;
  period: string;
  status:
    | 'Pending Qualification'
    | 'Calculated'
    | 'Under Review'
    | 'Approved'
    | 'Rejected'
    | 'Partially Paid'
    | 'Paid Recorded'
    | 'Reversed';
}

export interface StaffPayment extends BaseEntity {
  employeeId: string;
  period: string;
  paymentType: 'Fixed Compensation' | 'Approved Commission' | 'Approved Incentive' | 'Allowance' | 'Combined';
  baseAmountPaise: number;
  commissionAmountPaise: number;
  incentiveAmountPaise: number;
  totalPayablePaise: number;
  paidAmountPaise: number;
  paymentDate?: string;
  paymentMethod: 'Bank Transfer Recorded' | 'Cash Recorded' | 'UPI Recorded';
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Partially Recorded' | 'Paid Recorded' | 'Cancelled';
}

export interface InvoiceLine {
  id: string;
  itemType: 'service' | 'product' | 'membership' | 'package' | 'voucher';
  itemId: string;
  name: string;
  employeeId?: string;
  qty: number;
  unitPricePaise: number;
  discountPaise: number;
  creditRedeemed?: boolean;
  taxPct: number;
  netTotalPaise: number;
}

export interface Invoice extends BaseEntity {
  customerId: string;
  membershipId?: string;
  appointmentId?: string;
  invoiceType:
    | 'New Membership'
    | 'Membership Renewal'
    | 'Membership Upgrade'
    | 'Service Invoice'
    | 'Retail Invoice'
    | 'Combined Invoice'
    | 'Package Purchase'
    | 'Gift Voucher Purchase'
    | 'Adjustment';
  invoiceDate: string;
  lines: InvoiceLine[];
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  grandTotalPaise: number;
  paidAmountPaise: number;
  outstandingPaise: number;
  notes?: string;
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Void';
}

export interface CustomerPayment extends BaseEntity {
  customerId: string;
  invoiceId?: string;
  membershipId?: string;
  amountPaise: number;
  paymentDate: string;
  method:
    | 'Cash Recorded'
    | 'UPI Recorded'
    | 'Bank Transfer Recorded'
    | 'Card Payment Recorded'
    | 'Advance Allocation'
    | 'Voucher Redemption';
  isAdvance: boolean;
  allocatedAmountPaise: number;
  txRef: string;
  receivedBy: string;
  notes?: string;
  status: 'Recorded' | 'Reversed';
}

export interface RefundRecord extends BaseEntity {
  customerId: string;
  membershipId?: string;
  invoiceId?: string;
  requestedDate: string;
  originalAmountPaise: number;
  usedValuePaise: number;
  eligibleRefundPaise: number;
  reason: string;
  approvedBy?: string;
  status: 'Requested' | 'Under Review' | 'Approved' | 'Rejected' | 'Refund Pending' | 'Settled' | 'Cancelled';
}

export interface GiftVoucher extends BaseEntity {
  code: string;
  purchaserCustomerId: string;
  recipientName: string;
  originalValuePaise: number;
  remainingBalancePaise: number;
  issueDate: string;
  expiryDate: string;
  status: 'Active' | 'Partially Used' | 'Exhausted' | 'Expired' | 'Cancelled';
}

export interface Offer extends BaseEntity {
  name: string;
  couponCode: string;
  discountType: 'Percentage' | 'Fixed Amount';
  discountValue: number; // % or paise
  targetSegment: string;
  validFrom: string;
  validTo: string;
  usageLimit: number;
  usedCount: number;
  stackingAllowed: boolean;
  status: 'Active' | 'Inactive' | 'Expired';
}

export interface LoyaltyTransaction extends BaseEntity {
  customerId: string;
  invoiceId?: string;
  txType: 'Earned' | 'Redeemed' | 'Restored' | 'Expired' | 'Reversed' | 'Adjustment';
  points: number;
  balanceAfter: number;
  date: string;
  notes?: string;
  status: 'Posted';
}

export interface CashClosing extends BaseEntity {
  businessDate: string;
  cashierName: string;
  openingCashPaise: number;
  cashCollectionsPaise: number;
  upiCollectionsPaise: number;
  cardCollectionsPaise: number;
  bankCollectionsPaise: number;
  cashRefundsPaise: number;
  cashExpensesPaise: number;
  expectedCashPaise: number;
  countedCashPaise: number;
  differencePaise: number;
  differenceNote?: string;
  approvedBy?: string;
  status: 'Open' | 'Submitted' | 'Review Required' | 'Closed' | 'Reopened';
}

export interface Product extends BaseEntity {
  sku: string;
  name: string;
  brand: string;
  category: string;
  usageType: 'Retail Only' | 'Professional Use Only' | 'Dual Use' | 'Consumable';
  unit: string;
  availableStock: number;
  minStock: number;
  costPricePaise: number;
  retailPricePaise: number;
  earliestExpiry?: string;
  batchTracked: boolean;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Archived';
}

export interface ProductBatch extends BaseEntity {
  productId: string;
  batchNumber: string;
  supplierId: string;
  receiptDate: string;
  expiryDate: string;
  receivedQty: number;
  remainingQty: number;
  unitCostPaise: number;
  condition: 'Good' | 'Damaged' | 'Quarantined';
  status: 'Available' | 'Near Expiry' | 'Expired' | 'Quarantined' | 'Damaged' | 'Exhausted';
}

export interface StockMovement extends BaseEntity {
  productId: string;
  batchId?: string;
  movementType:
    | 'Opening Stock'
    | 'Purchase Receipt'
    | 'Retail Sale'
    | 'Service Consumption'
    | 'Customer Return'
    | 'Supplier Return'
    | 'Transfer Out'
    | 'Transfer In'
    | 'Damage'
    | 'Expiry'
    | 'Approved Adjustment';
  qtyDelta: number; // positive or negative
  balanceAfter: number;
  date: string;
  reference: string;
  notes?: string;
  status: 'Posted';
}

export interface StockTransfer extends BaseEntity {
  fromBranchId: string;
  toBranchId: string;
  productId: string;
  batchId?: string;
  qty: number;
  receivedQty: number;
  transferDate: string;
  responsibleEmployeeId?: string;
  status: 'Draft' | 'Approved' | 'Dispatched Internally' | 'In Transit' | 'Partially Received' | 'Received' | 'Cancelled';
}

export interface ProductConsumption extends BaseEntity {
  appointmentId?: string;
  serviceId: string;
  employeeId: string;
  productId: string;
  batchId?: string;
  qty: number;
  unitCostSnapshotPaise: number;
  totalCostPaise: number;
  date: string;
  notes?: string;
  status: 'Posted';
}

export interface Supplier extends BaseEntity {
  name: string;
  categories: string[];
  contactPerson: string;
  phoneMasked: string;
  email: string;
  city: string;
  paymentTerms: string;
  rating: number;
  status: 'Active' | 'Inactive';
}

export interface PurchaseOrder extends BaseEntity {
  supplierId: string;
  orderDate: string;
  expectedDelivery: string;
  itemsCount: number;
  totalAmountPaise: number;
  lines: { productId: string; productName: string; qty: number; unitCostPaise: number; receivedQty: number }[];
  notes?: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered Manually' | 'Partially Received' | 'Received' | 'Closed' | 'Cancelled';
}

export interface GoodsReceipt extends BaseEntity {
  purchaseOrderId: string;
  supplierId: string;
  productId: string;
  orderedQty: number;
  receivedQty: number;
  acceptedQty: number;
  rejectedQty: number;
  batchNumber: string;
  expiryDate: string;
  unitCostPaise: number;
  receiptDate: string;
  status: 'Accepted' | 'Partial' | 'Rejected';
}

export interface Station extends BaseEntity {
  name: string;
  category:
    | 'Barber Chair'
    | 'Hair Styling Chair'
    | 'Hair Wash Station'
    | 'Facial Station'
    | 'Grooming Station'
    | 'Makeup Station'
    | 'Nail Station'
    | 'Pedicure Station'
    | 'Relaxation Room'
    | 'Consultation Space';
  capacity: number;
  prepBufferMin: number;
  cleanupBufferMin: number;
  condition: 'Excellent' | 'Good' | 'Needs Attention';
  status: 'Available' | 'Reserved' | 'In Use' | 'Cleaning' | 'Maintenance' | 'Unavailable';
}

export interface Equipment extends BaseEntity {
  name: string;
  category: string;
  qty: number;
  serialRef: string;
  condition: 'Excellent' | 'Good' | 'Service Due';
  nextMaintenanceDate: string;
  status: 'Available' | 'In Use' | 'Maintenance' | 'Unavailable';
}

export interface MaintenanceTask extends BaseEntity {
  stationOrEquipment: string;
  category:
    | 'Station Cleaning'
    | 'Room Cleaning'
    | 'Equipment Inspection'
    | 'Tool Cleaning Checklist'
    | 'Laundry'
    | 'Electrical Maintenance'
    | 'General Studio Maintenance';
  assignedEmployeeId?: string;
  dueDate: string;
  priority: 'Low' | 'Medium' | 'High';
  notes?: string;
  status: 'Scheduled' | 'Assigned' | 'In Progress' | 'Completed' | 'Inspection Pending' | 'Rework Required';
}

export interface Expense extends BaseEntity {
  category: string;
  description: string;
  amountPaise: number;
  date: string;
  paymentMethod: 'Cash Recorded' | 'UPI Recorded' | 'Bank Transfer Recorded' | 'Card Payment Recorded';
  receiptRef?: string;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Void';
}

export interface SupplierBill extends BaseEntity {
  supplierId: string;
  purchaseOrderId?: string;
  billDate: string;
  dueDate: string;
  totalPaise: number;
  paidPaise: number;
  outstandingPaise: number;
  status: 'Unpaid' | 'Partially Paid' | 'Paid' | 'Overdue';
}

export interface SupplierPayment extends BaseEntity {
  supplierId: string;
  supplierBillId?: string;
  amountPaise: number;
  paymentDate: string;
  method: 'Bank Transfer Recorded' | 'UPI Recorded' | 'Cash Recorded';
  txRef: string;
  status: 'Recorded' | 'Reversed';
}

export interface DocumentRecord extends BaseEntity {
  title: string;
  category: string;
  relatedRef?: string;
  version: string;
  fileType: 'PDF' | 'Image' | 'Spreadsheet' | 'Summary';
  sizeKb: number;
  description?: string;
  status: 'Active' | 'Archived';
}

export interface NotificationItem extends BaseEntity {
  title: string;
  message: string;
  category:
    | 'Membership Expiry'
    | 'Renewal Reminder'
    | 'Pending Payment'
    | 'Freeze Resume'
    | 'Unused Credits'
    | 'Appointment'
    | 'Shift Conflict'
    | 'Leave Approval'
    | 'Commission Approval'
    | 'Low Stock'
    | 'Product Expiry'
    | 'Supplier Due'
    | 'Maintenance'
    | 'Cash Closing';
  priority: 'High' | 'Medium' | 'Low';
  read: boolean;
  link?: string;
  dedupeKey?: string;
  status: 'Active' | 'Resolved';
}

export interface ActivityLog extends BaseEntity {
  demoUser: string;
  module: string;
  actionType: string;
  targetRef: string;
  summary: string;
  reason?: string;
  status: 'Logged';
}

export interface SettingItem {
  key: string;
  value: string;
  updatedAt: string;
}

export interface SequenceCounter {
  prefix: string;
  nextValue: number;
}
