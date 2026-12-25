import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Archive,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CalendarCheck,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  Compass,
  CreditCard,
  DollarSign,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Gift,
  Globe,
  HandHeart,
  Handshake,
  Heart,
  HelpCircle,
  Home,
  LayoutDashboard,
  Layers,
  LineChart,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  PieChart,
  Receipt,
  RefreshCw,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Target,
  TrendingUp,
  Truck,
  UserCheck,
  UserCog,
  Users,
  Wallet,
  Warehouse,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'workspace',
    title: 'WORKSPACE',
    items: [
      { label: 'Dashboard', path: '/', icon: LayoutDashboard },
      { label: 'My Workspace', path: '/workspace', icon: Briefcase },
      { label: 'Calendar', path: '/calendar', icon: Calendar },
      { label: 'Notifications', path: '/notifications', icon: Bell },
    ],
  },
  {
    id: 'donors',
    title: 'DONOR MANAGEMENT',
    items: [
      { label: 'All Donors', path: '/donors', icon: Users },
      { label: 'Donor Groups', path: '/donors/groups', icon: Layers },
      { label: 'Individual Donors', path: '/donors/individual', icon: UserCheck },
      { label: 'Corporate Donors', path: '/donors/corporate', icon: Building2 },
      { label: 'Donor Follow-ups', path: '/donors/follow-ups', icon: CalendarCheck },
      { label: 'Donor Communication', path: '/donors/communication', icon: Mail },
      { label: 'Sponsorships', path: '/donors/sponsorships', icon: Heart },
    ],
  },
  {
    id: 'fundraising',
    title: 'FUNDRAISING',
    items: [
      { label: 'All Donations', path: '/fundraising/donations', icon: HandHeart },
      { label: 'Donation Receipts', path: '/fundraising/receipts', icon: Receipt },
      { label: 'Recurring Donations', path: '/fundraising/recurring', icon: RefreshCw },
      { label: 'Fundraising Campaigns', path: '/fundraising/campaigns', icon: Target },
      { label: 'Donation Pledges', path: '/fundraising/pledges', icon: ClipboardList },
      { label: 'In-Kind Donations', path: '/fundraising/in-kind', icon: Gift },
    ],
  },
  {
    id: 'beneficiaries',
    title: 'BENEFICIARY MANAGEMENT',
    items: [
      { label: 'All Beneficiaries', path: '/beneficiaries', icon: Users },
      { label: 'Beneficiary Applications', path: '/beneficiaries/applications', icon: ClipboardList },
      { label: 'Eligibility Review', path: '/beneficiaries/eligibility', icon: ClipboardCheck },
      { label: 'Case Management', path: '/beneficiaries/cases', icon: Briefcase },
      { label: 'Assistance Records', path: '/beneficiaries/assistance', icon: HandHeart },
      { label: 'Follow-up Visits', path: '/beneficiaries/follow-ups', icon: CalendarCheck },
      { label: 'Family & Households', path: '/beneficiaries/households', icon: Home },
    ],
  },
  {
    id: 'volunteers',
    title: 'VOLUNTEER MANAGEMENT',
    items: [
      { label: 'All Volunteers', path: '/volunteers', icon: Users },
      { label: 'Volunteer Applications', path: '/volunteers/applications', icon: ClipboardList },
      { label: 'Volunteer Assignments', path: '/volunteers/assignments', icon: CalendarCheck },
      { label: 'Volunteer Attendance', path: '/volunteers/attendance', icon: CheckSquare },
      { label: 'Volunteer Training', path: '/volunteers/training', icon: BookOpen },
      { label: 'Volunteer Certificates', path: '/volunteers/certificates', icon: Award },
      { label: 'Volunteer Performance', path: '/volunteers/performance', icon: TrendingUp },
    ],
  },
  {
    id: 'programs',
    title: 'PROGRAM MANAGEMENT',
    items: [
      { label: 'Programs', path: '/programs', icon: Compass },
      { label: 'Projects', path: '/programs/projects', icon: Layers },
      { label: 'Events', path: '/programs/events', icon: Calendar },
      { label: 'Field Activities', path: '/programs/field-activities', icon: MapPin },
      { label: 'Program Calendar', path: '/programs/calendar', icon: CalendarCheck },
      { label: 'Project Milestones', path: '/programs/milestones', icon: CheckSquare },
      { label: 'Community Outreach', path: '/programs/outreach', icon: Globe },
    ],
  },
  {
    id: 'csr-grants',
    title: 'CSR AND GRANTS',
    items: [
      { label: 'CSR Partners', path: '/csr-grants/partners', icon: Handshake },
      { label: 'CSR Projects', path: '/csr-grants/projects', icon: Briefcase },
      { label: 'Grant Applications', path: '/csr-grants/grant-applications', icon: FileText },
      { label: 'Approved Grants', path: '/csr-grants/grants', icon: Award },
      { label: 'Grant Utilization', path: '/csr-grants/grant-utilization', icon: PieChart },
      { label: 'Grant Reporting', path: '/csr-grants/grant-reporting', icon: FileSpreadsheet },
    ],
  },
  {
    id: 'finance',
    title: 'FINANCE',
    items: [
      { label: 'Fund Management', path: '/finance/funds', icon: Wallet },
      { label: 'Fund Allocations', path: '/finance/allocations', icon: Layers },
      { label: 'Budgets', path: '/finance/budgets', icon: BarChart3 },
      { label: 'Income Records', path: '/finance/income', icon: TrendingUp },
      { label: 'Expenses', path: '/finance/expenses', icon: CreditCard },
      { label: 'Reimbursements', path: '/finance/reimbursements', icon: DollarSign },
      { label: 'Accounting', path: '/finance/accounting', icon: BookOpen },
      { label: 'Bank Reconciliation', path: '/finance/bank-reconciliation', icon: Scale },
      { label: 'Financial Statements', path: '/finance/statements', icon: FileSpreadsheet },
    ],
  },
  {
    id: 'inventory',
    title: 'INVENTORY',
    items: [
      { label: 'Donation Inventory', path: '/inventory/items', icon: Package },
      { label: 'Warehouses', path: '/inventory/warehouses', icon: Warehouse },
      { label: 'Procurement', path: '/inventory/procurement', icon: ShoppingCart },
      { label: 'Stock Movements', path: '/inventory/movements', icon: Activity },
      { label: 'Relief Distribution', path: '/inventory/distribution', icon: Truck },
      { label: 'Stock Reports', path: '/inventory/reports', icon: FileSpreadsheet },
    ],
  },
  {
    id: 'impact',
    title: 'IMPACT AND MONITORING',
    items: [
      { label: 'Impact Dashboard', path: '/impact', icon: LineChart },
      { label: 'Impact Indicators', path: '/impact/indicators', icon: Target },
      { label: 'Outcome Tracking', path: '/impact/outcomes', icon: TrendingUp },
      { label: 'Surveys & Assessments', path: '/impact/surveys', icon: ClipboardCheck },
      { label: 'Success Stories', path: '/impact/stories', icon: Sparkles },
      { label: 'Program Evaluations', path: '/impact/evaluations', icon: BarChart3 },
    ],
  },
  {
    id: 'organization',
    title: 'ORGANIZATION',
    items: [
      { label: 'Employees', path: '/organization/employees', icon: UserCog },
      { label: 'Departments', path: '/organization/departments', icon: Layers },
      { label: 'Branches', path: '/organization/branches', icon: Building2 },
      { label: 'Tasks', path: '/organization/tasks', icon: CheckSquare },
      { label: 'Meetings', path: '/organization/meetings', icon: Calendar },
      { label: 'Document Management', path: '/organization/documents', icon: FolderOpen },
      { label: 'Compliance Management', path: '/organization/compliance', icon: ShieldCheck },
      { label: 'Communication Centre', path: '/organization/communications', icon: MessageSquare },
    ],
  },
  {
    id: 'analytics',
    title: 'ANALYTICS',
    items: [
      { label: 'Reports Centre', path: '/analytics/reports', icon: FileSpreadsheet },
      { label: 'Donor Analytics', path: '/analytics/donors', icon: PieChart },
      { label: 'Fundraising Analytics', path: '/analytics/fundraising', icon: TrendingUp },
      { label: 'Beneficiary Analytics', path: '/analytics/beneficiaries', icon: Users },
      { label: 'Volunteer Analytics', path: '/analytics/volunteers', icon: Award },
      { label: 'Financial Analytics', path: '/analytics/financial', icon: BarChart3 },
      { label: 'Impact Analytics', path: '/analytics/impact', icon: LineChart },
    ],
  },
  {
    id: 'portals',
    title: 'PORTALS',
    items: [
      { label: 'Donor Portal', path: '/portal/donor', icon: Heart },
      { label: 'Volunteer Portal', path: '/portal/volunteer', icon: HandHeart },
    ],
  },
  {
    id: 'admin',
    title: 'ADMINISTRATION',
    items: [
      { label: 'Activity History', path: '/admin/activity', icon: Activity },
      { label: 'Recycle Bin', path: '/admin/recycle-bin', icon: Archive },
      { label: 'Settings', path: '/settings', icon: Settings },
      { label: 'Help & About', path: '/help', icon: HelpCircle },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, group: g.title }))
);
