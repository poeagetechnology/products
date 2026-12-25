import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/app/AppLayout';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LeadsPage } from '@/features/business/LeadsPage';
import { SalesPipelinePage } from '@/features/business/SalesPipelinePage';
import { ClientsPage } from '@/features/business/ClientsPage';
import { ClientDetailPage } from '@/features/business/ClientDetailPage';
import {
  ClientContactsPage,
  ServicePackagesPage,
  ProposalsPage,
  AgreementsPage,
} from '@/features/business/PackagesProposalsAgreements';
import {
  CampaignsPage,
  CampaignDetailPage,
  PerformancePage,
  BudgetPacingPage,
} from '@/features/campaigns/CampaignsPages';
import {
  ProductionPipelinePage,
  CreativeLibraryPage,
  ContentCalendarPage,
  ApprovalsPage,
} from '@/features/creative/CreativeStudioPages';
import {
  InvoicesPage,
  PaymentsPage,
  CollectionsPage,
  ProfitabilityPage,
} from '@/features/finance/FinancePages';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { NotificationsPage, ActivityHistoryPage, AboutPage } from '@/features/system/SystemPages';
import {
  BrandProfilesPage,
  MonthlyDeliverablesPage,
  MarketingBriefsPage,
  StrategyPage,
  GenericTableModule,
} from '@/features/common/ModuleCatalogPages';
import { EmptyState } from '@/components/common/EmptyState';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },

      // Business Development
      { path: 'leads', element: <LeadsPage /> },
      { path: 'sales-pipeline', element: <SalesPipelinePage /> },
      { path: 'clients', element: <ClientsPage /> },
      { path: 'clients/:id', element: <ClientDetailPage /> },
      { path: 'client-contacts', element: <ClientContactsPage /> },
      { path: 'service-packages', element: <ServicePackagesPage /> },
      { path: 'proposals', element: <ProposalsPage /> },
      { path: 'agreements', element: <AgreementsPage /> },

      // Client & Campaign Management
      { path: 'brand-profiles', element: <BrandProfilesPage /> },
      { path: 'marketing-briefs', element: <MarketingBriefsPage /> },
      { path: 'strategy', element: <StrategyPage /> },
      { path: 'campaign-portfolio', element: <CampaignsPage title="Campaign Portfolio" /> },
      { path: 'campaigns', element: <CampaignsPage /> },
      { path: 'campaigns/:id', element: <CampaignDetailPage /> },
      { path: 'campaign-calendar', element: <ContentCalendarPage /> },
      {
        path: 'audiences',
        element: (
          <GenericTableModule
            title="Audience Planning"
            description="Responsible contextual audience planning records. Estimated sizes are fictional planning figures."
            tableKey="audiencePlans"
          />
        ),
      },
      { path: 'budgets', element: <BudgetPacingPage /> },

      // Content & Creative Studio
      {
        path: 'content-ideas',
        element: (
          <GenericTableModule
            title="Content Ideas"
            description="Creative ideation backlog linked to campaigns and content pillars."
            tableKey="contentIdeas"
          />
        ),
      },
      {
        path: 'creative-briefs',
        element: (
          <GenericTableModule
            title="Creative Briefs"
            description="Production briefs converting approved concepts into original design and video tasks."
            tableKey="creativeBriefs"
          />
        ),
      },
      { path: 'design-production', element: <CreativeLibraryPage /> },
      { path: 'video-production', element: <ProductionPipelinePage /> },
      { path: 'content-writing', element: <CreativeLibraryPage /> },
      { path: 'creative-library', element: <CreativeLibraryPage /> },
      { path: 'content-calendar', element: <ContentCalendarPage /> },
      { path: 'publishing-schedule', element: <ContentCalendarPage /> },
      { path: 'approvals', element: <ApprovalsPage /> },
      {
        path: 'revisions',
        element: (
          <GenericTableModule
            title="Revision Requests"
            description="Track included and chargeable creative revision rounds while preserving original versions."
            tableKey="revisions"
          />
        ),
      },

      // Digital Advertising
      { path: 'paid-campaigns', element: <CampaignsPage title="Paid Media Campaigns" /> },
      {
        path: 'ad-groups',
        element: (
          <GenericTableModule
            title="Ad Groups & Ad Sets"
            description="Campaign → Ad Group → Advertisement hierarchy. Budgets validated against parent campaign."
            tableKey="adGroups"
          />
        ),
      },
      {
        path: 'advertisements',
        element: (
          <GenericTableModule
            title="Advertisement Creatives"
            description="Simulated advertisement records linked to approved creative versions."
            tableKey="advertisements"
          />
        ),
      },
      { path: 'performance', element: <PerformancePage /> },
      { path: 'budget-pacing', element: <BudgetPacingPage /> },
      {
        path: 'experiments',
        element: (
          <GenericTableModule
            title="Campaign Experiments & A/B Tests"
            description="Manually recorded split-test hypotheses and observations (no auto-declared winners on small samples)."
            tableKey="campaignExperiments"
          />
        ),
      },
      {
        path: 'campaign-leads',
        element: (
          <GenericTableModule
            title="Campaign Lead Management"
            description="Fictional client campaign-generated leads (separate from agency sales leads)."
            tableKey="campaignLeadRecords"
          />
        ),
      },
      {
        path: 'conversions',
        element: (
          <GenericTableModule
            title="Conversion Tracking Records"
            description="Manually recorded demonstration conversion events with deduplication keys."
            tableKey="conversionEvents"
          />
        ),
      },

      // Organic Marketing
      {
        path: 'social-performance',
        element: (
          <GenericTableModule
            title="Social Media Performance"
            description="Organic platform performance records — clearly separated from paid advertising."
            tableKey="organicSocial"
          />
        ),
      },
      {
        path: 'seo-projects',
        element: (
          <GenericTableModule
            title="SEO Projects"
            description="Manual SEO activity records — no automated website crawling or scraping."
            tableKey="seoProjects"
          />
        ),
      },
      {
        path: 'keywords',
        element: (
          <GenericTableModule
            title="Keyword Tracking"
            description="Manual historical keyword records. Unavailable positions render as 'Not Recorded'."
            tableKey="keywords"
          />
        ),
      },
      {
        path: 'website-analytics',
        element: (
          <GenericTableModule
            title="Website Analytics Records"
            description="Manually entered website traffic snapshots distinguishing sessions, users and page views."
            tableKey="websiteAnalytics"
          />
        ),
      },
      {
        path: 'email-planning',
        element: (
          <GenericTableModule
            title="Email Campaign Planning"
            description="Local email draft documents only — no real email delivery."
            tableKey="emailPlans"
          />
        ),
      },
      {
        path: 'influencers',
        element: (
          <GenericTableModule
            title="Influencer Collaborations"
            description="Fictional creator collaborations with explicit sponsorship disclosure tracking."
            tableKey="influencers"
          />
        ),
      },

      // Team Operations
      {
        path: 'tasks',
        element: (
          <GenericTableModule
            title="Projects & Tasks"
            description="Agency operational tasks synchronized with campaigns and creative deliverables."
            tableKey="tasks"
          />
        ),
      },
      { path: 'production-pipeline', element: <ProductionPipelinePage /> },
      {
        path: 'team',
        element: (
          <GenericTableModule
            title="Team Members"
            description="Fictional agency workforce directory and internal hourly cost rates."
            tableKey="employees"
          />
        ),
      },
      {
        path: 'resources',
        element: (
          <GenericTableModule
            title="Resource Allocation"
            description="Planned hours and capacity allocation across clients and campaigns."
            tableKey="resourceAllocations"
          />
        ),
      },
      {
        path: 'timesheets',
        element: (
          <GenericTableModule
            title="Timesheets"
            description="Integer-minute time logs used with approved hourly snapshots for client costing."
            tableKey="timesheets"
          />
        ),
      },
      {
        path: 'attendance',
        element: (
          <GenericTableModule
            title="Attendance"
            description="Daily fictional team attendance records (no monitoring or location tracking)."
            tableKey="attendance"
          />
        ),
      },
      {
        path: 'employee-performance',
        element: (
          <GenericTableModule
            title="Employee Performance"
            description="Operational task and delivery overview kept human-reviewed."
            tableKey="employees"
          />
        ),
      },

      // Client Services
      { path: 'monthly-deliverables', element: <MonthlyDeliverablesPage /> },
      { path: 'retainers', element: <AgreementsPage /> },
      {
        path: 'client-reports',
        element: (
          <GenericTableModule
            title="Client Reports"
            description="Snapshot-based monthly demonstration client reports."
            tableKey="clientReports"
          />
        ),
      },
      { path: 'renewals', element: <AgreementsPage /> },
      {
        path: 'client-support',
        element: (
          <GenericTableModule
            title="Client Support Requests"
            description="Account management request tracker for corrections, billing and reporting queries."
            tableKey="clientSupportRequests"
          />
        ),
      },

      // Finance
      {
        path: 'ad-spend',
        element: (
          <GenericTableModule
            title="Advertising Spend Ledger"
            description="Tracks client-funded media expenditure strictly separate from agency revenue."
            tableKey="adSpendLedger"
          />
        ),
      },
      { path: 'invoices', element: <InvoicesPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'collections', element: <CollectionsPage /> },
      {
        path: 'expenses',
        element: (
          <GenericTableModule
            title="Agency Expenses"
            description="Posted agency operational and freelance production expenses."
            tableKey="agencyExpenses"
          />
        ),
      },
      {
        path: 'vendors',
        element: (
          <GenericTableModule
            title="Vendors"
            description="Freelancers, studios, photographers and software vendors."
            tableKey="vendors"
          />
        ),
      },
      {
        path: 'vendor-payments',
        element: (
          <GenericTableModule
            title="Vendor Payments"
            description="Recorded demonstration settlements against posted vendor expenses."
            tableKey="vendorPayments"
          />
        ),
      },
      { path: 'campaign-costing', element: <ProfitabilityPage /> },
      { path: 'profitability', element: <ProfitabilityPage /> },

      // Business Intelligence
      { path: 'reports', element: <ReportsPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      {
        path: 'documents',
        element: (
          <GenericTableModule
            title="Documents"
            description="Local generated demonstration reports and document metadata."
            tableKey="clientReports"
          />
        ),
      },
      { path: 'activity', element: <ActivityHistoryPage /> },

      // System
      { path: 'settings', element: <SettingsPage /> },
      { path: 'about', element: <AboutPage /> },

      {
        path: '*',
        element: (
          <EmptyState
            title="Page not found"
            description="The requested route does not exist in Poeage GrowthDesk."
          />
        ),
      },
    ],
  },
]);
