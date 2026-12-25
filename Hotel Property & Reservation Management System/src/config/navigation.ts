import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BarChart3,
  BedDouble,
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Coffee,
  Compass,
  ConciergeBell,
  CreditCard,
  DoorClosed,
  DoorOpen,
  FileSpreadsheet,
  FileText,
  Gauge,
  Grid3X3,
  HelpCircle,
  History,
  Info,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogIn,
  LogOut,
  Moon,
  Package,
  PackageCheck,
  Percent,
  Plane,
  Receipt,
  RefreshCcw,
  Repeat2,
  Search,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  Tag,
  TrendingUp,
  Truck,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  UsersRound,
  UtensilsCrossed,
  Wallet,
  Wrench,
  ArchiveRestore,
  Ban,
  Box,
  ArrowLeftRight,
  PartyPopper,
  LayoutGrid,
  BookOpen,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  module: string;
  badgeKey?: 'arrivals' | 'departures' | 'housekeeping' | 'requests' | 'notifications' | 'maintenance';
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'OVERVIEW',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, module: 'dashboard' },
      { label: 'Hotel Operations', path: '/operations', icon: Gauge, module: 'operations' },
      { label: "Today's Activity", path: '/today-activity', icon: Activity, module: 'operations' },
    ],
  },
  {
    label: 'RESERVATIONS',
    items: [
      { label: 'Reservation Calendar', path: '/reservation-calendar', icon: CalendarRange, module: 'reservations' },
      { label: 'Availability Search', path: '/availability', icon: Search, module: 'reservations' },
      { label: 'New Reservation', path: '/reservations/new', icon: UserPlus, module: 'reservations' },
      { label: 'All Reservations', path: '/reservations', icon: CalendarDays, module: 'reservations' },
      { label: 'Group Reservations', path: '/groups', icon: UsersRound, module: 'groups' },
      { label: 'Waitlist', path: '/waitlist', icon: Clock, module: 'reservations' },
    ],
  },
  {
    label: 'FRONT OFFICE',
    items: [
      { label: 'Arrivals', path: '/arrivals', icon: LogIn, module: 'front-office', badgeKey: 'arrivals' },
      { label: 'Check-in', path: '/check-in', icon: DoorOpen, module: 'front-office' },
      { label: 'In-house Guests', path: '/in-house', icon: UserCheck, module: 'front-office' },
      { label: 'Departures', path: '/departures', icon: LogOut, module: 'front-office', badgeKey: 'departures' },
      { label: 'Check-out', path: '/check-out', icon: DoorClosed, module: 'front-office' },
      { label: 'Guest Directory', path: '/guests', icon: Users, module: 'guests' },
      { label: 'Guest Requests', path: '/guest-requests', icon: ConciergeBell, module: 'guest-requests', badgeKey: 'requests' },
    ],
  },
  {
    label: 'PROPERTY MANAGEMENT',
    items: [
      { label: 'Room Status Board', path: '/room-status', icon: LayoutGrid, module: 'rooms' },
      { label: 'Room Directory', path: '/rooms', icon: BedDouble, module: 'rooms' },
      { label: 'Room Types', path: '/room-types', icon: Layers, module: 'rooms' },
      { label: 'Floors & Buildings', path: '/floors-buildings', icon: Building2, module: 'properties' },
      { label: 'Properties', path: '/properties', icon: Store, module: 'properties' },
      { label: 'Room Transfers', path: '/room-transfers', icon: ArrowLeftRight, module: 'rooms' },
      { label: 'Maintenance Blocks', path: '/maintenance', icon: Wrench, module: 'maintenance', badgeKey: 'maintenance' },
    ],
  },
  {
    label: 'RATE MANAGEMENT',
    items: [
      { label: 'Rate Plans', path: '/rate-plans', icon: Tag, module: 'rates' },
      { label: 'Seasonal Rates', path: '/seasonal-rates', icon: Percent, module: 'rates' },
      { label: 'Rate Calendar', path: '/rate-calendar', icon: CalendarClock, module: 'rates' },
      { label: 'Packages & Offers', path: '/packages', icon: Sparkles, module: 'rates' },
      { label: 'Booking Policies', path: '/booking-policies', icon: BookOpen, module: 'rates' },
    ],
  },
  {
    label: 'HOUSEKEEPING',
    items: [
      { label: 'Housekeeping Dashboard', path: '/housekeeping', icon: ClipboardList, module: 'housekeeping', badgeKey: 'housekeeping' },
      { label: 'Cleaning Tasks', path: '/cleaning-tasks', icon: ListChecks, module: 'housekeeping' },
      { label: 'Room Inspection', path: '/room-inspection', icon: ClipboardCheck, module: 'housekeeping' },
      { label: 'Laundry & Linen', path: '/laundry', icon: Repeat2, module: 'housekeeping' },
      { label: 'Lost & Found', path: '/lost-found', icon: ArchiveRestore, module: 'housekeeping' },
    ],
  },
  {
    label: 'FOOD & BEVERAGE',
    items: [
      { label: 'Restaurant POS', path: '/restaurant', icon: UtensilsCrossed, module: 'restaurant' },
      { label: 'Table Management', path: '/restaurant/tables', icon: Grid3X3, module: 'restaurant' },
      { label: 'Room Service', path: '/room-service', icon: Coffee, module: 'restaurant' },
      { label: 'Menu Management', path: '/restaurant/menu', icon: FileText, module: 'restaurant' },
    ],
  },
  {
    label: 'GUEST SERVICES',
    items: [
      { label: 'Guest Amenities', path: '/amenities', icon: Compass, module: 'services' },
      { label: 'Airport Transfers', path: '/transport', icon: Plane, module: 'services' },
      { label: 'Activity Scheduling', path: '/activities', icon: CalendarDays, module: 'services' },
      { label: 'Banquets & Events', path: '/events', icon: PartyPopper, module: 'events' },
    ],
  },
  {
    label: 'FINANCE',
    items: [
      { label: 'Guest Folios', path: '/folios', icon: FileSpreadsheet, module: 'finance' },
      { label: 'Invoices', path: '/invoices', icon: Receipt, module: 'finance' },
      { label: 'Payments & Deposits', path: '/payments', icon: CreditCard, module: 'finance' },
      { label: 'Corporate Accounts', path: '/corporate', icon: Briefcase, module: 'finance' },
      { label: 'Refunds & Adjustments', path: '/refunds', icon: RefreshCcw, module: 'finance' },
      { label: 'Expenses', path: '/expenses', icon: Wallet, module: 'finance' },
      { label: 'Cashier Management', path: '/cashier', icon: ShieldAlert, module: 'finance' },
      { label: 'Night Audit', path: '/night-audit', icon: Moon, module: 'night-audit' },
    ],
  },
  {
    label: 'INVENTORY & PROCUREMENT',
    items: [
      { label: 'Inventory', path: '/inventory', icon: Package, module: 'inventory' },
      { label: 'Suppliers', path: '/suppliers', icon: Truck, module: 'inventory' },
      { label: 'Purchase Orders', path: '/purchase-orders', icon: ShoppingCart, module: 'inventory' },
      { label: 'Stock Management', path: '/stock-management', icon: Box, module: 'inventory' },
    ],
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { label: 'Employees', path: '/employees', icon: UserCog, module: 'hr' },
      { label: 'Shift Management', path: '/shifts', icon: Clock, module: 'hr' },
      { label: 'Attendance', path: '/attendance', icon: PackageCheck, module: 'hr' },
      { label: 'Leave Management', path: '/leave', icon: Ban, module: 'hr' },
      { label: 'Payroll', path: '/payroll', icon: Wallet, module: 'hr' },
      { label: 'Equipment Maintenance', path: '/equipment', icon: Wrench, module: 'maintenance' },
      { label: 'Guest Feedback', path: '/feedback', icon: Star, module: 'feedback' },
    ],
  },
  {
    label: 'BUSINESS INTELLIGENCE',
    items: [
      { label: 'Revenue Reports', path: '/reports/revenue', icon: TrendingUp, module: 'reports' },
      { label: 'Occupancy Reports', path: '/reports/occupancy', icon: BarChart3, module: 'reports' },
      { label: 'Reports & Analytics', path: '/reports', icon: FileSpreadsheet, module: 'reports' },
      { label: 'Notifications', path: '/notifications', icon: Bell, module: 'notifications', badgeKey: 'notifications' },
      { label: 'Activity History', path: '/activity', icon: History, module: 'activity' },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { label: 'Settings', path: '/settings', icon: Settings, module: 'settings' },
      { label: 'Help & User Guide', path: '/help', icon: HelpCircle, module: 'help' },
      { label: 'About Software', path: '/about', icon: Info, module: 'about' },
    ],
  },
];

export const ROUTE_TITLES: Record<string, { title: string; section: string }> = {};
for (const group of NAV_GROUPS) {
  for (const item of group.items) {
    ROUTE_TITLES[item.path] = { title: item.label, section: group.label };
  }
}
