import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Radio,
  Activity,
  CalendarRange,
  PlusCircle,
  BookOpen,
  Clock,
  AlertCircle,
  Navigation,
  CheckCircle2,
  XCircle,
  Users,
  MessageSquare,
  Building2,
  Star,
  UserCheck,
  CalendarCheck,
  ClipboardList,
  UserSquare2,
  FileBadge,
  Wallet,
  Car,
  LayoutGrid,
  Tags,
  ArrowLeftRight,
  Calendar,
  FileText,
  Wrench,
  Fuel,
  Handshake,
  Truck,
  Users2,
  Send,
  Receipt,
  Layers,
  MapPin,
  Route,
  Calculator,
  BadgeIndianRupee,
  Percent,
  Ticket,
  FileSpreadsheet,
  MapPinned,
  Milestone,
  GitBranch,
  AlertTriangle,
  Headphones,
  FileCheck2,
  CreditCard,
  RotateCcw,
  Banknote,
  HandCoins,
  TrendingUp,
  Briefcase,
  Clock4,
  CalendarOff,
  Landmark,
  BarChart3,
  Bell,
  History,
  Settings,
  HelpCircle,
  Info,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  moduleKey: string;
  badgeKey?: 'pendingAssignments' | 'activeTrips' | 'unreadNotifications' | 'openTickets' | 'pendingEnquiries';
}

