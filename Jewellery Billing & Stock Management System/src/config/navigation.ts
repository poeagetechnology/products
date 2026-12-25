import {
  LayoutDashboard,
  TrendingUp,
  Bell,
  ShoppingBag,
  FileText,
  Receipt,
  RotateCcw,
  RefreshCw,
  Wallet,
  Gem,
  FolderTree,
  Layers,
  Sparkles,
  Barcode,
  ArrowLeftRight,
  Truck,
  ClipboardCheck,
  AlertTriangle,
  Building2,
  ClipboardList,
  PackageCheck,
  FileSpreadsheet,
  Undo2,
  CreditCard,
  Users,
  BookOpen,
  Bookmark,
  PenTool,
  Coins,
  PiggyBank,
  Wrench,
  Hammer,
  Briefcase,
  Scale,
  Clock,
  Landmark,
  CalendarDays,
  ArrowDownCircle,
  ArrowUpCircle,
  BadgeIndianRupee,
  PieChart,
  BarChart3,
  LineChart,
  Activity,
  GitBranch,
  UserCog,
  Shield,
  History,
  Settings,
  Database,
  HardDriveDownload,
  type LucideIcon,
} from 'lucide-react';
import type { PermissionKey } from './roles';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  permission?: PermissionKey;
  badgeKey?: 'notifications' | 'approvals' | 'repairs';
  requiresSavingsModule?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAVIGATION: NavGroup[] = [
  {
    label: 'OVERVIEW',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard, permission: 'view_dashboard' },
      { label: 'Metal Rates', to: '/metal-rates', icon: TrendingUp },
      { label: 'Notifications', to: '/notifications', icon: Bell, badgeKey: 'notifications' },
    ],
  },
  {
    label: 'SALES & BILLING',
    items: [
      { label: 'Jewellery POS', to: '/pos', icon: ShoppingBag, permission: 'create_sales' },
      { label: 'Estimates & Quotations', to: '/estimates', icon: FileText, permission: 'create_sales' },
      { label: 'Sales Invoices', to: '/sales', icon: Receipt },
      { label: 'Sales Returns', to: '/sales-returns', icon: RotateCcw },
      { label: 'Old Gold Exchange', to: '/gold-exchange', icon: RefreshCw },
      { label: 'Payment Receipts', to: '/payments', icon: Wallet },
    ],
  },
  {
    label: 'STOCK & CATALOGUE',
    items: [
      { label: 'Jewellery Inventory', to: '/inventory', icon: Gem },
      { label: 'Product Categories', to: '/categories', icon: FolderTree },
      { label: 'Metal & Purity Masters', to: '/metal-masters', icon: Layers },
      { label: 'Diamond & Gemstones', to: '/gemstones', icon: Sparkles },
      { label: 'Barcode & Labels', to: '/barcodes', icon: Barcode },
      { label: 'Stock Movements', to: '/stock-movements', icon: ArrowLeftRight },
      { label: 'Stock Transfers', to: '/stock-transfers', icon: Truck },
      { label: 'Stock Audits', to: '/stock-audits', icon: ClipboardCheck },
      { label: 'Damaged & Repair Stock', to: '/damaged-stock', icon: AlertTriangle },
    ],
  },
  {
    label: 'PURCHASES',
    items: [
      { label: 'Suppliers', to: '/suppliers', icon: Building2 },
      { label: 'Purchase Orders', to: '/purchase-orders', icon: ClipboardList },
      { label: 'Goods Receipt', to: '/goods-receipts', icon: PackageCheck },
      { label: 'Purchase Invoices', to: '/purchases', icon: FileSpreadsheet },
      { label: 'Purchase Returns', to: '/purchase-returns', icon: Undo2 },
      { label: 'Supplier Payments', to: '/supplier-payments', icon: CreditCard },
    ],
  },
  {
    label: 'CUSTOMER MANAGEMENT',
    items: [
      { label: 'Customers', to: '/customers', icon: Users },
      { label: 'Customer Ledger', to: '/customer-ledger', icon: BookOpen },
      { label: 'Jewellery Reservations', to: '/reservations', icon: Bookmark },
      { label: 'Custom Orders', to: '/custom-orders', icon: PenTool },
      { label: 'Advance Payments', to: '/advances', icon: Coins },
      { label: 'Savings Plans (Demo)', to: '/savings-plans', icon: PiggyBank, requiresSavingsModule: true },
    ],
  },
  {
    label: 'WORKSHOP',
    items: [
      { label: 'Repairs & Alterations', to: '/repairs', icon: Wrench, badgeKey: 'repairs' },
      { label: 'Goldsmith Management', to: '/goldsmiths', icon: Hammer },
      { label: 'Job Work Orders', to: '/job-work', icon: Briefcase },
      { label: 'Workshop Metal Ledger', to: '/workshop-ledger', icon: Scale },
      { label: 'Work-in-Progress', to: '/wip', icon: Clock },
    ],
  },
  {
    label: 'FINANCE',
    items: [
      { label: 'Cash Counter', to: '/cash-counter', icon: Landmark },
      { label: 'Daily Daybook', to: '/daybook', icon: CalendarDays },
      { label: 'Expenses', to: '/expenses', icon: BadgeIndianRupee },
      { label: 'Receivables', to: '/receivables', icon: ArrowDownCircle },
      { label: 'Payables', to: '/payables', icon: ArrowUpCircle },
      { label: 'Payment Summaries', to: '/payment-summaries', icon: PieChart },
    ],
  },
  {
    label: 'BUSINESS INTELLIGENCE',
    items: [
      { label: 'Sales Reports', to: '/reports/sales', icon: BarChart3 },
      { label: 'Inventory Reports', to: '/reports/inventory', icon: Gem },
      { label: 'Purchase Reports', to: '/reports/purchases', icon: ClipboardList },
      { label: 'Profitability Reports', to: '/reports/profitability', icon: LineChart },
      { label: 'Customer Reports', to: '/reports/customers', icon: Users },
      { label: 'Exchange Reports', to: '/reports/exchange', icon: RefreshCw },
      { label: 'Workshop Reports', to: '/reports/workshop', icon: Hammer },
      { label: 'Branch Performance', to: '/reports/branches', icon: Activity },
    ],
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { label: 'Branch Management', to: '/branches', icon: GitBranch },
      { label: 'Staff Management', to: '/staff', icon: UserCog },
      { label: 'Roles & Permissions', to: '/permissions', icon: Shield },
      { label: 'Activity History', to: '/activity-history', icon: History },
      { label: 'Settings', to: '/settings', icon: Settings },
      { label: 'Data Import & Export', to: '/import-export', icon: Database },
      { label: 'Backup & Restore', to: '/backup-restore', icon: HardDriveDownload },
    ],
  },
];

export const FLAT_NAV_ITEMS: NavItem[] = NAVIGATION.flatMap((g) => g.items);
