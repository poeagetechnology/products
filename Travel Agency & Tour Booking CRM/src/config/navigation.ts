import {
  Activity,
  BarChart3,
  BedDouble,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Calculator,
  Calendar,
  CalendarCheck,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  Clock,
  Compass,
  CreditCard,
  FileCheck,
  FileSpreadsheet,
  FileText,
  GitBranch,
  Globe,
  HandCoins,
  HelpCircle,
  Hotel,
  Info,
  Kanban,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Package,
  Percent,
  Plane,
  PlusCircle,
  Receipt,
  RefreshCcw,
  Route,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'WORKSPACE',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { label: "Today's Operations", path: '/operations/today', icon: Clock },
      { label: 'My Tasks', path: '/tasks', icon: CheckSquare },
      { label: 'Calendar', path: '/calendar', icon: Calendar },
    ],
  },
  {
    title: 'SALES & CRM',
    items: [
      { label: 'Leads', path: '/leads', icon: UserPlus },
      { label: 'Enquiries', path: '/enquiries', icon: MessageSquare },
      { label: 'Sales Pipeline', path: '/pipeline', icon: Kanban },
      { label: 'Follow-ups', path: '/follow-ups', icon: CalendarCheck },
      { label: 'Customer Directory', path: '/customers', icon: Users },
      { label: 'Corporate Clients', path: '/corporate', icon: Building2 },
    ],
  },
  {
    title: 'TOUR PLANNING',
    items: [
      { label: 'Destinations', path: '/destinations', icon: Globe },
      { label: 'Tour Packages', path: '/packages', icon: Package },
      { label: 'Itinerary Builder', path: '/itineraries', icon: Route },
      { label: 'Customized Tours', path: '/customized-tours', icon: Sparkles },
      { label: 'Quotations', path: '/quotations', icon: FileText },
      { label: 'Group Departures', path: '/departures', icon: CalendarDays },
    ],
  },
  {
    title: 'BOOKING MANAGEMENT',
    items: [
      { label: 'New Booking', path: '/bookings/new', icon: PlusCircle },
      { label: 'All Bookings', path: '/bookings', icon: BookOpen },
      { label: 'Traveler Records', path: '/travelers', icon: UserCheck },
      { label: 'Booking Calendar', path: '/bookings/calendar', icon: Calendar },
      { label: 'Booking Confirmations', path: '/bookings/confirmations', icon: FileCheck },
      { label: 'Cancellations & Refunds', path: '/cancellations', icon: RefreshCcw },
    ],
  },
  {
    title: 'TRAVEL OPERATIONS',
    items: [
      { label: 'Upcoming Departures', path: '/operations/departures', icon: Compass },
      { label: 'Traveler Manifests', path: '/operations/manifests', icon: ClipboardList },
      { label: 'Rooming Lists', path: '/operations/rooming', icon: BedDouble },
      { label: 'Hotel Arrangements', path: '/operations/hotels', icon: Hotel },
      { label: 'Flight Records', path: '/operations/flights', icon: Plane },
      { label: 'Train & Bus Records', path: '/operations/rail-bus', icon: Bus },
      { label: 'Ground Transportation', path: '/operations/ground', icon: MapPin },
      { label: 'Tour Guides', path: '/operations/guides', icon: Users },
      { label: 'Visa Document Tracker', path: '/operations/documents', icon: ShieldCheck },
      { label: 'Travel Vouchers', path: '/operations/vouchers', icon: Ticket },
      { label: 'Tour Completion', path: '/operations/completion', icon: CheckSquare },
    ],
  },
  {
    title: 'SUPPLIERS',
    items: [
      { label: 'Supplier Directory', path: '/suppliers', icon: Briefcase },
      { label: 'Hotel Partners', path: '/suppliers/hotels', icon: Hotel },
      { label: 'Transport Partners', path: '/suppliers/transport', icon: Bus },
      { label: 'DMC Partners', path: '/suppliers/dmc', icon: Globe },
      { label: 'Supplier Service Orders', path: '/suppliers/orders', icon: ClipboardList },
      { label: 'Supplier Settlements', path: '/suppliers/settlements', icon: HandCoins },
    ],
  },
  {
    title: 'FINANCE',
    items: [
      { label: 'Booking Costing', path: '/finance/costing', icon: Calculator },
      { label: 'Invoices', path: '/billing', icon: FileSpreadsheet },
      { label: 'Payments & Receipts', path: '/finance/payments', icon: Receipt },
      { label: 'Installment Plans', path: '/finance/installments', icon: CalendarCheck },
      { label: 'Supplier Payments', path: '/finance/supplier-payments', icon: CreditCard },
      { label: 'Refund Records', path: '/finance/refunds', icon: RefreshCcw },
      { label: 'Expenses', path: '/finance/expenses', icon: Wallet },
      { label: 'Profitability', path: '/finance/profitability', icon: TrendingUp },
      { label: 'Sales Commissions', path: '/finance/commissions', icon: Percent },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [
      { label: 'Employees', path: '/hr/employees', icon: Users },
      { label: 'Attendance', path: '/hr/attendance', icon: Clock },
      { label: 'Leave Management', path: '/hr/leave', icon: CalendarDays },
      { label: 'Payroll', path: '/hr/payroll', icon: Wallet },
      { label: 'Customer Feedback', path: '/hr/feedback', icon: Star },
    ],
  },
  {
    title: 'INSIGHTS',
    items: [
      { label: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
      { label: 'Notifications', path: '/notifications', icon: Bell },
      { label: 'Activity History', path: '/activity', icon: Activity },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { label: 'Settings', path: '/settings', icon: Settings },
      { label: 'Help & User Guide', path: '/help', icon: HelpCircle },
      { label: 'About Software', path: '/about', icon: Info },
    ],
  },
];

export const ROUTE_TITLES: Record<string, string> = NAV_GROUPS.flatMap((g) => g.items).reduce(
  (acc, item) => {
    acc[item.path] = item.label;
    return acc;
  },
  { '/': 'Dashboard' } as Record<string, string>,
);

export const QUICK_CREATE_ITEMS = [
  { label: 'Add Lead', path: '/leads?create=1', icon: UserPlus },
  { label: 'Create Enquiry', path: '/enquiries?create=1', icon: MessageSquare },
  { label: 'Register Customer', path: '/customers?create=1', icon: Users },
  { label: 'Create Itinerary', path: '/itineraries?create=1', icon: Route },
  { label: 'Create Quotation', path: '/quotations?create=1', icon: FileText },
  { label: 'Create Booking', path: '/bookings/new', icon: PlusCircle },
  { label: 'Add Traveler', path: '/travelers?create=1', icon: UserCheck },
  { label: 'Record Payment', path: '/finance/payments?create=1', icon: Receipt },
  { label: 'Create Supplier Order', path: '/suppliers/orders?create=1', icon: ClipboardList },
  { label: 'Schedule Follow-up', path: '/follow-ups?create=1', icon: CalendarCheck },
];

export const ROLE_SHORT_LABELS: Record<string, string> = {
  'Super Administrator': 'Super Admin',
  'Travel Agency Owner': 'Owner',
  'Branch Manager': 'Branch Mgr',
  'Sales Manager': 'Sales Mgr',
  'Travel Consultant': 'Consultant',
  'Sales Executive': 'Sales Exec',
  'Reservation Executive': 'Reservations',
  'Tour Operations Manager': 'Ops Mgr',
  'Tour Coordinator': 'Coordinator',
  'Visa Documentation Executive': 'Visa Exec',
  'Supplier Coordinator': 'Supplier Coord',
  'Accountant': 'Accountant',
  'HR Manager': 'HR Manager',
};
export { GitBranch };
