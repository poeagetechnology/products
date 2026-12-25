import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { CalendarPage, MyWorkspacePage, NotificationsPage } from '@/features/dashboard/WorkspacePages';
import { DonorFollowUpsPage, DonorGroupsPage, DonorsPage, SponsorshipsPage } from '@/features/donors/DonorsPage';
import {
  CampaignsPage,
  DonationsPage,
  InKindDonationsPage,
  PledgesPage,
  ReceiptsPage,
  RecurringDonationsPage,
} from '@/features/donations/FundraisingPages';
import {
  AssistanceRecordsPage,
  BeneficiariesPage,
  BeneficiaryApplicationsPage,
  BeneficiaryCasesPage,
  FollowUpVisitsPage,
  HouseholdsPage,
} from '@/features/beneficiaries/BeneficiaryPages';
import {
  VolunteerAssignmentsPage,
  VolunteerAttendancePage,
  VolunteerCertificatesPage,
  VolunteerPerformancePage,
  VolunteerTrainingPage,
  VolunteersPage,
} from '@/features/volunteers/VolunteerPages';
import {
  EventsPage,
  FieldActivitiesPage,
  MilestonesPage,
  ProgramsPage,
  ProjectsPage,
} from '@/features/programs/ProgramPages';
import { CSRPartnersPage, CSRProjectsPage, GrantsPage } from '@/features/csr-grants/CsrGrantsPages';
import {
  AccountingPage,
  BankReconciliationPage,
  BudgetsPage,
  ExpensesPage,
  FinancialStatementsPage,
  FundAllocationsPage,
  FundsPage,
  ReimbursementsPage,
} from '@/features/finance/FinancePages';
import {
  DistributionPage,
  InventoryItemsPage,
  ProcurementPage,
  StockMovementsPage,
  WarehousesPage,
} from '@/features/inventory/InventoryPages';
import {
  ImpactDashboardPage,
  ImpactIndicatorsPage,
  ImpactOutcomesPage,
  SuccessStoriesPage,
  SurveysPage,
} from '@/features/impact/ImpactPages';
import {
  BranchesPage,
  CommunicationsPage,
  CompliancePage,
  DepartmentsPage,
  DocumentsPage,
  EmployeesPage,
  MeetingsPage,
  TasksPage,
} from '@/features/organization/OrganizationPages';
import { AnalyticsViewPage, ReportsCentrePage } from '@/features/analytics/ReportsPages';
import { DonorPortalPage, VolunteerPortalPage } from '@/features/portals/PortalsPages';
import { ActivityHistoryPage, HelpAboutPage, RecycleBinPage, SettingsPage } from '@/features/settings/AdminPages';

