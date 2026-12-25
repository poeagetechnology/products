import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from './layouts/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { MetalRatesPage } from '@/features/metal-rates/MetalRatesPage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { JewelleryPOSPage } from '@/features/jewellery-pos/JewelleryPOSPage';
import { EstimatesPage } from '@/features/estimates/EstimatesPage';
import { SalesInvoicesPage } from '@/features/sales/SalesInvoicesPage';
import { SalesReturnsPage } from '@/features/sales-returns/SalesReturnsPage';
import { GoldExchangePage } from '@/features/gold-exchange/GoldExchangePage';
import { PaymentsPage } from '@/features/payments/PaymentsPage';
import { InventoryPage } from '@/features/inventory/InventoryPage';
import { CategoriesPage } from '@/features/categories/CategoriesPage';
import { MetalMastersPage } from '@/features/metal-masters/MetalMastersPage';
import { GemstonesPage } from '@/features/gemstones/GemstonesPage';
import { BarcodesPage } from '@/features/barcodes/BarcodesPage';
import { StockMovementsPage } from '@/features/stock-movements/StockMovementsPage';
import { StockTransfersPage } from '@/features/stock-transfers/StockTransfersPage';
import { StockAuditsPage } from '@/features/stock-audits/StockAuditsPage';
import {
  SuppliersPage,
  PurchaseOrdersPage,
  GoodsReceiptsPage,
  PurchaseInvoicesPage,
  PurchaseReturnsPage,
  SupplierPaymentsPage,
} from '@/features/purchases/PurchasesModules';
import {
  CustomersPage,
  CustomerLedgerPage,
  ReservationsPage,
  CustomOrdersPage,
  AdvancesPage,
  SavingsPlansPage,
} from '@/features/customers/CustomerModules';
import {
  RepairsPage,
  GoldsmithsPage,
  JobWorkPage,
  WorkshopLedgerPage,
} from '@/features/workshop/WorkshopModules';
import {
  CashCounterPage,
  DailyDaybookPage,
  ExpensesPage,
  ReceivablesPage,
  PayablesPage,
  PaymentSummariesPage,
} from '@/features/finance/FinanceModules';
import { ReportsPage } from '@/features/reports/ReportsPage';
import {
  BranchesPage,
  StaffPage,
  PermissionsPage,
  ActivityHistoryPage,
  SettingsPage,
  ImportExportPage,
  BackupRestorePage,
} from '@/features/admin/AdminModules';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'metal-rates', element: <MetalRatesPage /> },
      { path: 'notifications', element: <NotificationsPage /> },

      // Sales & Billing
      { path: 'pos', element: <JewelleryPOSPage /> },
      { path: 'estimates', element: <EstimatesPage /> },
      { path: 'sales', element: <SalesInvoicesPage /> },
      { path: 'sales-returns', element: <SalesReturnsPage /> },
      { path: 'gold-exchange', element: <GoldExchangePage /> },
      { path: 'payments', element: <PaymentsPage /> },

      // Stock & Catalogue
      { path: 'inventory', element: <InventoryPage /> },
      { path: 'categories', element: <CategoriesPage /> },
      { path: 'metal-masters', element: <MetalMastersPage /> },
      { path: 'gemstones', element: <GemstonesPage /> },
      { path: 'barcodes', element: <BarcodesPage /> },
      { path: 'stock-movements', element: <StockMovementsPage /> },
      { path: 'stock-transfers', element: <StockTransfersPage /> },
      { path: 'stock-audits', element: <StockAuditsPage /> },
      { path: 'damaged-stock', element: <InventoryPage onlyDamaged /> },

      // Purchases
      { path: 'suppliers', element: <SuppliersPage /> },
      { path: 'purchase-orders', element: <PurchaseOrdersPage /> },
      { path: 'goods-receipts', element: <GoodsReceiptsPage /> },
      { path: 'purchases', element: <PurchaseInvoicesPage /> },
      { path: 'purchase-returns', element: <PurchaseReturnsPage /> },
      { path: 'supplier-payments', element: <SupplierPaymentsPage /> },

      // Customer Management
      { path: 'customers', element: <CustomersPage /> },
      { path: 'customer-ledger', element: <CustomerLedgerPage /> },
      { path: 'reservations', element: <ReservationsPage /> },
      { path: 'custom-orders', element: <CustomOrdersPage /> },
      { path: 'advances', element: <AdvancesPage /> },
      { path: 'savings-plans', element: <SavingsPlansPage /> },

      // Workshop
      { path: 'repairs', element: <RepairsPage /> },
      { path: 'goldsmiths', element: <GoldsmithsPage /> },
      { path: 'job-work', element: <JobWorkPage /> },
      { path: 'workshop-ledger', element: <WorkshopLedgerPage /> },
      { path: 'wip', element: <JobWorkPage wipOnly /> },

      // Finance
      { path: 'cash-counter', element: <CashCounterPage /> },
      { path: 'daybook', element: <DailyDaybookPage /> },
      { path: 'expenses', element: <ExpensesPage /> },
      { path: 'receivables', element: <ReceivablesPage /> },
      { path: 'payables', element: <PayablesPage /> },
      { path: 'payment-summaries', element: <PaymentSummariesPage /> },

      // Business Intelligence
      { path: 'reports/sales', element: <ReportsPage kind="sales" /> },
      { path: 'reports/inventory', element: <ReportsPage kind="inventory" /> },
      { path: 'reports/purchases', element: <ReportsPage kind="purchases" /> },
      { path: 'reports/profitability', element: <ReportsPage kind="profitability" /> },
      { path: 'reports/customers', element: <ReportsPage kind="customers" /> },
      { path: 'reports/exchange', element: <ReportsPage kind="exchange" /> },
      { path: 'reports/workshop', element: <ReportsPage kind="workshop" /> },
      { path: 'reports/branches', element: <ReportsPage kind="branches" /> },

      // Administration
      { path: 'branches', element: <BranchesPage /> },
      { path: 'staff', element: <StaffPage /> },
      { path: 'permissions', element: <PermissionsPage /> },
      { path: 'activity-history', element: <ActivityHistoryPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'import-export', element: <ImportExportPage /> },
      { path: 'backup-restore', element: <BackupRestorePage /> },

      // Fallback
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
