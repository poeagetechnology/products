export type EntityStatus = "active" | "inactive" | "archived";

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
  status?: string;
  archivedAt?: string;
}

export type RoleId =
  | "super_admin"
  | "owner"
  | "restaurant_manager"
  | "branch_manager"
  | "cashier"
  | "receptionist"
  | "floor_manager"
  | "waiter"
  | "captain"
  | "kitchen_manager"
  | "head_chef"
  | "station_chef"
  | "kitchen_assistant"
  | "food_runner"
  | "delivery_coordinator"
  | "inventory_manager"
  | "purchase_manager"
  | "accountant"
  | "hr_manager"
  | "crm_manager"
  | "report_viewer";

export type PermissionAction =
  | "view"
  | "create"
  | "edit"
  | "cancel"
  | "void"
  | "approve"
  | "discount"
  | "payment"
  | "refund"
  | "close_shift"
  | "export"
  | "print"
  | "manage_settings";

export interface UserRoleDef {
  id: RoleId;
  name: string;
  department: string;
  description: string;
  defaultRoute: string;
  permissions: PermissionAction[];
  branchScoped: boolean;
}

export interface Branch extends BaseEntity {
  code: string;
  restaurantName: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  managerName: string;
  businessHours: string;
  taxGroupId: string;
  seatingCapacity: number;
  status: "active" | "inactive";
}

export interface DiningArea extends BaseEntity {
  branchId: string;
  name: string;
  type: "main" | "family" | "private" | "outdoor" | "ac" | "vip" | "terrace" | "food_court" | "cafe";
  capacity: number;
  displayOrder: number;
  status: "active" | "inactive";
}

export type TableShape = "square" | "rectangle" | "round" | "booth";
export type TableStatus =
  | "available"
  | "reserved"
  | "occupied"
  | "order_taken"
  | "preparing"
  | "ready_to_serve"
  | "dining"
  | "bill_requested"
  | "partially_paid"
  | "awaiting_clearance"
  | "unavailable";

export interface RestaurantTable extends BaseEntity {
  branchId: string;
  areaId: string;
  tableNumber: string;
  displayName: string;
  capacity: number;
  shape: TableShape;
  posX: number;
  posY: number;
  width: number;
  height: number;
  status: TableStatus;
  activeSessionId?: string;
}

export interface DiningSession extends BaseEntity {
  branchId: string;
  tableIds: string[];
  primaryTableId: string;
  guestCount: number;
  waiterId?: string;
  customerId?: string;
  orderIds: string[];
  startedAt: string;
  closedAt?: string;
  clearedAt?: string;
  status: "active" | "bill_requested" | "partially_paid" | "paid" | "awaiting_clearance" | "closed";
  notes?: string;
}

export type ReservationStatus =
  | "requested"
  | "confirmed"
  | "checked_in"
  | "seated"
  | "completed"
  | "cancelled"
  | "no_show";

export interface TableReservation extends BaseEntity {
  branchId: string;
  areaId: string;
  tableId?: string;
  customerName: string;
  contactRef: string;
  guestCount: number;
  reservationDate: string;
  startTime: string;
  durationMinutes: number;
  specialRequest?: string;
  notes?: string;
  status: ReservationStatus;
}

export type WaitingListStatus = "waiting" | "table_available" | "seated" | "cancelled" | "left_queue";

export interface WaitingListEntry extends BaseEntity {
  branchId: string;
  queueNumber: number;
  customerName: string;
  guestCount: number;
  preferredAreaId?: string;
  arrivalTime: string;
  estimatedWaitMinutes: number;
  contactRef: string;
  status: WaitingListStatus;
}

export interface KitchenStation extends BaseEntity {
  branchId: string;
  name: string;
  code: string;
  chefName: string;
  displayOrder: number;
  priority: "normal" | "high";
  status: "active" | "inactive";
}

export type DietaryType = "veg" | "non_veg" | "egg" | "vegan" | "other";
export type AvailabilityStatus = "available" | "temp_unavailable" | "sold_out" | "scheduled" | "discontinued";

