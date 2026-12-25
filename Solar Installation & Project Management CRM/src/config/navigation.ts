import type { NavGroupKey } from './roles';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: string;
  badgeKey?: 'leads' | 'projects' | 'materials' | 'services' | 'overdueInvoices' | 'notifications';
}

export interface NavGroup {
  key: NavGroupKey;
  label: string;
  items: NavItem[];
}

export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    key: 'sales',
    label: 'Sales & Customer Management',
    items: [
      { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
      { id: 'leads', label: 'Leads & Enquiries', path: '/leads', icon: 'Target', badgeKey: 'leads' },
      { id: 'customers', label: 'Customers', path: '/customers', icon: 'Users' },
      { id: 'sites', label: 'Customer Sites', path: '/sites', icon: 'MapPin' },
      { id: 'electricity-assessments', label: 'Electricity Assessments', path: '/electricity-assessments', icon: 'Zap' },
      { id: 'site-surveys', label: 'Site Surveys', path: '/site-surveys', icon: 'ClipboardCheck' },
      { id: 'solar-estimates', label: 'Solar System Estimates', path: '/solar-estimates', icon: 'Calculator' },
      { id: 'quotations', label: 'Proposals & Quotations', path: '/quotations', icon: 'FileText' },
      { id: 'follow-ups', label: 'Sales Follow-ups', path: '/follow-ups', icon: 'PhoneCall' },
    ],
  },
  {
    key: 'projects',
    label: 'Project Management',
    items: [
      { id: 'projects', label: 'Installation Projects', path: '/projects', icon: 'Sun', badgeKey: 'projects' },
      { id: 'project-pipeline', label: 'Project Pipeline', path: '/project-pipeline', icon: 'Kanban' },
      { id: 'calendar', label: 'Installation Calendar', path: '/calendar', icon: 'Calendar' },
      { id: 'engineering-documents', label: 'Engineering Documents', path: '/engineering-documents', icon: 'FolderKanban' },
      { id: 'bill-of-materials', label: 'Bill of Materials', path: '/bill-of-materials', icon: 'ListChecks' },
      { id: 'project-tasks', label: 'Project Tasks & Milestones', path: '/project-tasks', icon: 'CheckSquare' },
      { id: 'utility-applications', label: 'Utility Application Tracking', path: '/utility-applications', icon: 'Building2' },
      { id: 'subsidy-applications', label: 'Subsidy Application Tracking', path: '/subsidy-applications', icon: 'Award' },
      { id: 'handover', label: 'Commissioning & Handover', path: '/handover', icon: 'FileCheck2' },
    ],
  },
  {
    key: 'inventory',
    label: 'Inventory & Procurement',
    items: [
      { id: 'products', label: 'Product Catalogue', path: '/products', icon: 'Package' },
      { id: 'inventory', label: 'Inventory', path: '/inventory', icon: 'Warehouse', badgeKey: 'materials' },
      { id: 'serial-numbers', label: 'Serial Number Registry', path: '/serial-numbers', icon: 'Barcode' },
      { id: 'material-requests', label: 'Material Requests', path: '/material-requests', icon: 'ClipboardList' },
      { id: 'material-issues', label: 'Material Issues & Returns', path: '/material-issues', icon: 'ArrowLeftRight' },
      { id: 'stock-transfers', label: 'Stock Transfers', path: '/stock-transfers', icon: 'Truck' },
      { id: 'stock-adjustments', label: 'Stock Adjustments', path: '/stock-adjustments', icon: 'SlidersHorizontal' },
      { id: 'suppliers', label: 'Suppliers', path: '/suppliers', icon: 'Factory' },
      { id: 'purchase-orders', label: 'Purchase Orders', path: '/purchase-orders', icon: 'ShoppingCart' },
      { id: 'goods-receipts', label: 'Goods Receipts', path: '/goods-receipts', icon: 'PackageCheck' },
      { id: 'purchase-returns', label: 'Purchase Returns', path: '/purchase-returns', icon: 'RotateCcw' },
      { id: 'supplier-payments', label: 'Supplier Payments', path: '/supplier-payments', icon: 'Landmark' },
    ],
  },
  {
    key: 'service',
    label: 'Solar Asset & Service',
    items: [
      { id: 'installed-systems', label: 'Installed Solar Systems', path: '/installed-systems', icon: 'Cpu' },
      { id: 'equipment-assets', label: 'Equipment Assets', path: '/equipment-assets', icon: 'HardDrive' },
      { id: 'energy-records', label: 'Energy Performance Records', path: '/energy-records', icon: 'Activity' },
      { id: 'service-requests', label: 'Service Requests', path: '/service-requests', icon: 'Wrench', badgeKey: 'services' },
      { id: 'work-orders', label: 'Work Orders', path: '/work-orders', icon: 'Hammer' },
      { id: 'maintenance', label: 'Maintenance Calendar', path: '/maintenance', icon: 'CalendarCheck' },
      { id: 'amc-contracts', label: 'AMC Contracts', path: '/amc-contracts', icon: 'ShieldCheck' },
      { id: 'warranties', label: 'Warranty Management', path: '/warranties', icon: 'BadgeCheck' },
      { id: 'rma', label: 'Replacement & RMA', path: '/rma', icon: 'RefreshCw' },
    ],
  },
  {
    key: 'finance',
    label: 'Finance',
    items: [
      { id: 'invoices', label: 'Invoices', path: '/invoices', icon: 'Receipt', badgeKey: 'overdueInvoices' },
      { id: 'payments', label: 'Customer Payments', path: '/payments', icon: 'Wallet' },
      { id: 'collections', label: 'Outstanding Collections', path: '/collections', icon: 'AlertCircle' },
      { id: 'expenses', label: 'Expenses', path: '/expenses', icon: 'TrendingDown' },
      { id: 'profitability', label: 'Project Profitability', path: '/profitability', icon: 'PieChart' },
    ],
  },
  {
    key: 'workforce',
    label: 'Workforce',
    items: [
      { id: 'installation-teams', label: 'Installation Teams', path: '/installation-teams', icon: 'UsersRound' },
      { id: 'employees', label: 'Employees', path: '/employees', icon: 'UserCog' },
      { id: 'attendance', label: 'Attendance', path: '/attendance', icon: 'Clock' },
      { id: 'team-performance', label: 'Team Performance', path: '/team-performance', icon: 'BarChart3' },
    ],
  },
  {
    key: 'intelligence',
    label: 'Business Intelligence',
    items: [
      { id: 'reports', label: 'Reports & Analytics', path: '/reports', icon: 'LineChart' },
      { id: 'notifications', label: 'Notifications', path: '/notifications', icon: 'Bell', badgeKey: 'notifications' },
      { id: 'documents', label: 'Documents', path: '/documents', icon: 'Files' },
      { id: 'activity', label: 'Activity History', path: '/activity', icon: 'History' },
    ],
  },
  {
    key: 'system',
    label: 'System',
    items: [
      { id: 'settings', label: 'Settings', path: '/settings', icon: 'Settings' },
      { id: 'about', label: 'About Poeage SolarFlow', path: '/about', icon: 'Info' },
    ],
  },
];
