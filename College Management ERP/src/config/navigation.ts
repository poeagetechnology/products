import {
  LayoutDashboard,
  UserPlus,
  Users,
  GraduationCap,
  Briefcase,
  ClipboardCheck,
  CalendarClock,
  FileSpreadsheet,
  Wallet,
  Building2,
  BookOpen,
  TrendingUp,
  Home,
  Bus,
  FlaskConical,
  Boxes,
  Award,
  ShieldCheck,
  Bell,
  BarChart3,
  Settings,
  UserCircle,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  label: string
  path: string
}

export interface NavGroup {
  id: string
  label: string
  moduleKey: string
  icon: LucideIcon
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'OVERVIEW',
    moduleKey: 'overview',
    icon: LayoutDashboard,
    items: [
      { label: 'Dashboard', path: '/dashboard' },
      { label: 'Academic Calendar', path: '/calendar' },
      { label: 'Announcements', path: '/communication' },
      { label: 'Tasks & Approvals', path: '/approvals' },
    ],
  },
  {
    id: 'admissions',
    label: 'ADMISSIONS',
    moduleKey: 'admissions',
    icon: UserPlus,
    items: [
      { label: 'Admission Enquiries', path: '/admissions' },
      { label: 'Applications', path: '/admissions/applications' },
      { label: 'New Application', path: '/admissions/applications/new' },
      { label: 'Merit Lists & Counselling', path: '/admissions/merit' },
    ],
  },
  {
    id: 'students',
    label: 'STUDENT MANAGEMENT',
    moduleKey: 'students',
    icon: Users,
    items: [
      { label: 'Student Directory', path: '/students' },
      { label: 'Add Student', path: '/students/new' },
      { label: 'ID Card Management', path: '/students/id-cards' },
      { label: 'Student Promotion', path: '/students/promotion' },
      { label: 'Alumni', path: '/students/alumni' },
    ],
  },
  {
    id: 'academics',
    label: 'ACADEMIC MANAGEMENT',
    moduleKey: 'academics',
    icon: GraduationCap,
    items: [
      { label: 'Departments', path: '/academics/departments' },
      { label: 'Programs & Degrees', path: '/academics/programs' },
      { label: 'Subjects & Curriculum', path: '/academics/subjects' },
      { label: 'Regulations & Years', path: '/academics/regulations' },
    ],
  },
  {
    id: 'faculty',
    label: 'FACULTY MANAGEMENT',
    moduleKey: 'faculty',
    icon: Briefcase,
    items: [
      { label: 'Faculty Directory', path: '/faculty' },
      { label: 'Lesson Plans & Syllabus', path: '/faculty/lesson-plans' },
    ],
  },
  {
    id: 'attendance',
    label: 'ATTENDANCE',
    moduleKey: 'attendance',
    icon: ClipboardCheck,
    items: [
      { label: 'Mark Attendance', path: '/attendance' },
      { label: 'Attendance Register', path: '/attendance/register' },
      { label: 'Shortage & Reports', path: '/attendance/reports' },
    ],
  },
  {
    id: 'timetable',
    label: 'TIMETABLE',
    moduleKey: 'timetable',
    icon: CalendarClock,
    items: [
      { label: 'Master Timetable', path: '/timetable' },
    ],
  },
  {
    id: 'examinations',
    label: 'EXAMINATION',
    moduleKey: 'examinations',
    icon: FileSpreadsheet,
    items: [
      { label: 'Exam Dashboard', path: '/examinations' },
      { label: 'Exam Schedule', path: '/examinations/schedule' },
      { label: 'Registration & Seating', path: '/examinations/registration' },
      { label: 'Hall Tickets', path: '/examinations/hall-tickets' },
      { label: 'Marks Entry', path: '/examinations/marks' },
      { label: 'Results Processing', path: '/examinations/results' },
      { label: 'Arrears & Revaluation', path: '/examinations/arrears' },
    ],
  },
  {
    id: 'finance',
    label: 'FINANCE',
    moduleKey: 'finance',
    icon: Wallet,
    items: [
      { label: 'Finance Dashboard', path: '/finance' },
      { label: 'Fee Structure', path: '/finance/fee-structures' },
      { label: 'Fee Collection', path: '/finance/collections' },
      { label: 'Scholarships', path: '/finance/scholarships' },
      { label: 'Income & Expenses', path: '/finance/accounting' },
    ],
  },
  {
    id: 'hr',
    label: 'HR AND PAYROLL',
    moduleKey: 'hr',
    icon: Building2,
    items: [
      { label: 'Employee Directory', path: '/hr' },
      { label: 'Leave Management', path: '/hr/leaves' },
      { label: 'Payroll & Payslips', path: '/hr/payroll' },
    ],
  },
  {
    id: 'library',
    label: 'LIBRARY',
    moduleKey: 'library',
    icon: BookOpen,
    items: [
      { label: 'Library Dashboard', path: '/library' },
      { label: 'Book Catalogue', path: '/library/books' },
      { label: 'Issue & Return', path: '/library/circulation' },
    ],
  },
  {
    id: 'placements',
    label: 'PLACEMENT & CAREER',
    moduleKey: 'placements',
    icon: TrendingUp,
    items: [
      { label: 'Placement Dashboard', path: '/placements' },
      { label: 'Drives & Recruiters', path: '/placements/drives' },
      { label: 'Internships & Training', path: '/placements/internships' },
    ],
  },
  {
    id: 'hostel',
    label: 'HOSTEL',
    moduleKey: 'hostel',
    icon: Home,
    items: [
      { label: 'Hostel & Mess', path: '/hostel' },
    ],
  },
  {
    id: 'transport',
    label: 'TRANSPORT',
    moduleKey: 'transport',
    icon: Bus,
    items: [
      { label: 'Fleet & Routes', path: '/transport' },
    ],
  },
  {
    id: 'research',
    label: 'RESEARCH & DEV',
    moduleKey: 'research',
    icon: FlaskConical,
    items: [
      { label: 'Projects & Publications', path: '/research' },
    ],
  },
  {
    id: 'campus',
    label: 'CAMPUS & INVENTORY',
    moduleKey: 'campus',
    icon: Boxes,
    items: [
      { label: 'Facilities & Labs', path: '/campus' },
      { label: 'Assets & Inventory', path: '/campus/inventory' },
      { label: 'Procurement & POs', path: '/campus/procurement' },
    ],
  },
  {
    id: 'student-services',
    label: 'STUDENT SERVICES',
    moduleKey: 'student-services',
    icon: Award,
    items: [
      { label: 'Certificates & Requests', path: '/student-services' },
      { label: 'Grievances & Clubs', path: '/student-services/grievances' },
    ],
  },
  {
    id: 'quality',
    label: 'QUALITY & IQAC',
    moduleKey: 'quality',
    icon: ShieldCheck,
    items: [
      { label: 'IQAC & Accreditation', path: '/quality' },
      { label: 'CO-PO Attainment', path: '/quality/outcomes' },
      { label: 'Feedback Surveys', path: '/quality/surveys' },
    ],
  },
  {
    id: 'communication',
    label: 'COMMUNICATION',
    moduleKey: 'communication',
    icon: Bell,
    items: [
      { label: 'Notices & Messaging', path: '/communication' },
    ],
  },
  {
    id: 'portals',
    label: 'ROLE PORTALS',
    moduleKey: 'portals',
    icon: UserCircle,
    items: [
      { label: 'Student Portal', path: '/portal/student' },
      { label: 'Faculty Portal', path: '/portal/faculty' },
      { label: 'HOD Portal', path: '/portal/department' },
      { label: 'Principal Portal', path: '/portal/principal' },
      { label: 'Parent Portal', path: '/portal/parent' },
    ],
  },
  {
    id: 'reports',
    label: 'REPORTS',
    moduleKey: 'reports',
    icon: BarChart3,
    items: [
      { label: 'Report Centre', path: '/reports' },
    ],
  },
  {
    id: 'settings',
    label: 'SETTINGS',
    moduleKey: 'settings',
    icon: Settings,
    items: [
      { label: 'Institution & System', path: '/settings' },
      { label: 'Activity Logs', path: '/settings/logs' },
      { label: 'Backup & Restore', path: '/settings/backup' },
    ],
  },
]
