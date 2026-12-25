import type { ModuleKey } from '@/types/permissions';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  module: ModuleKey;
  iconName: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'OVERVIEW',
    items: [
      { id: 'dashboard', label: 'Dashboard', path: '/', module: 'dashboard', iconName: 'LayoutDashboard' },
      { id: 'operations', label: 'Hospital Operations', path: '/operations', module: 'operations', iconName: 'Activity' },
    ],
  },
  {
    id: 'patient_services',
    label: 'PATIENT SERVICES',
    items: [
      { id: 'patient-reg', label: 'Patient Registration', path: '/patients/new', module: 'patients', iconName: 'UserPlus' },
      { id: 'patients', label: 'Patient Directory', path: '/patients', module: 'patients', iconName: 'Users' },
      { id: 'appointments', label: 'Appointments', path: '/appointments', module: 'appointments', iconName: 'CalendarCheck' },
      { id: 'opd', label: 'OPD Management', path: '/opd', module: 'opd', iconName: 'Stethoscope' },
      { id: 'emergency', label: 'Emergency Department', path: '/emergency', module: 'emergency', iconName: 'Siren' },
    ],
  },
  {
    id: 'inpatient_services',
    label: 'INPATIENT SERVICES',
    items: [
      { id: 'ipd', label: 'IPD Management', path: '/admissions', module: 'admissions', iconName: 'Building2' },
      { id: 'admissions-new', label: 'Admission Management', path: '/admissions/new', module: 'admissions', iconName: 'ClipboardPlus' },
      { id: 'beds', label: 'Ward & Bed Management', path: '/beds', module: 'beds', iconName: 'BedDouble' },
      { id: 'nursing', label: 'Nursing Records', path: '/nursing', module: 'nursing', iconName: 'HeartPulse' },
      { id: 'discharge', label: 'Discharge Management', path: '/discharge', module: 'discharge', iconName: 'LogOut' },
    ],
  },
  {
    id: 'clinical_records',
    label: 'CLINICAL RECORDS',
    items: [
      { id: 'doctors', label: 'Doctors & Consultants', path: '/doctors', module: 'doctors', iconName: 'UserCog' },
      { id: 'departments', label: 'Departments', path: '/departments', module: 'departments', iconName: 'Network' },
      { id: 'emr', label: 'Electronic Medical Records', path: '/medical-records', module: 'medical_records', iconName: 'FileText' },
      { id: 'prescriptions', label: 'Prescriptions', path: '/prescriptions', module: 'prescriptions', iconName: 'FileSpreadsheet' },
      { id: 'theatre', label: 'Operation Theatre', path: '/theatre', module: 'theatre', iconName: 'Scissors' },
      { id: 'referrals', label: 'Referral Management', path: '/referrals', module: 'referrals', iconName: 'ArrowRightLeft' },
    ],
  },
  {
    id: 'diagnostics',
    label: 'DIAGNOSTICS',
    items: [
      { id: 'laboratory', label: 'Laboratory', path: '/laboratory', module: 'laboratory', iconName: 'FlaskConical' },
      { id: 'radiology', label: 'Radiology & Imaging', path: '/radiology', module: 'radiology', iconName: 'ScanLine' },
    ],
  },
  {
    id: 'pharmacy_inventory',
    label: 'PHARMACY & INVENTORY',
    items: [
      { id: 'pharmacy', label: 'Pharmacy', path: '/pharmacy', module: 'pharmacy', iconName: 'Pill' },
      { id: 'medicine-inventory', label: 'Medicine Inventory', path: '/pharmacy/inventory', module: 'pharmacy', iconName: 'PackageCheck' },
      { id: 'general-inventory', label: 'General Inventory', path: '/inventory', module: 'inventory', iconName: 'Boxes' },
      { id: 'suppliers', label: 'Suppliers', path: '/suppliers', module: 'suppliers', iconName: 'Truck' },
      { id: 'procurement', label: 'Purchase Orders', path: '/procurement', module: 'procurement', iconName: 'ShoppingCart' },
    ],
  },
  {
    id: 'finance',
    label: 'FINANCE',
    items: [
      { id: 'billing', label: 'Billing & Invoices', path: '/billing', module: 'billing', iconName: 'Receipt' },
      { id: 'payments', label: 'Payments & Receipts', path: '/payments', module: 'payments', iconName: 'Wallet' },
      { id: 'insurance', label: 'Insurance & TPA', path: '/insurance', module: 'insurance', iconName: 'ShieldCheck' },
      { id: 'expenses', label: 'Expenses', path: '/expenses', module: 'expenses', iconName: 'TrendingDown' },
      { id: 'cash-counter', label: 'Cash Counter', path: '/cash-counter', module: 'cash_counter', iconName: 'Landmark' },
      { id: 'financial-reports', label: 'Financial Reports', path: '/reports?category=financial', module: 'reports', iconName: 'BarChart3' },
    ],
  },
  {
    id: 'administration',
    label: 'ADMINISTRATION',
    items: [
      { id: 'employees', label: 'Staff Management', path: '/employees', module: 'employees', iconName: 'UsersRound' },
      { id: 'attendance', label: 'Attendance', path: '/attendance', module: 'attendance', iconName: 'Clock' },
      { id: 'leave', label: 'Leave Management', path: '/leave', module: 'leave', iconName: 'CalendarOff' },
      { id: 'payroll', label: 'Payroll', path: '/payroll', module: 'payroll', iconName: 'BadgeIndianRupee' },
      { id: 'assets', label: 'Equipment & Assets', path: '/assets', module: 'assets', iconName: 'Wrench' },
      { id: 'ambulance', label: 'Ambulance', path: '/ambulance', module: 'ambulance', iconName: 'Ambulance' },
      { id: 'housekeeping', label: 'Housekeeping', path: '/housekeeping', module: 'housekeeping', iconName: 'Sparkles' },
      { id: 'feedback', label: 'Feedback', path: '/feedback', module: 'feedback', iconName: 'MessageSquare' },
    ],
  },
  {
    id: 'insights',
    label: 'INSIGHTS',
    items: [
      { id: 'reports', label: 'Reports & Analytics', path: '/reports', module: 'reports', iconName: 'PieChart' },
      { id: 'notifications', label: 'Notifications', path: '/notifications', module: 'notifications', iconName: 'Bell' },
      { id: 'activity', label: 'Activity History', path: '/activity', module: 'activity', iconName: 'History' },
    ],
  },
  {
    id: 'system',
    label: 'SYSTEM',
    items: [
      { id: 'settings', label: 'Settings', path: '/settings', module: 'settings', iconName: 'Settings' },
      { id: 'help', label: 'Help & User Guide', path: '/help', module: 'dashboard', iconName: 'HelpCircle' },
      { id: 'about', label: 'About Software', path: '/about', module: 'dashboard', iconName: 'Info' },
    ],
  },
];