export interface MenuCategory extends BaseEntity {
  branchId?: string;
  name: string;
  parentId?: string;
  displayOrder: number;
  icon?: string;
  availability: AvailabilityStatus;
  status: "active" | "archived";
}

export interface MenuVariation {
  id: string;
  name: string;
  price: number;
  recipeId?: string;
  prepTimeMinutes: number;
  availability: AvailabilityStatus;
  displayOrder: number;
}

export interface ModifierOption {
  id: string;
  name: string;
  price: number;
  availability: AvailabilityStatus;
  kitchenInstruction?: string;
  ingredientId?: string;
  ingredientQty?: number;
}

export interface ModifierGroup extends BaseEntity {
  name: string;
  selectionType: "single" | "multiple";
  minChoices: number;
  maxChoices: number;
  required: boolean;
  options: ModifierOption[];
  status: "active" | "inactive";
}

export interface MenuItem extends BaseEntity {
  code: string;
  name: string;
  localName?: string;
  categoryId: string;
  description: string;
  dietary: DietaryType;
  basePrice: number;
  taxGroupId: string;
  variations: MenuVariation[];
  modifierGroupIds: string[];
  recipeId?: string;
  stationId: string;
  prepTimeMinutes: number;
  requiresKitchen: boolean;
  availability: AvailabilityStatus;
  scheduleLabel?: string;
  isBestseller: boolean;
  branchPrices?: Record<string, number>;
  imageColor?: string;
  status: "active" | "archived";
}

export interface ComboComponent {
  menuItemId: string;
  itemName: string;
  quantity: number;
}

export interface Combo extends BaseEntity {
  name: string;
  code: string;
  description: string;
  components: ComboComponent[];
  comboPrice: number;
  taxGroupId: string;
  availability: AvailabilityStatus;
  status: "active" | "inactive";
}

export type OrderType = "dine_in" | "takeaway" | "delivery" | "counter" | "pickup" | "catering";
export type OrderSource =
  | "dine_in"
  | "walk_in_takeaway"
  | "phone"
  | "pickup"
  | "direct_delivery"
  | "external_platform_ref"
  | "catering"
  | "other";

export type OrderStatus =
  | "draft"
  | "held"
  | "confirmed"
  | "sent_to_kitchen"
  | "in_preparation"
  | "partially_ready"
  | "ready"
  | "partially_served"
  | "served"
  | "bill_pending"
  | "partially_paid"
  | "paid"
  | "closed"
  | "cancelled";

export type OrderLineItemStatus =
  | "unsent"
  | "sent"
  | "preparing"
  | "ready"
  | "served"
  | "cancelled";

export interface SelectedModifierSnapshot {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  price: number;
  kitchenInstruction?: string;
}

export interface OrderLine {
  id: string;
  menuItemId: string;
  itemNameSnapshot: string;
  localNameSnapshot?: string;
  variationId?: string;
  variationNameSnapshot?: string;
  quantity: number;
  sentQuantity: number;
  servedQuantity: number;
  cancelledQuantity: number;
  unitPrice: number;
  modifierPrice: number;
  modifiers: SelectedModifierSnapshot[];
  lineDiscount: number;
  taxRatePercent: number;
  taxInclusive: boolean;
  taxGroupId: string;
  notes?: string;
  stationId: string;
  stationNameSnapshot: string;
  requiresKitchen: boolean;
  itemStatus: OrderLineItemStatus;
  stockConsumedQty: number;
  recipeId?: string;
}

