export type UnitCode = 'kg' | 'g' | 'l' | 'ml' | 'pcs' | 'pack' | 'box' | 'loaf';

export type PaymentMethod =
  | 'Cash — Demo'
  | 'UPI — Simulated'
  | 'Card — Simulated'
  | 'Bank Transfer — Simulated'
  | 'Customer Credit';

export type ProductType =
  | 'Manufactured Product'
  | 'Purchased Finished Product'
  | 'Custom Order Product'
  | 'Packaging Item'
  | 'Beverage'
  | 'Service or Additional Charge';

export interface BakeryProfile {
  id: string;
  name: string;
  businessType: string;
  address: string;
  city: string;
  state: string;
  contact: string;
  email: string;
  invoiceDisplayName: string;
  demoTaxNote: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  address: string;
  isCentralKitchen: boolean;
  isRetailOutlet: boolean;
  workingHours: string;
  phone: string;
  active: boolean;
}

export interface ProductCategory {
  id: string;
  code: string;
  name: string;
  description: string;
  color: string;
  sortOrder: number;
  active: boolean;
}

export interface ProductVariant {
  id: string;
  productId: string;
  name: string;
  sku: string;
  barcode: string;
  weightGrams?: number;
  flavour?: string;
  isEgglessLabel?: boolean;
  sellingPrice: number;
  wholesalePrice: number;
  standardCost: number;
  active: boolean;
}

