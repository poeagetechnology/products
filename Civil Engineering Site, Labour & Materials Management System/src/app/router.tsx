import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { ActivityPage } from '../features/activity/ActivityPage';
import { TodayOperationsPage } from '../features/daily-operations/TodayOperationsPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import {
  DailyAttendancePage,
  LabourAllocationBoardPage,
  MusterRollPage,
} from '../features/labour/AttendanceMusterPages';
import { SiteInventoryPage } from '../features/materials/InventoryPages';
import {
  ClientPaymentsPage,
  ContractorBillsPage,
  ContractorsPage,
  EquipmentPage,
  EquipmentUsagePage,
  FinancialOverviewPage,
  FuelLogsPage,
  MaintenancePage,
  PettyCashPage,
  SiteBudgetsPage,
  SiteExpensesPage,
  SupplierBillsPage,
  ToolsPage,
  WorkOrdersPage,
} from '../features/modules/ContractorsEquipmentFinancePages';
import {
  DprPage,
  GoodsReceiptsPage,
  MaterialConsumptionPage,
  MaterialMasterPage,
  MaterialRequestsPage,
  PurchaseOrdersPage,
  PurchaseRequisitionsPage,
  QuotationComparisonPage,
  SiteDiaryPage,
  SiteInstructionsPage,
  SiteIssuesPage,
  StockReconciliationPage,
  StockTransfersPage,
  SuppliersPage,
} from '../features/modules/MaterialsProcurementProgressPages';
import {
  DailyWorkPlanPage,
  EmployeePayrollPage,
  LabourAdvancesPage,
  LabourGroupsPage,
  LabourMasterPage,
  LabourProductivityPage,
  LabourTransfersPage,
  OvertimePage,
  PieceRatePage,
  SiteCalendarPage,
  TasksPage,
  TimesheetsPage,
  WagePaymentsPage,
  WageSettlementsPage,
  WorkActivitiesPage,
  WorkConstraintsPage,
} from '../features/modules/PlanningLabourWagesPages';
import {
  ClientsPage,
  ClientUpdatesPage,
  DocumentsPage,
  MaterialTestingPage,
  NcrPage,
  NotificationsPage,
  QualityInspectionsPage,
  SafetyRecordsPage,
} from '../features/modules/QualitySafetyDocsClientsPages';
import {
  MeasurementBookPage,
  SitePhotosPage,
} from '../features/progress/MeasurementAndPhotosPages';
import { ReportsPage } from '../features/reports/ReportsPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import {
  SiteAssignmentsPage,
  SiteDetailPage,
  SitesListPage,
  SiteZonesPage,
  StaffPage,
} from '../features/sites/SitesPages';
import { WorkspacePage } from '../features/workspace/WorkspacePage';
import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div className="rounded-xl border border-border bg-surface p-10 text-center max-w-lg mx-auto mt-10">
      <p className="font-mono-tech text-xs font-semibold text-primary">404</p>
      <h1 className="font-heading text-xl font-bold text-text mt-1">Page Not Found</h1>
      <p className="text-xs text-text-secondary mt-2">
        The requested operational route does not exist in Poeage Civil Site Manager.
      </p>
      <Link
        to="/dashboard"
        className="mt-4 inline-flex rounded-md bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-dark dark:text-slate-950"
      >
        Return to Operations Dashboard
      </Link>
    </div>
  );
}

