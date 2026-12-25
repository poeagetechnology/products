import type { UserRoleId, PermissionAction } from '@/config/roles';

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
  archivedAt?: string | null;
}

export type PropertyType =
  | 'Business Hotel'
  | 'Boutique Hotel'
  | 'Resort'
  | 'Budget Hotel'
  | 'Serviced Apartment'
  | 'Guest House';

export interface Property extends BaseEntity {
  code: string;
  name: string;
  propertyType: PropertyType;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  phone: string;
  email: string;
  timezone: string;
  defaultCheckInTime: string;
  defaultCheckOutTime: string;
  businessDate: string;
  managerName: string;
  currency: string;
  status: 'active' | 'inactive';
  totalRooms: number;
}

export interface Building extends BaseEntity {
  propertyId: string;
  code: string;
  name: string;
  totalFloors: number;
  description?: string;
  status: 'active' | 'inactive';
}

export interface Floor extends BaseEntity {
  propertyId: string;
  buildingId: string;
  floorNumber: number;
  name: string;
  description?: string;
}

export interface RoomType extends BaseEntity {
  propertyId: string;
  code: string;
  name: string;
  description: string;
  defaultOccupancy: number;
  maxOccupancy: number;
  adultCapacity: number;
  childCapacity: number;
  bedConfiguration: string;
  baseRate: number;
  extraGuestRate: number;
  amenities: string[];
  color: string;
  status: 'active' | 'archived';
}

export type HousekeepingStatus =
  | 'clean'
  | 'dirty'
  | 'cleaning_in_progress'
  | 'inspection_pending';

export type MaintenanceRoomStatus = 'operational' | 'out_of_order' | 'out_of_service';

export type DerivedRoomStatus =
  | 'vacant_clean'
  | 'vacant_dirty'
  | 'occupied'
  | 'reserved'
  | 'cleaning'
  | 'inspection_pending'
  | 'out_of_order'
  | 'out_of_service';

export interface Room extends BaseEntity {
  propertyId: string;
  buildingId: string;
  floorId: string;
  floorNumber: number;
  roomTypeId: string;
  roomNumber: string;
  bedConfiguration: string;
  maxOccupancy: number;
  viewCategory: string;
  amenities: string[];
  accessibilityFeatures: string[];
  smokingPreference: 'non_smoking' | 'smoking';
  housekeepingStatus: HousekeepingStatus;
  maintenanceStatus: MaintenanceRoomStatus;
  notes?: string;
  status: 'active' | 'archived';
}

export interface RoomBlock extends BaseEntity {
  propertyId: string;
  roomId: string;
  referenceNumber: string;
  blockType: 'out_of_order' | 'out_of_service' | 'scheduled_maintenance';
  startDate: string;
  endDate: string; // exclusive
  reason: string;
  ticketId?: string;
  status: 'active' | 'released' | 'cancelled';
}

export type GuestCategory =
  | 'Leisure'
  | 'Business'
  | 'Corporate'
  | 'Family'
  | 'Group'
  | 'Repeat Guest'
  | 'Long-stay Guest';

export interface Guest extends BaseEntity {
  referenceNumber: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  country: string;
  preferredLanguage: string;
  category: GuestCategory;
  corporateAccountId?: string;
  roomPreferences?: string;
  dietaryPreferences?: string;
  accessibilityNotes?: string;
  notes?: string;
  vip: boolean;
  totalStays: number;
  lastStayDate?: string;
  status: 'active' | 'archived';
}

export type BookingSource =
  | 'Direct Reservation'
  | 'Walk-in'
  | 'Phone Enquiry — Demo'
  | 'Website Enquiry — Demo'
  | 'Travel Agent'
  | 'Corporate Booking'
  | 'Online Travel Agency — Simulated';

export type ReservationStatus =
  | 'enquiry'
  | 'tentative'
  | 'confirmed'
  | 'room_assigned'
  | 'checked_in'
  | 'checked_out'
  | 'cancelled'
  | 'no_show';

export interface NightlyRateSnapshot {
  date: string;
  baseRate: number;
  seasonalAdjustment: number;
  effectiveRate: number;
  ratePlanId?: string;
  ruleName?: string;
}