export interface Product {
  id: string;
  code: string;
  sku: string;
  barcode: string;
  name: string;
  categoryId: string;
  description: string;
  imageUrl: string;
  productType: ProductType;
  unit: UnitCode;
  sellingPrice: number;
  wholesalePrice: number;
  standardCost: number;
  taxRate: number; // percentage e.g. 5, 12, 18
  reorderLevel: number;
  shelfLifeDays: number;
  recipeId?: string;
  availableBranchIds: string[];
  active: boolean;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PriceList {
  id: string;
  code: string;
  name: string;
  type: 'Retail' | 'Wholesale' | 'Corporate' | 'Branch' | 'Seasonal';
  branchId?: string;
  discountPercent: number;
  effectiveFrom: string;
  effectiveTo?: string;
  priority: number;
  active: boolean;
}

export interface OfferRule {
  id: string;
  code: string;
  name: string;
  offerType: 'Percentage' | 'Fixed Amount' | 'Coupon' | 'Combo';
  couponCode?: string;
  applicableCategoryId?: string;
  minPurchaseValue: number;
  discountValue: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  effectiveFrom: string;
  effectiveTo: string;
  active: boolean;
}

export interface Ingredient {
  id: string;
  code: string;
  name: string;
  category:
    | 'Flour and Grains'
    | 'Sugar and Sweeteners'
    | 'Dairy Ingredients'
    | 'Chocolate'
    | 'Oils and Fats'
    | 'Baking Ingredients'
    | 'Flavouring Ingredients'
    | 'Nuts and Dry Fruits'
    | 'Fruit Ingredients'
    | 'Decoration Materials'
    | 'Purchased Components';
  baseUnit: UnitCode;
  purchaseUnit: UnitCode;
  conversionFactor: number; // 1 purchaseUnit = conversionFactor * baseUnit
  availableQty: number;
  reservedQty: number;
  reorderLevel: number;
  unitCost: number; // per baseUnit (weighted average)
  preferredSupplierId?: string;
  storageLocation: string;
  shelfLifeDays: number;
  notes?: string;
  archived: boolean;
  updatedAt: string;
}

export interface PackagingMaterial {
  id: string;
  code: string;
  name: string;
  category:
    | 'Cake Boxes'
    | 'Pastry Boxes'
    | 'Bread Bags'
    | 'Cookie Pouches'
    | 'Paper Bags'
    | 'Disposable Containers'
    | 'Cake Boards'
    | 'Decorative Ribbons'
    | 'Product Labels';
  dimensions: string;
  unit: UnitCode;
  unitCost: number;
  availableQty: number;
  reorderLevel: number;
  preferredSupplierId?: string;
  applicableCategoryIds: string[];
  active: boolean;
}

export interface RecipeIngredientLine {
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: UnitCode;
  baseQuantity: number;
  baseUnit: UnitCode;
  unitCostSnapshot: number;
  lineCost: number;
}

export interface RecipePackagingLine {
  packagingId: string;
  packagingName: string;
  quantity: number;
  unitCostSnapshot: number;
  lineCost: number;
}

export interface Recipe {
  id: string;
  code: string;
  name: string;
  productId: string;
  variantId?: string;
  version: number;
  expectedOutput: number;
  outputUnit: UnitCode;
  ingredients: RecipeIngredientLine[];
  packaging: RecipePackagingLine[];
  laborAllowance: number;
  overheadAllowance: number;
  expectedLossPercent: number;
  materialCost: number;
  packagingCost: number;
  estimatedBatchCost: number;
  estimatedUnitCost: number;
  notes?: string;
  status: 'Active' | 'Draft' | 'Archived';
  updatedAt: string;
}

export type ProductionOrderStatus =
  | 'Draft'
  | 'Planned'
  | 'Material Review Pending'
  | 'Materials Reserved'
  | 'In Production'
  | 'Output Recorded'
  | 'Documentation Review Pending'
  | 'Finished Stock Received'
  | 'Completed'
  | 'Cancelled';

export interface ProductionOrder {
  id: string;
  orderNumber: string;
  branchId: string;
  productId: string;
  productName: string;
  recipeId: string;
  recipeVersion: number;
  plannedQty: number;
  recordedOutput: number;
  acceptableOutput: number;
  rejectedQty: number;
  scheduledDate: string;
  startTime: string;
  expectedCompletion: string;
  assignedTeam: string;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  materialStatus: 'Pending' | 'Reserved' | 'Issued' | 'Shortage';
  status: ProductionOrderStatus;
  linkedCakeOrderId?: string;
  estimatedCost: number;
  actualCost: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type BatchStatus =
  | 'Planned'
  | 'In Progress'
  | 'Output Recorded'
  | 'Documentation Pending'
  | 'Approved for Demo Stock'
  | 'Stock Received'
  | 'Quarantined'
  | 'Closed';

export interface ProductionBatch {
  id: string;
  batchNumber: string;
  productionOrderId: string;
  orderNumber: string;
  branchId: string;
  productId: string;
  productName: string;
  recipeId: string;
  recipeVersion: number;
  plannedQty: number;
  actualOutput: number;
  acceptableOutput: number;
  rejectedQty: number;
  yieldPercent: number;
  totalCost: number;
  actualUnitCost: number;
  productionDate: string;
  expiryDate: string;
  assignedStaff: string;
  status: BatchStatus;
  stockReceived: boolean;
  reviewNotes?: string;
  reviewerName?: string;
  reviewedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface InventoryBatch {
  id: string;
  batchNumber: string;
  itemType: 'finished' | 'ingredient' | 'packaging';
  itemId: string;
  itemName: string;
  skuOrCode: string;
  branchId: string;
  sourceRef: string;
  receivedDate: string;
  productionDate?: string;
  expiryDate?: string;
  originalQty: number;
  availableQty: number;
  reservedQty: number;
  unit: UnitCode;
  unitCost: number;
  status:
    | 'Available'
    | 'Reserved'
    | 'Approaching Recorded Expiry'
    | 'Recorded Expired'
    | 'Quarantined'
    | 'Depleted'
    | 'Written Off';
}

export type StockMovementType =
  | 'Opening Balance'
  | 'Purchase Receipt'
  | 'Production Material Issue'
  | 'Production Material Return'
  | 'Finished Production Receipt'
  | 'Retail Sale'
  | 'Wholesale Fulfillment'
  | 'Customer Return'
  | 'Branch Transfer In'
  | 'Branch Transfer Out'
  | 'Wastage'
  | 'Write-off'
  | 'Authorized Adjustment';

export interface StockMovement {
  id: string;
  movementRef: string;
  itemType: 'finished' | 'ingredient' | 'packaging';
  itemId: string;
  itemName: string;
  batchNumber?: string;
  branchId: string;
  targetBranchId?: string;
  type: StockMovementType;
  quantity: number; // positive = in, negative = out
  unit: UnitCode;
  unitCost: number;
  sourceRef: string;
  userName: string;
  reason: string;
  date: string;
}

export interface StockTransfer {
  id: string;
  transferNumber: string;
  sourceBranchId: string;
  destinationBranchId: string;
  itemType: 'finished' | 'ingredient';
  itemId: string;
  itemName: string;
  batchNumber?: string;
  requestedQty: number;
  approvedQty: number;
  receivedQty: number;
  unit: UnitCode;
  unitCost: number;
  status:
    | 'Requested'
    | 'Approved'
    | 'Packed'
    | 'Dispatched — Demo'
    | 'In Transit — Demo'
    | 'Partially Received'
    | 'Received'
    | 'Cancelled';
  dispatchDate?: string;
  expectedDate: string;
  receivedDate?: string;
  assignedEmployee: string;
  notes?: string;
  createdAt: string;
}

export interface StockCountSession {
  id: string;
  countRef: string;
  branchId: string;
  countDate: string;
  status: 'Draft' | 'Pending Review' | 'Approved' | 'Closed';
  reviewer?: string;
  items: {
    itemType: 'finished' | 'ingredient';
    itemId: string;
    itemName: string;
    batchNumber?: string;
    systemQty: number;
    countedQty: number;
    variance: number;
    unit: UnitCode;
    reason?: string;
  }[];
  createdAt: string;
}

export interface WastageRecord {
  id: string;
  wastageNumber: string;
  branchId: string;
  itemType: 'finished' | 'ingredient' | 'packaging';
  itemId: string;
  itemName: string;
  batchNumber?: string;
  category:
    | 'Production Rejection'
    | 'Recorded Ingredient Loss'
    | 'Damaged Packaging'
    | 'Damaged Finished Product'
    | 'Unsold Product'
    | 'Recorded Expired Product'
    | 'Spillage'
    | 'Inventory Adjustment';
  quantity: number;
  unit: UnitCode;
  unitCost: number;
  totalCost: number;
  reason: string;
  sourceRef?: string;
  date: string;
  recordedBy: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  stockDeducted: boolean;
  notes?: string;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  category: 'Retail' | 'Repeat' | 'Corporate' | 'Wholesale';
  mobile: string; // masked demo contact
  email: string; // example.com
  city: string;
  companyName?: string;
  creditLimit: number;
  outstandingBalance: number;
  loyaltyPoints: number;
  totalSpent: number;
  ordersCount: number;
  birthday?: string; // MM-DD
  anniversary?: string; // MM-DD
  notes?: string;
  archived: boolean;
  createdAt: string;
}

export interface LoyaltyTransaction {
  id: string;
  customerId: string;
  date: string;
  type: 'Earned' | 'Redeemed' | 'Reversed';
  points: number;
  sourceRef: string;
  notes: string;
}

export interface SaleItem {
  productId: string;
  variantId?: string;
  productName: string;
  sku: string;
  unit: UnitCode;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  lineTotal: number;
  batchNumber?: string;
}

export interface SalePaymentSplit {
  method: PaymentMethod;
  amount: number;
  reference?: string;
}

export interface Sale {
  id: string;
  saleNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  branchId: string;
  saleType: 'Retail' | 'Custom Cake' | 'Wholesale' | 'Pre-order';
  customerId?: string;
  customerName: string;
  cashierName: string;
  date: string;
  items: SaleItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  roundingAdjustment: number;
  totalAmount: number;
  amountPaid: number;
  outstandingBalance: number;
  paymentMethod: PaymentMethod;
  paymentSplits: SalePaymentSplit[];
  status: 'Completed' | 'Partially Paid' | 'Refunded' | 'Returned' | 'Cancelled';
  notes?: string;
}

export interface HeldCart {
  id: string;
  label: string;
  branchId: string;
  customerId?: string;
  customerName: string;
  items: {
    productId: string;
    variantId?: string;
    productName: string;
    sku: string;
    unit: UnitCode;
    quantity: number;
    unitPrice: number;
    unitCost: number;
    taxRate: number;
    discountAmount: number;
    imageUrl: string;
  }[];
  billDiscount: number;
  createdAt: string;
}

export type CakeOrderStatus =
  | 'Enquiry'
  | 'Design Discussion'
  | 'Quotation Prepared'
  | 'Pending Deposit'
  | 'Confirmed'
  | 'Production Scheduled'
  | 'Preparing'
  | 'Decorating'
  | 'Packing'
  | 'Ready for Pickup'
  | 'Out for Delivery — Demo'
  | 'Completed'
  | 'Cancelled';

export interface CustomCakeOrder {
  id: string;
  orderNumber: string;
  branchId: string;
  customerId?: string;
  customerName: string;
  contact: string;
  occasion:
    | 'Birthday'
    | 'Wedding'
    | 'Anniversary'
    | 'Engagement'
    | 'Baby Shower'
    | 'Graduation'
    | 'Corporate Celebration'
    | 'Festival'
    | 'Other Occasion';
  deliveryDate: string;
  requiredTime: string;
  fulfillmentType: 'Pickup' | 'Delivery — Demo';
  cakeType: string;
  flavour: string;
  weightKg: number;
  shape: string;
  tiers: number;
  decorationCategory: string;
  themeDescription: string;
  messageOnCake: string;
  dietaryLabel: string;
  designColor: string;
  basePrice: number;
  decorationCharge: number;
  packagingCharge: number;
  deliveryCharge: number;
  discount: number;
  totalAmount: number;
  depositRequired: number;
  depositPaid: number;
  balanceAmount: number;
  assignedBaker: string;
  assignedDecorator: string;
  linkedProductionOrderId?: string;
  invoiceId?: string;
  status: CakeOrderStatus;
  notes?: string;
  createdAt: string;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  branchId: string;
  customerId?: string;
  customerName: string;
  orderCategory:
    | 'Bread Pre-order'
    | 'Pastry Order'
    | 'Snack Box Order'
    | 'Festival Gift Box'
    | 'Party Order'
    | 'Corporate Order'
    | 'Bulk Bakery Order';
  orderType: 'Pre-order' | 'Wholesale';
  requestedDate: string;
  fulfillmentMethod: 'Pickup' | 'Delivery — Demo';
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unit: UnitCode;
    unitPrice: number;
    lineTotal: number;
  }[];
  totalAmount: number;
  depositPaid: number;
  balanceAmount: number;
  status:
    | 'Draft'
    | 'Confirmed'
    | 'Pending Stock'
    | 'Production Scheduled'
    | 'Preparing'
    | 'Packed'
    | 'Ready'
    | 'Fulfilled'
    | 'Cancelled';
  notes?: string;
  createdAt: string;
}

export interface DeliveryAssignment {
  id: string;
  deliveryRef: string;
  orderRef: string;
  customerName: string;
  branchId: string;
  deliveryDate: string;
  deliveryTime: string;
  addressPlaceholder: string;
  assignedStaff: string;
  deliveryCharge: number;
  status:
    | 'Scheduled'
    | 'Packing Pending'
    | 'Ready'
    | 'Assigned'
    | 'Out for Delivery — Demo'
    | 'Delivered — Demo'
    | 'Pickup Completed'
    | 'Failed Delivery Record'
    | 'Cancelled';
  notes?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  saleId?: string;
  branchId: string;
  customerId?: string;
  customerName: string;
  saleType: 'Retail' | 'Custom Cake' | 'Wholesale' | 'Pre-order';
  date: string;
  dueDate: string;
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  amountPaid: number;
  creditAmount: number;
  outstandingBalance: number;
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled' | 'Credited';
}

export interface PaymentRecord {
  id: string;
  paymentRef: string;
  invoiceId?: string;
  invoiceNumber?: string;
  customerId?: string;
  customerName: string;
  branchId: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  type: 'Invoice Payment' | 'Cake Deposit' | 'Advance' | 'Refund';
  reference: string;
  recordedBy: string;
  notes?: string;
}

export interface SalesReturn {
  id: string;
  returnRef: string;
  saleId: string;
  saleNumber: string;
  branchId: string;
  productId: string;
  productName: string;
  batchNumber?: string;
  quantity: number;
  refundAmount: number;
  reason: string;
  condition: string;
  disposition:
    | 'Quarantine'
    | 'Write-off'
    | 'Administrative Review'
    | 'Authorized Return to Eligible Demo Stock';
  date: string;
  approvedBy: string;
}

export interface CashierSession {
  id: string;
  sessionRef: string;
  branchId: string;
  counterNumber: string;
  cashierName: string;
  openedAt: string;
  closedAt?: string;
  openingBalance: number;
  cashSales: number;
  cashRefunds: number;
  cashExpenses: number;
  expectedClosingCash: number;
  countedClosingCash?: number;
  variance?: number;
  status: 'Open' | 'Closed';
  notes?: string;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  category:
    | 'Flour Suppliers'
    | 'Dairy Suppliers'
    | 'Chocolate Suppliers'
    | 'Ingredient Suppliers'
    | 'Packaging Suppliers'
    | 'Decoration Material Suppliers'
    | 'Beverage Suppliers'
    | 'Equipment Suppliers';
  contactPerson: string;
  mobile: string;
  email: string;
  city: string;
  paymentTerms: string;
  leadTimeDays: number;
  outstandingBalance: number;
  totalPurchased: number;
  active: boolean;
  notes?: string;
}

export interface PurchaseOrderItem {
  itemType: 'ingredient' | 'packaging' | 'finished';
  itemId: string;
  itemName: string;
  unit: UnitCode;
  orderedQty: number;
  receivedQty: number;
  unitCost: number;
  lineTotal: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  branchId: string;
  orderDate: string;
  expectedDate: string;
  items: PurchaseOrderItem[];
  subtotal: number;
  taxAmount: number;
  additionalCharges: number;
  totalAmount: number;
  amountPaid: number;
  status:
    | 'Draft'
    | 'Submitted'
    | 'Approved'
    | 'Rejected'
    | 'Ordered'
    | 'Partially Received'
    | 'Received'
    | 'Closed'
    | 'Cancelled';
  notes?: string;
  createdAt: string;
}

export interface GoodsReceipt {
  id: string;
  grnNumber: string;
  poId: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  branchId: string;
  receivedDate: string;
  items: {
    itemType: 'ingredient' | 'packaging' | 'finished';
    itemId: string;
    itemName: string;
    receivedQty: number;
    acceptedQty: number;
    rejectedQty: number;
    unit: UnitCode;
    unitCost: number;
    batchNumber: string;
    expiryDate?: string;
  }[];
  totalValue: number;
  notes?: string;
}

export interface SupplierPayment {
  id: string;
  paymentRef: string;
  supplierId: string;
  supplierName: string;
  poNumber?: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  notes?: string;
}

export interface Expense {
  id: string;
  expenseRef: string;
  branchId: string;
  category:
    | 'Raw Material Purchases'
    | 'Packaging Purchases'
    | 'Salaries'
    | 'Electricity'
    | 'Water'
    | 'Rent'
    | 'Equipment Maintenance'
    | 'Transportation'
    | 'Delivery Costs'
    | 'Marketing'
    | 'Cleaning Supplies'
    | 'Office Expenses';
  date: string;
  description: string;
  amount: number;
  payee: string;
  paymentMethod: PaymentMethod;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Paid' | 'Cancelled';
  notes?: string;
}

export interface Employee {
  id: string;
  empId: string;
  name: string;
  designation: string;
  department: 'Production' | 'Decoration' | 'Sales & POS' | 'Inventory' | 'Delivery' | 'Finance' | 'HR & Admin';
  branchId: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract';
  joiningDate: string;
  mobile: string;
  email: string;
  shift: 'Early Morning (04:00-12:00)' | 'Morning (08:00-16:00)' | 'Afternoon (13:00-21:00)' | 'General (09:00-18:00)';
  basicSalary: number;
  allowances: number;
  deductions: number;
  active: boolean;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  branchId: string;
  date: string;
  status: 'Present' | 'Absent' | 'Half Day' | 'On Leave';
  checkIn?: string;
  checkOut?: string;
  notes?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  branchId: string;
  leaveType: 'Casual' | 'Sick' | 'Earned' | 'Unpaid';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  approver?: string;
}

export interface PayrollRecord {
  id: string;
  payrollRef: string;
  month: string; // YYYY-MM
  employeeId: string;
  employeeName: string;
  branchId: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  grossPay: number;
  netPay: number;
  status: 'Draft' | 'Approved' | 'Paid — Demo';
  paidDate?: string;
}

export interface Equipment {
  id: string;
  assetId: string;
  name: string;
  category:
    | 'Bakery Ovens'
    | 'Mixers'
    | 'Dough Preparation Equipment'
    | 'Refrigeration Equipment'
    | 'Display Counters'
    | 'Packaging Equipment'
    | 'Weighing Equipment'
    | 'POS Terminals';
  branchId: string;
  department: string;
  manufacturer: string;
  modelRef: string;
  purchaseDate: string;
  purchaseCost: number;
  maintenanceDueDate: string;
  assignedTechnician: string;
  status:
    | 'Available'
    | 'In Use'
    | 'Maintenance Scheduled'
    | 'Under Maintenance'
    | 'Out of Service'
    | 'Retired';
  notes?: string;
}

export interface CustomerFeedback {
  id: string;
  customerName: string;
  branchId: string;
  rating: number; // 1-5
  category: 'Product Quality' | 'Service' | 'Custom Cake' | 'Delivery' | 'Cleanliness';
  comment: string;
  date: string;
}

export interface AppNotification {
  id: string;
  category: 'Inventory' | 'Production' | 'Orders' | 'Finance' | 'Procurement' | 'Equipment' | 'HR';
  severity: 'info' | 'warning' | 'danger' | 'success';
  title: string;
  message: string;
  route: string;
  dedupeKey: string;
  read: boolean;
  dismissed: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  branchId: string;
  module: string;
  action: string;
  recordRef: string;
  userName: string;
  description: string;
}

export interface ReferenceCounter {
  key: string;
  prefix: string;
  year: number;
  sequence: number;
}

export interface AppSettings {
  id: string;
  currency: string;
  locale: string;
  timezone: string;
  dateFormat: string;
  expiryAlertDays: number;
  defaultTaxRate: number;
  invoicePrefix: string;
  receiptPrefix: string;
  productionPrefix: string;
  cakeOrderPrefix: string;
  defaultReceiptWidth: '58mm' | '80mm';
  maxCashierDiscountPercent: number;
  costingPolicy: 'Weighted Average';
  loyaltyEarnPer100: number;
  autoReserveOnPlan: boolean;
  allowPartialPosPayment: boolean;
}
