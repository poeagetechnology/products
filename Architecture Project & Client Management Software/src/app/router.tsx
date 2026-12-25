import React from 'react';
import { createBrowserRouter, Navigate, Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { TodaySchedulePage } from '@/features/dashboard/TodaySchedulePage';
import { WorkspacePage } from '@/features/workspace/WorkspacePage';
import { LeadPipelinePage } from '@/features/leads/LeadPipelinePage';
import { FeeEstimatorPage } from '@/features/fee-estimator/FeeEstimatorPage';
import { DevelopmentParamsPage } from '@/features/development-parameters/DevelopmentParamsPage';
import { ProjectPortfolioPage } from '@/features/portfolio/ProjectPortfolioPage';
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage';
import { PresentationBoardEditorPage } from '@/features/presentations/PresentationBoardEditorPage';
import { DrawingMarkupPage } from '@/features/drawings/DrawingMarkupPage';
import { BidComparisonPage } from '@/features/tenders/BidComparisonPage';
import { ResourcePlanningPage } from '@/features/team/ResourcePlanningPage';
import { ProfitabilityPage } from '@/features/finance/ProfitabilityPage';
import { ReportsHubPage } from '@/features/reports/ReportsHubPage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import {
  ActivityHistoryPage,
  AppearanceSettingsPage,
  BackupRestorePage,
  PracticeSettingsPage,
  RolesSettingsPage,
} from '@/features/settings/SettingsPages';
import {
  AdditionalServicesPage,
  AgreementsPage,
  ClientsPage,
  ConsultationsPage,
  DrawingsRegisterPage,
  EnquiriesPage,
  FeeRatesPage,
  FollowUpsPage,
  GenericSimplePages,
  ProjectBriefsPage,
  ProjectsListPage,
  ProposalsPage,
  RequirementsPage,
  ServicesCataloguePage,
  TransmittalsPage,
} from './modulePages';
import { Button, Card } from '@/components/ui/primitives';