export function AppRoutes() {
  return (
    <Routes>
      {/* Workspace */}
      <Route path="/" element={<DashboardPage />} />
      <Route path="/workspace" element={<MyWorkspacePage />} />
      <Route path="/calendar" element={<CalendarPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />

      {/* Donor Management */}
      <Route path="/donors" element={<DonorsPage />} />
      <Route path="/donors/groups" element={<DonorGroupsPage />} />
      <Route path="/donors/individual" element={<DonorsPage filterCategory="Individual" />} />
      <Route path="/donors/corporate" element={<DonorsPage filterCategory="Corporate" />} />
      <Route path="/donors/follow-ups" element={<DonorFollowUpsPage />} />
      <Route path="/donors/communication" element={<CommunicationsPage />} />
      <Route path="/donors/sponsorships" element={<SponsorshipsPage />} />

      {/* Fundraising */}
      <Route path="/fundraising/donations" element={<DonationsPage />} />
      <Route path="/fundraising/receipts" element={<ReceiptsPage />} />
      <Route path="/fundraising/recurring" element={<RecurringDonationsPage />} />
      <Route path="/fundraising/campaigns" element={<CampaignsPage />} />
      <Route path="/fundraising/pledges" element={<PledgesPage />} />
      <Route path="/fundraising/in-kind" element={<InKindDonationsPage />} />

      {/* Beneficiary Management */}
      <Route path="/beneficiaries" element={<BeneficiariesPage />} />
      <Route path="/beneficiaries/applications" element={<BeneficiaryApplicationsPage mode="all" />} />
      <Route path="/beneficiaries/eligibility" element={<BeneficiaryApplicationsPage mode="eligibility" />} />
      <Route path="/beneficiaries/cases" element={<BeneficiaryCasesPage />} />
      <Route path="/beneficiaries/assistance" element={<AssistanceRecordsPage />} />
      <Route path="/beneficiaries/follow-ups" element={<FollowUpVisitsPage />} />
      <Route path="/beneficiaries/households" element={<HouseholdsPage />} />

      {/* Volunteer Management */}
      <Route path="/volunteers" element={<VolunteersPage />} />
      <Route path="/volunteers/applications" element={<VolunteersPage applicationsOnly />} />
      <Route path="/volunteers/assignments" element={<VolunteerAssignmentsPage />} />
      <Route path="/volunteers/attendance" element={<VolunteerAttendancePage />} />
      <Route path="/volunteers/training" element={<VolunteerTrainingPage />} />
      <Route path="/volunteers/certificates" element={<VolunteerCertificatesPage />} />
      <Route path="/volunteers/performance" element={<VolunteerPerformancePage />} />

      {/* Program Management */}
      <Route path="/programs" element={<ProgramsPage />} />
      <Route path="/programs/projects" element={<ProjectsPage />} />
      <Route path="/programs/events" element={<EventsPage />} />
      <Route path="/programs/field-activities" element={<FieldActivitiesPage />} />
      <Route path="/programs/calendar" element={<CalendarPage />} />
      <Route path="/programs/milestones" element={<MilestonesPage />} />
      <Route path="/programs/outreach" element={<EventsPage outreachOnly />} />

      {/* CSR & Grants */}
      <Route path="/csr-grants/partners" element={<CSRPartnersPage />} />
      <Route path="/csr-grants/projects" element={<CSRProjectsPage />} />
      <Route path="/csr-grants/grant-applications" element={<GrantsPage mode="applications" />} />
      <Route path="/csr-grants/grants" element={<GrantsPage mode="approved" />} />
      <Route path="/csr-grants/grant-utilization" element={<GrantsPage mode="utilization" />} />
      <Route path="/csr-grants/grant-reporting" element={<GrantsPage mode="reporting" />} />

      {/* Finance */}
      <Route path="/finance/funds" element={<FundsPage />} />
      <Route path="/finance/allocations" element={<FundAllocationsPage />} />
      <Route path="/finance/budgets" element={<BudgetsPage />} />
      <Route path="/finance/income" element={<DonationsPage />} />
      <Route path="/finance/expenses" element={<ExpensesPage />} />
      <Route path="/finance/reimbursements" element={<ReimbursementsPage />} />
      <Route path="/finance/accounting" element={<AccountingPage />} />
      <Route path="/finance/bank-reconciliation" element={<BankReconciliationPage />} />
      <Route path="/finance/statements" element={<FinancialStatementsPage />} />

      {/* Inventory */}
      <Route path="/inventory/items" element={<InventoryItemsPage />} />
      <Route path="/inventory/warehouses" element={<WarehousesPage />} />
      <Route path="/inventory/procurement" element={<ProcurementPage />} />
      <Route path="/inventory/movements" element={<StockMovementsPage />} />
      <Route path="/inventory/distribution" element={<DistributionPage />} />
      <Route path="/inventory/reports" element={<ReportsCentrePage />} />

      {/* Impact & Monitoring */}
      <Route path="/impact" element={<ImpactDashboardPage />} />
      <Route path="/impact/indicators" element={<ImpactIndicatorsPage />} />
      <Route path="/impact/outcomes" element={<ImpactOutcomesPage />} />
      <Route path="/impact/surveys" element={<SurveysPage />} />
      <Route path="/impact/stories" element={<SuccessStoriesPage />} />
      <Route path="/impact/evaluations" element={<ImpactDashboardPage />} />

      {/* Organization */}
      <Route path="/organization/employees" element={<EmployeesPage />} />
      <Route path="/organization/departments" element={<DepartmentsPage />} />
      <Route path="/organization/branches" element={<BranchesPage />} />
      <Route path="/organization/tasks" element={<TasksPage />} />
      <Route path="/organization/meetings" element={<MeetingsPage />} />
      <Route path="/organization/documents" element={<DocumentsPage />} />
      <Route path="/organization/compliance" element={<CompliancePage />} />
      <Route path="/organization/communications" element={<CommunicationsPage />} />

      {/* Analytics */}
      <Route path="/analytics/reports" element={<ReportsCentrePage />} />
      <Route path="/analytics/donors" element={<AnalyticsViewPage focus="Donors" />} />
      <Route path="/analytics/fundraising" element={<AnalyticsViewPage focus="Fundraising" />} />
      <Route path="/analytics/beneficiaries" element={<AnalyticsViewPage focus="Beneficiary" />} />
      <Route path="/analytics/volunteers" element={<AnalyticsViewPage focus="Volunteer" />} />
      <Route path="/analytics/financial" element={<AnalyticsViewPage focus="Financial" />} />
      <Route path="/analytics/impact" element={<ImpactDashboardPage />} />

      {/* Portals */}
      <Route path="/portal/donor" element={<DonorPortalPage />} />
      <Route path="/portal/volunteer" element={<VolunteerPortalPage />} />

      {/* Administration */}
      <Route path="/admin/activity" element={<ActivityHistoryPage />} />
      <Route path="/admin/recycle-bin" element={<RecycleBinPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/help" element={<HelpAboutPage />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
