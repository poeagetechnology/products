import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/app/layouts/AppLayout';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LeadsPage } from '@/features/leads/LeadsPage';
import { CustomersPage } from '@/features/customers/CustomersPage';
import { CustomerDetailPage } from '@/features/customers/CustomerDetailPage';
import { SitesPage } from '@/features/sites/SitesPage';
import { FollowUpsPage } from '@/features/follow-ups/FollowUpsPage';
import { ElectricityAssessmentsPage } from '@/features/electricity-assessments/ElectricityAssessmentsPage';
import { SiteSurveysPage } from '@/features/surveys/SiteSurveysPage';
import { SolarEstimatesPage } from '@/features/solar-estimates/SolarEstimatesPage';
import { SolarEstimateBuilderPage } from '@/features/solar-estimates/SolarEstimateBuilderPage';
import { QuotationsPage } from '@/features/quotations/QuotationsPage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage';
import { ProjectPipelinePage } from '@/features/projects/ProjectPipelinePage';
import { InstallationCalendarPage } from '@/features/appointments/InstallationCalendarPage';
import {
  BillOfMaterialsPage,
  CommissioningHandoverPage,
  EngineeringDocumentsPage,
  ProjectTasksPage,
  SubsidyApplicationsPage,
  UtilityApplicationsPage,
} from '@/features/projects/ProjectSubModulesPages';
import {
  GoodsReceiptsPage,
  InventoryPage,
  MaterialIssuesPage,
  MaterialRequestsPage,
  ProductsPage,
  PurchaseOrdersPage,
  PurchaseReturnsPage,
  SerialNumbersPage,
  StockAdjustmentsPage,
  StockTransfersPage,
  SupplierPaymentsPage,
  SuppliersPage,
} from '@/features/inventory/InventoryModulesPages';
import {
  AMCContractsPage,
  EnergyRecordsPage,
  EquipmentAssetsPage,
  InstalledSystemsPage,
  MaintenanceCalendarPage,
  RMAPage,
  ServiceRequestsPage,
  WarrantiesPage,
  WorkOrdersPage,
} from '@/features/service/ServiceModulesPages';
import {
  ExpensesPage,
  InvoicesPage,
  OutstandingCollectionsPage,
  PaymentsPage,
  ProjectProfitabilityPage,
} from '@/features/finance/FinanceModulesPages';
import {
  AttendancePage,
  EmployeesPage,
  InstallationTeamsPage,
  TeamPerformancePage,
} from '@/features/workforce/WorkforceModulesPages';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { ActivityHistoryPage, DocumentsPage, NotificationsPage } from '@/features/intelligence/IntelligencePages';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { AboutPage } from '@/features/settings/AboutPage';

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
      { path: 'sites', element: <SitesPage /> },
      { path: 'electricity-assessments', element: <ElectricityAssessmentsPage /> },
      { path: 'site-surveys', element: <SiteSurveysPage /> },
      { path: 'solar-estimates', element: <SolarEstimatesPage /> },
      { path: 'solar-estimates/new', element: <SolarEstimateBuilderPage /> },
      { path: 'quotations', element: <QuotationsPage /> },
      { path: 'follow-ups', element: <FollowUpsPage /> },
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'projects/:id', element: <ProjectDetailPage /> },
      { path: 'project-pipeline', element: <ProjectPipelinePage /> },
      { path: 'calendar', element: <InstallationCalendarPage /> },
      { path: 'engineering-documents', element: <EngineeringDocumentsPage /> },
      { path: 'bill-of-materials', element: <BillOfMaterialsPage /> },
      { path: 'project-tasks', element: <ProjectTasksPage /> },
      { path: 'utility-applications', element: <UtilityApplicationsPage /> },
      { path: 'subsidy-applications', element: <SubsidyApplicationsPage /> },
      { path: 'handover', element: <CommissioningHandoverPage /> },
      { path: 'products', element: <ProductsPage /> },
      { path: 'inventory', element: <InventoryPage /> },
      { path: 'serial-numbers', element: <SerialNumbersPage /> },
      { path: 'material-requests', element: <MaterialRequestsPage /> },
      { path: 'material-issues', element: <MaterialIssuesPage /> },
      { path: 'stock-transfers', element: <StockTransfersPage /> },
      { path: 'stock-adjustments', element: <StockAdjustmentsPage /> },
      { path: 'suppliers', element: <SuppliersPage /> },
      { path: 'purchase-orders', element: <PurchaseOrdersPage /> },
      { path: 'goods-receipts', element: <GoodsReceiptsPage /> },
      { path: 'purchase-returns', element: <PurchaseReturnsPage /> },
      { path: 'supplier-payments', element: <SupplierPaymentsPage /> },
      { path: 'installed-systems', element: <InstalledSystemsPage /> },
      { path: 'equipment-assets', element: <EquipmentAssetsPage /> },
      { path: 'energy-records', element: <EnergyRecordsPage /> },
      { path: 'service-requests', element: <ServiceRequestsPage /> },
      { path: 'work-orders', element: <WorkOrdersPage /> },
      { path: 'maintenance', element: <MaintenanceCalendarPage /> },
      { path: 'amc-contracts', element: <AMCContractsPage /> },
      { path: 'warranties', element: <WarrantiesPage /> },
      { path: 'rma', element: <RMAPage /> },
      { path: 'invoices', element: <InvoicesPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'collections', element: <OutstandingCollectionsPage /> },
      { path: 'expenses', element: <ExpensesPage /> },
      { path: 'profitability', element: <ProjectProfitabilityPage /> },
      { path: 'installation-teams', element: <InstallationTeamsPage /> },
      { path: 'employees', element: <EmployeesPage /> },
      { path: 'attendance', element: <AttendancePage /> },
      { path: 'team-performance', element: <TeamPerformancePage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'documents', element: <DocumentsPage /> },
      { path: 'activity', element: <ActivityHistoryPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <Navigate to="/dashboard" replace /> },
    ],
  },
]);
