import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  UserPlus,
  Users,
  MapPin,
  FileText,
  ShoppingCart,
  Wrench,
  CalendarDays,
  Droplets,
  Barcode,
  History,
  ClipboardList,
  AlertCircle,
  ClipboardCheck,
  Navigation,
  CalendarClock,
  Filter,
  ShieldCheck,
  PackageCheck,
  FileSignature,
  RefreshCw,
  Repeat,
  Award,
  RotateCcw,
  Boxes,
  Layers,
  Warehouse,
  Briefcase,
  ArrowLeftRight,
  SlidersHorizontal,
  Truck,
  ShoppingBag,
  PackagePlus,
  Undo2,
  CreditCard,
  Receipt,
  Wallet,
  Clock,
  TrendingUp,
  UserCog,
  UsersRound,
  CalendarCheck,
  BarChart3,
  PieChart,
  Bell,
  FolderOpen,
  Activity,
  Settings,
  Info,
  Package,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  badgeKey?: 'openRequests' | 'overdueFilters' | 'expiringAmc' | 'unreadNotifs' | 'lowStock' | 'pendingInstalls';
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'customer-sales',
    label: 'Customer & Sales',
    items: [
      { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { id: 'leads', label: 'Leads & Enquiries', path: '/leads', icon: UserPlus },
      { id: 'customers', label: 'Customers', path: '/customers', icon: Users },
      { id: 'locations', label: 'Customer Locations', path: '/locations', icon: MapPin },
      { id: 'quotations', label: 'Quotations', path: '/quotations', icon: FileText },
      { id: 'sales-orders', label: 'Sales Orders', path: '/sales-orders', icon: ShoppingCart },
    ],
  },
  {
    id: 'installation-equipment',
    label: 'Installation & Equipment',
    items: [
      { id: 'installations', label: 'Installation Requests', path: '/installations', icon: PackagePlus, badgeKey: 'pendingInstalls' },
      { id: 'installation-calendar', label: 'Installation Calendar', path: '/installation-calendar', icon: CalendarDays },
      { id: 'installed-purifiers', label: 'Installed Purifiers', path: '/installed-purifiers', icon: Droplets },
      { id: 'serial-registry', label: 'Equipment Serial Registry', path: '/serial-registry', icon: Barcode },
      { id: 'purifier-history', label: 'Purifier Lifecycle History', path: '/purifier-history', icon: History },
      { id: 'service-observations', label: 'Service Observations', path: '/service-observations', icon: ClipboardList },
    ],
  },
  {
    id: 'service-operations',
    label: 'Service Operations',
    items: [
      { id: 'service-requests', label: 'Service Requests', path: '/service-requests', icon: AlertCircle, badgeKey: 'openRequests' },
      { id: 'work-orders', label: 'Work Orders & Job Cards', path: '/work-orders', icon: ClipboardCheck },
      { id: 'dispatch', label: 'Technician Dispatch', path: '/dispatch', icon: Navigation },
      { id: 'service-calendar', label: 'Service Calendar', path: '/calendar', icon: CalendarClock },
      { id: 'filter-replacements', label: 'Filter Replacement', path: '/filter-replacements', icon: Filter, badgeKey: 'overdueFilters' },
      { id: 'maintenance', label: 'Preventive Maintenance', path: '/maintenance', icon: Wrench },
      { id: 'service-packages', label: 'Service Packages', path: '/service-packages', icon: PackageCheck },
      { id: 'amc-contracts', label: 'AMC Contracts', path: '/amc-contracts', icon: FileSignature },
      { id: 'amc-renewals', label: 'AMC Renewal Centre', path: '/amc-renewals', icon: RefreshCw, badgeKey: 'expiringAmc' },
      { id: 'subscriptions', label: 'Subscription Plans', path: '/subscriptions', icon: Repeat },
      { id: 'warranties', label: 'Warranty Management', path: '/warranties', icon: Award },
      { id: 'rma', label: 'Replacement & RMA', path: '/rma', icon: RotateCcw },
    ],
  },
  {
    id: 'inventory-procurement',
    label: 'Inventory & Procurement',
    items: [
      { id: 'products', label: 'Product Catalogue', path: '/products', icon: Package },
      { id: 'inventory', label: 'Spare Parts Inventory', path: '/inventory', icon: Boxes, badgeKey: 'lowStock' },
      { id: 'warehouses', label: 'Warehouse Stock', path: '/warehouses', icon: Warehouse },
      { id: 'technician-stock', label: 'Technician Stock', path: '/technician-stock', icon: Briefcase },
      { id: 'material-issues', label: 'Material Issues & Returns', path: '/material-issues', icon: Layers },
      { id: 'stock-transfers', label: 'Stock Transfers', path: '/stock-transfers', icon: ArrowLeftRight },
      { id: 'stock-adjustments', label: 'Stock Adjustments', path: '/stock-adjustments', icon: SlidersHorizontal },
      { id: 'suppliers', label: 'Suppliers', path: '/suppliers', icon: Truck },
      { id: 'purchase-orders', label: 'Purchase Orders', path: '/purchase-orders', icon: ShoppingBag },
      { id: 'goods-receipts', label: 'Goods Receipts', path: '/goods-receipts', icon: ShieldCheck },
      { id: 'purchase-returns', label: 'Purchase Returns', path: '/purchase-returns', icon: Undo2 },
      { id: 'supplier-payments', label: 'Supplier Payments', path: '/supplier-payments', icon: CreditCard },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
    items: [
      { id: 'invoices', label: 'Invoices', path: '/invoices', icon: Receipt },
      { id: 'payments', label: 'Customer Payments', path: '/payments', icon: Wallet },
      { id: 'collections', label: 'Outstanding Collections', path: '/collections', icon: Clock },
      { id: 'expenses', label: 'Expenses', path: '/expenses', icon: CreditCard },
      { id: 'profitability', label: 'Service Profitability', path: '/profitability', icon: TrendingUp },
    ],
  },
  {
    id: 'workforce',
    label: 'Workforce',
    items: [
      { id: 'technicians', label: 'Technicians', path: '/technicians', icon: UserCog },
      { id: 'staff', label: 'Staff Management', path: '/staff', icon: UsersRound },
      { id: 'attendance', label: 'Attendance', path: '/attendance', icon: CalendarCheck },
      { id: 'technician-performance', label: 'Technician Performance', path: '/technician-performance', icon: BarChart3 },
    ],
  },
  {
    id: 'business-intelligence',
    label: 'Business Intelligence',
    items: [
      { id: 'reports', label: 'Reports & Analytics', path: '/reports', icon: PieChart },
      { id: 'notifications', label: 'Notifications', path: '/notifications', icon: Bell, badgeKey: 'unreadNotifs' },
      { id: 'documents', label: 'Documents', path: '/documents', icon: FolderOpen },
      { id: 'activity', label: 'Activity History', path: '/activity', icon: Activity },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      { id: 'settings', label: 'Settings', path: '/settings', icon: Settings },
      { id: 'about', label: 'About Poeage AquaCare', path: '/about', icon: Info },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