export interface Reservation extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  guestId: string;
  guestName: string;
  groupBookingId?: string;
  corporateAccountId?: string;
  travelAgentId?: string;
  roomTypeId: string;
  assignedRoomId?: string;
  ratePlanId: string;
  checkInDate: string; // inclusive
  checkOutDate: string; // exclusive
  nights: number;
  expectedArrivalTime: string;
  adults: number;
  children: number;
  roomsCount: number;
  bookingSource: BookingSource;
  status: ReservationStatus;
  paymentGuaranteeStatus: 'guaranteed_demo' | 'deposit_pending' | 'corporate_credit' | 'pay_at_hotel';
  depositAmount: number;
  taxRate: number;
  subtotalAmount: number;
  taxAmount: number;
  totalAmount: number;
  nightlyRates: NightlyRateSnapshot[];
  specialRequests?: string;
  cancellationReason?: string;
  holdExpiresAt?: string;
  notes?: string;
}

export interface ReservationHistory extends BaseEntity {
  reservationId: string;
  propertyId: string;
  action: string;
  previousStatus?: string;
  newStatus?: string;
  description: string;
  actor: string;
}

export type GroupCategory =
  | 'Corporate Group'
  | 'Wedding Group'
  | 'Tour Group'
  | 'Conference Group'
  | 'Family Gathering'
  | 'Educational Group';

export type GroupStatus =
  | 'enquiry'
  | 'tentative'
  | 'confirmed'
  | 'rooming_list_pending'
  | 'partially_assigned'
  | 'fully_assigned'
  | 'in_house'
  | 'completed'
  | 'cancelled';

export interface GroupRoomAllocation {
  roomTypeId: string;
  roomsBlocked: number;
  groupRate: number;
}

export interface GroupBooking extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  groupName: string;
  category: GroupCategory;
  organizerName: string;
  organizerPhone: string;
  organizerEmail: string;
  corporateAccountId?: string;
  checkInDate: string;
  checkOutDate: string;
  releaseDate: string;
  allocations: GroupRoomAllocation[];
  totalRoomsBlocked: number;
  totalRoomsAssigned: number;
  totalGuests: number;
  depositRequired: number;
  depositPaid: number;
  estimatedAmount: number;
  billingArrangement: 'master_folio' | 'individual_folio' | 'split';
  status: GroupStatus;
  notes?: string;
}

export interface WaitlistEntry extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  guestId: string;
  guestName: string;
  roomTypeId: string;
  checkInDate: string;
  checkOutDate: string;
  adults: number;
  children: number;
  priority: 'low' | 'medium' | 'high';
  status: 'waiting' | 'notified' | 'converted' | 'cancelled';
  notes?: string;
}

export interface RatePlan extends BaseEntity {
  propertyId: string;
  code: string;
  name: string;
  description: string;
  mealPlan: string;
  modifierPercent: number; // e.g., 0 = base, +12 = B&B, -10 = advance purchase
  extraGuestAmount: number;
  minStay: number;
  maxStay?: number;
  cancellationPolicy: string;
  depositPercent: number;
  effectiveFrom: string;
  effectiveTo: string;
  status: 'active' | 'inactive';
}

export interface SeasonalRate extends BaseEntity {
  propertyId: string;
  name: string;
  seasonType: 'regular' | 'weekend' | 'peak' | 'holiday' | 'festival' | 'special_event';
  startDate: string;
  endDate: string;
  adjustmentPercent: number;
  priority: number;
  roomTypeIds: string[]; // empty means all
  status: 'active' | 'inactive';
}

export interface PackageOffer extends BaseEntity {
  propertyId: string;
  code: string;
  name: string;
  description: string;
  inclusions: string[];
  priceAddon: number;
  minNights: number;
  validFrom: string;
  validTo: string;
  status: 'active' | 'inactive';
}

export interface Stay extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  reservationId: string;
  guestId: string;
  guestName: string;
  roomId: string;
  roomNumber: string;
  roomTypeId: string;
  folioId: string;
  checkInAt: string;
  checkInDate: string;
  expectedCheckOutDate: string;
  actualCheckOutAt?: string;
  nights: number;
  adults: number;
  children: number;
  nightlyRate: number;
  identityVerificationDemo: 'recorded_demo' | 'pending_demo';
  additionalGuests?: string;
  specialRequests?: string;
  notes?: string;
  status: 'active' | 'checked_out';
}