export interface Order extends BaseEntity {
  orderNumber: string;
  branchId: string;
  businessDate: string;
  orderType: OrderType;
  source: OrderSource;
  externalRef?: string;
  diningSessionId?: string;
  tableId?: string;
  tableNumberSnapshot?: string;
  guestCount: number;
  customerId?: string;
  customerNameSnapshot?: string;
  waiterId?: string;
  waiterNameSnapshot?: string;
  cashierId?: string;
  cashierNameSnapshot?: string;
  notes?: string;
  holdReference?: string;
  lines: OrderLine[];
  orderDiscountType?: "fixed" | "percent";
  orderDiscountValue?: number;
  couponCode?: string;
  serviceChargePercent?: number;
  packagingCharge?: number;
  deliveryCharge?: number;
  deliveryAddress?: string;
  deliveryZoneId?: string;
  deliveryStaffId?: string;
  deliveryStatus?: string;
  pickupTime?: string;
  packingStatus?: "pending" | "ready_for_packing" | "packed" | "ready_for_pickup" | "picked_up";
  subtotal: number;
  discountTotal: number;
  chargeTotal: number;
  taxTotal: number;
  roundingAdjustment: number;
  grandTotal: number;
  status: OrderStatus;
  billedId?: string;
}

export type KOTStatus = "new" | "accepted" | "preparing" | "partially_ready" | "ready" | "completed" | "cancelled";

export interface KOTLine {
  id: string;
  orderLineId: string;
  menuItemId: string;
  itemName: string;
  variationName?: string;
  quantity: number;
  modifiers: SelectedModifierSnapshot[];
  notes?: string;
  status: "new" | "preparing" | "ready" | "served" | "cancelled";
  startedAt?: string;
  readyAt?: string;
  servedAt?: string;
  cancelledQty?: number;
  cancellationReason?: string;
}

export interface KitchenOrderTicket extends BaseEntity {
  kotNumber: string;
  orderId: string;
  orderNumber: string;
  branchId: string;
  tableId?: string;
  tableNumber?: string;
  orderType: OrderType;
  stationId: string;
  stationName: string;
  waiterName?: string;
  priority: "normal" | "rush" | "vip";
  isSupplementary: boolean;
  revisionNote?: string;
  lines: KOTLine[];
  acceptedAt?: string;
  startedAt?: string;
  readyAt?: string;
  completedAt?: string;
  status: KOTStatus;
}

export interface ServingRecord extends BaseEntity {
  orderId: string;
  orderNumber: string;
  kotId: string;
  kotLineId: string;
  branchId: string;
  tableNumber?: string;
  itemName: string;
  quantityServed: number;
  servedBy: string;
  servedAt: string;
  note?: string;
}

export interface TaxComponent {
  id: string;
  label: string;
  ratePercent: number;
}

export interface TaxGroup extends BaseEntity {
  name: string;
  inclusive: boolean;
  components: TaxComponent[];
  totalRatePercent: number;
  isDemoConfig: boolean;
  status: "active" | "inactive";
}

export type PaymentMethod =
  | "cash"
  | "upi_ref"
  | "debit_card_ref"
  | "credit_card_ref"
  | "bank_transfer_ref"
  | "gift_voucher"
  | "loyalty_redemption"
  | "customer_credit"
  | "other";

export type BillStatus =
  | "draft"
  | "issued"
  | "partially_paid"
  | "paid"
  | "cancelled"
  | "partially_refunded"
  | "refunded";

export interface Bill extends BaseEntity {
  billNumber: string;
  parentBillId?: string;
  splitLabel?: string;
  orderId: string;
  orderNumber: string;
  branchId: string;
  businessDate: string;
  tableNumber?: string;
  orderType: OrderType;
  cashierName: string;
  customerId?: string;
  customerName?: string;
  subtotal: number;
  discountTotal: number;
  chargeTotal: number;
  taxBreakdown: { label: string; ratePercent: number; amount: number }[];
  taxTotal: number;
  roundingAdjustment: number;
  grandTotal: number;
  paidAmount: number;
  refundedAmount: number;
  outstandingAmount: number;
  status: BillStatus;
  lines: {
    orderLineId: string;
    itemName: string;
    variationName?: string;
    quantity: number;
    unitPrice: number;
    modifierPrice: number;
    lineDiscount: number;
    taxRatePercent: number;
    lineTotal: number;
  }[];
  cancelReason?: string;
}

export interface PaymentRecord extends BaseEntity {
  paymentNumber: string;
  billId: string;
  billNumber: string;
  orderId: string;
  branchId: string;
  shiftId?: string;
  method: PaymentMethod;
  amount: number;
  cashTendered?: number;
  changeDue?: number;
  referenceNo?: string;
  cashierName: string;
  paymentDate: string;
  status: "completed" | "reversed";
  notes?: string;
}

