import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Radar,
  Calendar,
  Bell,
  UserPlus,
  Kanban,
  Compass,
  Users,
  ClipboardCheck,
  Calculator,
  HandCoins,
  FileSignature,
  ShoppingBag,
  Wallet,
  CarFront,
  LayoutGrid,
  Tags,
  Fingerprint,
  Building2,
  ArrowLeftRight,
  ClipboardList,
  Clock,
  Wrench,
  Hammer,
  Store,
  Receipt,
  ShieldCheck,
  DollarSign,
  TrendingUp,
  History,
  Megaphone,
  Share2,
  SearchCheck,
  HeartHandshake,
  GitMerge,
  PhoneCall,
  Columns2,
  Route,
  FileText,
  BookmarkCheck,
  FileCheck2,
  Ban,
  Landmark,
  Percent,
  Shield,
  FolderCheck,
  ArrowRightLeft,
  Handshake,
  Award,
  BadgeIndianRupee,
  Truck,
  CalendarCheck2,
  PackageCheck,
  MessageSquareWarning,
  Headset,
  BookOpen,
  Banknote,
  BarChart3,
  PieChart,
  Settings,
  Database,
  ScrollText,
  UserCog,
} from 'lucide-react';

export interface NavItem {
  title: string;
  path: string;
  icon: LucideIcon;
  requiresPermission?: keyof import('./permissions').RoleDefinition['permissions'];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'OVERVIEW',
    items: [
      { title: 'Dashboard', path: '/', icon: LayoutDashboard },
      { title: 'Command Centre', path: '/command-centre', icon: Radar },
      { title: 'Operational Calendar', path: '/calendar', icon: Calendar },
      { title: 'Notifications', path: '/notifications', icon: Bell },
    ],
  },
  {
    label: 'ACQUISITION & SELLERS',
    items: [
      { title: 'Seller Enquiries', path: '/seller-enquiries', icon: UserPlus },
      { title: 'Acquisition Pipeline', path: '/acquisition-pipeline', icon: Kanban },
      { title: 'Vehicle Sourcing', path: '/vehicle-sourcing', icon: Compass },
      { title: 'Sellers Directory', path: '/sellers', icon: Users },
      { title: 'Vehicle Inspections', path: '/inspections', icon: ClipboardCheck },
      { title: 'Vehicle Valuations', path: '/valuations', icon: Calculator },
      { title: 'Local Comparables', path: '/comparables', icon: BarChart3 },
      { title: 'Purchase Offers', path: '/purchase-offers', icon: HandCoins },
      { title: 'Purchase Agreements', path: '/purchase-agreements', icon: FileSignature },
      { title: 'Acquisitions', path: '/acquisitions', icon: ShoppingBag },
      { title: 'Seller Payments', path: '/seller-payments', icon: Wallet },
    ],
  },
  {
    label: 'VEHICLE INVENTORY',
    items: [
      { title: 'Vehicle Stock', path: '/inventory', icon: CarFront },
      { title: 'Internal Catalogue', path: '/catalogue', icon: LayoutGrid },
      { title: 'Brands & Models', path: '/vehicle-masters', icon: Tags },
      { title: 'ID Registry', path: '/id-registry', icon: Fingerprint },
      { title: 'Stock Transfers', path: '/stock-transfers', icon: ArrowLeftRight },
      { title: 'Stock Audits', path: '/stock-audits', icon: ClipboardList },
      { title: 'Stock Ageing', path: '/stock-ageing', icon: Clock },
    ],
  },
  {
    label: 'REFURBISHMENT',
    items: [
      { title: 'Workshop Jobs', path: '/workshop-jobs', icon: Wrench },
      { title: 'Workshop Partners', path: '/workshop-partners', icon: Store },
      { title: 'Refurb Expenses', path: '/refurb-expenses', icon: Receipt },
      { title: 'Final Quality Review', path: '/quality-review', icon: ShieldCheck },
    ],
  },
  {
    label: 'PRICING & LISTINGS',
    items: [
      { title: 'Vehicle Pricing', path: '/pricing', icon: DollarSign },
      { title: 'Price History', path: '/price-history', icon: History },
      { title: 'Listing Preparation', path: '/listings', icon: Megaphone },
      { title: 'Channel Tracker', path: '/listing-channels', icon: Share2 },
    ],
  },
  {
    label: 'SALES CRM',
    items: [
      { title: 'Buyer Enquiries', path: '/buyer-enquiries', icon: UserPlus },
      { title: 'Buyer Database', path: '/buyers', icon: HeartHandshake },
      { title: 'Buyer Matching', path: '/buyer-matching', icon: SearchCheck },
      { title: 'Sales Pipeline', path: '/sales-pipeline', icon: GitMerge },
      { title: 'Follow-ups', path: '/follow-ups', icon: PhoneCall },
      { title: 'Vehicle Comparison', path: '/comparison', icon: Columns2 },
      { title: 'Test Drives', path: '/test-drives', icon: Route },
      { title: 'Quotations', path: '/quotations', icon: FileText },
      { title: 'Reservations', path: '/reservations', icon: BookmarkCheck },
      { title: 'Sales Bookings', path: '/bookings', icon: FileCheck2 },
      { title: 'Sales Invoices', path: '/invoices', icon: Receipt },
      { title: 'Cancellations', path: '/cancellations', icon: Ban },
    ],
  },
  {
    label: 'FINANCE & DOCS',
    items: [
      { title: 'Finance Requests', path: '/finance-requests', icon: Landmark },
      { title: 'EMI Calculator', path: '/emi-calculator', icon: Percent },
      { title: 'Insurance Records', path: '/insurance', icon: Shield },
      { title: 'Documentation', path: '/documentation', icon: FolderCheck },
      { title: 'Ownership Transfer', path: '/ownership-transfer', icon: ArrowRightLeft },
    ],
  },
  {
    label: 'CONSIGNMENT',
    items: [
      { title: 'Consignment', path: '/consignment', icon: Handshake },
      { title: 'Brokers', path: '/brokers', icon: Users },
      { title: 'Commissions', path: '/commissions', icon: Award },
    ],
  },
  {
    label: 'DELIVERY & SERVICE',
    items: [
      { title: 'Vehicle Deliveries', path: '/deliveries', icon: Truck },
      { title: 'Delivery Calendar', path: '/delivery-calendar', icon: CalendarCheck2 },
      { title: 'Warranties', path: '/warranties', icon: PackageCheck },
      { title: 'Service Requests', path: '/service-requests', icon: Hammer },
      { title: 'Complaints', path: '/complaints', icon: MessageSquareWarning },
    ],
  },
  {
    label: 'FINANCE & ACCOUNTS',
    items: [
      { title: 'Vehicle Profitability', path: '/profitability', icon: TrendingUp, requiresPermission: 'viewFinancialReports' },
      { title: 'Receivables & Payables', path: '/receivables-payables', icon: BadgeIndianRupee, requiresPermission: 'viewFinancialReports' },
      { title: 'Expenses', path: '/expenses', icon: Receipt, requiresPermission: 'viewFinancialReports' },
      { title: 'Cash Counter', path: '/cash-counter', icon: Banknote, requiresPermission: 'viewFinancialReports' },
      { title: 'Daily Daybook', path: '/daybook', icon: BookOpen, requiresPermission: 'viewFinancialReports' },
    ],
  },
  {
    label: 'REPORTS',
    items: [
      { title: 'Report Centre', path: '/reports', icon: PieChart },
    ],
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { title: 'Branches', path: '/branches', icon: Building2 },
      { title: 'Stockyards', path: '/stockyards', icon: Store },
      { title: 'Staff & Roles', path: '/staff', icon: UserCog },
      { title: 'Activity History', path: '/activity-history', icon: ScrollText },
      { title: 'Data & Backup', path: '/data-management', icon: Database, requiresPermission: 'manageAdmin' },
      { title: 'Settings', path: '/settings', icon: Settings },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