export interface NavGroup {
  key: string;
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'command',
    title: 'COMMAND CENTRE',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, moduleKey: 'command' },
      { label: 'Dispatch Centre', to: '/dispatch', icon: Radio, moduleKey: 'command', badgeKey: 'pendingAssignments' },
      { label: "Today's Operations", to: '/operations', icon: Activity, moduleKey: 'command', badgeKey: 'activeTrips' },
      { label: 'Trip Calendar', to: '/calendar', icon: CalendarRange, moduleKey: 'command' },
    ],
  },
  {
    key: 'bookings',
    title: 'BOOKINGS',
    items: [
      { label: 'New Booking', to: '/bookings/new', icon: PlusCircle, moduleKey: 'bookings' },
      { label: 'All Bookings', to: '/bookings', icon: BookOpen, moduleKey: 'bookings' },
      { label: 'Upcoming Bookings', to: '/bookings/upcoming', icon: Clock, moduleKey: 'bookings' },
      { label: 'Pending Assignments', to: '/bookings/pending-assignments', icon: AlertCircle, moduleKey: 'bookings', badgeKey: 'pendingAssignments' },
      { label: 'Active Trips', to: '/bookings/active', icon: Navigation, moduleKey: 'bookings', badgeKey: 'activeTrips' },
      { label: 'Completed Trips', to: '/bookings/completed', icon: CheckCircle2, moduleKey: 'bookings' },
      { label: 'Cancelled Bookings', to: '/bookings/cancelled', icon: XCircle, moduleKey: 'bookings' },
    ],
  },
  {
    key: 'customers',
    title: 'CUSTOMER MANAGEMENT',
    items: [
      { label: 'Customer Directory', to: '/customers', icon: Users, moduleKey: 'customers' },
      { label: 'Customer Enquiries', to: '/enquiries', icon: MessageSquare, moduleKey: 'customers', badgeKey: 'pendingEnquiries' },
      { label: 'Corporate Customers', to: '/corporate', icon: Building2, moduleKey: 'customers' },
      { label: 'Customer Feedback', to: '/feedback', icon: Star, moduleKey: 'customers' },
    ],
  },
  {
    key: 'drivers',
    title: 'DRIVER MANAGEMENT',
    items: [
      { label: 'Driver Directory', to: '/drivers', icon: UserCheck, moduleKey: 'drivers' },
      { label: 'Driver Availability', to: '/driver-availability', icon: CalendarCheck, moduleKey: 'drivers' },
      { label: 'Driver Assignments', to: '/driver-assignments', icon: ClipboardList, moduleKey: 'drivers' },
      { label: 'Driver Attendance', to: '/driver-attendance', icon: UserSquare2, moduleKey: 'drivers' },
      { label: 'Driver Documents', to: '/driver-documents', icon: FileBadge, moduleKey: 'drivers' },
      { label: 'Driver Settlements', to: '/driver-settlements', icon: Wallet, moduleKey: 'drivers' },
    ],
  },
  {
    key: 'fleet',
    title: 'FLEET MANAGEMENT',
    items: [
      { label: 'Vehicle Directory', to: '/vehicles', icon: Car, moduleKey: 'fleet' },
      { label: 'Vehicle Availability', to: '/fleet', icon: LayoutGrid, moduleKey: 'fleet' },
      { label: 'Vehicle Categories', to: '/vehicle-categories', icon: Tags, moduleKey: 'fleet' },
      { label: 'Vehicle Assignments', to: '/vehicle-assignments', icon: ArrowLeftRight, moduleKey: 'fleet' },
      { label: 'Fleet Calendar', to: '/fleet-calendar', icon: Calendar, moduleKey: 'fleet' },
      { label: 'Vehicle Documents', to: '/vehicle-documents', icon: FileText, moduleKey: 'fleet' },
      { label: 'Maintenance', to: '/maintenance', icon: Wrench, moduleKey: 'fleet' },
      { label: 'Fuel Management', to: '/fuel', icon: Fuel, moduleKey: 'fleet' },
    ],
  },
  {
    key: 'vendors',
    title: 'VENDOR MANAGEMENT',
    items: [
      { label: 'Vendor Directory', to: '/vendors', icon: Handshake, moduleKey: 'vendors' },
      { label: 'Vendor Vehicles', to: '/vendor-vehicles', icon: Truck, moduleKey: 'vendors' },
      { label: 'Vendor Drivers', to: '/vendor-drivers', icon: Users2, moduleKey: 'vendors' },
      { label: 'Vendor Trip Assignments', to: '/vendor-assignments', icon: Send, moduleKey: 'vendors' },
      { label: 'Vendor Settlements', to: '/vendor-settlements', icon: Receipt, moduleKey: 'vendors' },
    ],
  },
  {
    key: 'pricing',
    title: 'PRICING & ROUTES',
    items: [
      { label: 'Service Types', to: '/service-types', icon: Layers, moduleKey: 'pricing' },
      { label: 'Service Locations', to: '/locations', icon: MapPin, moduleKey: 'pricing' },
      { label: 'Route Master', to: '/routes', icon: Route, moduleKey: 'pricing' },
      { label: 'Fare Calculator', to: '/fare-calculator', icon: Calculator, moduleKey: 'pricing' },
      { label: 'Tariff Management', to: '/tariffs', icon: BadgeIndianRupee, moduleKey: 'pricing' },
      { label: 'Additional Charges', to: '/additional-charges', icon: Percent, moduleKey: 'pricing' },
      { label: 'Discounts & Coupons', to: '/coupons', icon: Ticket, moduleKey: 'pricing' },
    ],
  },
  {
    key: 'trips',
    title: 'TRIP OPERATIONS',
    items: [
      { label: 'Trip Sheet Management', to: '/trip-sheets', icon: FileSpreadsheet, moduleKey: 'trips' },
      { label: 'Pickup Coordination', to: '/pickup-coordination', icon: MapPinned, moduleKey: 'trips' },
      { label: 'Trip Progress', to: '/trip-progress', icon: Milestone, moduleKey: 'trips' },
      { label: 'Multi-City Itineraries', to: '/multi-city', icon: GitBranch, moduleKey: 'trips' },
      { label: 'Trip Exceptions', to: '/trip-exceptions', icon: AlertTriangle, moduleKey: 'trips' },
      { label: 'Help Desk', to: '/help-desk', icon: Headphones, moduleKey: 'trips', badgeKey: 'openTickets' },
    ],
  },
  {
    key: 'finance',
    title: 'FINANCE',
    items: [
      { label: 'Invoices', to: '/invoices', icon: FileCheck2, moduleKey: 'finance' },
      { label: 'Customer Payments', to: '/payments', icon: CreditCard, moduleKey: 'finance' },
      { label: 'Refunds', to: '/refunds', icon: RotateCcw, moduleKey: 'finance' },
      { label: 'Driver Payouts', to: '/driver-payouts', icon: Banknote, moduleKey: 'finance' },
      { label: 'Vendor Payables', to: '/vendor-payables', icon: Receipt, moduleKey: 'finance' },
      { label: 'Expenses', to: '/expenses', icon: Wallet, moduleKey: 'finance' },
      { label: 'Cash Collection', to: '/cash-handover', icon: HandCoins, moduleKey: 'finance' },
      { label: 'Profitability', to: '/profitability', icon: TrendingUp, moduleKey: 'finance' },
    ],
  },
  {
    key: 'admin',
    title: 'ADMINISTRATION',
    items: [
      { label: 'Employees', to: '/employees', icon: Briefcase, moduleKey: 'admin' },
      { label: 'Attendance', to: '/attendance', icon: Clock4, moduleKey: 'admin' },
      { label: 'Leave Management', to: '/leave', icon: CalendarOff, moduleKey: 'admin' },
      { label: 'Payroll', to: '/payroll', icon: Landmark, moduleKey: 'admin' },
    ],
  },
  {
    key: 'bi',
    title: 'BUSINESS INTELLIGENCE',
    items: [
      { label: 'Reports & Analytics', to: '/reports', icon: BarChart3, moduleKey: 'bi' },
      { label: 'Notifications', to: '/notifications', icon: Bell, moduleKey: 'bi', badgeKey: 'unreadNotifications' },
      { label: 'Activity History', to: '/activity', icon: History, moduleKey: 'bi' },
    ],
  },
  {
    key: 'system',
    title: 'SYSTEM',
    items: [
      { label: 'Settings', to: '/settings', icon: Settings, moduleKey: 'system' },
      { label: 'Help & User Guide', to: '/help', icon: HelpCircle, moduleKey: 'system' },
      { label: 'About Software', to: '/about', icon: Info, moduleKey: 'system' },
    ],
  },
];

export const ROUTE_LABELS: Record<string, string> = NAV_GROUPS.reduce(
  (acc, g) => {
    g.items.forEach((item) => {
      acc[item.to] = item.label;
    });
    return acc;
  },
  {} as Record<string, string>
);