export interface RefundRecord extends BaseEntity {
  refundNumber: string;
  billId: string;
  billNumber: string;
  paymentId?: string;
  branchId: string;
  shiftId?: string;
  amount: number;
  method: PaymentMethod;
  reason: string;
  requestedBy: string;
  approvedBy?: string;
  status: "pending" | "approved" | "rejected" | "processed";
}

export interface CashMovement {
  id: string;
  type: "addition" | "withdrawal";
  amount: number;
  reason: string;
  timestamp: string;
  approvedBy?: string;
}

export interface CashierShift extends BaseEntity {
  shiftNumber: string;
  branchId: string;
  cashierId: string;
  cashierName: string;
  businessDate: string;
  openingTime: string;
  openingCash: number;
  cashReceipts: number;
  cashRefunds: number;
  cashMovements: CashMovement[];
  nonCashTotal: number;
  closingTime?: string;
  expectedCash: number;
  countedCash?: number;
  variance?: number;
  notes?: string;
  status: "open" | "closed" | "approved";
}

export interface DailyClosing extends BaseEntity {
  branchId: string;
  businessDate: string;
  grossSales: number;
  discounts: number;
  netSales: number;
  taxTotal: number;
  collections: number;
  refunds: number;
  openOrdersCount: number;
  unpaidBillsCount: number;
  activeShiftsCount: number;
  closedBy: string;
  notes?: string;
  status: "closed" | "reopened";
}

export interface Customer extends BaseEntity {
  customerCode: string;
  name: string;
  phone: string;
  email: string;
  birthdayMonth?: string;
  preferredBranchId: string;
  preferences?: string;
  loyaltyTier: "Bronze" | "Silver" | "Gold" | "Platinum";
  totalVisits: number;
  totalSpent: number;
  loyaltyPoints: number;
  status: "active" | "inactive";
}

export interface LoyaltyTransaction extends BaseEntity {
  customerId: string;
  customerName: string;
  orderId?: string;
  billId?: string;
  type: "earned" | "redeemed" | "reversed" | "expired" | "adjustment";
  points: number;
  description: string;
}

export interface CustomerFeedback extends BaseEntity {
  branchId: string;
  orderId?: string;
  orderNumber?: string;
  customerId?: string;
  customerName?: string;
  rating: number;
  foodRating: number;
  serviceRating: number;
  cleanlinessRating: number;
  comments: string;
  responseNote?: string;
  status: "new" | "reviewed" | "resolved";
}

export type BaseUnit = "kg" | "g" | "l" | "ml" | "pcs" | "pkt" | "box";

export interface Ingredient extends BaseEntity {
  sku: string;
  name: string;
  category: string;
  baseUnit: BaseUnit;
  purchaseUnit: BaseUnit;
  conversionFactor: number; // how many baseUnits per purchaseUnit
  currentStock: number;
  minStock: number;
  reorderLevel: number;
  standardCost: number; // per baseUnit
  preferredSupplierId?: string;
  storageLocation: string;
  branchId: string;
  status: "active" | "inactive";
}

export interface RecipeComponent {
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: BaseUnit;
  baseUnitQuantity: number;
  unitCost: number;
  wasteFactorPercent: number;
}

export interface Recipe extends BaseEntity {
  menuItemId: string;
  menuItemName: string;
  variationId?: string;
  version: number;
  yieldQuantity: number;
  instructions?: string;
  components: RecipeComponent[];
  totalCost: number;
  status: "active" | "archived";
}

export interface IngredientStockBatch extends BaseEntity {
  batchCode: string;
  ingredientId: string;
  ingredientName: string;
  branchId: string;
  supplierId?: string;
  grnId?: string;
  receivedQty: number;
  remainingQty: number;
  baseUnit: BaseUnit;
  unitCost: number;
  receivedDate: string;
  expiryDate?: string;
  storageLocation: string;
  status: "active" | "near_expiry" | "expired" | "quarantined" | "depleted";
}

