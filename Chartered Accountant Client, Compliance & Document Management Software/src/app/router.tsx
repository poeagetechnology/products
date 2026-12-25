import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ClientsPage } from '@/features/clients/ClientsPage';
import { ClientDetailPage } from '@/features/clients/ClientDetailPage';
import { ClientGroupsPage } from '@/features/clients/ClientGroupsPage';
import { LeadsPage } from '@/features/leads/LeadsPage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { KYCPage } from '@/features/onboarding/KYCPage';
import { EngagementsPage } from '@/features/engagements/EngagementsPage';
import { ClientPortalPage } from '@/features/client-portal/ClientPortalPage';
import { GSTPage } from '@/features/gst/GSTPage';
import { IncomeTaxPage } from '@/features/income-tax/IncomeTaxPage';
import { TaxPaymentsPage } from '@/features/income-tax/TaxPaymentsPage';
import { TaxNoticesPage } from '@/features/income-tax/TaxNoticesPage';
import { TdsTcsPage } from '@/features/tds-tcs/TdsTcsPage';
import { AuditsPage } from '@/features/audits/AuditsPage';
import { WorkpapersPage } from '@/features/audits/WorkpapersPage';
import { AuditFindingsPage } from '@/features/audits/AuditFindingsPage';
import { RocMcaPage } from '@/features/roc-mca/RocMcaPage';
import { BookkeepingPage } from '@/features/bookkeeping/BookkeepingPage';
import { PayrollPage } from '@/features/payroll/PayrollPage';
import { CompliancePage } from '@/features/compliance/CompliancePage';
import { TasksPage } from '@/features/tasks/TasksPage';
import { DocumentsPage } from '@/features/documents/DocumentsPage';
import { DocumentRequestsPage } from '@/features/documents/DocumentRequestsPage';
import { CommunicationsPage } from '@/features/communications/CommunicationsPage';
import { TimesheetsPage } from '@/features/timesheets/TimesheetsPage';
import { TeamPage } from '@/features/team/TeamPage';
import { InvoicesPage } from '@/features/billing/InvoicesPage';
import { PaymentsPage } from '@/features/billing/PaymentsPage';
import { ReceivablesPage } from '@/features/billing/ReceivablesPage';
import { CreditNotesPage, ExpensesPage, QuotationsPage, ServicesPage } from '@/features/billing/FinanceMiscPages';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { AboutPage, ActivityHistoryPage, RecycleBinPage } from '@/features/settings/AdminPages';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'my-workspace', element: <TasksPage title="My Workspace — Assigned Tasks" /> },
      { path: 'calendar', element: <CompliancePage defaultView="calendar" /> },
      { path: 'notifications', element: <NotificationsPage /> },

      // Client Management
      { path: 'clients', element: <ClientsPage /> },
      { path: 'clients/:id', element: <ClientDetailPage /> },
      { path: 'client-groups', element: <ClientGroupsPage /> },
      { path: 'leads', element: <LeadsPage /> },
      { path: 'onboarding', element: <OnboardingPage /> },
      { path: 'kyc', element: <KYCPage /> },
      { path: 'engagements', element: <EngagementsPage /> },
      { path: 'client-portal', element: <ClientPortalPage /> },

      // Taxation
      { path: 'gst', element: <GSTPage /> },
      { path: 'income-tax', element: <IncomeTaxPage /> },
      { path: 'tds-tcs', element: <TdsTcsPage /> },
      { path: 'advance-tax', element: <TaxPaymentsPage title="Advance Tax Instalments" /> },
      { path: 'tax-notices', element: <TaxNoticesPage /> },
      { path: 'tax-payments', element: <TaxPaymentsPage title="Tax Payments Register" /> },

      // Audit & Assurance
      { path: 'audits', element: <AuditsPage /> },
      { path: 'tax-audit', element: <AuditsPage filterType="Tax Audit" title="Tax Audit (3CA/3CB & 3CD)" /> },
      { path: 'statutory-audit', element: <AuditsPage filterType="Statutory Audit" title="Statutory Audit" /> },
      { path: 'internal-audit', element: <AuditsPage filterType="Internal Audit" title="Internal Audit" /> },
      { path: 'audit-checklists', element: <AuditsPage title="Audit Checklists & Programs" /> },
      { path: 'workpapers', element: <WorkpapersPage /> },
      { path: 'audit-findings', element: <AuditFindingsPage /> },
      { path: 'review-approval', element: <TasksPage filterStatus="Under Review" title="Review & Approval Queue" /> },

      // Corporate Compliance
      { path: 'roc-mca', element: <RocMcaPage /> },
      { path: 'annual-filings', element: <RocMcaPage title="ROC Annual Filings" /> },
      { path: 'directors', element: <RocMcaPage defaultTab="directors" title="Director Management" /> },
      { path: 'company-registers', element: <RocMcaPage title="Company Registers" /> },
      { path: 'event-compliance', element: <RocMcaPage title="Event-Based Compliance" /> },

      // Accounting Services
      { path: 'bookkeeping', element: <BookkeepingPage /> },
      { path: 'financial-statements', element: <BookkeepingPage defaultTab="trial-balance" title="Financial Statements & Trial Balance" /> },
      { path: 'bank-reconciliation', element: <BookkeepingPage defaultTab="bank-recon" title="Bank Reconciliation" /> },
      { path: 'payroll', element: <PayrollPage /> },

      // Practice Operations
      { path: 'compliance', element: <CompliancePage defaultView="list" /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'recurring-workflows', element: <TasksPage title="Recurring Workflows" /> },
      { path: 'documents', element: <DocumentsPage /> },
      { path: 'document-requests', element: <DocumentRequestsPage /> },
      { path: 'communications', element: <CommunicationsPage /> },
      { path: 'timesheets', element: <TimesheetsPage /> },
      { path: 'team', element: <TeamPage /> },

      // Finance
      { path: 'services', element: <ServicesPage /> },
      { path: 'quotations', element: <QuotationsPage /> },
      { path: 'invoices', element: <InvoicesPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'receivables', element: <ReceivablesPage /> },
      { path: 'expenses', element: <ExpensesPage /> },
      { path: 'credit-notes', element: <CreditNotesPage /> },

      // Analytics
      { path: 'reports', element: <ReportsPage defaultTab="overview" title="Reports Centre" /> },
      { path: 'analytics', element: <ReportsPage defaultTab="overview" title="Practice Analytics" /> },
      { path: 'client-profitability', element: <ReportsPage defaultTab="profitability" title="Client Profitability Analysis" /> },
      { path: 'employee-performance', element: <ReportsPage defaultTab="employees" title="Employee Performance" /> },

      // Administration
      { path: 'activity-history', element: <ActivityHistoryPage /> },
      { path: 'recycle-bin', element: <RecycleBinPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'about', element: <AboutPage /> },

      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
