import {
  Activity,
  ArrowLeftRight,
  Award,
  BadgeDollarSign,
  BadgeIndianRupee,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Calculator,
  Calendar,
  CalendarCheck,
  CalendarClock,
  Car,
  CarFront,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Compass,
  CreditCard,
  Database,
  FileBarChart2,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Gauge,
  GitBranch,
  HardDrive,
  HeartHandshake,
  History,
  KeyRound,
  Layers,
  LayoutDashboard,
  ListChecks,
  MessageSquareWarning,
  Package,
  Palette,
  PhoneCall,
  Receipt,
  Repeat,
  RotateCcw,
  Scale,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Target,
  TrendingDown,
  TrendingUp,
  Truck,
  Undo2,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { Permission } from './roles';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  permission?: Permission;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard, permission: 'dashboard.view' },
      { label: 'Sales Command Centre', to: '/command-centre', icon: Compass, permission: 'crm.view' },
      { label: 'Operational Calendar', to: '/calendar', icon: Calendar, permission: 'dashboard.view' },
      { label: 'Notifications', to: '/notifications', icon: Bell, permission: 'dashboard.view' },
    ],
  },
  {
    title: 'CRM & LEAD MANAGEMENT',
    items: [
      { label: 'Customer Enquiries', to: '/enquiries', icon: UserPlus, permission: 'crm.view' },
      { label: 'Sales Leads', to: '/leads', icon: Target, permission: 'crm.view' },
      { label: 'Lead Pipeline', to: '/pipeline', icon: Layers, permission: 'crm.view' },
      { label: 'Follow-ups', to: '/follow-ups', icon: PhoneCall, permission: 'crm.view' },
      { label: 'Test Drives', to: '/test-drives', icon: Gauge, permission: 'crm.view' },
      { label: 'Customers', to: '/customers', icon: Users, permission: 'crm.view' },
      { label: 'Lost Leads', to: '/lost-leads', icon: TrendingDown, permission: 'crm.view' },
      { label: 'Lead Analytics', to: '/lead-analytics', icon: TrendingUp, permission: 'crm.view' },
    ],
  },
  {
    title: 'VEHICLES & INVENTORY',
    items: [
      { label: 'Vehicle Catalogue', to: '/catalogue', icon: Car, permission: 'inventory.view' },
      { label: 'Vehicle Brands', to: '/brands', icon: Award, permission: 'inventory.view' },
      { label: 'Models & Variants', to: '/models', icon: CarFront, permission: 'inventory.view' },
      { label: 'Vehicle Comparison', to: '/compare', icon: Scale, permission: 'inventory.view' },
      { label: 'Vehicle Stock', to: '/stock', icon: Package, permission: 'inventory.view' },
      { label: 'VIN & Chassis Registry', to: '/vin-registry', icon: KeyRound, permission: 'inventory.view' },
      { label: 'Demo Vehicles', to: '/demo-vehicles', icon: Sparkles, permission: 'inventory.view' },
      { label: 'Incoming Vehicles', to: '/incoming-vehicles', icon: Truck, permission: 'inventory.view' },
      { label: 'Vehicle Allocations', to: '/allocations', icon: GitBranch, permission: 'inventory.view' },
      { label: 'Stock Transfers', to: '/transfers', icon: ArrowLeftRight, permission: 'inventory.view' },
      { label: 'Stock Audits', to: '/audits', icon: ClipboardCheck, permission: 'inventory.view' },
      { label: 'Stock Ageing', to: '/stock-ageing', icon: Clock, permission: 'inventory.view' },
    ],
  },
  {
    title: 'SALES OPERATIONS',
    items: [
      { label: 'Quotations', to: '/quotations', icon: FileText, permission: 'crm.view' },
      { label: 'Discount Approvals', to: '/discount-approvals', icon: BadgeDollarSign, permission: 'crm.view' },
      { label: 'Vehicle Bookings', to: '/bookings', icon: CalendarCheck, permission: 'crm.view' },
      { label: 'Sales Orders', to: '/sales-orders', icon: ClipboardList, permission: 'crm.view' },
      { label: 'Sales Invoices', to: '/invoices', icon: Receipt, permission: 'crm.view' },
      { label: 'Customer Payments', to: '/payments', icon: CreditCard, permission: 'accounting.view' },
      { label: 'Booking Cancellations', to: '/cancellations', icon: Undo2, permission: 'crm.view' },
      { label: 'Accessories & Add-ons', to: '/accessories', icon: Palette, permission: 'inventory.view' },
      { label: 'Sales Targets', to: '/sales-targets', icon: Target, permission: 'crm.view' },
    ],
  },
  {
    title: 'FINANCE & INSURANCE',
    items: [
      { label: 'Finance Requests', to: '/finance-requests', icon: BadgeIndianRupee, permission: 'crm.view' },
      { label: 'EMI Calculator', to: '/emi-calculator', icon: Calculator, permission: 'dashboard.view' },
      { label: 'Finance Partners', to: '/finance-partners', icon: Building2, permission: 'dashboard.view' },
      { label: 'Insurance Quotations', to: '/insurance', icon: Shield, permission: 'crm.view' },
      { label: 'Policy Records', to: '/policies', icon: ShieldCheck, permission: 'crm.view' },
      { label: 'Registration Coordination', to: '/registration', icon: FileCheck2, permission: 'crm.view' },
    ],
  },
  {
    title: 'VEHICLE EXCHANGE',
    items: [
      { label: 'Exchange Enquiries', to: '/exchange-enquiries', icon: Repeat, permission: 'crm.view' },
      { label: 'Vehicle Evaluation', to: '/exchange-evaluations', icon: ClipboardCheck, permission: 'crm.view' },
      { label: 'Exchange Quotations', to: '/exchange-quotations', icon: FileText, permission: 'crm.view' },
      { label: 'Acquired Vehicles', to: '/acquired-vehicles', icon: CarFront, permission: 'inventory.view' },
      { label: 'Exchange Credit Register', to: '/exchange-credits', icon: Wallet, permission: 'crm.view' },
    ],
  },
  {
    title: 'DELIVERY & HANDOVER',
    items: [
      { label: 'Pre-Delivery Inspection', to: '/pdi', icon: ClipboardCheck, permission: 'inventory.view' },
      { label: 'Vehicle Preparation', to: '/preparation', icon: ListChecks, permission: 'inventory.view' },
      { label: 'Delivery Calendar', to: '/delivery-calendar', icon: CalendarClock, permission: 'crm.view' },
      { label: 'Delivery Management', to: '/deliveries', icon: Truck, permission: 'crm.view' },
      { label: 'Handover Checklist', to: '/handover', icon: FileCheck2, permission: 'crm.view' },
    ],
  },
  {
    title: 'AFTER-SALES',
    items: [
      { label: 'Warranty Registry', to: '/warranties', icon: ShieldCheck, permission: 'crm.view' },
      { label: 'Service Appointments', to: '/service-appointments', icon: CalendarCheck, permission: 'crm.view' },
      { label: 'Workshop Job Cards', to: '/job-cards', icon: Wrench, permission: 'crm.view' },
      { label: 'Service Reminders', to: '/service-reminders', icon: Bell, permission: 'crm.view' },
      { label: 'Customer Complaints', to: '/complaints', icon: MessageSquareWarning, permission: 'crm.view' },
      { label: 'Customer Feedback', to: '/feedback', icon: Star, permission: 'crm.view' },
      { label: 'Retention Activities', to: '/retention', icon: HeartHandshake, permission: 'crm.view' },
    ],
  },
  {
    title: 'PROCUREMENT',
    items: [
      { label: 'Manufacturers & Suppliers', to: '/suppliers', icon: Building2, permission: 'inventory.view' },
      { label: 'Vehicle Purchase Orders', to: '/purchase-orders', icon: ShoppingCart, permission: 'inventory.view' },
      { label: 'Vehicle Receiving', to: '/vehicle-receiving', icon: Package, permission: 'inventory.view' },
      { label: 'Purchase Invoices', to: '/purchase-invoices', icon: Receipt, permission: 'inventory.view' },
      { label: 'Supplier Payments', to: '/supplier-payments', icon: CreditCard, permission: 'accounting.view' },
      { label: 'Purchase Returns', to: '/purchase-returns', icon: RotateCcw, permission: 'inventory.view' },
    ],
  },
  {
    title: 'FINANCE',
    items: [
      { label: 'Customer Receivables', to: '/receivables', icon: Wallet, permission: 'accounting.view' },
      { label: 'Supplier Payables', to: '/payables', icon: BadgeIndianRupee, permission: 'accounting.view' },
      { label: 'Expenses', to: '/expenses', icon: Receipt, permission: 'accounting.view' },
      { label: 'Cash Counter', to: '/cash-counter', icon: BadgeDollarSign, permission: 'accounting.view' },
      { label: 'Daily Daybook', to: '/daybook', icon: BookOpen, permission: 'accounting.view' },
      { label: 'Financial Summary', to: '/financial-summary', icon: BarChart3, permission: 'accounting.view' },
    ],
  },
  {
    title: 'REPORTS',
    items: [
      { label: 'Sales Reports', to: '/reports/sales', icon: FileBarChart2, permission: 'reports.view' },
      { label: 'Lead Conversion Reports', to: '/reports/leads', icon: TrendingUp, permission: 'reports.view' },
      { label: 'Inventory Reports', to: '/reports/inventory', icon: Package, permission: 'reports.view' },
      { label: 'Booking Reports', to: '/reports/bookings', icon: CalendarCheck, permission: 'reports.view' },
      { label: 'Finance Reports', to: '/reports/finance', icon: BadgeIndianRupee, permission: 'reports.view' },
      { label: 'Exchange Reports', to: '/reports/exchange', icon: Repeat, permission: 'reports.view' },
      { label: 'Delivery Reports', to: '/reports/delivery', icon: Truck, permission: 'reports.view' },
      { label: 'After-Sales Reports', to: '/reports/after-sales', icon: Wrench, permission: 'reports.view' },
      { label: 'Staff Performance', to: '/reports/staff', icon: UserCheck, permission: 'reports.view' },
      { label: 'Branch Performance', to: '/reports/branch', icon: Building2, permission: 'reports.view' },
      { label: 'Profitability Reports', to: '/reports/profitability', icon: BarChart3, permission: 'reports.view' },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [
      { label: 'Branch Management', to: '/branches', icon: Building2, permission: 'admin.manage' },
      { label: 'Staff Management', to: '/staff', icon: Users, permission: 'admin.manage' },
      { label: 'Roles & Permissions', to: '/permissions', icon: Shield, permission: 'admin.manage' },
      { label: 'Settings', to: '/settings', icon: Settings, permission: 'settings.manage' },
      { label: 'Activity History', to: '/activity-history', icon: History, permission: 'dashboard.view' },
      { label: 'Data Import & Export', to: '/import-export', icon: FileSpreadsheet, permission: 'admin.manage' },
      { label: 'Backup & Restore', to: '/backup-restore', icon: HardDrive, permission: 'backup.manage' },
    ],
  },
];

export const ALL_NAV_ITEMS: (NavItem & { section: string })[] = NAV_SECTIONS.flatMap((s) =>
  s.items.map((item) => ({ ...item, section: s.title }))
);

export function findNavItemByPath(pathname: string): (NavItem & { section: string }) | undefined {
  if (pathname === '/') return ALL_NAV_ITEMS[0];
  return ALL_NAV_ITEMS.find((item) => item.to !== '/' && pathname.startsWith(item.to));
}
