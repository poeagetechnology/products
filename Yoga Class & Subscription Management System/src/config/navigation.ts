import {
  LayoutDashboard,
  Clock,
  CalendarDays,
  UserCheck,
  UserPlus,
  Sparkles,
  Users,
  UsersRound,
  PhoneCall,
  Share2,
  CreditCard,
  PlusCircle,
  BadgeCheck,
  RefreshCw,
  ArrowLeftRight,
  Snowflake,
  CalendarX2,
  Home,
  Wallet,
  IdCard,
  BookOpen,
  Layers,
  Repeat,
  Calendar,
  BookmarkCheck,
  ListOrdered,
  Undo2,
  ClipboardCheck,
  Building2,
  User,
  Brain,
  Briefcase,
  MonitorPlay,
  Award,
  Mountain,
  GraduationCap,
  CheckSquare,
  CalendarClock,
  UserCog,
  Contact,
  CalendarCheck2,
  CalendarOff,
  BadgeIndianRupee,
  Banknote,
  MapPin,
  Package,
  Boxes,
  Gauge,
  SprayCan,
  Wrench,
  FileText,
  Ticket,
  Receipt,
  PartyPopper,
  ShoppingCart,
  IndianRupee,
  PiggyBank,
  RotateCcw,
  Percent,
  Calculator,
  TrendingDown,
  FileSpreadsheet,
  ArrowUpRight,
  LineChart,
  ShoppingBag,
  Tag,
  Droplets,
  Truck,
  ClipboardList,
  PackageCheck,
  TruckIcon,
  BarChart3,
  PieChart,
  Activity,
  Star,
  FileBarChart,
  Bell,
  FolderOpen,
  History,
  Settings,
  HelpCircle,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
}