export interface RoomTransfer extends BaseEntity {
  propertyId: string;
  stayId: string;
  guestId: string;
  guestName: string;
  fromRoomId: string;
  fromRoomNumber: string;
  toRoomId: string;
  toRoomNumber: string;
  transferDate: string;
  reason: 'Guest Preference' | 'Room Upgrade' | 'Maintenance Request' | 'Administrative Reassignment' | 'Room Category Change';
  previousRate: number;
  newRate: number;
  authorizedBy: string;
  notes?: string;
}

export type HousekeepingTaskCategory =
  | 'Departure Turnover'
  | 'Stayover Service'
  | 'Room Preparation'
  | 'General Cleaning'
  | 'Deep Cleaning Record'
  | 'Inspection Request';

export type HousekeepingTaskStatus =
  | 'pending'
  | 'assigned'
  | 'in_progress'
  | 'inspection_pending'
  | 'completed';

export interface HousekeepingTask extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  roomId: string;
  roomNumber: string;
  floorNumber: number;
  category: HousekeepingTaskCategory;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  scheduledDate: string;
  dueTime: string;
  completedAt?: string;
  inspectedBy?: string;
  checklist: string[];
  notes?: string;
  status: HousekeepingTaskStatus;
}

export interface LinenItem extends BaseEntity {
  propertyId: string;
  category: 'Bed Sheets' | 'Pillow Covers' | 'Bath Towels' | 'Hand Towels' | 'Bath Mats' | 'Duvet Covers' | 'Restaurant Linen';
  name: string;
  totalStock: number;
  cleanStock: number;
  inUseCount: number;
  inLaundryCount: number;
  damagedCount: number;
}

export interface LaundryRecord extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  sourceType: 'room' | 'department' | 'guest_paid';
  sourceRef: string;
  stayId?: string;
  folioId?: string;
  category: LinenItem['category'];
  quantity: number;
  chargeAmount: number;
  folioPosted: boolean;
  assignedTo: string;
  receivedDate: string;
  expectedReturnDate: string;
  status: 'pending_collection' | 'collected' | 'in_processing' | 'returned' | 'completed' | 'cancelled';
  notes?: string;
}

export interface LostFoundRecord extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  description: string;
  category: string;
  foundLocation: string;
  roomNumber?: string;
  foundDate: string;
  recordedBy: string;
  storageLocation: string;
  claimedBy?: string;
  returnedAt?: string;
  status: 'recorded' | 'in_storage' | 'claim_recorded' | 'returned' | 'closed';
  notes?: string;
}

export type MaintenanceCategory =
  | 'Electrical'
  | 'Plumbing'
  | 'Air Conditioning'
  | 'Furniture'
  | 'Internet'
  | 'Lighting'
  | 'Room Fixtures'
  | 'General Maintenance';

export interface MaintenanceTicket extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  roomId?: string;
  roomNumber?: string;
  equipmentId?: string;
  title: string;
  category: MaintenanceCategory;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  requestedDate: string;
  estimatedCompletion?: string;
  estimatedCost: number;
  createBlock: boolean;
  status: 'open' | 'assigned' | 'in_progress' | 'awaiting_parts' | 'completed' | 'closed' | 'cancelled';
  notes?: string;
}

export interface Equipment extends BaseEntity {
  propertyId: string;
  code: string;
  name: string;
  category: string;
  location: string;
  purchaseDate: string;
  lastServiceDate?: string;
  nextServiceDate?: string;
  status: 'operational' | 'maintenance_due' | 'under_repair' | 'retired';
}

export interface MenuItem extends BaseEntity {
  propertyId: string;
  code: string;
  name: string;
  category:
    | 'Breakfast'
    | 'Starters'
    | 'Main Course'
    | 'South Indian Meals'
    | 'North Indian Dishes'
    | 'Snacks'
    | 'Beverages'
    | 'Desserts';
  description: string;
  price: number;
  taxRate: number;
  outlet: string;
  dietaryLabel: 'Veg' | 'Non-Veg' | 'Vegan' | 'Egg';
  available: boolean;
  status: 'active' | 'archived';
}

export interface RestaurantTable extends BaseEntity {
  propertyId: string;
  tableNumber: string;
  outlet: string;
  capacity: number;
  section: string;
  currentOrderId?: string;
  assignedStaff?: string;
  status: 'available' | 'reserved' | 'occupied' | 'billing_pending' | 'cleaning' | 'inactive';
}

export interface OrderItemLine {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  notes?: string;
}

