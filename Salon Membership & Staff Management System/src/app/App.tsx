import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { MyWorkspacePage, TodayOperationsPage } from '@/features/overview/OperationsAndWorkspace';
import {
  MembershipDetailPage,
  MembershipOverviewPage,
  MembershipPlansPage,
  MembersListPage,
  NewMembershipWizard,
} from '@/features/memberships/MembershipsCore';
import {
  CreditWalletsPage,
  MemberCheckInPage,
  MembershipCardsPage,
  PlanChangesPage,
  RenewalsPage,
} from '@/features/memberships/MembershipWorkflows';
import {
  CustomerDetailPage,
  CustomerSegmentsPage,
  CustomersPage,
  FeedbackPage,
  FollowUpsPage,
  RetentionPage,
  VisitHistoryPage,
} from '@/features/crm/CrmPages';
import {
  AppointmentCalendarPage,
  AppointmentsPage,
  PackagesPage,
  ResourceAvailabilityPage,
  ServicesPage,
  WalkInQueuePage,
} from '@/features/services/ServicesAppointmentsPages';
import {
  AttendancePage,
  CommissionPlansPage,
  CommissionsLedgerPage,
  EmployeesPage,
  LeaveManagementPage,
  ShiftSwapsPage,
  SkillsMatrixPage,
  StaffPaymentsPage,
  StaffPerformancePage,
  StaffSchedulePage,
  StaffTargetsPage,
  TrainingPage,
} from '@/features/workforce/WorkforcePages';
import {
  CashClosingPage,
  GiftVouchersPage,
  InvoicesPage,
  OffersPage,
  PaymentsPage,
  PosPage,
  RefundsPage,
} from '@/features/billing/BillingAndPosPages';
import {
  BatchesPage,
  ConsumptionPage,
  GoodsReceiptsPage,
  ProductsPage,
  PurchaseOrdersPage,
  StockTransfersPage,
  SuppliersPage,
} from '@/features/inventory/InventoryPages';
import {
  BranchesPage,
  BranchPerformancePage,
  EquipmentPage,
  MaintenancePage,
  StationsPage,
} from '@/features/branches/BranchesPages';
import {
  CashbookPage,
  ExpensesPage,
  FinancialOverviewPage,
  MembershipAnalyticsPage,
  SupplierBillsPage,
  SupplierPaymentsPage,
  WorkforceAnalyticsPage,
} from '@/features/finance/FinanceAnalyticsPages';
import { ReportsCentrePage } from '@/features/reports/ReportsCentrePage';
import {
  AboutPage,
  ActivityHistoryPage,
  DocumentsPage,
  NotificationsPage,
  SettingsPage,
} from '@/features/admin/AdminPages';