export interface NavGroup {
  id: string
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      { label: 'Studio Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { label: "Today's Classes", path: '/today', icon: Clock },
      { label: 'Weekly Timetable', path: '/classes/calendar', icon: CalendarDays },
      { label: 'My Workspace', path: '/workspace', icon: UserCheck },
    ],
  },
  {
    id: 'students',
    label: 'Students & Sales',
    items: [
      { label: 'Student Enquiries', path: '/enquiries', icon: UserPlus },
      { label: 'Trial Classes', path: '/trials', icon: Sparkles },
      { label: 'Students', path: '/students', icon: Users },
      { label: 'Student Groups', path: '/student-groups', icon: UsersRound },
      { label: 'Follow-Ups', path: '/follow-ups', icon: PhoneCall },
      { label: 'Referrals', path: '/referrals', icon: Share2 },
    ],
  },
  {
    id: 'subscriptions',
    label: 'Subscriptions',
    items: [
      { label: 'Subscription Plans', path: '/subscriptions/plans', icon: CreditCard },
      { label: 'New Enrollment', path: '/subscriptions/enroll', icon: PlusCircle },
      { label: 'Active Subscriptions', path: '/subscriptions', icon: BadgeCheck },
      { label: 'Subscription Renewals', path: '/subscriptions/renewals', icon: RefreshCw },
      { label: 'Subscription Changes', path: '/subscriptions/changes', icon: ArrowLeftRight },
      { label: 'Frozen Subscriptions', path: '/subscriptions/freezes', icon: Snowflake },
      { label: 'Expired Subscriptions', path: '/subscriptions/expired', icon: CalendarX2 },
      { label: 'Family Subscriptions', path: '/subscriptions/family', icon: Home },
      { label: 'Class Pass Wallets', path: '/subscriptions/credit-wallets', icon: Wallet },
      { label: 'Subscription Cards', path: '/subscriptions/cards', icon: IdCard },
    ],
  },
  {
    id: 'classes',
    label: 'Classes & Batches',
    items: [
      { label: 'Yoga Class Catalogue', path: '/classes/catalogue', icon: BookOpen },
      { label: 'Yoga Batches', path: '/classes/batches', icon: Layers },
      { label: 'Recurring Schedule', path: '/classes/recurring', icon: Repeat },
      { label: 'Class Calendar', path: '/classes/calendar', icon: Calendar },
      { label: 'Class Reservations', path: '/classes/reservations', icon: BookmarkCheck },
      { label: 'Waiting Lists', path: '/classes/waiting-lists', icon: ListOrdered },
      { label: 'Make-Up Classes', path: '/classes/makeup', icon: Undo2 },
      { label: 'Class Attendance', path: '/classes/attendance', icon: ClipboardCheck },
      { label: 'Studio Availability', path: '/classes/studio-availability', icon: Building2 },
    ],
  },
  {
    id: 'programs',
    label: 'Private & Special Programs',
    items: [
      { label: 'Private Yoga Sessions', path: '/private-sessions', icon: User },
      { label: 'Meditation Sessions', path: '/meditation', icon: Brain },
      { label: 'Corporate Yoga', path: '/corporate-yoga', icon: Briefcase },
      { label: 'Online Class Demos', path: '/online-demos', icon: MonitorPlay },
      { label: 'Workshops', path: '/workshops', icon: Award },
      { label: 'Retreat Programs', path: '/retreats', icon: Mountain },
    ],
  },
  {
    id: 'instructors',
    label: 'Instructors & Staff',
    items: [
      { label: 'Instructors', path: '/instructors', icon: GraduationCap },
      { label: 'Instructor Skills', path: '/instructors/skills', icon: CheckSquare },
      { label: 'Instructor Scheduling', path: '/instructors/scheduling', icon: CalendarClock },
      { label: 'Substitutions', path: '/instructors/substitutions', icon: UserCog },
      { label: 'Staff Directory', path: '/staff', icon: Contact },
      { label: 'Staff Attendance', path: '/staff/attendance', icon: CalendarCheck2 },
      { label: 'Leave Management', path: '/staff/leave', icon: CalendarOff },
      { label: 'Instructor Compensation', path: '/instructors/compensation', icon: BadgeIndianRupee },
      { label: 'Staff Payments', path: '/staff/payments', icon: Banknote },
    ],
  },
  {
    id: 'operations',
    label: 'Studio Operations',
    items: [
      { label: 'Yoga Studios', path: '/studios', icon: MapPin },
      { label: 'Mats & Equipment', path: '/operations/equipment', icon: Package },
      { label: 'Equipment Allocation', path: '/operations/allocation', icon: Boxes },
      { label: 'Studio Capacity', path: '/operations/capacity', icon: Gauge },
      { label: 'Cleaning Tasks', path: '/operations/cleaning', icon: SprayCan },
      { label: 'Maintenance', path: '/operations/maintenance', icon: Wrench },
    ],
  },
  {
    id: 'billing',
    label: 'Billing & Finance',
    items: [
      { label: 'Subscription Invoices', path: '/finance/invoices', icon: FileText },
      { label: 'Class Pass Sales', path: '/finance/class-passes', icon: Ticket },
      { label: 'Private Session Billing', path: '/finance/private-billing', icon: Receipt },
      { label: 'Workshop Billing', path: '/finance/workshop-billing', icon: PartyPopper },
      { label: 'Point of Sale', path: '/finance/pos', icon: ShoppingCart },
      { label: 'Student Payments', path: '/finance/payments', icon: IndianRupee },
      { label: 'Advances', path: '/finance/advances', icon: PiggyBank },
      { label: 'Refunds', path: '/finance/refunds', icon: RotateCcw },
      { label: 'Discounts & Offers', path: '/finance/discounts', icon: Percent },
      { label: 'Daily Cash Closing', path: '/finance/cash-closing', icon: Calculator },
      { label: 'Expenses', path: '/finance/expenses', icon: TrendingDown },
      { label: 'Supplier Bills', path: '/finance/supplier-bills', icon: FileSpreadsheet },
      { label: 'Supplier Payments', path: '/finance/supplier-payments', icon: ArrowUpRight },
      { label: 'Financial Overview', path: '/finance/overview', icon: LineChart },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory',
    items: [
      { label: 'Retail Products', path: '/inventory/products', icon: ShoppingBag },
      { label: 'Yoga Accessories', path: '/inventory/accessories', icon: Tag },
      { label: 'Consumables', path: '/inventory/consumables', icon: Droplets },
      { label: 'Suppliers', path: '/inventory/suppliers', icon: Truck },
      { label: 'Purchase Orders', path: '/inventory/purchase-orders', icon: ClipboardList },
      { label: 'Goods Receipts', path: '/inventory/goods-receipts', icon: PackageCheck },
      { label: 'Stock Transfers', path: '/inventory/stock-transfers', icon: TruckIcon },
    ],
  },
  {
    id: 'intelligence',
    label: 'Intelligence',
    items: [
      { label: 'Student Analytics', path: '/analytics/students', icon: BarChart3 },
      { label: 'Subscription Analytics', path: '/analytics/subscriptions', icon: PieChart },
      { label: 'Class Performance', path: '/analytics/classes', icon: Activity },
      { label: 'Instructor Performance', path: '/analytics/instructors', icon: Star },
      { label: 'Reports Centre', path: '/reports', icon: FileBarChart },
    ],
  },
  {
    id: 'admin',
    label: 'Administration',
    items: [
      { label: 'Notifications', path: '/notifications', icon: Bell },
      { label: 'Documents', path: '/documents', icon: FolderOpen },
      { label: 'Activity History', path: '/activity', icon: History },
      { label: 'Settings', path: '/settings', icon: Settings },
      { label: 'Help & About', path: '/about', icon: HelpCircle },
    ],
  },
]

export const QUICK_CREATE_ITEMS = [
  { label: 'New Student', path: '/students?action=new' },
  { label: 'Register Enquiry', path: '/enquiries?action=new' },
  { label: 'Schedule Trial Class', path: '/trials?action=new' },
  { label: 'Create Subscription', path: '/subscriptions/enroll' },
  { label: 'Renew Subscription', path: '/subscriptions/renewals' },
  { label: 'Create Batch', path: '/classes/batches?action=new' },
  { label: 'Schedule Yoga Class', path: '/classes/calendar?action=new' },
  { label: 'Record Attendance', path: '/classes/attendance' },
  { label: 'Book Private Session', path: '/private-sessions?action=new' },
  { label: 'Create Workshop', path: '/workshops?action=new' },
  { label: 'Record Payment', path: '/finance/payments?action=new' },
  { label: 'Add Instructor', path: '/instructors?action=new' },
]

export function findBreadcrumb(pathname: string): { group: string; label: string } {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (pathname === item.path) {
        return { group: group.label, label: item.label }
      }
    }
  }
  if (pathname.startsWith('/students/')) return { group: 'Students & Sales', label: 'Student Profile' }
  if (pathname.startsWith('/instructors/')) return { group: 'Instructors & Staff', label: 'Instructor Profile' }
  if (pathname.startsWith('/studios/')) return { group: 'Studio Operations', label: 'Studio Detail' }
  return { group: 'Overview', label: 'Studio Dashboard' }
}
