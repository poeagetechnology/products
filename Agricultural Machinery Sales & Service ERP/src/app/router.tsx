import React from 'react';
import { Navigate, createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LeadsPage } from '@/features/sales/LeadsPage';
import { CustomersPage } from '@/features/sales/CustomersPage';
import { CustomerDetailPage } from '@/features/sales/CustomerDetailPage';
import { FarmsPage } from '@/features/sales/FarmsPage';
import { DemonstrationsPage } from '@/features/sales/DemonstrationsPage';
import { QuotationsPage } from '@/features/sales/QuotationsPage';
import { SalesOrdersPage } from '@/features/sales/SalesOrdersPage';
import {
  ExchangeEnquiriesPage,
  FinancingRecordsPage,
  SubsidyRecordsPage,
} from '@/features/sales/SalesExtraPages';
import { MachineryCataloguePage } from '@/features/machinery/MachineryCataloguePage';
import { MachineryStockPage } from '@/features/machinery/MachineryStockPage';
import { SerialRegistryPage } from '@/features/machinery/SerialRegistryPage';
import {
  CustomerEquipmentPage,
  DeliveriesPage,
  InspectionsPage,
  ReservationsPage,
} from '@/features/machinery/MachineryOpsPages';
import { WorkshopJobsPage } from '@/features/service/WorkshopJobsPage';
import { WorkshopJobDetailPage } from '@/features/service/WorkshopJobDetailPage';
import { WorkshopBoardPage } from '@/features/service/WorkshopBoardPage';
import {
  AMCContractsPage,
  FieldServicePage,
  MaintenancePage,
  OperatingHoursPage,
  RMAPage,
  ServiceCalendarPage,
  ServicePackagesPage,
  ServiceRequestsPage,
  WarrantyClaimsPage,
} from '@/features/service/ServiceOpsPages';
import {
  GoodsReceiptsPage,
  MaterialIssuesPage,
  MaterialRequestsPage,
  MechanicStockPage,
  PurchaseOrdersPage,
  PurchaseReturnsPage,
  SparePartsPage,
  StockAdjustmentsPage,
  StockTransfersPage,
  SupplierPaymentsPage,
  SuppliersPage,
  WarehouseInventoryPage,
} from '@/features/inventory/InventoryPages';
import {
  CollectionsPage,
  CustomerPaymentsPage,
  ExpensesPage,
  InvoicesPage,
  ProfitabilityPage,
} from '@/features/finance/FinancePages';
import {
  AttendancePage,
  EmployeePerformancePage,
  StaffPage,
  TechniciansPage,
} from '@/features/workforce/WorkforcePages';
import {
  ActivityHistoryPage,
  DocumentsPage,
  NotificationsPage,
  ReportsPage,
  SeasonalPlannerPage,
} from '@/features/intelligence/IntelligencePages';
import { SettingsPage } from '@/features/system/SettingsPage';
import { AboutPage } from '@/features/system/AboutPage';
import { EmptyState } from '@/components/common/EmptyState';
import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <div className="py-16">
      <EmptyState
        title="Page not found"
        description="The requested dealership route does not exist."
        action={
          <Link to="/dashboard" className="rounded-[6px] bg-primary px-4 py-2 text-[13px] font-semibold text-primary-foreground">
            Return to Dashboard
          </Link>
        }
      />
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      // Customer & Sales
      { path: 'leads', element: <LeadsPage /> },
      { path: 'customers', element: <CustomersPage /> },
      { path: 'customers/:id', element: <CustomerDetailPage /> },
      { path: 'farms', element: <FarmsPage /> },
      { path: 'demonstrations', element: <DemonstrationsPage /> },
      { path: 'quotations', element: <QuotationsPage /> },
      { path: 'sales-orders', element: <SalesOrdersPage /> },
      { path: 'sales-orders/:id', element: <SalesOrdersPage /> },
      { path: 'exchange-enquiries', element: <ExchangeEnquiriesPage /> },
      { path: 'financing-records', element: <FinancingRecordsPage /> },
      { path: 'subsidy-records', element: <SubsidyRecordsPage /> },
      // Machinery
      { path: 'machinery', element: <MachineryCataloguePage mode="machinery" /> },
      { path: 'machinery-stock', element: <MachineryStockPage /> },
      { path: 'machinery-stock/:id', element: <MachineryStockPage /> },
      { path: 'serial-registry', element: <SerialRegistryPage /> },
      { path: 'reservations', element: <ReservationsPage /> },
      { path: 'implements', element: <MachineryCataloguePage mode="implement" /> },
      { path: 'inspection-records', element: <InspectionsPage /> },
      { path: 'deliveries', element: <DeliveriesPage /> },
      { path: 'customer-equipment', element: <CustomerEquipmentPage /> },
      { path: 'customer-equipment/:id', element: <CustomerEquipmentPage /> },
      // Service & Workshop
      { path: 'service-requests', element: <ServiceRequestsPage /> },
      { path: 'workshop-jobs', element: <WorkshopJobsPage /> },
      { path: 'workshop-jobs/:id', element: <WorkshopJobDetailPage /> },
      { path: 'workshop-board', element: <WorkshopBoardPage /> },
      { path: 'field-service', element: <FieldServicePage /> },
      { path: 'dispatch', element: <ServiceCalendarPage title="Mechanic Dispatch" /> },
      { path: 'calendar', element: <ServiceCalendarPage title="Service Calendar" /> },
      { path: 'operating-hours', element: <OperatingHoursPage /> },
      { path: 'maintenance', element: <MaintenancePage /> },
      { path: 'service-packages', element: <ServicePackagesPage /> },
      { path: 'amc-contracts', element: <AMCContractsPage /> },
      { path: 'warranty-claims', element: <WarrantyClaimsPage /> },
      { path: 'rma', element: <RMAPage /> },
      // Inventory & Procurement
      { path: 'spare-parts', element: <SparePartsPage /> },
      { path: 'inventory', element: <WarehouseInventoryPage /> },
      { path: 'mechanic-stock', element: <MechanicStockPage /> },
      { path: 'material-requests', element: <MaterialRequestsPage /> },
      { path: 'material-issues', element: <MaterialIssuesPage /> },
      { path: 'stock-transfers', element: <StockTransfersPage /> },
      { path: 'stock-adjustments', element: <StockAdjustmentsPage /> },
      { path: 'suppliers', element: <SuppliersPage /> },
      { path: 'purchase-orders', element: <PurchaseOrdersPage /> },
      { path: 'goods-receipts', element: <GoodsReceiptsPage /> },
      { path: 'purchase-returns', element: <PurchaseReturnsPage /> },
      { path: 'supplier-payments', element: <SupplierPaymentsPage /> },
      // Finance
      { path: 'invoices', element: <InvoicesPage /> },
      { path: 'payments', element: <CustomerPaymentsPage /> },
      { path: 'collections', element: <CollectionsPage /> },
      { path: 'expenses', element: <ExpensesPage /> },
      { path: 'profitability', element: <ProfitabilityPage /> },
      // Workforce
      { path: 'technicians', element: <TechniciansPage /> },
      { path: 'staff', element: <StaffPage /> },
      { path: 'attendance', element: <AttendancePage /> },
      { path: 'employee-performance', element: <EmployeePerformancePage /> },
      // Business Intelligence
      { path: 'seasonal-planner', element: <SeasonalPlannerPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'documents', element: <DocumentsPage /> },
      { path: 'activity', element: <ActivityHistoryPage /> },
      // System
      { path: 'settings', element: <SettingsPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
