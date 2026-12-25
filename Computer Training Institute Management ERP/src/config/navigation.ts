import {
  LayoutDashboard,
  Calendar,
  CheckSquare,
  PhoneCall,
  Kanban,
  Users,
  BookOpen,
  Layers,
  Clock,
  Monitor,
  Cpu,
  Grid3x3,
  CalendarClock,
  Wrench,
  Package,
  Code2,
  FileCode,
  FolderKanban,
  ClipboardCheck,
  Award,
  Wallet,
  Receipt,
  CreditCard,
  TrendingDown,
  UserCheck,
  Banknote,
  Briefcase,
  Building2,
  Megaphone,
  Boxes,
  Bell,
  BarChart3,
  Settings,
  GraduationCap,
  ShieldCheck,
  MessageSquare,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

export interface NavGroup {
  group: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    group: 'OVERVIEW',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: "Today's Schedule", to: '/training/sessions', icon: Calendar },
      { label: 'Timetable', to: '/timetable', icon: CalendarClock },
      { label: 'Pending Approvals', to: '/approvals', icon: CheckSquare },
    ],
  },
  {
    group: 'ADMISSION CRM',
    items: [
      { label: 'Enquiries', to: '/crm/enquiries', icon: PhoneCall },
      { label: 'Lead Pipeline', to: '/crm/pipeline', icon: Kanban },
      { label: 'Counselling', to: '/crm/counselling', icon: MessageSquare },
      { label: 'Demo Classes', to: '/crm/demos', icon: Users },
    ],
  },
  {
    group: 'STUDENT MANAGEMENT',
    items: [
      { label: 'Student Directory', to: '/students', icon: Users },
      { label: 'New Admission', to: '/students/new', icon: GraduationCap },
      { label: 'Course Enrollments', to: '/students/enrollments', icon: Layers },
    ],
  },
  {
    group: 'COURSES AND PROGRAMS',
    items: [
      { label: 'Course Catalogue', to: '/courses', icon: BookOpen },
      { label: 'Course Packages', to: '/courses/packages', icon: Package },
      { label: 'Curriculum', to: '/curriculum', icon: Layers },
      { label: 'Technical Skills', to: '/skills', icon: ShieldCheck },
    ],
  },
  {
    group: 'BATCH MANAGEMENT',
    items: [
      { label: 'Batches & Allocation', to: '/batches', icon: Users },
      { label: 'Timetable', to: '/timetable', icon: CalendarClock },
    ],
  },
  {
    group: 'COMPUTER LAB MANAGEMENT',
    items: [
      { label: 'Lab Dashboard', to: '/labs', icon: Monitor },
      { label: 'Workstation Map', to: '/labs/workstations', icon: Grid3x3 },
      { label: 'Lab Reservations', to: '/labs/reservations', icon: CalendarClock },
      { label: 'Computer Inventory', to: '/computers', icon: Cpu },
      { label: 'Software & Licenses', to: '/software', icon: Package },
      { label: 'Maintenance', to: '/maintenance', icon: Wrench },
    ],
  },
  {
    group: 'TRAINING MANAGEMENT',
    items: [
      { label: 'Theory & Practical', to: '/training/sessions', icon: Clock },
      { label: 'Attendance', to: '/attendance', icon: ClipboardCheck },
      { label: 'Practical Exercises', to: '/practicals', icon: FileCode },
      { label: 'Coding Workspace', to: '/practicals/EXR-001/workspace', icon: Code2 },
      { label: 'Technical Doubts', to: '/training/doubts', icon: MessageSquare },
    ],
  },
  {
    group: 'LEARNING MANAGEMENT',
    items: [
      { label: 'Learning Materials', to: '/learning', icon: BookOpen },
    ],
  },
  {
    group: 'PROJECT MANAGEMENT',
    items: [
      { label: 'Projects & Milestones', to: '/projects', icon: FolderKanban },
    ],
  },
  {
    group: 'TESTS AND ASSESSMENTS',
    items: [
      { label: 'Assessments', to: '/assessments', icon: ClipboardCheck },
      { label: 'Question Bank', to: '/assessments/question-bank', icon: BookOpen },
      { label: 'Published Results', to: '/assessments/results', icon: BarChart3 },
    ],
  },
  {
    group: 'CERTIFICATIONS',
    items: [
      { label: 'Certificates', to: '/certificates', icon: Award },
    ],
  },
  {
    group: 'FINANCE',
    items: [
      { label: 'Finance Dashboard', to: '/finance', icon: Wallet },
      { label: 'Fee Collection', to: '/finance/collections', icon: Receipt },
      { label: 'Installments & Dues', to: '/finance/installments', icon: CreditCard },
      { label: 'Expenses', to: '/finance/expenses', icon: TrendingDown },
    ],
  },
  {
    group: 'TRAINERS AND STAFF',
    items: [
      { label: 'Trainers & Staff', to: '/trainers', icon: UserCheck },
      { label: 'Payroll & Payslips', to: '/payroll', icon: Banknote },
    ],
  },
  {
    group: 'INTERNSHIPS AND PLACEMENTS',
    items: [
      { label: 'Placements & Drives', to: '/placements', icon: Briefcase },
      { label: 'Recruiters & Jobs', to: '/placements/recruiters', icon: Building2 },
      { label: 'Internships', to: '/internships', icon: GraduationCap },
    ],
  },
  {
    group: 'CORPORATE TRAINING',
    items: [
      { label: 'Corporate Clients', to: '/corporate-training', icon: Building2 },
    ],
  },
  {
    group: 'MARKETING AND GROWTH',
    items: [
      { label: 'Campaigns', to: '/marketing', icon: Megaphone },
    ],
  },
  {
    group: 'INVENTORY AND PROCUREMENT',
    items: [
      { label: 'Hardware Inventory', to: '/inventory', icon: Boxes },
      { label: 'Procurement & POs', to: '/procurement', icon: Package },
    ],
  },
  {
    group: 'COMMUNICATION',
    items: [
      { label: 'Announcements', to: '/communication', icon: Bell },
    ],
  },
  {
    group: 'PORTALS',
    items: [
      { label: 'Student Portal', to: '/portal/student', icon: GraduationCap },
      { label: 'Trainer Portal', to: '/portal/trainer', icon: UserCheck },
      { label: 'Lab Admin Portal', to: '/portal/lab-admin', icon: Monitor },
    ],
  },
  {
    group: 'REPORTS',
    items: [
      { label: 'Reports & Analytics', to: '/reports', icon: BarChart3 },
    ],
  },
  {
    group: 'SETTINGS',
    items: [
      { label: 'System Settings', to: '/settings', icon: Settings },
    ],
  },
];
