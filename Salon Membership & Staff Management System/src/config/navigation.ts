export interface NavItem {
  label: string;
  path: string;
  icon: string;
}

export interface NavGroup {
  key: string;
  label: string;
  icon: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'overview',
    label: 'Overview',
    icon: 'LayoutDashboard',
    items: [
      { label: 'Business Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
      { label: 'Membership Overview', path: '/memberships/overview', icon: 'Crown' },
      { label: "Today's Operations", path: '/operations', icon: 'Activity' },
      { label: 'My Workspace', path: '/workspace', icon: 'Briefcase' },
    ],
  },
  {
    key: 'members',
    label: 'Member Management',
    icon: 'IdCard',
    items: [
      { label: 'All Members', path: '/memberships', icon: 'Users' },
      { label: 'New Membership', path: '/memberships/new', icon: 'UserPlus' },
      { label: 'Membership Plans', path: '/memberships/plans', icon: 'Award' },
      { label: 'Renewals', path: '/memberships/renewals', icon: 'RefreshCw' },
      { label: 'Upgrades & Downgrades', path: '/memberships/changes', icon: 'ArrowUpDown' },
      { label: 'Frozen Memberships', path: '/memberships/frozen', icon: 'Snowflake' },
      { label: 'Expired Memberships', path: '/memberships/expired', icon: 'CalendarX' },
      { label: 'Family Memberships', path: '/memberships/family', icon: 'UsersRound' },
      { label: 'Membership Cards', path: '/memberships/cards', icon: 'CreditCard' },
      { label: 'Member Check-In', path: '/members/check-in', icon: 'ScanLine' },
    ],
  },
  {
    key: 'crm',
    label: 'Customer Relationships',
    icon: 'HeartHandshake',
    items: [
      { label: 'Customer Directory', path: '/customers', icon: 'BookUser' },
      { label: 'Customer Segments', path: '/customers/segments', icon: 'Filter' },
      { label: 'Visit History', path: '/customers/visits', icon: 'History' },
      { label: 'Follow-Ups', path: '/customers/follow-ups', icon: 'PhoneCall' },
      { label: 'Customer Retention', path: '/customers/retention', icon: 'TrendingUp' },
      { label: 'Feedback', path: '/customers/feedback', icon: 'MessageSquareHeart' },
    ],
  },
  {
    key: 'services',
    label: 'Services & Appointments',
    icon: 'CalendarDays',
    items: [
      { label: 'Service Catalogue', path: '/services', icon: 'Scissors' },
      { label: 'Service Packages', path: '/services/packages', icon: 'Package' },
      { label: 'Service Credit Wallets', path: '/memberships/credit-wallets', icon: 'Wallet' },
      { label: 'Appointment Calendar', path: '/appointments/calendar', icon: 'CalendarRange' },
      { label: 'All Appointments', path: '/appointments', icon: 'CalendarCheck' },
      { label: 'Walk-In Queue', path: '/appointments/walk-ins', icon: 'ListOrdered' },
      { label: 'Resource Availability', path: '/appointments/availability', icon: 'Clock' },
    ],
  },
  {
    key: 'workforce',
    label: 'Workforce Management',
    icon: 'Users2',
    items: [
      { label: 'Employees', path: '/staff', icon: 'UserCheck' },
      { label: 'Skills Matrix', path: '/staff/skills', icon: 'Sparkles' },
      { label: 'Staff Scheduling', path: '/staff/schedule', icon: 'CalendarClock' },
      { label: 'Attendance', path: '/staff/attendance', icon: 'ClipboardCheck' },
      { label: 'Leave Management', path: '/staff/leave', icon: 'CalendarOff' },
      { label: 'Shift Swaps', path: '/staff/swaps', icon: 'Repeat' },
      { label: 'Staff Performance', path: '/staff/performance', icon: 'BarChart3' },
      { label: 'Targets & Incentives', path: '/staff/targets', icon: 'Target' },
      { label: 'Training', path: '/staff/training', icon: 'GraduationCap' },
      { label: 'Commission Plans', path: '/staff/commission-plans', icon: 'Percent' },
      { label: 'Staff Commissions', path: '/staff/commissions', icon: 'Coins' },
      { label: 'Staff Payments', path: '/staff/payments', icon: 'Banknote' },
    ],
  },
  {
    key: 'billing',
    label: 'Sales & Billing',
    icon: 'Receipt',
    items: [
      { label: 'Point of Sale', path: '/billing/pos', icon: 'ShoppingCart' },
      { label: 'Membership Invoices', path: '/billing/membership-invoices', icon: 'FileText' },
      { label: 'Service Invoices', path: '/billing/invoices', icon: 'ReceiptText' },
      { label: 'Customer Payments', path: '/billing/payments', icon: 'IndianRupee' },
      { label: 'Customer Advances', path: '/billing/advances', icon: 'PiggyBank' },
      { label: 'Refund Records', path: '/billing/refunds', icon: 'RotateCcw' },
      { label: 'Gift Vouchers', path: '/billing/vouchers', icon: 'Gift' },
      { label: 'Offers & Discounts', path: '/billing/offers', icon: 'Tag' },
      { label: 'Daily Cash Closing', path: '/billing/cash-closing', icon: 'Landmark' },
    ],
  },
  {
    key: 'inventory',
    label: 'Inventory & Procurement',
    icon: 'Boxes',
    items: [
      { label: 'Products', path: '/inventory/products', icon: 'Package2' },
      { label: 'Retail Inventory', path: '/inventory/retail', icon: 'ShoppingBag' },
      { label: 'Professional Inventory', path: '/inventory/professional', icon: 'FlaskConical' },
      { label: 'Batch & Expiry', path: '/inventory/batches', icon: 'Layers' },
      { label: 'Product Consumption', path: '/inventory/consumption', icon: 'Droplets' },
      { label: 'Stock Transfers', path: '/inventory/transfers', icon: 'Truck' },
      { label: 'Suppliers', path: '/inventory/suppliers', icon: 'Building2' },
      { label: 'Purchase Orders', path: '/inventory/purchase-orders', icon: 'ClipboardList' },
      { label: 'Goods Receipts', path: '/inventory/receipts', icon: 'PackageCheck' },
    ],
  },
  {
    key: 'branches',
    label: 'Branch Operations',
    icon: 'Store',
    items: [
      { label: 'Branches', path: '/branches', icon: 'Store' },
      { label: 'Salon Stations', path: '/branches/stations', icon: 'Armchair' },
      { label: 'Treatment Rooms', path: '/branches/rooms', icon: 'DoorOpen' },
      { label: 'Equipment', path: '/branches/equipment', icon: 'Wrench' },
      { label: 'Cleaning & Maintenance', path: '/branches/maintenance', icon: 'Sparkle' },
      { label: 'Branch Performance', path: '/branches/performance', icon: 'LineChart' },
    ],
  },
  {
    key: 'finance',
    label: 'Finance & Intelligence',
    icon: 'TrendingUp',
    items: [
      { label: 'Expenses', path: '/finance/expenses', icon: 'ArrowDownCircle' },
      { label: 'Supplier Bills', path: '/finance/supplier-bills', icon: 'FileSpreadsheet' },
      { label: 'Supplier Payments', path: '/finance/supplier-payments', icon: 'Send' },
      { label: 'Cashbook', path: '/finance/cashbook', icon: 'BookOpen' },
      { label: 'Financial Overview', path: '/finance/overview', icon: 'PieChart' },
      { label: 'Membership Analytics', path: '/analytics/memberships', icon: 'Activity' },
      { label: 'Workforce Analytics', path: '/analytics/workforce', icon: 'BarChart4' },
      { label: 'Reports Centre', path: '/reports', icon: 'FileBarChart' },
    ],
  },
  {
    key: 'admin',
    label: 'Administration',
    icon: 'Settings',
    items: [
      { label: 'Notifications', path: '/notifications', icon: 'Bell' },
      { label: 'Documents', path: '/documents', icon: 'FolderOpen' },
      { label: 'Activity History', path: '/activity', icon: 'ScrollText' },
      { label: 'Settings', path: '/settings', icon: 'Settings' },
      { label: 'Help & About', path: '/about', icon: 'Info' },
    ],
  },
];