export function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/operations" element={<TodayOperationsPage />} />
          <Route path="/workspace" element={<MyWorkspacePage />} />

          {/* Membership Management */}
          <Route path="/memberships/overview" element={<MembershipOverviewPage />} />
          <Route path="/memberships" element={<MembersListPage />} />
          <Route path="/memberships/new" element={<NewMembershipWizard />} />
          <Route path="/memberships/plans" element={<MembershipPlansPage />} />
          <Route path="/memberships/renewals" element={<RenewalsPage />} />
          <Route path="/memberships/changes" element={<PlanChangesPage />} />
          <Route path="/memberships/frozen" element={<MembersListPage filterStatus="Frozen" />} />
          <Route path="/memberships/expired" element={<MembersListPage filterStatus="Expired" />} />
          <Route path="/memberships/family" element={<MembersListPage filterStatus="Family" />} />
          <Route path="/memberships/cards" element={<MembershipCardsPage />} />
          <Route path="/memberships/credit-wallets" element={<CreditWalletsPage />} />
          <Route path="/memberships/:id" element={<MembershipDetailPage />} />
          <Route path="/members/check-in" element={<MemberCheckInPage />} />

          {/* CRM */}
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/customers/segments" element={<CustomerSegmentsPage />} />
          <Route path="/customers/visits" element={<VisitHistoryPage />} />
          <Route path="/customers/follow-ups" element={<FollowUpsPage />} />
          <Route path="/customers/retention" element={<RetentionPage />} />
          <Route path="/customers/feedback" element={<FeedbackPage />} />
          <Route path="/customers/:id" element={<CustomerDetailPage />} />

          {/* Services & Appointments */}
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/packages" element={<PackagesPage />} />
          <Route path="/appointments" element={<AppointmentsPage />} />
          <Route path="/appointments/calendar" element={<AppointmentCalendarPage />} />
          <Route path="/appointments/walk-ins" element={<WalkInQueuePage />} />
          <Route path="/appointments/availability" element={<ResourceAvailabilityPage />} />

          {/* Workforce */}
          <Route path="/staff" element={<EmployeesPage />} />
          <Route path="/staff/skills" element={<SkillsMatrixPage />} />
          <Route path="/staff/schedule" element={<StaffSchedulePage />} />
          <Route path="/staff/attendance" element={<AttendancePage />} />
          <Route path="/staff/leave" element={<LeaveManagementPage />} />
          <Route path="/staff/swaps" element={<ShiftSwapsPage />} />
          <Route path="/staff/performance" element={<StaffPerformancePage />} />
          <Route path="/staff/targets" element={<StaffTargetsPage />} />
          <Route path="/staff/training" element={<TrainingPage />} />
          <Route path="/staff/commission-plans" element={<CommissionPlansPage />} />
          <Route path="/staff/commissions" element={<CommissionsLedgerPage />} />
          <Route path="/staff/payments" element={<StaffPaymentsPage />} />

          {/* Sales & Billing */}
          <Route path="/billing/pos" element={<PosPage />} />
          <Route path="/billing/membership-invoices" element={<InvoicesPage filterType="Membership" />} />
          <Route path="/billing/invoices" element={<InvoicesPage filterType="Service" />} />
          <Route path="/billing/payments" element={<PaymentsPage />} />
          <Route path="/billing/advances" element={<PaymentsPage onlyAdvances />} />
          <Route path="/billing/refunds" element={<RefundsPage />} />
          <Route path="/billing/vouchers" element={<GiftVouchersPage />} />
          <Route path="/billing/offers" element={<OffersPage />} />
          <Route path="/billing/cash-closing" element={<CashClosingPage />} />

          {/* Inventory & Procurement */}
          <Route path="/inventory/products" element={<ProductsPage />} />
          <Route path="/inventory/retail" element={<ProductsPage filterUsage="Retail" />} />
          <Route path="/inventory/professional" element={<ProductsPage filterUsage="Professional" />} />
          <Route path="/inventory/batches" element={<BatchesPage />} />
          <Route path="/inventory/consumption" element={<ConsumptionPage />} />
          <Route path="/inventory/transfers" element={<StockTransfersPage />} />
          <Route path="/inventory/suppliers" element={<SuppliersPage />} />
          <Route path="/inventory/purchase-orders" element={<PurchaseOrdersPage />} />
          <Route path="/inventory/receipts" element={<GoodsReceiptsPage />} />

          {/* Branches */}
          <Route path="/branches" element={<BranchesPage />} />
          <Route path="/branches/stations" element={<StationsPage />} />
          <Route path="/branches/rooms" element={<StationsPage onlyRooms />} />
          <Route path="/branches/equipment" element={<EquipmentPage />} />
          <Route path="/branches/maintenance" element={<MaintenancePage />} />
          <Route path="/branches/performance" element={<BranchPerformancePage />} />

          {/* Finance & Intelligence */}
          <Route path="/finance/expenses" element={<ExpensesPage />} />
          <Route path="/finance/supplier-bills" element={<SupplierBillsPage />} />
          <Route path="/finance/supplier-payments" element={<SupplierPaymentsPage />} />
          <Route path="/finance/cashbook" element={<CashbookPage />} />
          <Route path="/finance/overview" element={<FinancialOverviewPage />} />
          <Route path="/analytics/memberships" element={<MembershipAnalyticsPage />} />
          <Route path="/analytics/workforce" element={<WorkforceAnalyticsPage />} />
          <Route path="/reports" element={<ReportsCentrePage />} />

          {/* Administration */}
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/activity" element={<ActivityHistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/about" element={<AboutPage />} />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
export default App;
