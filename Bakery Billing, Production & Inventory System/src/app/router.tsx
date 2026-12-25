import React from 'react';
import { createBrowserRouter, Link, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { PosPage } from '@/features/pos/PosPage';
import {
  BarcodesPage,
  CategoriesPage,
  OffersPage,
  PriceListsPage,
  ProductCataloguePage,
  VariantsPage,
} from '@/features/products/ProductsPages';
import { AllSalesPage, CashCounterPage, SalesReturnsPage } from '@/features/sales/SalesPages';
import {
  CostingPage,
  ProductionBatchesPage,
  ProductionDashboardPage,
  ProductionOrdersPage,
  ProductionPlanningPage,
  QualityRecordsPage,
  RecipesPage,
} from '@/features/production/ProductionPages';
import {
  IngredientsPage,
  InventoryBatchesPage,
  LowStockAlertsPage,
  PackagingPage,
  StockCountsPage,
  StockMovementsPage,
  StockTransfersPage,
  WastagePage,
} from '@/features/inventory/InventoryPages';
import {
  GoodsReceiptPage,
  PurchaseOrdersPage,
  SupplierPaymentsPage,
  SuppliersPage,
} from '@/features/procurement/ProcurementPages';
import {
  CakeCalendarPage,
  CustomCakeOrdersPage,
  CustomerOrdersPage,
  CustomersPage,
  DeliveryPage,
  FeedbackPage,
} from '@/features/custom-cakes/CustomCakesPages';
import {
  ExpensesPage,
  InvoicesPage,
  PaymentsPage,
  ProfitabilityPage,
} from '@/features/finance/FinancePages';
import {
  AttendancePage,
  BranchesPage,
  EmployeesPage,
  EquipmentPage,
  LeavePage,
  PayrollPage,
} from '@/features/hr/HrPages';
import {
  ActivityHistoryPage,
  NotificationsPage,
  ReportsPage,
} from '@/features/reports/ReportsPages';
import { AboutPage, HelpPage, SettingsPage } from '@/features/settings/SettingsPages';

const NotFoundPage: React.FC = () => (
  <div className="bakery-card max-w-md mx-auto my-16 p-8 text-center space-y-3">
    <div className="font-heading text-4xl font-bold text-primary-bakery">404</div>
    <h1 className="font-heading text-xl font-bold text-app">Workspace Not Found</h1>
    <p className="text-sm text-app-secondary">The requested route does not exist in Poeage Bakery ERP.</p>
    <Link
      to="/dashboard"
      className="inline-flex rounded-lg bg-primary-bakery px-4 py-2 text-sm font-semibold text-white"
    >
      Return to Dashboard
    </Link>
  </div>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'operations', element: <ProductionDashboardPage /> },
      { path: 'calendar', element: <CakeCalendarPage /> },

      // Sales & POS
      { path: 'pos', element: <PosPage /> },
      { path: 'sales', element: <AllSalesPage /> },
      { path: 'customer-orders', element: <CustomerOrdersPage /> },
      { path: 'custom-cakes', element: <CustomCakeOrdersPage /> },
      { path: 'advance-bookings', element: <CustomerOrdersPage filterType="Pre-order" /> },
      { path: 'sales-returns', element: <SalesReturnsPage /> },
      { path: 'cash-counter', element: <CashCounterPage /> },

      // Products
      { path: 'products', element: <ProductCataloguePage /> },
      { path: 'categories', element: <CategoriesPage /> },
      { path: 'variants', element: <VariantsPage /> },
      { path: 'price-lists', element: <PriceListsPage /> },
      { path: 'barcodes', element: <BarcodesPage /> },
      { path: 'offers', element: <OffersPage /> },

      // Production
      { path: 'production', element: <ProductionDashboardPage /> },
      { path: 'recipes', element: <RecipesPage /> },
      { path: 'costing', element: <CostingPage /> },
      { path: 'production-planning', element: <ProductionPlanningPage /> },
      { path: 'production-orders', element: <ProductionOrdersPage /> },
      { path: 'production-batches', element: <ProductionBatchesPage /> },
      { path: 'production-calendar', element: <CakeCalendarPage /> },
      { path: 'quality-records', element: <QualityRecordsPage /> },
      { path: 'wastage', element: <WastagePage /> },

      // Inventory
      { path: 'ingredients', element: <IngredientsPage /> },
      { path: 'packaging', element: <PackagingPage /> },
      { path: 'inventory', element: <InventoryBatchesPage mode="finished" /> },
      { path: 'stock-batches', element: <InventoryBatchesPage mode="all" /> },
      { path: 'stock-movements', element: <StockMovementsPage /> },
      { path: 'stock-transfers', element: <StockTransfersPage /> },
      { path: 'stock-counts', element: <StockCountsPage /> },
      { path: 'expiry-monitoring', element: <InventoryBatchesPage mode="expiry" /> },
      { path: 'low-stock', element: <LowStockAlertsPage /> },

      // Procurement
      { path: 'suppliers', element: <SuppliersPage /> },
      { path: 'purchase-requests', element: <PurchaseOrdersPage title="Purchase Requests" /> },
      { path: 'purchase-orders', element: <PurchaseOrdersPage title="Purchase Orders" /> },
      { path: 'goods-receipt', element: <GoodsReceiptPage /> },
      { path: 'purchase-returns', element: <GoodsReceiptPage /> },
      { path: 'supplier-payments', element: <SupplierPaymentsPage /> },

      // Customers & Delivery
      { path: 'customers', element: <CustomersPage /> },
      { path: 'corporate-customers', element: <CustomersPage categoryFilter="Corporate" /> },
      { path: 'wholesale', element: <CustomerOrdersPage filterType="Wholesale" /> },
      { path: 'cake-calendar', element: <CakeCalendarPage /> },
      { path: 'delivery', element: <DeliveryPage /> },
      { path: 'feedback', element: <FeedbackPage /> },

      // Finance
      { path: 'billing', element: <InvoicesPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'refunds', element: <PaymentsPage onlyRefunds /> },
      { path: 'outstanding', element: <InvoicesPage onlyOutstanding /> },
      { path: 'expenses', element: <ExpensesPage /> },
      { path: 'profitability', element: <ProfitabilityPage /> },

      // Admin & HR
      { path: 'branches', element: <BranchesPage /> },
      { path: 'employees', element: <EmployeesPage /> },
      { path: 'attendance', element: <AttendancePage /> },
      { path: 'leave', element: <LeavePage /> },
      { path: 'payroll', element: <PayrollPage /> },
      { path: 'equipment', element: <EquipmentPage /> },

      // Insights & System
      { path: 'reports', element: <ReportsPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'activity', element: <ActivityHistoryPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'help', element: <HelpPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
