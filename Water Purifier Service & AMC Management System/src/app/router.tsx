import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LeadsPage } from '@/features/crm/LeadsPage';
import { CustomersPage, CustomerDetailPage } from '@/features/crm/CustomersPage';
import { LocationsPage } from '@/features/crm/LocationsPage';
import { QuotationsPage, SalesOrdersPage } from '@/features/sales/SalesPages';
import {
  InstallationsPage,
  InstalledPurifiersPage,
  PurifierDetailPage,
  SerialRegistryPage,
  PurifierHistoryPage,
  ServiceObservationsPage,
} from '@/features/equipment/EquipmentPages';
import { ServiceRequestsPage, WorkOrdersPage, DispatchPage, ServiceCalendarPage } from '@/features/service/ServicePages';
import { FilterReplacementPage, MaintenancePage, ServicePackagesPage } from '@/features/service/FilterAndMaintenancePages';
import { AMCContractsPage, AMCDetailPage, AMCRenewalsPage, SubscriptionsPage, WarrantiesPage, RMAPage } from '@/features/amc/AMCPages';
import {
  ProductsPage,
  InventoryPage,
  WarehousesPage,
  TechnicianStockPage,
  MaterialIssuesPage,
  StockTransfersPage,
  StockAdjustmentsPage,
} from '@/features/inventory/InventoryPages';
import {
  SuppliersPage,
  PurchaseOrdersPage,
  GoodsReceiptsPage,
  PurchaseReturnsPage,
  SupplierPaymentsPage,
} from '@/features/procurement/ProcurementPages';
import {
  InvoicesPage,
  CustomerPaymentsPage,
  CollectionsPage,
  ExpensesPage,
  ProfitabilityPage,
} from '@/features/finance/FinancePages';
import {
  TechniciansPage,
  StaffPage,
  AttendancePage,
  TechnicianPerformancePage,
} from '@/features/workforce/WorkforcePages';
import {
  ReportsPage,
  NotificationsPage,
  DocumentsPage,
  ActivityPage,
  SettingsPage,
  AboutPage,
} from '@/features/utilities/UtilitiesPages';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'leads', element: <LeadsPage /> },
      { path: 'customers', element: <CustomersPage /> },
      { path: 'customers/:id', element: <CustomerDetailPage /> },
      { path: 'locations', element: <LocationsPage /> },
      { path: 'quotations', element: <QuotationsPage /> },
      { path: 'sales-orders', element: <SalesOrdersPage /> },
      { path: 'installations', element: <InstallationsPage /> },
      { path: 'installation-calendar', element: <ServiceCalendarPage title="Installation Calendar" categoryFilter="Installation" /> },
      { path: 'installed-purifiers', element: <InstalledPurifiersPage /> },
      { path: 'installed-purifiers/:id', element: <PurifierDetailPage /> },
      { path: 'serial-registry', element: <SerialRegistryPage /> },
      { path: 'purifier-history', element: <PurifierHistoryPage /> },
      { path: 'service-observations', element: <ServiceObservationsPage /> },
      { path: 'service-requests', element: <ServiceRequestsPage /> },
      { path: 'work-orders', element: <WorkOrdersPage /> },
      { path: 'dispatch', element: <DispatchPage /> },
      { path: 'calendar', element: <ServiceCalendarPage /> },
      { path: 'filter-replacements', element: <FilterReplacementPage /> },
      { path: 'maintenance', element: <MaintenancePage /> },
      { path: 'service-packages', element: <ServicePackagesPage /> },
      { path: 'amc-contracts', element: <AMCContractsPage /> },
      { path: 'amc-contracts/:id', element: <AMCDetailPage /> },
      { path: 'amc-renewals', element: <AMCRenewalsPage /> },
      { path: 'subscriptions', element: <SubscriptionsPage /> },
      { path: 'warranties', element: <WarrantiesPage /> },
      { path: 'rma', element: <RMAPage /> },
      { path: 'products', element: <ProductsPage /> },
      { path: 'inventory', element: <InventoryPage /> },
      { path: 'warehouses', element: <WarehousesPage /> },
      { path: 'technician-stock', element: <TechnicianStockPage /> },
      { path: 'material-issues', element: <MaterialIssuesPage /> },
      { path: 'stock-transfers', element: <StockTransfersPage /> },
      { path: 'stock-adjustments', element: <StockAdjustmentsPage /> },
      { path: 'suppliers', element: <SuppliersPage /> },
      { path: 'purchase-orders', element: <PurchaseOrdersPage /> },
      { path: 'goods-receipts', element: <GoodsReceiptsPage /> },
      { path: 'purchase-returns', element: <PurchaseReturnsPage /> },
      { path: 'supplier-payments', element: <SupplierPaymentsPage /> },
      { path: 'invoices', element: <InvoicesPage /> },
      { path: 'payments', element: <CustomerPaymentsPage /> },
      { path: 'collections', element: <CollectionsPage /> },
      { path: 'expenses', element: <ExpensesPage /> },
      { path: 'profitability', element: <ProfitabilityPage /> },
      { path: 'technicians', element: <TechniciansPage /> },
      { path: 'staff', element: <StaffPage /> },
      { path: 'attendance', element: <AttendancePage /> },
      { path: 'technician-performance', element: <TechnicianPerformancePage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'documents', element: <DocumentsPage /> },
      { path: 'activity', element: <ActivityPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <Navigate to="/dashboard" replace /> },
    ],
  },
]);