export type StockTransactionType =
  | "opening_stock"
  | "purchase_receipt"
  | "recipe_consumption"
  | "kitchen_issue"
  | "return"
  | "branch_transfer_out"
  | "branch_transfer_in"
  | "wastage"
  | "stock_adjustment"
  | "purchase_return"
  | "write_off";

export interface InventoryTransaction extends BaseEntity {
  ingredientId: string;
  ingredientName: string;
  branchId: string;
  type: StockTransactionType;
  quantity: number; // positive adds, negative deducts
  baseUnit: BaseUnit;
  unitCost: number;
  referenceId?: string;
  referenceLabel?: string;
  recordedBy: string;
  txDate: string;
  notes?: string;
}

export interface StockWastage extends BaseEntity {
  wastageNumber: string;
  branchId: string;
  ingredientId?: string;
  itemName: string;
  stationId?: string;
  stationName?: string;
  quantity: number;
  unit: BaseUnit;
  reason: string;
  estimatedCost: number;
  recordedBy: string;
  isAlreadyConsumed: boolean;
  status: "pending" | "approved" | "rejected";
}

export interface StocktakeItem {
  ingredientId: string;
  ingredientName: string;
  baseUnit: BaseUnit;
  expectedQty: number;
  countedQty: number;
  variance: number;
  unitCost: number;
}

export interface Stocktake extends BaseEntity {
  stocktakeNumber: string;
  branchId: string;
  storageArea: string;
  countedBy: string;
  countDate: string;
  items: StocktakeItem[];
  totalVarianceValue: number;
  status: "draft" | "approved" | "posted";
}

export interface StockTransfer extends BaseEntity {
  transferNumber: string;
  fromBranchId: string;
  toBranchId: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  baseUnit: BaseUnit;
  transferDate: string;
  receivedDate?: string;
  status: "requested" | "approved" | "dispatched" | "partially_received" | "received" | "cancelled";
}

export interface Supplier extends BaseEntity {
  code: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  categories: string[];
  paymentTerms: string;
  taxRef?: string;
  outstandingBalance: number;
  status: "active" | "inactive";
}

export interface PurchaseOrderLine {
  ingredientId: string;
  ingredientName: string;
  orderedQty: number;
  receivedQty: number;
  unit: BaseUnit;
  unitCost: number;
  lineTotal: number;
}

export interface PurchaseOrder extends BaseEntity {
  poNumber: string;
  branchId: string;
  supplierId: string;
  supplierName: string;
  orderDate: string;
  expectedDate: string;
  lines: PurchaseOrderLine[];
  subtotal: number;
  charges: number;
  total: number;
  notes?: string;
  status: "draft" | "pending_approval" | "approved" | "ordered" | "partially_received" | "received" | "cancelled";
}

export interface GoodsReceipt extends BaseEntity {
  grnNumber: string;
  poId: string;
  poNumber: string;
  branchId: string;
  supplierId: string;
  supplierName: string;
  receivedDate: string;
  receivedBy: string;
  supplierInvoiceRef?: string;
  lines: {
    ingredientId: string;
    ingredientName: string;
    orderedQty: number;
    receivedQty: number;
    acceptedQty: number;
    rejectedQty: number;
    unit: BaseUnit;
    unitCost: number;
    batchCode: string;
    expiryDate?: string;
  }[];
  totalAcceptedValue: number;
  status: "received" | "verified";
}

export interface SupplierBill extends BaseEntity {
  billNumber: string;
  supplierId: string;
  supplierName: string;
  poId?: string;
  grnId?: string;
  branchId: string;
  billDate: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: "unpaid" | "partially_paid" | "paid";
}

export interface ExpenseRecord extends BaseEntity {
  voucherNumber: string;
  branchId: string;
  category: string;
  date: string;
  vendor: string;
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
  shiftId?: string;
  status: "pending" | "approved" | "paid";
}

