import { Link, Navigate, Route, Routes } from "react-router-dom";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { POSLayout } from "@/components/layout/POSLayout";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { POSPage } from "@/features/pos/POSPage";
import { KDSPage } from "@/features/kitchen/KDSPage";
import { KitchenStationsPage, ReadyQueuePage } from "@/features/kitchen/ReadyQueuePage";
import { FloorPlanPage } from "@/features/dining/FloorPlanPage";
import { ReservationsPage, WaitingListPage } from "@/features/dining/ReservationsPage";
import { OrdersPage } from "@/features/orders/OrdersPage";
import { CombosPage, MenuCategoriesPage, MenuItemsPage, ModifiersPage } from "@/features/menu/MenuPages";
import {
  BillsPage,
  DailyClosingPage,
  ExpensesPage,
  FinanceDashboardPage,
  PaymentsPage,
  RefundsPage,
  ShiftsPage,
} from "@/features/finance/FinancePages";
import {
  IngredientsPage,
  InventoryDashboardPage,
  RecipesPage,
  StocktakePage,
  StockTransfersPage,
  WastagePage,
} from "@/features/inventory/InventoryPages";
import { GoodsReceiptsPage, PurchaseOrdersPage, SuppliersPage } from "@/features/purchasing/PurchasingPages";
import {
  ApprovalsPage,
  BranchesPage,
  CustomersPage,
  DeliveryPage,
  LoyaltyFeedbackPage,
  MarketingPage,
  PayrollPage,
  StaffPage,
  TakeawayPage,
} from "@/features/operations/OperationsPages";
import { ReportsPage } from "@/features/reports/ReportsPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import {
  CashierPortalPage,
  CustomerMenuDemoPage,
  InventoryPortalPage,
  KitchenPortalPage,
  WaiterPortalPage,
} from "@/features/portals/PortalsPages";
import { Button } from "@/components/ui/button";

function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-3">
      <div className="font-mono-num text-5xl font-bold text-primary">404</div>
      <h1 className="text-xl font-bold">Page Not Found</h1>
      <p className="text-sm text-muted-foreground max-w-sm">
        The requested Poeage DineFlow360 route does not exist.
      </p>
      <Button asChild>
        <Link to="/dashboard">Return to Dashboard</Link>
      </Button>
    </div>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* Dedicated Full-Screen POS Terminal */}
      <Route path="/pos" element={<POSLayout />}>
        <Route index element={<POSPage />} />
        <Route path="new" element={<POSPage />} />
        <Route path="orders/:id" element={<POSPage />} />
      </Route>

      {/* Dedicated Full-Screen Kitchen Display System */}
      <Route path="/kitchen" element={<KDSPage />} />

      {/* Main Administration & Operational Workspace */}
      <Route element={<AdminLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/shifts" element={<ShiftsPage />} />
        <Route path="/daily-closing" element={<DailyClosingPage />} />
        <Route path="/approvals" element={<ApprovalsPage />} />

        {/* Orders */}
        <Route path="/orders" element={<OrdersPage mode="all" />} />
        <Route path="/orders/open" element={<OrdersPage mode="open" />} />
        <Route path="/orders/held" element={<OrdersPage mode="held" />} />
        <Route path="/orders/completed" element={<OrdersPage mode="completed" />} />

        {/* Dine-In */}
        <Route path="/dining/floor-plan" element={<FloorPlanPage />} />
        <Route path="/dining/tables" element={<FloorPlanPage />} />
        <Route path="/dining/reservations" element={<ReservationsPage />} />
        <Route path="/dining/waiting-list" element={<WaitingListPage />} />

        {/* Kitchen sub-routes */}
        <Route path="/kitchen/ready" element={<ReadyQueuePage />} />
        <Route path="/kitchen/stations" element={<KitchenStationsPage />} />
        <Route path="/kitchen/stations/:id" element={<KitchenStationsPage />} />

        {/* Menu */}
        <Route path="/menu" element={<Navigate to="/menu/items" replace />} />
        <Route path="/menu/items" element={<MenuItemsPage />} />
        <Route path="/menu/categories" element={<MenuCategoriesPage />} />
        <Route path="/menu/modifiers" element={<ModifiersPage />} />
        <Route path="/menu/combos" element={<CombosPage />} />

        {/* Takeaway & Delivery */}
        <Route path="/takeaway" element={<TakeawayPage />} />
        <Route path="/delivery" element={<DeliveryPage />} />

        {/* Customers */}
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/loyalty" element={<LoyaltyFeedbackPage />} />

        {/* Inventory */}
        <Route path="/inventory" element={<InventoryDashboardPage />} />
        <Route path="/inventory/ingredients" element={<IngredientsPage />} />
        <Route path="/inventory/recipes" element={<RecipesPage />} />
        <Route path="/inventory/wastage" element={<WastagePage />} />
        <Route path="/inventory/stocktake" element={<StocktakePage />} />
        <Route path="/inventory/transfers" element={<StockTransfersPage />} />

        {/* Purchasing */}
        <Route path="/purchasing/suppliers" element={<SuppliersPage />} />
        <Route path="/purchasing/orders" element={<PurchaseOrdersPage />} />
        <Route path="/purchasing/receipts" element={<GoodsReceiptsPage />} />

        {/* Finance */}
        <Route path="/finance" element={<FinanceDashboardPage />} />
        <Route path="/finance/bills" element={<BillsPage />} />
        <Route path="/finance/payments" element={<PaymentsPage />} />
        <Route path="/finance/refunds" element={<RefundsPage />} />
        <Route path="/finance/expenses" element={<ExpensesPage />} />

        {/* Staff, Payroll, Marketing, Branches */}
        <Route path="/staff" element={<StaffPage />} />
        <Route path="/payroll" element={<PayrollPage />} />
        <Route path="/marketing" element={<MarketingPage />} />
        <Route path="/branches" element={<BranchesPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/settings" element={<SettingsPage />} />

        {/* Role Portals & Optional Customer QR Menu Demo */}
        <Route path="/portal/cashier" element={<CashierPortalPage />} />
        <Route path="/portal/waiter" element={<WaiterPortalPage />} />
        <Route path="/portal/kitchen" element={<KitchenPortalPage />} />
        <Route path="/portal/inventory" element={<InventoryPortalPage />} />
        <Route path="/customer-menu/:tableReference" element={<CustomerMenuDemoPage />} />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