export interface RestaurantOrder extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  outlet: string;
  orderType: 'dine_in' | 'takeaway' | 'room_charge';
  tableId?: string;
  tableNumber?: string;
  stayId?: string;
  roomNumber?: string;
  guestName?: string;
  items: OrderItemLine[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  paymentMode?: 'cash_demo' | 'upi_simulated' | 'card_simulated' | 'room_folio';
  folioId?: string;
  folioPosted: boolean;
  businessDate: string;
  status: 'draft' | 'open' | 'preparation_recorded' | 'served' | 'billing_pending' | 'billed' | 'cancelled';
  notes?: string;
}

export interface RoomServiceOrder extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  stayId: string;
  roomNumber: string;
  guestName: string;
  folioId: string;
  items: OrderItemLine[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  requestedTime: string;
  assignedEmployeeName?: string;
  folioPosted: boolean;
  status: 'received' | 'preparation_recorded' | 'assigned' | 'delivery_recorded' | 'completed' | 'cancelled';
  instructions?: string;
}

export type GuestRequestCategory =
  | 'Extra Towels'
  | 'Additional Pillow'
  | 'Extra Bed'
  | 'Room Cleaning'
  | 'Luggage Assistance'
  | 'Wake-up Request'
  | 'Maintenance Request'
  | 'Taxi Arrangement — Demo'
  | 'Airport Transfer — Demo'
  | 'General Assistance';

export interface GuestRequest extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  stayId?: string;
  guestName: string;
  roomNumber: string;
  category: GuestRequestCategory;
  description: string;
  department: string;
  assignedEmployeeName?: string;
  requestedAt: string;
  dueTime: string;
  chargeAmount: number;
  folioPosted: boolean;
  status: 'open' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
  notes?: string;
}

export interface Amenity extends BaseEntity {
  propertyId: string;
  code: string;
  name: string;
  category: 'Wellness' | 'Recreation' | 'Business' | 'Transport' | 'Tour';
  durationMinutes: number;
  capacity: number;
  price: number;
  complimentary: boolean;
  status: 'active' | 'inactive';
}

export interface AmenityBooking extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  amenityId: string;
  amenityName: string;
  stayId?: string;
  guestName: string;
  roomNumber?: string;
  bookingDate: string;
  startTime: string;
  participants: number;
  amount: number;
  folioPosted: boolean;
  status: 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  notes?: string;
}

export interface EventVenue extends BaseEntity {
  propertyId: string;
  name: string;
  capacity: number;
  setupCategory: string;
  hourlyRate: number;
  dailyRate: number;
  amenities: string[];
  status: 'available' | 'maintenance' | 'inactive';
}

export interface EventBooking extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  eventName: string;
  category:
    | 'Wedding'
    | 'Conference'
    | 'Corporate Meeting'
    | 'Birthday'
    | 'Reception'
    | 'Private Dinner'
    | 'Training Programme'
    | 'Social Gathering';
  organizerName: string;
  corporateAccountId?: string;
  venueId: string;
  venueName: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  expectedAttendees: number;
  seatingArrangement: string;
  foodPackage?: string;
  venueCharge: number;
  cateringCharge: number;
  servicesCharge: number;
  taxAmount: number;
  totalAmount: number;
  depositAmount: number;
  paidAmount: number;
  status: 'enquiry' | 'tentative' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  notes?: string;
}

export interface CorporateAccount extends BaseEntity {
  code: string;
  propertyId: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  creditLimit: number;
  outstandingBalance: number;
  paymentTermsDays: number;
  discountPercent: number;
  status: 'active' | 'inactive';
  notes?: string;
}

export interface TravelAgent extends BaseEntity {
  code: string;
  propertyId: string;
  agencyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  commissionPercent: number;
  paymentTermsDays: number;
  totalBookingsValue: number;
  status: 'active' | 'inactive';
}

export interface Folio extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  folioType: 'guest' | 'group_master' | 'corporate';
  stayId?: string;
  reservationId?: string;
  groupBookingId?: string;
  corporateAccountId?: string;
  guestId?: string;
  guestName: string;
  roomNumber?: string;
  totalCharges: number;
  totalCredits: number;
  totalPayments: number;
  appliedDeposits: number;
  balance: number; // Charges - Credits - Payments - Deposits
  status: 'open' | 'settled' | 'closed' | 'transferred';
}

export type FolioChargeCategory =
  | 'accommodation'
  | 'restaurant'
  | 'room_service'
  | 'laundry'
  | 'transport'
  | 'amenities'
  | 'event'
  | 'early_checkin'
  | 'late_checkout'
  | 'discount'
  | 'credit_adjustment'
  | 'other';

