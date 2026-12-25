import Dexie, { type EntityTable } from "dexie";
import { BRAND } from "@/config/brand";
import type {
  ActivityLog,
  AppNotification,
  AppSettings,
  ApprovalRequest,
  Bill,
  Branch,
  CashierShift,
  Combo,
  Customer,
  CustomerFeedback,
  DailyClosing,
  DeliveryZone,
  DiningArea,
  DiningSession,
  Employee,
  EmployeeAttendance,
  ExpenseRecord,
  GoodsReceipt,
  Ingredient,
  IngredientStockBatch,
  InventoryTransaction,
  JournalEntry,
  KitchenOrderTicket,
  KitchenStation,
  LoyaltyTransaction,
  MenuCategory,
  MenuItem,
  ModifierGroup,
  OfferCoupon,
  Order,
  PaymentRecord,
  PayrollRecord,
  PurchaseOrder,
  Recipe,
  RefundRecord,
  RestaurantTable,
  ServingRecord,
  Stocktake,
  StockTransfer,
  StockWastage,
  Supplier,
  SupplierBill,
  TableReservation,
  TaxGroup,
  WaitingListEntry,
} from "@/types";

export class PoeageDineFlowDB extends Dexie {
  branches!: EntityTable<Branch, "id">;
  diningAreas!: EntityTable<DiningArea, "id">;
  restaurantTables!: EntityTable<RestaurantTable, "id">;
  diningSessions!: EntityTable<DiningSession, "id">;
  reservations!: EntityTable<TableReservation, "id">;
  waitingList!: EntityTable<WaitingListEntry, "id">;
  kitchenStations!: EntityTable<KitchenStation, "id">;
  menuCategories!: EntityTable<MenuCategory, "id">;
  menuItems!: EntityTable<MenuItem, "id">;
  modifierGroups!: EntityTable<ModifierGroup, "id">;
  combos!: EntityTable<Combo, "id">;
  orders!: EntityTable<Order, "id">;
  kots!: EntityTable<KitchenOrderTicket, "id">;
  servingRecords!: EntityTable<ServingRecord, "id">;
  taxGroups!: EntityTable<TaxGroup, "id">;
  bills!: EntityTable<Bill, "id">;
  payments!: EntityTable<PaymentRecord, "id">;
  refunds!: EntityTable<RefundRecord, "id">;
  cashierShifts!: EntityTable<CashierShift, "id">;
  dailyClosings!: EntityTable<DailyClosing, "id">;
  customers!: EntityTable<Customer, "id">;
  loyaltyTransactions!: EntityTable<LoyaltyTransaction, "id">;
  feedback!: EntityTable<CustomerFeedback, "id">;
  ingredients!: EntityTable<Ingredient, "id">;
  recipes!: EntityTable<Recipe, "id">;
  stockBatches!: EntityTable<IngredientStockBatch, "id">;
  inventoryTransactions!: EntityTable<InventoryTransaction, "id">;
  wastage!: EntityTable<StockWastage, "id">;
  stocktakes!: EntityTable<Stocktake, "id">;
  stockTransfers!: EntityTable<StockTransfer, "id">;
  suppliers!: EntityTable<Supplier, "id">;
  purchaseOrders!: EntityTable<PurchaseOrder, "id">;
  goodsReceipts!: EntityTable<GoodsReceipt, "id">;
  supplierBills!: EntityTable<SupplierBill, "id">;
  expenses!: EntityTable<ExpenseRecord, "id">;
  employees!: EntityTable<Employee, "id">;
  attendance!: EntityTable<EmployeeAttendance, "id">;
  payroll!: EntityTable<PayrollRecord, "id">;
  offers!: EntityTable<OfferCoupon, "id">;
  deliveryZones!: EntityTable<DeliveryZone, "id">;
  approvals!: EntityTable<ApprovalRequest, "id">;
  notifications!: EntityTable<AppNotification, "id">;
  activityLogs!: EntityTable<ActivityLog, "id">;
  journalEntries!: EntityTable<JournalEntry, "id">;
  settings!: EntityTable<AppSettings, "id">;

  constructor() {
    super(BRAND.dbName);
    this.version(BRAND.dbVersion).stores({
      branches: "id, code, status",
      diningAreas: "id, branchId, displayOrder",
      restaurantTables: "id, branchId, areaId, tableNumber, status",
      diningSessions: "id, branchId, primaryTableId, status",
      reservations: "id, branchId, areaId, tableId, reservationDate, status",
      waitingList: "id, branchId, queueNumber, status",
      kitchenStations: "id, branchId, code, status",
      menuCategories: "id, displayOrder, status",
      menuItems: "id, code, categoryId, stationId, dietary, availability, status",
      modifierGroups: "id, name, status",
      combos: "id, code, status",
      orders: "id, orderNumber, branchId, businessDate, orderType, tableId, customerId, status, createdAt",
      kots: "id, kotNumber, orderId, branchId, stationId, status, createdAt",
      servingRecords: "id, orderId, kotId, branchId, servedAt",
      taxGroups: "id, name, status",
      bills: "id, billNumber, orderId, branchId, businessDate, status, createdAt",
      payments: "id, paymentNumber, billId, orderId, branchId, shiftId, method, paymentDate, status",
      refunds: "id, refundNumber, billId, branchId, shiftId, status",
      cashierShifts: "id, shiftNumber, branchId, cashierId, businessDate, status",
      dailyClosings: "id, branchId, businessDate, status",
      customers: "id, customerCode, phone, preferredBranchId, loyaltyTier, status",
      loyaltyTransactions: "id, customerId, orderId, type, createdAt",
      feedback: "id, branchId, orderId, rating, status",
      ingredients: "id, sku, category, branchId, status",
      recipes: "id, menuItemId, status",
      stockBatches: "id, batchCode, ingredientId, branchId, status, expiryDate",
      inventoryTransactions: "id, ingredientId, branchId, type, txDate",
      wastage: "id, wastageNumber, branchId, ingredientId, status",
      stocktakes: "id, stocktakeNumber, branchId, status",
      stockTransfers: "id, transferNumber, fromBranchId, toBranchId, status",
      suppliers: "id, code, status",
      purchaseOrders: "id, poNumber, branchId, supplierId, status",
      goodsReceipts: "id, grnNumber, poId, branchId, supplierId",
      supplierBills: "id, billNumber, supplierId, branchId, status",
      expenses: "id, voucherNumber, branchId, category, date, status",
      employees: "id, employeeCode, branchId, department, roleId, status",
      attendance: "id, employeeId, branchId, date, status",
      payroll: "id, employeeId, branchId, month, status",
      offers: "id, code, status",
      deliveryZones: "id, branchId, status",
      approvals: "id, requestNumber, category, branchId, status",
      notifications: "id, branchId, type, read, createdAt",
      activityLogs: "id, timestamp, branchId, module, action",
      journalEntries: "id, entryNumber, branchId, date, status",
      settings: "id",
    });
  }
}

export const db = new PoeageDineFlowDB();

// Same-browser cross-tab synchronization via BroadcastChannel
const syncChannel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("poeage_dineflow360_sync") : null;

export function broadcastDataChange(scope: string) {
  try {
    syncChannel?.postMessage({ scope, ts: Date.now() });
  } catch {
    // ignore in unsupported contexts
  }
}

export function subscribeDataChange(callback: (scope: string) => void): () => void {
  if (!syncChannel) return () => {};
  const handler = (event: MessageEvent<{ scope?: string }>) => {
    if (event.data?.scope) callback(event.data.scope);
  };
  syncChannel.addEventListener("message", handler);
  return () => syncChannel.removeEventListener("message", handler);
}
