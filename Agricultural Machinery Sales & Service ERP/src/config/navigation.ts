import {
  LayoutDashboard,
  UserPlus,
  Users,
  Trees,
  Presentation,
  FileText,
  ShoppingCart,
  ArrowLeftRight,
  Landmark,
  BadgeIndianRupee,
  Tractor,
  Warehouse,
  Hash,
  BookmarkCheck,
  Wrench,
  ClipboardCheck,
  Truck,
  HardDrive,
  Headphones,
  ClipboardList,
  KanbanSquare,
  MapPin,
  CalendarClock,
  Calendar,
  Gauge,
  CalendarCheck2,
  PackageCheck,
  ShieldCheck,
  ShieldAlert,
  RotateCcw,
  Cog,
  Boxes,
  UserCog,
  PackagePlus,
  ArrowDownUp,
  TruckIcon,
  SlidersHorizontal,
  Building2,
  FileSpreadsheet,
  PackageOpen,
  Undo2,
  CreditCard,
  Receipt,
  Wallet,
  ClockAlert,
  TrendingDown,
  BarChart3,
  HardHat,
  IdCard,
  CalendarDays,
  Award,
  Sun,
  PieChart,
  Bell,
  FolderOpen,
  History,
  Settings,
  Info,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  key: string;
  label: string;
  path: string;
  icon: LucideIcon;
  badgeKey?: 'leads' | 'jobs' | 'serviceRequests' | 'notifications' | 'collections' | 'lowStock' | 'reservations';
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
      { key: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { key: 'leads', label: 'Leads & Enquiries', path: '/leads', icon: UserPlus, badgeKey: 'leads' },
      { key: 'customers', label: 'Farmers & Customers', path: '/customers', icon: Users },
      { key: 'farms', label: 'Farm Profiles', path: '/farms', icon: Trees },
      { key: 'demonstrations', label: 'Equipment Demos', path: '/demonstrations', icon: Presentation },
      { key: 'quotations', label: 'Quotations', path: '/quotations', icon: FileText },
      { key: 'sales-orders', label: 'Sales Orders', path: '/sales-orders', icon: ShoppingCart },
      { key: 'exchange-enquiries', label: 'Equipment Exchange', path: '/exchange-enquiries', icon: ArrowLeftRight },
      { key: 'financing-records', label: 'Financing Docs', path: '/financing-records', icon: Landmark },
      { key: 'subsidy-records', label: 'Subsidy Docs', path: '/subsidy-records', icon: BadgeIndianRupee },
    ],
  },
  {
    id: 'machinery',
    label: 'Machinery Management',
    items: [
      { key: 'machinery', label: 'Machinery Catalogue', path: '/machinery', icon: Tractor },
      { key: 'machinery-stock', label: 'Machinery Stock', path: '/machinery-stock', icon: Warehouse },
      { key: 'serial-registry', label: 'Engine & Chassis', path: '/serial-registry', icon: Hash },
      { key: 'reservations', label: 'Reservations', path: '/reservations', icon: BookmarkCheck, badgeKey: 'reservations' },
      { key: 'implements', label: 'Implements', path: '/implements', icon: Wrench },
      { key: 'inspection-records', label: 'Pre-Delivery Inspection', path: '/inspection-records', icon: ClipboardCheck },
      { key: 'deliveries', label: 'Delivery & Handover', path: '/deliveries', icon: Truck },
      { key: 'customer-equipment', label: 'Customer Equipment', path: '/customer-equipment', icon: HardDrive },
    ],
  },
  {
    id: 'service-workshop',
    label: 'Service & Workshop',
    items: [
      { key: 'service-requests', label: 'Service Requests', path: '/service-requests', icon: Headphones, badgeKey: 'serviceRequests' },
      { key: 'workshop-jobs', label: 'Workshop Job Cards', path: '/workshop-jobs', icon: ClipboardList, badgeKey: 'jobs' },
      { key: 'workshop-board', label: 'Workshop Planning', path: '/workshop-board', icon: KanbanSquare },
      { key: 'field-service', label: 'Field Service', path: '/field-service', icon: MapPin },
      { key: 'dispatch', label: 'Mechanic Dispatch', path: '/dispatch', icon: CalendarClock },
      { key: 'calendar', label: 'Service Calendar', path: '/calendar', icon: Calendar },
      { key: 'operating-hours', label: 'Operating Hours', path: '/operating-hours', icon: Gauge },
      { key: 'maintenance', label: 'Preventive Maint.', path: '/maintenance', icon: CalendarCheck2 },
      { key: 'service-packages', label: 'Service Packages', path: '/service-packages', icon: PackageCheck },
      { key: 'amc-contracts', label: 'AMC Contracts', path: '/amc-contracts', icon: ShieldCheck },
      { key: 'warranty-claims', label: 'Warranty Claims', path: '/warranty-claims', icon: ShieldAlert },
      { key: 'rma', label: 'Replacement & RMA', path: '/rma', icon: RotateCcw },
    ],
  },
  {
    id: 'inventory-procurement',
    label: 'Inventory & Procurement',
    items: [
      { key: 'spare-parts', label: 'Spare Parts', path: '/spare-parts', icon: Cog },
      { key: 'inventory', label: 'Warehouse Inventory', path: '/inventory', icon: Boxes, badgeKey: 'lowStock' },
      { key: 'mechanic-stock', label: 'Mechanic Stock', path: '/mechanic-stock', icon: UserCog },
      { key: 'material-requests', label: 'Material Requests', path: '/material-requests', icon: PackagePlus },
      { key: 'material-issues', label: 'Issues & Returns', path: '/material-issues', icon: ArrowDownUp },
      { key: 'stock-transfers', label: 'Stock Transfers', path: '/stock-transfers', icon: TruckIcon },
      { key: 'stock-adjustments', label: 'Stock Adjustments', path: '/stock-adjustments', icon: SlidersHorizontal },
      { key: 'suppliers', label: 'Suppliers', path: '/suppliers', icon: Building2 },
      { key: 'purchase-orders', label: 'Purchase Orders', path: '/purchase-orders', icon: FileSpreadsheet },
      { key: 'goods-receipts', label: 'Goods Receipts', path: '/goods-receipts', icon: PackageOpen },
      { key: 'purchase-returns', label: 'Purchase Returns', path: '/purchase-returns', icon: Undo2 },
      { key: 'supplier-payments', label: 'Supplier Payments', path: '/supplier-payments', icon: CreditCard },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
    items: [
      { key: 'invoices', label: 'Invoices', path: '/invoices', icon: Receipt },
      { key: 'payments', label: 'Customer Payments', path: '/payments', icon: Wallet },
      { key: 'collections', label: 'Collections', path: '/collections', icon: ClockAlert, badgeKey: 'collections' },
      { key: 'expenses', label: 'Expenses', path: '/expenses', icon: TrendingDown },
      { key: 'profitability', label: 'Profitability', path: '/profitability', icon: BarChart3 },
    ],
  },
  {
    id: 'workforce',
    label: 'Workforce',
    items: [
      { key: 'technicians', label: 'Mechanics & Techs', path: '/technicians', icon: HardHat },
      { key: 'staff', label: 'Staff Management', path: '/staff', icon: IdCard },
      { key: 'attendance', label: 'Attendance', path: '/attendance', icon: CalendarDays },
      { key: 'employee-performance', label: 'Performance', path: '/employee-performance', icon: Award },
    ],
  },
  {
    id: 'intelligence',
    label: 'Business Intelligence',
    items: [
      { key: 'seasonal-planner', label: 'Seasonal Planner', path: '/seasonal-planner', icon: Sun },
      { key: 'reports', label: 'Reports & Analytics', path: '/reports', icon: PieChart },
      { key: 'notifications', label: 'Notifications', path: '/notifications', icon: Bell, badgeKey: 'notifications' },
      { key: 'documents', label: 'Documents', path: '/documents', icon: FolderOpen },
      { key: 'activity', label: 'Activity History', path: '/activity', icon: History },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      { key: 'settings', label: 'Settings', path: '/settings', icon: Settings },
      { key: 'about', label: 'About Poeage AgroMach', path: '/about', icon: Info },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export function findNavItemByPath(pathname: string): NavItem | undefined {
  const exact = ALL_NAV_ITEMS.find((item) => item.path === pathname);
  if (exact) return exact;
  return ALL_NAV_ITEMS.find((item) => pathname.startsWith(item.path + '/'));
}
