export interface NavItem {
  label: string;
  path: string;
  icon: string;
  badgeKey?: string;
}

export interface NavGroup {
  key: string;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'overview',
    label: 'Overview',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
      { label: 'Booking Calendar', path: '/booking-calendar', icon: 'CalendarDays' },
      { label: 'Availability Checker', path: '/availability', icon: 'CalendarSearch' },
      { label: "Today's Operations", path: '/operations/today', icon: 'Activity' },
      { label: 'My Workspace', path: '/workspace', icon: 'Briefcase' },
    ],
  },
  {
    key: 'sales',
    label: 'Customers & Sales',
    items: [
      { label: 'Enquiries', path: '/enquiries', icon: 'MessageSquarePlus' },
      { label: 'Customers', path: '/customers', icon: 'Users' },
      { label: 'Follow-Ups', path: '/follow-ups', icon: 'PhoneCall' },
      { label: 'Quotations', path: '/quotations', icon: 'FileText' },
    ],
  },
  {
    key: 'bookings',
    label: 'Hall Bookings',
    items: [
      { label: 'All Bookings', path: '/bookings', icon: 'BookOpenCheck' },
      { label: 'New Booking', path: '/bookings/new', icon: 'PlusCircle' },
      { label: 'Tentative Bookings', path: '/bookings/tentative', icon: 'Clock' },
      { label: 'Confirmed Bookings', path: '/bookings/confirmed', icon: 'CheckCircle2' },
      { label: 'Upcoming Functions', path: '/bookings/upcoming', icon: 'Sparkles' },
      { label: 'Rescheduling', path: '/bookings/rescheduling', icon: 'CalendarClock' },
      { label: 'Cancellations', path: '/bookings/cancellations', icon: 'Ban' },
      { label: 'Booking Agreements', path: '/bookings/agreements', icon: 'ScrollText' },
    ],
  },
  {
    key: 'venues',
    label: 'Venue Management',
    items: [
      { label: 'Marriage Halls', path: '/halls', icon: 'Building2' },
      { label: 'Facilities', path: '/facilities', icon: 'Layers' },
      { label: 'Booking Packages', path: '/packages', icon: 'Package' },
      { label: 'Tariff Management', path: '/tariffs', icon: 'BadgeIndianRupee' },
      { label: 'Special Dates', path: '/special-dates', icon: 'Star' },
      { label: 'Guest Rooms', path: '/guest-rooms', icon: 'BedDouble' },
      { label: 'Room Reservations', path: '/room-reservations', icon: 'KeyRound' },
      { label: 'Parking Management', path: '/parking', icon: 'Car' },
    ],
  },
  {
    key: 'operations',
    label: 'Function Operations',
    items: [
      { label: 'Function Planner', path: '/operations/planner', icon: 'ClipboardList' },
      { label: 'Readiness Checklist', path: '/operations/readiness', icon: 'ListChecks' },
      { label: 'Decoration', path: '/operations/decoration', icon: 'Flower2' },
      { label: 'Catering', path: '/operations/catering', icon: 'UtensilsCrossed' },
      { label: 'Additional Services', path: '/operations/services', icon: 'PlusSquare' },
      { label: 'Guest Management', path: '/operations/guests', icon: 'UsersRound' },
      { label: 'Function Check-In', path: '/operations/check-in', icon: 'LogIn' },
      { label: 'Function Check-Out', path: '/operations/check-out', icon: 'LogOut' },
    ],
  },
  {
    key: 'resources',
    label: 'Resources & Maintenance',
    items: [
      { label: 'Equipment Inventory', path: '/resources/equipment', icon: 'Boxes' },
      { label: 'Equipment Allocation', path: '/resources/allocations', icon: 'ArrowLeftRight' },
      { label: 'Kitchen Inventory', path: '/resources/kitchen', icon: 'ChefHat' },
      { label: 'Utility Management', path: '/resources/utilities', icon: 'Zap' },
      { label: 'Maintenance', path: '/resources/maintenance', icon: 'Wrench' },
      { label: 'Housekeeping', path: '/resources/housekeeping', icon: 'Sparkle' },
    ],
  },
  {
    key: 'workforce',
    label: 'Vendors & Workforce',
    items: [
      { label: 'Vendors', path: '/vendors', icon: 'Truck' },
      { label: 'Vendor Bookings', path: '/vendors/bookings', icon: 'CalendarCheck' },
      { label: 'Purchase Orders', path: '/vendors/purchase-orders', icon: 'ShoppingCart' },
      { label: 'Employees', path: '/employees', icon: 'IdCard' },
      { label: 'Duty Scheduling', path: '/employees/duties', icon: 'CalendarRange' },
      { label: 'Attendance', path: '/employees/attendance', icon: 'UserCheck' },
      { label: 'Staff Payments', path: '/employees/payments', icon: 'Wallet' },
    ],
  },
  {
    key: 'finance',
    label: 'Billing & Finance',
    items: [
      { label: 'Payment Schedules', path: '/finance/payment-schedules', icon: 'Milestone' },
      { label: 'Advance Payments', path: '/finance/advances', icon: 'HandCoins' },
      { label: 'Sales Invoices', path: '/finance/invoices', icon: 'Receipt' },
      { label: 'Customer Payments', path: '/finance/customer-payments', icon: 'CreditCard' },
      { label: 'Security Deposits', path: '/finance/security-deposits', icon: 'ShieldCheck' },
      { label: 'Refund Records', path: '/finance/refunds', icon: 'RotateCcw' },
      { label: 'Expenses', path: '/finance/expenses', icon: 'TrendingDown' },
      { label: 'Vendor Bills', path: '/finance/vendor-bills', icon: 'FileSpreadsheet' },
      { label: 'Vendor Payments', path: '/finance/vendor-payments', icon: 'Landmark' },
      { label: 'Cashbook', path: '/finance/cashbook', icon: 'BookText' },
      { label: 'Financial Overview', path: '/finance/overview', icon: 'PieChart' },
    ],
  },
  {
    key: 'reports',
    label: 'Reports',
    items: [
      { label: 'Reports Centre', path: '/reports', icon: 'BarChart3' },
    ],
  },
  {
    key: 'admin',
    label: 'Administration',
    items: [
      { label: 'Documents', path: '/documents', icon: 'FolderOpen' },
      { label: 'Notifications', path: '/notifications', icon: 'Bell' },
      { label: 'Activity History', path: '/activity', icon: 'History' },
      { label: 'Settings', path: '/settings', icon: 'Settings' },
      { label: 'Help & About', path: '/about', icon: 'Info' },
    ],
  },
];

export const QUICK_CREATE_ITEMS = [
  { label: 'New Enquiry', path: '/enquiries?new=1', icon: 'MessageSquarePlus' },
  { label: 'New Booking', path: '/bookings/new', icon: 'PlusCircle' },
  { label: 'Check Availability', path: '/availability', icon: 'CalendarSearch' },
  { label: 'Add Customer', path: '/customers?new=1', icon: 'UserPlus' },
  { label: 'Create Quotation', path: '/quotations?new=1', icon: 'FileText' },
  { label: 'Record Advance', path: '/finance/advances?new=1', icon: 'HandCoins' },
  { label: 'Create Invoice', path: '/finance/invoices?new=1', icon: 'Receipt' },
  { label: 'Record Expense', path: '/finance/expenses?new=1', icon: 'TrendingDown' },
  { label: 'Allocate Guest Room', path: '/room-reservations?new=1', icon: 'KeyRound' },
  { label: 'Create Housekeeping Task', path: '/resources/housekeeping?new=1', icon: 'Sparkle' },
];
