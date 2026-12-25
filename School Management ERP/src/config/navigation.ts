import {
  Activity,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  HeartPulse,
  Home,
  LayoutDashboard,
  MessageSquare,
  Package,
  Settings,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  badge?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
    items: [
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'Academic Calendar', to: '/calendar' },
      { label: 'My Tasks & Approvals', to: '/tasks' },
      { label: 'Notifications', to: '/notifications' },
    ],
  },
  {
    id: 'front-office',
    label: 'Front Office',
    icon: Home,
    items: [
      { label: 'Admission Enquiries', to: '/front-office/enquiries' },
      { label: 'Follow-ups', to: '/front-office/follow-ups' },
      { label: 'Visitor Management', to: '/front-office/visitors' },
      { label: 'Gate Passes', to: '/front-office/gate-passes' },
      { label: 'Parent Appointments', to: '/front-office/appointments' },
      { label: 'Complaints & Requests', to: '/front-office/requests' },
    ],
  },
  {
    id: 'admissions',
    label: 'Admissions',
    icon: UserPlus,
    items: [
      { label: 'Admission Applications', to: '/admissions/applications' },
      { label: 'Admission Tests', to: '/admissions/tests' },
      { label: 'Interviews & Selection', to: '/admissions/interviews' },
      { label: 'Seat Capacity', to: '/admissions/capacity' },
    ],
  },
  {
    id: 'students',
    label: 'Student Management',
    icon: Users,
    items: [
      { label: 'All Students', to: '/students' },
      { label: 'Parent & Guardian Directory', to: '/students/guardians' },
      { label: 'Student Enrollments', to: '/students/enrollments' },
      { label: 'Student ID Cards', to: '/students/id-cards' },
      { label: 'Transfers & Withdrawals', to: '/students/transfers' },
      { label: 'Promotion & Rollover', to: '/students/promotions' },
      { label: 'Alumni', to: '/students/alumni' },
      { label: 'Student Certificates', to: '/students/certificates' },
    ],
  },
  {
    id: 'academics',
    label: 'Academics',
    icon: GraduationCap,
    items: [
      { label: 'Academic Years', to: '/academics/years' },
      { label: 'Terms & Semesters', to: '/academics/terms' },
      { label: 'Classes / Grades', to: '/academics/classes' },
      { label: 'Sections', to: '/academics/sections' },
      { label: 'Subjects', to: '/academics/subjects' },
      { label: 'Teacher Assignments', to: '/academics/assignments' },
      { label: 'Classrooms & Labs', to: '/academics/classrooms' },
      { label: 'School Timetable', to: '/academics/timetable' },
      { label: 'Substitutions', to: '/academics/substitutions' },
      { label: 'Curriculum & Syllabus', to: '/academics/curriculum' },
      { label: 'Lesson Plans', to: '/academics/lesson-plans' },
      { label: 'Homework', to: '/academics/homework' },
      { label: 'Study Materials', to: '/academics/study-materials' },
    ],
  },
  {
    id: 'attendance',
    label: 'Attendance',
    icon: ClipboardCheck,
    items: [
      { label: 'Daily Student Attendance', to: '/attendance/daily' },
      { label: 'Attendance Corrections', to: '/attendance/corrections' },
      { label: 'Student Leave Requests', to: '/attendance/leave' },
      { label: 'Attendance Reports', to: '/attendance/reports' },
    ],
  },
  {
    id: 'examinations',
    label: 'Examinations',
    icon: FileSpreadsheet,
    items: [
      { label: 'Exam Types', to: '/examinations/types' },
      { label: 'Examination Groups', to: '/examinations/groups' },
      { label: 'Exam Schedule', to: '/examinations/schedule' },
      { label: 'Hall Tickets', to: '/examinations/hall-tickets' },
      { label: 'Marks Entry', to: '/examinations/marks' },
      { label: 'Grading Configuration', to: '/examinations/grading' },
      { label: 'Result Processing', to: '/examinations/results' },
      { label: 'Report Cards', to: '/examinations/report-cards' },
      { label: 'Marks Corrections', to: '/examinations/corrections' },
      { label: 'Performance Analytics', to: '/examinations/analytics' },
    ],
  },
  {
    id: 'fees',
    label: 'Fees & Finance',
    icon: Wallet,
    items: [
      { label: 'Fee Collection Counter', to: '/fees/collection' },
      { label: 'Fee Categories', to: '/fees/categories' },
      { label: 'Fee Structures', to: '/fees/structures' },
      { label: 'Fee Demands & Invoices', to: '/fees/demands' },
      { label: 'Receipts', to: '/fees/receipts' },
      { label: 'Concessions', to: '/fees/concessions' },
      { label: 'Outstanding Fees', to: '/fees/outstanding' },
      { label: 'Refunds', to: '/fees/refunds' },
      { label: 'Finance Dashboard', to: '/finance/dashboard' },
      { label: 'Accounts & Cashbook', to: '/finance/cashbook' },
      { label: 'Expenses', to: '/finance/expenses' },
      { label: 'Budgets', to: '/finance/budgets' },
    ],
  },
  {
    id: 'hr',
    label: 'Human Resources',
    icon: Briefcase,
    items: [
      { label: 'Employee Directory', to: '/hr/employees' },
      { label: 'Teacher Directory', to: '/hr/teachers' },
      { label: 'Departments', to: '/hr/departments' },
      { label: 'Designations', to: '/hr/designations' },
      { label: 'Employee Attendance', to: '/hr/attendance' },
      { label: 'Leave Management', to: '/hr/leave' },
      { label: 'Teacher Workload', to: '/hr/workload' },
      { label: 'Payroll Processing', to: '/hr/payroll' },
      { label: 'Payslips', to: '/hr/payslips' },
    ],
  },
  {
    id: 'library',
    label: 'Library',
    icon: BookOpen,
    items: [
      { label: 'Book Catalogue', to: '/library/catalogue' },
      { label: 'Book Copies', to: '/library/copies' },
      { label: 'Issue Books', to: '/library/issue' },
      { label: 'Return & Renew', to: '/library/return' },
      { label: 'Overdue & Fines', to: '/library/overdue' },
      { label: 'Reservations', to: '/library/reservations' },
    ],
  },
  {
    id: 'transport',
    label: 'Transport',
    icon: Bus,
    items: [
      { label: 'Vehicles', to: '/transport/vehicles' },
      { label: 'Routes & Stops', to: '/transport/routes' },
      { label: 'Student Allocations', to: '/transport/allocations' },
      { label: 'Boarding Register', to: '/transport/boarding' },
      { label: 'Vehicle Maintenance', to: '/transport/maintenance' },
    ],
  },
  {
    id: 'hostel',
    label: 'Hostel',
    icon: Building2,
    items: [
      { label: 'Hostel Buildings', to: '/hostel/buildings' },
      { label: 'Rooms & Beds', to: '/hostel/rooms' },
      { label: 'Student Allocations', to: '/hostel/allocations' },
      { label: 'Hostel Leave', to: '/hostel/leave' },
    ],
  },
  {
    id: 'welfare',
    label: 'Student Welfare',
    icon: HeartPulse,
    items: [
      { label: 'Medical Room Visits', to: '/welfare/medical-visits' },
      { label: 'Counselling', to: '/welfare/counselling' },
      { label: 'Discipline & Incidents', to: '/welfare/incidents' },
      { label: 'Achievements', to: '/welfare/achievements' },
      { label: 'Houses & Clubs', to: '/activities/houses' },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory & Facilities',
    icon: Package,
    items: [
      { label: 'Inventory Items', to: '/inventory/items' },
      { label: 'Stock Transactions', to: '/inventory/transactions' },
      { label: 'Suppliers', to: '/inventory/suppliers' },
      { label: 'Purchase Orders', to: '/inventory/purchase-orders' },
      { label: 'Asset Register', to: '/inventory/assets' },
    ],
  },
  {
    id: 'communication',
    label: 'Communication',
    icon: MessageSquare,
    items: [
      { label: 'Announcements', to: '/communication/announcements' },
      { label: 'Message Templates', to: '/communication/templates' },
      { label: 'Simulated Message Centre', to: '/communication/messages' },
      { label: 'Parent-Teacher Meetings', to: '/communication/parent-meetings' },
    ],
  },
  {
    id: 'portals',
    label: 'Portals',
    icon: Activity,
    items: [
      { label: 'Teacher Workspace', to: '/portal/teacher' },
      { label: 'Parent Workspace', to: '/portal/parent' },
      { label: 'Student Workspace', to: '/portal/student' },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
    items: [
      { label: 'Reports Centre', to: '/reports' },
      { label: 'Custom Report Builder', to: '/reports/custom-builder' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    items: [
      { label: 'School Profile', to: '/settings/profile' },
      { label: 'Campus Management', to: '/settings/campuses' },
      { label: 'Roles & Permissions', to: '/settings/roles' },
      { label: 'Numbering Formats', to: '/settings/numbering' },
      { label: 'Appearance & Regional', to: '/settings/appearance' },
      { label: 'Backup & Restore', to: '/settings/backup' },
      { label: 'Activity History', to: '/settings/activity' },
      { label: 'About Poeage School360', to: '/settings/about' },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, groupId: g.id, groupLabel: g.label }))
);