const NotFoundPage: React.FC = () => (
  <Card className="p-10 text-center space-y-3 max-w-lg mx-auto mt-10">
    <div className="font-mono-tech text-4xl font-bold text-[#b85c38]">404</div>
    <h2 className="text-lg font-semibold">Route Not Found</h2>
    <p className="text-xs text-[var(--text-secondary)]">
      The requested Poeage ArchStudio route does not exist.
    </p>
    <Link to="/dashboard">
      <Button variant="primary">Return to Practice Dashboard</Button>
    </Link>
  </Card>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'workspace', element: <WorkspacePage /> },
      { path: 'today', element: <TodaySchedulePage /> },
      { path: 'activity', element: <ActivityHistoryPage /> },

      // CRM & BD
      { path: 'enquiries', element: <EnquiriesPage /> },
      { path: 'enquiries/new', element: <EnquiriesPage /> },
      { path: 'leads/pipeline', element: <LeadPipelinePage /> },
      { path: 'leads/follow-ups', element: <FollowUpsPage /> },
      { path: 'clients', element: <ClientsPage /> },
      { path: 'clients/new', element: <ClientsPage /> },
      { path: 'consultations', element: <ConsultationsPage /> },
      { path: 'requirements', element: <RequirementsPage /> },
      { path: 'project-briefs', element: <ProjectBriefsPage /> },

      // Proposals & Fees
      { path: 'services', element: <ServicesCataloguePage /> },
      { path: 'fee-rates', element: <FeeRatesPage /> },
      { path: 'fee-estimator', element: <FeeEstimatorPage /> },
      { path: 'proposals', element: <ProposalsPage /> },
      { path: 'proposals/new', element: <ProposalsPage /> },
      { path: 'agreements', element: <AgreementsPage /> },
      { path: 'appointments', element: <AgreementsPage /> },
      { path: 'additional-services', element: <AdditionalServicesPage /> },

      // Projects
      { path: 'projects', element: <ProjectsListPage filterMode="all" /> },
      { path: 'projects/active', element: <ProjectsListPage filterMode="active" /> },
      { path: 'projects/completed', element: <ProjectsListPage filterMode="completed" /> },
      { path: 'projects/portfolio', element: <ProjectPortfolioPage /> },
      { path: 'projects/:id', element: <ProjectDetailPage /> },
      { path: 'buildings', element: <GenericSimplePages.Buildings /> },
      { path: 'floors', element: <GenericSimplePages.Buildings /> },
      { path: 'spaces', element: <GenericSimplePages.Spaces /> },

      // Site & Feasibility
      { path: 'site/information', element: <GenericSimplePages.Sites /> },
      { path: 'site/surveys', element: <GenericSimplePages.Surveys /> },
      { path: 'site/analysis', element: <GenericSimplePages.SiteAnalysis /> },
      { path: 'site/feasibility', element: <GenericSimplePages.Feasibility /> },
      { path: 'site/development-parameters', element: <DevelopmentParamsPage /> },
      { path: 'site/area-programming', element: <GenericSimplePages.Spaces /> },
      { path: 'site/area-statements', element: <GenericSimplePages.AreaStatements /> },

      // Design Studio
      { path: 'design/stages', element: <GenericSimplePages.DesignStages /> },
      { path: 'design/concepts', element: <GenericSimplePages.Concepts /> },
      { path: 'design/schematic', element: <GenericSimplePages.Concepts /> },
      { path: 'design/development', element: <GenericSimplePages.Deliverables /> },
      { path: 'design/presentations', element: <PresentationBoardEditorPage /> },
      { path: 'design/reviews', element: <GenericSimplePages.DesignReviews /> },
      { path: 'design/decisions', element: <GenericSimplePages.DesignDecisions /> },
      { path: 'design/revisions', element: <GenericSimplePages.DesignReviews /> },
      { path: 'design/approvals', element: <GenericSimplePages.ClientApprovals /> },
      { path: 'design/specifications', element: <GenericSimplePages.Specifications /> },

      // Drawings & Doc Control
      { path: 'drawings', element: <DrawingsRegisterPage /> },
      { path: 'drawings/archive', element: <DrawingsRegisterPage archivedOnly /> },
      { path: 'drawings/:id/markup', element: <DrawingMarkupPage /> },
      { path: 'drawings/:id/preview', element: <DrawingMarkupPage /> },
      { path: 'drawings/:id/revisions', element: <DrawingMarkupPage /> },
      { path: 'transmittals', element: <TransmittalsPage /> },
      { path: 'document-control', element: <GenericSimplePages.Documents /> },
      { path: 'bim/models', element: <GenericSimplePages.BIMModels /> },
      { path: 'bim/coordination-issues', element: <GenericSimplePages.CoordinationIssues /> },

      // Consultants
      { path: 'consultants', element: <GenericSimplePages.Consultants /> },
      { path: 'consultants/appointments', element: <GenericSimplePages.ConsultantAppointments /> },
      { path: 'consultants/deliverables', element: <GenericSimplePages.ConsultantDeliverables /> },
      { path: 'consultants/meetings', element: <GenericSimplePages.CoordinationMeetings /> },
      { path: 'consultants/coordination', element: <GenericSimplePages.CoordinationIssues /> },

      // Statutory Approvals
      { path: 'approvals/applications', element: <GenericSimplePages.StatutoryApprovals /> },
      { path: 'approvals/checklists', element: <GenericSimplePages.SubmissionChecklists /> },
      { path: 'approvals/authority-comments', element: <GenericSimplePages.AuthorityComments /> },
      { path: 'approvals/submissions', element: <GenericSimplePages.StatutoryApprovals /> },
      { path: 'approvals/compliance-review', element: <GenericSimplePages.SubmissionChecklists /> },
      { path: 'approvals/calendar', element: <TodaySchedulePage /> },

      // Planning
      { path: 'planning/deliverables', element: <GenericSimplePages.Deliverables /> },
      { path: 'planning/milestones', element: <GenericSimplePages.Milestones /> },
      { path: 'planning/tasks', element: <GenericSimplePages.Tasks /> },
      { path: 'planning/calendar', element: <TodaySchedulePage /> },

      // Tenders
      { path: 'tenders', element: <GenericSimplePages.TenderPackages /> },
      { path: 'tenders/boq', element: <GenericSimplePages.BOQ /> },
      { path: 'tenders/contractors', element: <GenericSimplePages.Contractors /> },
      { path: 'tenders/invitations', element: <GenericSimplePages.TenderPackages /> },
      { path: 'tenders/bids', element: <GenericSimplePages.ContractorBids /> },
      { path: 'tenders/comparison', element: <BidComparisonPage /> },
      { path: 'tenders/recommendations', element: <BidComparisonPage /> },

      // Construction Administration
      { path: 'construction', element: <GenericSimplePages.SiteObservations /> },
      { path: 'construction/site-visits', element: <GenericSimplePages.SiteVisits /> },
      { path: 'construction/site-observations', element: <GenericSimplePages.SiteObservations /> },
      { path: 'construction/rfis', element: <GenericSimplePages.RFIs /> },
      { path: 'construction/submittals', element: <GenericSimplePages.Submittals /> },
      { path: 'construction/material-approvals', element: <GenericSimplePages.MaterialApprovals /> },
      { path: 'construction/site-instructions', element: <GenericSimplePages.SiteInstructions /> },
      { path: 'construction/variations', element: <GenericSimplePages.Variations /> },
      { path: 'construction/progress-assessments', element: <GenericSimplePages.Variations /> },
      { path: 'construction/photographs', element: <ProjectPortfolioPage /> },
      { path: 'construction/defects', element: <GenericSimplePages.Defects /> },
      { path: 'construction/completion', element: <ProjectsListPage filterMode="completed" /> },
      { path: 'construction/record-drawings', element: <DrawingsRegisterPage /> },

      // Practice Management
      { path: 'team/employees', element: <GenericSimplePages.Employees /> },
      { path: 'team/project-teams', element: <ResourcePlanningPage /> },
      { path: 'team/resources', element: <ResourcePlanningPage /> },
      { path: 'team/timesheets', element: <GenericSimplePages.Timesheets /> },
      { path: 'team/attendance', element: <GenericSimplePages.Attendance /> },
      { path: 'team/leave', element: <GenericSimplePages.LeaveRequests /> },
      { path: 'team/payroll', element: <GenericSimplePages.Payroll /> },

      // Finance
      { path: 'finance', element: <ProfitabilityPage /> },
      { path: 'finance/fee-budgets', element: <ProfitabilityPage /> },
      { path: 'finance/stage-billing', element: <GenericSimplePages.StageBilling /> },
      { path: 'finance/invoices', element: <GenericSimplePages.Invoices /> },
      { path: 'finance/payments', element: <GenericSimplePages.ClientPayments /> },
      { path: 'finance/consultant-bills', element: <GenericSimplePages.ConsultantBills /> },
      { path: 'finance/consultant-payments', element: <GenericSimplePages.ConsultantBills /> },
      { path: 'finance/reimbursable-expenses', element: <GenericSimplePages.ReimbursableExpenses /> },
      { path: 'finance/practice-expenses', element: <GenericSimplePages.PracticeExpenses /> },
      { path: 'finance/receivables', element: <GenericSimplePages.Invoices /> },
      { path: 'finance/payables', element: <GenericSimplePages.ConsultantBills /> },
      { path: 'finance/profitability', element: <ProfitabilityPage /> },

      // Documents & Notifications
      { path: 'documents', element: <GenericSimplePages.Documents /> },
      { path: 'notifications', element: <NotificationsPage /> },

      // Reports
      { path: 'reports', element: <ReportsHubPage /> },
      { path: 'reports/business-development', element: <ReportsHubPage defaultDataset="enquiries" title="Business Development Reports" /> },
      { path: 'reports/projects', element: <ReportsHubPage defaultDataset="projects" title="Projects & Portfolio Reports" /> },
      { path: 'reports/site-feasibility', element: <ReportsHubPage defaultDataset="projects" title="Site & Feasibility Reports" /> },
      { path: 'reports/design', element: <ReportsHubPage defaultDataset="proposals" title="Design Studio Reports" /> },
      { path: 'reports/drawings', element: <ReportsHubPage defaultDataset="drawings" title="Drawing Control Reports" /> },
      { path: 'reports/consultants', element: <ReportsHubPage defaultDataset="consultants" title="Consultant Reports" /> },
      { path: 'reports/approvals', element: <ReportsHubPage defaultDataset="statutoryApplications" title="Statutory Approval Reports" /> },
      { path: 'reports/tenders', element: <ReportsHubPage defaultDataset="projects" title="Tender & BOQ Reports" /> },
      { path: 'reports/construction', element: <ReportsHubPage defaultDataset="rfis" title="Construction Admin Reports" /> },
      { path: 'reports/resources', element: <ReportsHubPage defaultDataset="timesheets" title="Team & Resource Reports" /> },
      { path: 'reports/finance', element: <ReportsHubPage defaultDataset="invoices" title="Financial & Fee Reports" /> },
      { path: 'reports/profitability', element: <ProfitabilityPage /> },
      { path: 'reports/custom', element: <ReportsHubPage title="Custom Report Builder" /> },

      // Settings
      { path: 'settings', element: <PracticeSettingsPage /> },
      { path: 'settings/practice', element: <PracticeSettingsPage /> },
      { path: 'settings/branches', element: <GenericSimplePages.Branches /> },
      { path: 'settings/roles', element: <RolesSettingsPage /> },
      { path: 'settings/drawings', element: <PracticeSettingsPage /> },
      { path: 'settings/fees', element: <PracticeSettingsPage /> },
      { path: 'settings/appearance', element: <AppearanceSettingsPage /> },
      { path: 'settings/import-export', element: <BackupRestorePage /> },
      { path: 'settings/backup', element: <BackupRestorePage /> },
      { path: 'settings/activity', element: <ActivityHistoryPage /> },
      { path: 'settings/reset', element: <BackupRestorePage /> },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
