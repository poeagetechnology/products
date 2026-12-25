import { type ModuleKey } from './roles';

export interface NavItem {
  label: string;
  to: string;
  icon: string;
  module: ModuleKey;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: 'LayoutDashboard', module: 'dashboard' },
      { label: "Today's Clinic", to: '/today', icon: 'Clock', module: 'today' },
      { label: 'Appointment Calendar', to: '/appointments', icon: 'CalendarDays', module: 'appointments' },
    ],
  },
  {
    label: 'Patient Management',
    items: [
      { label: 'Register Patient', to: '/patients/new', icon: 'UserPlus', module: 'patients' },
      { label: 'All Patients', to: '/patients', icon: 'Users', module: 'patients' },
      { label: 'Patient Documents', to: '/imaging', icon: 'FolderOpen', module: 'imaging' },
      { label: 'Follow-up & Recall', to: '/follow-ups', icon: 'CalendarCheck', module: 'follow_ups' },
    ],
  },
  {
    label: 'Dental Workspace',
    items: [
      { label: 'Dental Charting', to: '/dental-chart', icon: 'ScanLine', module: 'dental_chart' },
      { label: 'Consultations', to: '/consultations', icon: 'Stethoscope', module: 'consultations' },
      { label: 'Treatment Plans', to: '/treatment-plans', icon: 'ClipboardList', module: 'treatment_plans' },
      { label: 'Treatment Sessions', to: '/treatment-sessions', icon: 'Activity', module: 'treatment_sessions' },
      { label: 'Orthodontic Cases', to: '/orthodontics', icon: 'Sparkles', module: 'orthodontics' },
      { label: 'Implant Cases', to: '/implants', icon: 'Layers', module: 'implants' },
      { label: 'Dental Records & Imaging', to: '/imaging?tab=imaging', icon: 'Image', module: 'imaging' },
      { label: 'Prescriptions', to: '/prescriptions', icon: 'FileText', module: 'prescriptions' },
    ],
  },
  {
    label: 'Clinic Operations',
    items: [
      { label: 'Dentists & Specialists', to: '/dentists', icon: 'UserCog', module: 'dentists' },
      { label: 'Dental Chairs', to: '/chairs', icon: 'Armchair', module: 'chairs' },
      { label: 'Procedure Catalogue', to: '/procedures', icon: 'BookOpen', module: 'procedures' },
      { label: 'Dental Laboratory Cases', to: '/dental-lab', icon: 'FlaskConical', module: 'dental_lab' },
      { label: 'Sterilization Records', to: '/sterilization', icon: 'ShieldCheck', module: 'sterilization' },
      { label: 'Equipment Maintenance', to: '/equipment', icon: 'Wrench', module: 'equipment' },
    ],
  },
  {
    label: 'Inventory & Procurement',
    items: [
      { label: 'Dental Materials', to: '/inventory', icon: 'Package', module: 'inventory' },
      { label: 'Medicine Inventory', to: '/medicines', icon: 'Pill', module: 'medicines' },
      { label: 'Stock Management', to: '/inventory?tab=movements', icon: 'ArrowLeftRight', module: 'inventory' },
      { label: 'Suppliers', to: '/suppliers', icon: 'Truck', module: 'suppliers' },
      { label: 'Purchase Orders', to: '/procurement', icon: 'ShoppingCart', module: 'procurement' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { label: 'Treatment Estimates', to: '/estimates', icon: 'Calculator', module: 'estimates' },
      { label: 'Billing & Invoices', to: '/billing', icon: 'Receipt', module: 'billing' },
      { label: 'Payments & Receipts', to: '/payments', icon: 'CreditCard', module: 'payments' },
      { label: 'Patient Accounts', to: '/payments?tab=accounts', icon: 'Wallet', module: 'payments' },
      { label: 'Insurance Claims', to: '/insurance', icon: 'Shield', module: 'insurance' },
      { label: 'Expenses', to: '/expenses', icon: 'TrendingDown', module: 'expenses' },
      { label: 'Financial Reports', to: '/reports?category=finance', icon: 'BarChart3', module: 'reports' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { label: 'Staff Management', to: '/employees', icon: 'BadgeCheck', module: 'employees' },
      { label: 'Attendance', to: '/attendance', icon: 'CalendarClock', module: 'attendance' },
      { label: 'Leave Management', to: '/leave', icon: 'CalendarOff', module: 'leave' },
      { label: 'Payroll', to: '/payroll', icon: 'Banknote', module: 'payroll' },
      { label: 'Patient Feedback', to: '/feedback', icon: 'MessageSquareHeart', module: 'feedback' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { label: 'Reports & Analytics', to: '/reports', icon: 'PieChart', module: 'reports' },
      { label: 'Notifications', to: '/notifications', icon: 'Bell', module: 'notifications' },
      { label: 'Activity History', to: '/activity', icon: 'History', module: 'activity' },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Settings', to: '/settings', icon: 'Settings', module: 'settings' },
      { label: 'Help & User Guide', to: '/help', icon: 'HelpCircle', module: 'help' },
      { label: 'About Software', to: '/settings?tab=about', icon: 'Info', module: 'help' },
    ],
  },
];
