import {
  LayoutDashboard, CalendarDays, Briefcase, Bell,
  UserPlus, Kanban, Building2, FileSpreadsheet, FileSignature,
  Sparkles, CopyCheck, ListChecks, GanttChart, CheckSquare, Clock, Radio, Award,
  MapPin, CalendarCheck, LayoutGrid, Users, UserCheck, Armchair,
  CalendarRange, Package, BookmarkCheck, Truck, Bus, Wrench,
  Store, Scale, Handshake, ShoppingCart, PackageCheck,
  IdCard, UserCog, CalendarClock, ClipboardCheck, Timer, Wallet,
  PiggyBank, Receipt, Banknote, CreditCard, FileText, DollarSign, TrendingUp,
  BarChart3, History, FolderOpen, Settings, Info,
  type LucideIcon,
} from 'lucide-react';
import type { NavModuleKey } from './roles';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  moduleKey: NavModuleKey;
  badge?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      { label: 'Operations Dashboard', path: '/dashboard', icon: LayoutDashboard, moduleKey: 'overview' },
      { label: 'Event Calendar', path: '/event-calendar', icon: CalendarDays, moduleKey: 'calendar' },
      { label: 'My Workspace', path: '/workspace', icon: Briefcase, moduleKey: 'workspace' },
      { label: 'Notifications', path: '/notifications', icon: Bell, moduleKey: 'notifications' },
    ],
  },
  {
    id: 'sales',
    label: 'Sales & Clients',
    items: [
      { label: 'Leads and Enquiries', path: '/leads', icon: UserPlus, moduleKey: 'leads' },
      { label: 'Sales Pipeline', path: '/sales-pipeline', icon: Kanban, moduleKey: 'pipeline' },
      { label: 'Clients', path: '/clients', icon: Building2, moduleKey: 'clients' },
      { label: 'Quotations', path: '/quotations', icon: FileSpreadsheet, moduleKey: 'quotations' },
      { label: 'Contracts', path: '/contracts', icon: FileSignature, moduleKey: 'contracts' },
    ],
  },
  {
    id: 'planning',
    label: 'Event Planning',
    items: [
      { label: 'All Events', path: '/events', icon: Sparkles, moduleKey: 'events' },
      { label: 'Event Templates', path: '/event-templates', icon: CopyCheck, moduleKey: 'templates' },
      { label: 'Event Planner', path: '/event-planner', icon: ListChecks, moduleKey: 'planner' },
      { label: 'Event Timeline', path: '/event-timeline', icon: GanttChart, moduleKey: 'timeline' },
      { label: 'Tasks and Checklists', path: '/tasks', icon: CheckSquare, moduleKey: 'tasks' },
      { label: 'Run of Show', path: '/run-of-show', icon: Clock, moduleKey: 'run_of_show' },
      { label: 'Live Event Control', path: '/live-event', icon: Radio, moduleKey: 'live_event' },
      { label: 'Post-Event Review', path: '/post-event-review', icon: Award, moduleKey: 'post_event' },
    ],
  },
  {
    id: 'venues',
    label: 'Venues & Guests',
    items: [
      { label: 'Venue Directory', path: '/venues', icon: MapPin, moduleKey: 'venues' },
      { label: 'Venue Reservations', path: '/venue-reservations', icon: CalendarCheck, moduleKey: 'venue_reservations' },
      { label: 'Floor Plans', path: '/floor-plans', icon: LayoutGrid, moduleKey: 'floor_plans' },
      { label: 'Guest Management', path: '/guests', icon: Users, moduleKey: 'guests' },
      { label: 'Registration & Check-In', path: '/registration', icon: UserCheck, moduleKey: 'registration' },
      { label: 'Seating Management', path: '/seating', icon: Armchair, moduleKey: 'seating' },
    ],
  },
  {
    id: 'resources',
    label: 'Resources & Logistics',
    items: [
      { label: 'Resource Planner', path: '/resources/planner', icon: CalendarRange, moduleKey: 'resource_planner' },
      { label: 'Equipment Inventory', path: '/inventory', icon: Package, moduleKey: 'inventory' },
      { label: 'Resource Reservations', path: '/resources/reservations', icon: BookmarkCheck, moduleKey: 'reservations' },
      { label: 'Dispatch and Return', path: '/dispatch', icon: Truck, moduleKey: 'dispatch' },
      { label: 'Transportation', path: '/transportation', icon: Bus, moduleKey: 'transportation' },
      { label: 'Maintenance', path: '/maintenance', icon: Wrench, moduleKey: 'maintenance' },
    ],
  },
  {
    id: 'vendors',
    label: 'Vendors & Procurement',
    items: [
      { label: 'Vendors', path: '/vendors', icon: Store, moduleKey: 'vendors' },
      { label: 'Vendor Quotations', path: '/vendor-quotes', icon: Scale, moduleKey: 'vendor_quotes' },
      { label: 'Vendor Bookings', path: '/vendor-bookings', icon: Handshake, moduleKey: 'vendor_bookings' },
      { label: 'Purchase Orders', path: '/purchase-orders', icon: ShoppingCart, moduleKey: 'purchase_orders' },
      { label: 'Goods & Service Receipts', path: '/receipts', icon: PackageCheck, moduleKey: 'receipts' },
    ],
  },
  {
    id: 'workforce',
    label: 'Workforce',
    items: [
      { label: 'Employees', path: '/employees', icon: IdCard, moduleKey: 'employees' },
      { label: 'Freelancers', path: '/freelancers', icon: UserCog, moduleKey: 'freelancers' },
      { label: 'Crew Scheduling', path: '/crew/schedule', icon: CalendarClock, moduleKey: 'crew_schedule' },
      { label: 'Attendance', path: '/attendance', icon: ClipboardCheck, moduleKey: 'attendance' },
      { label: 'Timesheets', path: '/timesheets', icon: Timer, moduleKey: 'timesheets' },
      { label: 'Staff Payments', path: '/staff-payments', icon: Wallet, moduleKey: 'staff_payments' },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
    items: [
      { label: 'Event Budgets', path: '/finance/budgets', icon: PiggyBank, moduleKey: 'budgets' },
      { label: 'Sales Invoices', path: '/finance/invoices', icon: Receipt, moduleKey: 'invoices' },
      { label: 'Client Payments', path: '/finance/client-payments', icon: Banknote, moduleKey: 'client_payments' },
      { label: 'Expenses', path: '/finance/expenses', icon: CreditCard, moduleKey: 'expenses' },
      { label: 'Vendor Bills', path: '/finance/vendor-bills', icon: FileText, moduleKey: 'vendor_bills' },
      { label: 'Vendor Payments', path: '/finance/vendor-payments', icon: DollarSign, moduleKey: 'vendor_payments' },
      { label: 'Financial Overview', path: '/finance/overview', icon: TrendingUp, moduleKey: 'finance_overview' },
    ],
  },
  {
    id: 'intelligence',
    label: 'Intelligence',
    items: [
      { label: 'Reports & Analytics', path: '/reports', icon: BarChart3, moduleKey: 'reports' },
      { label: 'Activity History', path: '/activity', icon: History, moduleKey: 'activity' },
    ],
  },
  {
    id: 'admin',
    label: 'Administration',
    items: [
      { label: 'Documents', path: '/documents', icon: FolderOpen, moduleKey: 'documents' },
      { label: 'Settings', path: '/settings', icon: Settings, moduleKey: 'settings' },
      { label: 'Help & About', path: '/about', icon: Info, moduleKey: 'about' },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAVIGATION_GROUPS.flatMap((g) => g.items);

export function findNavByPath(pathname: string): { group?: NavGroup; item?: NavItem } {
  for (const group of NAVIGATION_GROUPS) {
    const exact = group.items.find((i) => i.path === pathname);
    if (exact) return { group, item: exact };
  }
  for (const group of NAVIGATION_GROUPS) {
    const prefix = group.items.find((i) => i.path !== '/' && pathname.startsWith(i.path + '/'));
    if (prefix) return { group, item: prefix };
  }
  return {};
}