export interface Employee extends BaseEntity {
  employeeCode: string;
  name: string;
  branchId: string;
  designation: string;
  department: "Management" | "Service" | "Kitchen" | "Cashier" | "Delivery" | "Inventory" | "Cleaning" | "Administration";
  roleId: RoleId;
  employmentType: "full_time" | "part_time" | "contract";
  joiningDate: string;
  phone: string;
  email: string;
  shiftName: string;
  assignedArea?: string;
  assignedStation?: string;
  monthlySalary: number;
  status: "active" | "on_leave" | "inactive";
}

export interface EmployeeAttendance extends BaseEntity {
  employeeId: string;
  employeeName: string;
  branchId: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  hoursWorked: number;
  status: "present" | "absent" | "late" | "half_day" | "leave" | "weekly_off";
}

export interface PayrollRecord extends BaseEntity {
  employeeId: string;
  employeeName: string;
  branchId: string;
  month: string;
  basicPay: number;
  allowances: number;
  overtime: number;
  incentives: number;
  deductions: number;
  grossPay: number;
  netPay: number;
  status: "draft" | "approved" | "paid";
  paymentRef?: string;
}

export interface OfferCoupon extends BaseEntity {
  name: string;
  code: string;
  type: "percentage" | "fixed" | "bogo" | "combo" | "happy_hour";
  value: number;
  minOrderValue: number;
  maxDiscount?: number;
  startDate: string;
  endDate: string;
  usageLimit: number;
  usedCount: number;
  requiresApproval: boolean;
  status: "active" | "inactive" | "expired";
}

export interface DeliveryZone extends BaseEntity {
  branchId: string;
  name: string;
  charge: number;
  estimatedMinutes: number;
  minOrderAmount: number;
  status: "active" | "inactive";
}

export interface ApprovalRequest extends BaseEntity {
  requestNumber: string;
  module: string;
  category:
    | "discount"
    | "cancellation"
    | "void"
    | "refund"
    | "cash_adjustment"
    | "stock_adjustment"
    | "wastage"
    | "purchase_order"
    | "leave"
    | "payroll";
  sourceId: string;
  sourceLabel: string;
  branchId: string;
  requestedBy: string;
  requestedAmount?: number;
  reason: string;
  approver?: string;
  decisionNote?: string;
  decidedAt?: string;
  status: "pending" | "approved" | "rejected" | "returned";
}

export interface AppNotification extends BaseEntity {
  branchId: string;
  title: string;
  message: string;
  type: "kot" | "delay" | "ready" | "stock" | "expiry" | "approval" | "shift" | "reservation" | "system";
  route?: string;
  read: boolean;
}

export interface ActivityLog extends BaseEntity {
  timestamp: string;
  user: string;
  role: string;
  branchId: string;
  action: string;
  module: string;
  sourceRef?: string;
  description: string;
}

export interface JournalEntry extends BaseEntity {
  entryNumber: string;
  branchId: string;
  date: string;
  description: string;
  sourceRef?: string;
  lines: { accountCode: string; accountName: string; debit: number; credit: number }[];
  totalDebit: number;
  totalCredit: number;
  status: "posted" | "reversed";
}

export interface AppSettings {
  id: "global";
  restaurantName: string;
  restaurantLogoDataUrl?: string;
  restaurantAddress: string;
  restaurantPhone: string;
  restaurantWebsite: string;
  restaurantType: string;
  currency: string;
  defaultOrderType: OrderType;
  requireTableClearance: boolean;
  discountApprovalThresholdPercent: number;
  roundingMode: "nearest_rupee" | "none" | "nearest_50_paise";
  stockConsumptionTiming: "on_prep_start" | "on_item_ready" | "on_kot_send";
  allowNegativeStock: boolean;
  kitchenSoundEnabled: boolean;
  kotDelayWarningMinutes: number;
  businessDateCutoffHour: number;
  receiptTemplate: "58mm" | "80mm" | "a4";
  posTileDensity: "compact" | "comfortable";
  kdsFontSize: "normal" | "large";
  loyaltyEarnPer100: number;
  loyaltyRedeemValuePerPoint: number;
  serviceChargePercent: number;
  packagingChargeDefault: number;
  demoReferenceDate: string;
}