export interface FolioCharge extends BaseEntity {
  folioId: string;
  propertyId: string;
  chargeDate: string;
  businessDate: string;
  category: FolioChargeCategory;
  sourceType: string;
  sourceId: string; // uniqueness enforced: (folioId, sourceType, sourceId)
  description: string;
  quantity: number;
  unitAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  isCredit: boolean;
  recordedBy: string;
}

export interface Invoice extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  folioId: string;
  reservationId?: string;
  guestId?: string;
  corporateAccountId?: string;
  billedToName: string;
  invoiceDate: string;
  dueDate: string;
  lines: Array<{
    description: string;
    category: string;
    quantity: number;
    unitPrice: number;
    discount: number;
    taxRate: number;
    taxAmount: number;
    lineTotal: number;
  }>;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  status: 'draft' | 'issued' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled' | 'credited';
  notes?: string;
}

export type PaymentMethod =
  | 'Cash — Demo'
  | 'UPI — Simulated'
  | 'Card — Simulated'
  | 'Bank Transfer — Simulated'
  | 'Corporate Credit'
  | 'Reservation Deposit';

export interface Payment extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  folioId?: string;
  invoiceId?: string;
  reservationId?: string;
  guestId?: string;
  corporateAccountId?: string;
  payerName: string;
  paymentType: 'payment' | 'deposit' | 'refund';
  method: PaymentMethod;
  amount: number;
  paymentDate: string;
  businessDate: string;
  counterName: string;
  externalRef?: string;
  receivedBy: string;
  allocated: boolean;
  notes?: string;
}

export interface DepositAllocation extends BaseEntity {
  propertyId: string;
  depositPaymentId: string;
  folioId: string;
  amount: number;
  allocatedDate: string;
  allocatedBy: string;
}

export interface CashierSession extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  counterName: string;
  cashierName: string;
  businessDate: string;
  openedAt: string;
  closedAt?: string;
  openingCash: number;
  cashReceipts: number;
  cashRefunds: number;
  cashExpenses: number;
  expectedClosingCash: number;
  countedClosingCash?: number;
  variance?: number;
  status: 'open' | 'closed';
  notes?: string;
}

export interface NightAuditRecord extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  businessDate: string;
  nextBusinessDate: string;
  executedAt: string;
  executedBy: string;
  activeStaysCount: number;
  chargesPostedCount: number;
  roomRevenuePosted: number;
  openCashierCount: number;
  unprocessedArrivalsCount: number;
  pendingDeparturesCount: number;
  exceptions: string[];
  status: 'completed';
}

export interface InventoryItem extends BaseEntity {
  propertyId: string;
  code: string;
  name: string;
  category:
    | 'Guest Toiletries'
    | 'Housekeeping Supplies'
    | 'Linen'
    | 'Restaurant Ingredients'
    | 'Beverages'
    | 'Kitchen Consumables'
    | 'Maintenance Materials'
    | 'Office Supplies'
    | 'Guest Amenities';
  unit: string;
  location: string;
  quantity: number;
  reorderLevel: number;
  unitCost: number;
  supplierId?: string;
  batchNo?: string;
  expiryDate?: string;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
}

export interface StockMovement extends BaseEntity {
  propertyId: string;
  itemId: string;
  itemName: string;
  movementType: 'receipt' | 'issue' | 'transfer' | 'adjustment' | 'return';
  quantityDelta: number; // positive or negative
  previousQty: number;
  newQty: number;
  reference: string;
  department?: string;
  reason: string;
  actor: string;
}

export interface Supplier extends BaseEntity {
  code: string;
  companyName: string;
  category: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  paymentTermsDays: number;
  status: 'active' | 'inactive';
  notes?: string;
}

export interface PurchaseOrderLine {
  itemId: string;
  itemName: string;
  orderedQty: number;
  receivedQty: number;
  unitCost: number;
  taxRate: number;
  lineTotal: number;
}

export interface PurchaseOrder extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  supplierId: string;
  supplierName: string;
  storeLocation: string;
  orderDate: string;
  expectedDeliveryDate: string;
  lines: PurchaseOrderLine[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: 'draft' | 'submitted' | 'approved' | 'rejected' | 'ordered' | 'partially_received' | 'received' | 'closed' | 'cancelled';
  notes?: string;
}

