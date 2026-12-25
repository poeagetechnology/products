export interface NavItem {
  label: string;
  path: string;
  icon: string;
  permission?: string;
  badgeKey?: 'overdue' | 'pendingDocs' | 'unreadNotifications' | 'pendingReviews';
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const SIDEBAR_NAV_GROUPS: NavGroup[] = [
  {
    id: 'workspace',
    label: 'WORKSPACE',
    items: [
      { label: 'Dashboard', path: '/', icon: 'LayoutDashboard' },
      { label: 'My Workspace', path: '/my-workspace', icon: 'Briefcase' },
      { label: 'Global Calendar', path: '/calendar', icon: 'CalendarDays' },
      { label: 'Notifications', path: '/notifications', icon: 'Bell', badgeKey: 'unreadNotifications' },
    ],
  },
  {
    id: 'clients',
    label: 'CLIENT MANAGEMENT',
    items: [
      { label: 'All Clients', path: '/clients', icon: 'Users' },
      { label: 'Client Groups', path: '/client-groups', icon: 'Network' },
      { label: 'Leads & Enquiries', path: '/leads', icon: 'UserPlus' },
      { label: 'Client Onboarding', path: '/onboarding', icon: 'ClipboardCheck' },
      { label: 'KYC Management', path: '/kyc', icon: 'ShieldCheck' },
      { label: 'Engagement Letters', path: '/engagements', icon: 'FileSignature' },
      { label: 'Client Portal', path: '/client-portal', icon: 'Globe' },
    ],
  },
  {
    id: 'taxation',
    label: 'TAXATION',
    items: [
      { label: 'GST Management', path: '/gst', icon: 'Receipt' },
      { label: 'Income Tax Returns', path: '/income-tax', icon: 'Landmark' },
      { label: 'TDS & TCS', path: '/tds-tcs', icon: 'Percent' },
      { label: 'Advance Tax', path: '/advance-tax', icon: 'CalendarClock' },
      { label: 'Tax Notices', path: '/tax-notices', icon: 'AlertTriangle' },
      { label: 'Tax Payments', path: '/tax-payments', icon: 'Wallet' },
    ],
  },
  {
    id: 'audit',
    label: 'AUDIT & ASSURANCE',
    items: [
      { label: 'Audit Engagements', path: '/audits', icon: 'ClipboardList' },
      { label: 'Tax Audit', path: '/tax-audit', icon: 'FileSearch' },
      { label: 'Statutory Audit', path: '/statutory-audit', icon: 'Scale' },
      { label: 'Internal Audit', path: '/internal-audit', icon: 'SearchCheck' },
      { label: 'Audit Checklists', path: '/audit-checklists', icon: 'ListChecks' },
      { label: 'Workpapers', path: '/workpapers', icon: 'FolderKanban' },
      { label: 'Audit Findings', path: '/audit-findings', icon: 'ShieldAlert' },
      { label: 'Review & Approval', path: '/review-approval', icon: 'CheckCircle2', badgeKey: 'pendingReviews' },
    ],
  },
  {
    id: 'corporate',
    label: 'CORPORATE COMPLIANCE',
    items: [
      { label: 'ROC & MCA', path: '/roc-mca', icon: 'Building2' },
      { label: 'Annual Filings', path: '/annual-filings', icon: 'FileCheck2' },
      { label: 'Director Management', path: '/directors', icon: 'UserCheck' },
      { label: 'Company Registers', path: '/company-registers', icon: 'BookOpen' },
      { label: 'Event-Based Compliance', path: '/event-compliance', icon: 'Zap' },
    ],
  },
  {
    id: 'accounting',
    label: 'ACCOUNTING SERVICES',
    items: [
      { label: 'Bookkeeping', path: '/bookkeeping', icon: 'BookMarked' },
      { label: 'Financial Statements', path: '/financial-statements', icon: 'FileSpreadsheet' },
      { label: 'Bank Reconciliation', path: '/bank-reconciliation', icon: 'ArrowLeftRight' },
      { label: 'Payroll Compliance', path: '/payroll', icon: 'UsersRound' },
    ],
  },
  {
    id: 'operations',
    label: 'PRACTICE OPERATIONS',
    items: [
      { label: 'Compliance Calendar', path: '/compliance', icon: 'CalendarCheck', badgeKey: 'overdue' },
      { label: 'Tasks & Assignments', path: '/tasks', icon: 'CheckSquare' },
      { label: 'Recurring Workflows', path: '/recurring-workflows', icon: 'Repeat' },
      { label: 'Document Management', path: '/documents', icon: 'FolderOpen' },
      { label: 'Document Requests', path: '/document-requests', icon: 'FileInput', badgeKey: 'pendingDocs' },
      { label: 'Communication Centre', path: '/communications', icon: 'MessageSquare' },
      { label: 'Timesheets', path: '/timesheets', icon: 'Clock' },
      { label: 'Team Management', path: '/team', icon: 'BadgeCheck' },
    ],
  },
  {
    id: 'finance',
    label: 'FINANCE',
    items: [
      { label: 'Service Catalogue', path: '/services', icon: 'Package' },
      { label: 'Quotations', path: '/quotations', icon: 'FileText' },
      { label: 'Invoices', path: '/invoices', icon: 'ReceiptText' },
      { label: 'Payments', path: '/payments', icon: 'CreditCard' },
      { label: 'Outstanding Receivables', path: '/receivables', icon: 'TrendingUp' },
      { label: 'Expenses', path: '/expenses', icon: 'Banknote' },
      { label: 'Credit Notes', path: '/credit-notes', icon: 'FileMinus' },
    ],
  },
  {
    id: 'analytics',
    label: 'ANALYTICS',
    items: [
      { label: 'Reports', path: '/reports', icon: 'BarChart3' },
      { label: 'Practice Analytics', path: '/analytics', icon: 'PieChart' },
      { label: 'Client Profitability', path: '/client-profitability', icon: 'LineChart' },
      { label: 'Employee Performance', path: '/employee-performance', icon: 'Award' },
    ],
  },
  {
    id: 'admin',
    label: 'ADMINISTRATION',
    items: [
      { label: 'Activity History', path: '/activity-history', icon: 'History' },
      { label: 'Recycle Bin', path: '/recycle-bin', icon: 'Trash2' },
      { label: 'Settings', path: '/settings', icon: 'Settings' },
      { label: 'Help & About', path: '/about', icon: 'Info' },
    ],
  },
];

export const ALL_NAV_ITEMS = SIDEBAR_NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, group: g.label })),
);