export function AppRouter() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/today" element={<TodayOperationsPage />} />
        <Route path="/workspace" element={<WorkspacePage />} />
        <Route path="/activity" element={<ActivityPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />

        {/* Sites & Staff */}
        <Route path="/sites" element={<SitesListPage filterMode="all" />} />
        <Route path="/sites/new" element={<SitesListPage filterMode="all" />} />
        <Route path="/sites/active" element={<SitesListPage filterMode="active" />} />
        <Route path="/sites/completed" element={<SitesListPage filterMode="completed" />} />
        <Route path="/sites/zones" element={<SiteZonesPage />} />
        <Route path="/sites/assignments" element={<SiteAssignmentsPage />} />
        <Route path="/sites/:id/*" element={<SiteDetailPage />} />
        <Route path="/engineers" element={<StaffPage staffType="engineer" />} />
        <Route path="/engineers/:id" element={<StaffPage staffType="engineer" />} />
        <Route path="/supervisors" element={<StaffPage staffType="supervisor" />} />
        <Route path="/supervisors/:id" element={<StaffPage staffType="supervisor" />} />

        {/* Work Planning */}
        <Route path="/planning/activities" element={<WorkActivitiesPage />} />
        <Route path="/planning/activities/:id" element={<WorkActivitiesPage />} />
        <Route path="/planning/daily" element={<DailyWorkPlanPage heading="Daily Work Plan" />} />
        <Route path="/planning/weekly" element={<DailyWorkPlanPage heading="Weekly Work Plan" />} />
        <Route path="/planning/lookahead" element={<DailyWorkPlanPage heading="Lookahead Planning (2–4 Weeks)" />} />
        <Route path="/planning/allocation" element={<LabourAllocationBoardPage />} />
        <Route path="/planning/constraints" element={<WorkConstraintsPage />} />
        <Route path="/planning/calendar" element={<SiteCalendarPage />} />
        <Route path="/calendar" element={<SiteCalendarPage />} />
        <Route path="/tasks" element={<TasksPage />} />

        {/* Site Progress */}
        <Route path="/progress/daily-reports" element={<DprPage />} />
        <Route path="/progress/daily-reports/new" element={<DprPage />} />
        <Route path="/progress/daily-reports/:id" element={<DprPage />} />
        <Route path="/progress/measurements" element={<MeasurementBookPage />} />
        <Route path="/progress/measurements/:id" element={<MeasurementBookPage />} />
        <Route path="/progress/site-diary" element={<SiteDiaryPage />} />
        <Route path="/progress/instructions" element={<SiteInstructionsPage />} />
        <Route path="/progress/issues" element={<SiteIssuesPage />} />
        <Route path="/progress/photos" element={<SitePhotosPage />} />

        {/* Labour */}
        <Route path="/labour" element={<LabourMasterPage />} />
        <Route path="/labour/new" element={<LabourMasterPage />} />
        <Route path="/labour/:id" element={<LabourMasterPage />} />
        <Route path="/labour/groups" element={<LabourGroupsPage />} />
        <Route path="/labour/allocation" element={<LabourAllocationBoardPage />} />
        <Route path="/labour/attendance" element={<DailyAttendancePage />} />
        <Route path="/labour/muster-roll" element={<MusterRollPage />} />
        <Route path="/labour/timesheets" element={<TimesheetsPage />} />
        <Route path="/labour/overtime" element={<OvertimePage />} />
        <Route path="/labour/productivity" element={<LabourProductivityPage />} />
        <Route path="/labour/transfers" element={<LabourTransfersPage />} />

        {/* Wages & Payroll */}
        <Route path="/wages/daily" element={<WageSettlementsPage mode="daily" />} />
        <Route path="/wages/weekly" element={<WageSettlementsPage mode="weekly" />} />
        <Route path="/wages/settlements/:id" element={<WageSettlementsPage mode="weekly" />} />
        <Route path="/wages/piece-rate" element={<PieceRatePage />} />
        <Route path="/wages/advances" element={<LabourAdvancesPage />} />
        <Route path="/wages/payments" element={<WagePaymentsPage />} />
        <Route path="/wages/outstanding" element={<WageSettlementsPage mode="outstanding" />} />
        <Route path="/wages/payroll" element={<EmployeePayrollPage />} />

        {/* Contractors */}
        <Route path="/contractors" element={<ContractorsPage />} />
        <Route path="/contractors/:id" element={<ContractorsPage />} />
        <Route path="/contractors/work-orders" element={<WorkOrdersPage />} />
        <Route path="/contractors/progress" element={<WorkOrdersPage />} />
        <Route path="/contractors/bills" element={<ContractorBillsPage />} />
        <Route path="/contractors/payments" element={<ContractorBillsPage />} />

        {/* Materials & Inventory */}
        <Route path="/materials" element={<MaterialMasterPage />} />
        <Route path="/materials/new" element={<MaterialMasterPage />} />
        <Route path="/materials/:id" element={<MaterialMasterPage />} />
        <Route path="/materials/requirements" element={<MaterialRequestsPage />} />
        <Route path="/materials/requests" element={<MaterialRequestsPage />} />
        <Route path="/materials/requests/:id" element={<MaterialRequestsPage />} />
        <Route path="/materials/receipts" element={<GoodsReceiptsPage />} />
        <Route path="/materials/issues" element={<SiteInventoryPage />} />
        <Route path="/materials/consumption" element={<MaterialConsumptionPage />} />
        <Route path="/materials/returns" element={<MaterialConsumptionPage />} />
        <Route path="/materials/wastage" element={<MaterialConsumptionPage onlyWastage />} />
        <Route path="/inventory/ledger" element={<SiteInventoryPage />} />
        <Route path="/inventory/transfers" element={<StockTransfersPage />} />
        <Route path="/inventory/reconciliation" element={<StockReconciliationPage />} />
        <Route path="/inventory/adjustments" element={<StockReconciliationPage />} />
        <Route path="/inventory/low-stock" element={<SiteInventoryPage onlyLowStock />} />

        {/* Procurement */}
        <Route path="/procurement/suppliers" element={<SuppliersPage />} />
        <Route path="/procurement/suppliers/:id" element={<SuppliersPage />} />
        <Route path="/procurement/requisitions" element={<PurchaseRequisitionsPage />} />
        <Route path="/procurement/quotations" element={<QuotationComparisonPage />} />
        <Route path="/procurement/comparison" element={<QuotationComparisonPage />} />
        <Route path="/procurement/purchase-orders" element={<PurchaseOrdersPage />} />
        <Route path="/procurement/purchase-orders/:id" element={<PurchaseOrdersPage />} />
        <Route path="/procurement/goods-receipts" element={<GoodsReceiptsPage />} />
        <Route path="/procurement/purchase-returns" element={<GoodsReceiptsPage />} />
        <Route path="/procurement/deliveries" element={<PurchaseOrdersPage onlyPending />} />

        {/* Equipment & Tools */}
        <Route path="/equipment" element={<EquipmentPage />} />
        <Route path="/equipment/:id" element={<EquipmentPage />} />
        <Route path="/equipment/allocation" element={<EquipmentPage />} />
        <Route path="/equipment/usage" element={<EquipmentUsagePage />} />
        <Route path="/equipment/tools" element={<ToolsPage />} />
        <Route path="/equipment/fuel" element={<FuelLogsPage />} />
        <Route path="/equipment/maintenance" element={<MaintenancePage />} />
        <Route path="/equipment/rentals" element={<EquipmentPage />} />

        {/* Finance */}
        <Route path="/finance/cost-analysis" element={<FinancialOverviewPage />} />
        <Route path="/finance/budgets" element={<SiteBudgetsPage />} />
        <Route path="/finance/expenses" element={<SiteExpensesPage />} />
        <Route path="/finance/petty-cash" element={<PettyCashPage />} />
        <Route path="/finance/labour-cost" element={<FinancialOverviewPage />} />
        <Route path="/finance/material-cost" element={<FinancialOverviewPage />} />
        <Route path="/finance/equipment-cost" element={<FinancialOverviewPage />} />
        <Route path="/finance/contractor-cost" element={<FinancialOverviewPage />} />
        <Route path="/finance/supplier-bills" element={<SupplierBillsPage />} />
        <Route path="/finance/supplier-payments" element={<SupplierBillsPage />} />
        <Route path="/finance/client-payments" element={<ClientPaymentsPage />} />

        {/* Quality & Safety */}
        <Route path="/quality/inspections" element={<QualityInspectionsPage />} />
        <Route path="/quality/checklists" element={<QualityInspectionsPage />} />
        <Route path="/quality/material-tests" element={<MaterialTestingPage />} />
        <Route path="/quality/ncr" element={<NcrPage />} />
        <Route path="/quality/corrective-actions" element={<NcrPage />} />
        <Route path="/safety/inspections" element={<SafetyRecordsPage recordType="inspection" title="Safety Inspections" />} />
        <Route path="/safety/observations" element={<SafetyRecordsPage recordType="observation" title="Safety Observations" />} />
        <Route path="/safety/toolbox-meetings" element={<SafetyRecordsPage recordType="toolbox_meeting" title="Toolbox Meetings" />} />
        <Route path="/safety/induction" element={<SafetyRecordsPage recordType="induction" title="Safety Induction Register" />} />
        <Route path="/safety/ppe" element={<SafetyRecordsPage recordType="ppe" title="PPE Issue Register" />} />
        <Route path="/safety/incidents" element={<SafetyRecordsPage recordType="incident" title="Safety Incident Register" />} />
        <Route path="/safety/corrective-actions" element={<SafetyRecordsPage recordType="observation" title="Safety Corrective Actions" />} />

        {/* Documents & Clients */}
        <Route path="/documents" element={<DocumentsPage mode="all" />} />
        <Route path="/documents/drawings" element={<DocumentsPage mode="drawings" />} />
        <Route path="/documents/drawings/:id" element={<DocumentsPage mode="drawings" />} />
        <Route path="/documents/photos" element={<SitePhotosPage />} />
        <Route path="/documents/expiry" element={<DocumentsPage mode="expiry" />} />
        <Route path="/clients" element={<ClientsPage />} />
        <Route path="/clients/:id" element={<ClientsPage />} />
        <Route path="/clients/updates" element={<ClientUpdatesPage />} />
        <Route path="/clients/approvals" element={<ClientUpdatesPage />} />
        <Route path="/clients/statements" element={<ClientPaymentsPage />} />

        {/* Reports */}
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/reports/sites" element={<ReportsPage title="Site Reports" />} />
        <Route path="/reports/planning" element={<ReportsPage title="Planning Reports" />} />
        <Route path="/reports/labour" element={<ReportsPage title="Labour & Attendance Reports" />} />
        <Route path="/reports/attendance" element={<ReportsPage title="Attendance Reports" />} />
        <Route path="/reports/wages" element={<ReportsPage title="Wage Reports" />} />
        <Route path="/reports/materials" element={<ReportsPage title="Material Reports" />} />
        <Route path="/reports/procurement" element={<ReportsPage title="Procurement Reports" />} />
        <Route path="/reports/productivity" element={<ReportsPage title="Productivity Reports" />} />
        <Route path="/reports/equipment" element={<ReportsPage title="Equipment Reports" />} />
        <Route path="/reports/costs" element={<ReportsPage title="Site Cost Reports" />} />
        <Route path="/reports/quality" element={<ReportsPage title="Quality & Safety Reports" />} />
        <Route path="/reports/safety" element={<ReportsPage title="Safety Reports" />} />
        <Route path="/reports/custom" element={<ReportsPage title="Custom Report Builder" />} />

        {/* Settings */}
        <Route path="/settings" element={<SettingsPage section="business" />} />
        <Route path="/settings/business" element={<SettingsPage section="business" />} />
        <Route path="/settings/branches" element={<SettingsPage section="branches" />} />
        <Route path="/settings/roles" element={<SettingsPage section="roles" />} />
        <Route path="/settings/users" element={<SettingsPage section="roles" />} />
        <Route path="/settings/appearance" element={<SettingsPage section="appearance" />} />
        <Route path="/settings/import-export" element={<ReportsPage title="Import & Export Centre" />} />
        <Route path="/settings/backup" element={<SettingsPage section="backup" />} />
        <Route path="/settings/activity" element={<ActivityPage />} />
        <Route path="/settings/reset" element={<SettingsPage section="reset" />} />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  );
}