export interface Expense extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  category:
    | 'Salaries'
    | 'Electricity'
    | 'Water'
    | 'Rent'
    | 'Food Purchases'
    | 'Maintenance'
    | 'Housekeeping'
    | 'Linen and Laundry'
    | 'Guest Amenities'
    | 'Marketing'
    | 'Transportation'
    | 'Administrative Expenses';
  department: string;
  description: string;
  expenseDate: string;
  amount: number;
  payee: string;
  paymentMethod: PaymentMethod;
  receiptRef?: string;
  approvalStatus: 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'cancelled';
  paymentStatus: 'unpaid' | 'paid';
  notes?: string;
}

export interface Employee extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  fullName: string;
  department:
    | 'Front Office'
    | 'Reservations'
    | 'Housekeeping'
    | 'Restaurant'
    | 'Kitchen'
    | 'Maintenance'
    | 'Finance'
    | 'Administration'
    | 'Security'
    | 'Guest Services';
  designation: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract';
  joiningDate: string;
  phone: string;
  email: string;
  shiftCategory: 'Morning' | 'Evening' | 'Night' | 'General' | 'Split Shift';
  basicSalary: number;
  allowances: number;
  status: 'active' | 'inactive' | 'on_leave';
}

export interface AttendanceRecord extends BaseEntity {
  propertyId: string;
  employeeId: string;
  employeeName: string;
  date: string;
  shiftCategory: string;
  checkInTime?: string;
  checkOutTime?: string;
  hoursWorked: number;
  status: 'present' | 'absent' | 'half_day' | 'approved_leave' | 'weekly_off' | 'holiday' | 'not_recorded';
  notes?: string;
}

export interface LeaveRequest extends BaseEntity {
  propertyId: string;
  employeeId: string;
  employeeName: string;
  leaveType: 'Casual Leave' | 'Sick Leave' | 'Earned Leave' | 'Unpaid Leave';
  startDate: string;
  endDate: string;
  halfDay: boolean;
  daysCount: number;
  reason: string;
  reviewerName?: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
}

export interface PayrollRecord extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  employeeId: string;
  employeeName: string;
  department: string;
  payPeriod: string; // e.g., 2026-11
  basicSalary: number;
  allowances: number;
  unpaidLeaveDeduction: number;
  otherDeductions: number;
  grossPay: number;
  netPay: number;
  status: 'draft' | 'approved' | 'paid';
  paidAt?: string;
}

export interface GuestFeedback extends BaseEntity {
  referenceNumber: string;
  propertyId: string;
  guestId?: string;
  guestName: string;
  reservationRef?: string;
  category:
    | 'Reservation Experience'
    | 'Check-in Experience'
    | 'Room Comfort'
    | 'Housekeeping'
    | 'Restaurant'
    | 'Staff Service'
    | 'Amenities'
    | 'Billing'
    | 'Overall Stay';
  rating: number; // 1 to 5
  comment: string;
  assignedEmployeeName?: string;
  resolutionNotes?: string;
  status: 'open' | 'assigned' | 'under_review' | 'resolved' | 'closed';
}

export interface AppNotification extends BaseEntity {
  propertyId: string;
  dedupeKey: string;
  category:
    | 'arrivals'
    | 'departures'
    | 'housekeeping'
    | 'maintenance'
    | 'finance'
    | 'inventory'
    | 'requests'
    | 'hr'
    | 'night_audit';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  linkPath: string;
  read: boolean;
  dismissed: boolean;
}

export interface ActivityLog extends BaseEntity {
  propertyId: string;
  businessDate: string;
  module: string;
  action: string;
  reference: string;
  demoUser: string;
  description: string;
  linkPath?: string;
}

export interface ReferenceCounter {
  key: string; // e.g., RES-2026
  prefix: string;
  year?: number;
  nextValue: number;
}

export interface AppSettings {
  id: 'default';
  hotelGroupName: string;
  reservationPrefix: string;
  defaultTaxRate: number;
  restaurantTaxRate: number;
  defaultCheckInTime: string;
  defaultCheckOutTime: string;
  excludeOooFromAvailable: boolean;
  requireInspectionBeforeClean: boolean;
  autoTurnoverOnCheckout: boolean;
  currency: string;
  locale: string;
  dateFormat: string;
  timeFormat: '12h' | '24h';
  invoiceFooter: string;
  rolePermissions: Record<UserRoleId, PermissionAction[]>;
  updatedAt: string;
}
