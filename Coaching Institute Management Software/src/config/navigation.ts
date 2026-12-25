import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Calendar,
  CheckSquare,
  UserPlus,
  Kanban,
  PhoneCall,
  CalendarClock,
  Presentation,
  Users,
  IdCard,
  RefreshCw,
  BookOpen,
  Layers,
  ListTree,
  Clock,
  ClipboardCheck,
  FileSpreadsheet,
  NotebookPen,
  HelpCircle,
  FolderOpen,
  PlayCircle,
  Database,
  Award,
  TrendingUp,
  IndianRupee,
  Receipt,
  CreditCard,
  Percent,
  Wallet,
  GraduationCap,
  Banknote,
  Megaphone,
  Share2,
  Bell,
  Package,
  Truck,
  Building2,
  LifeBuoy,
  FileBadge,
  Sparkles,
  BarChart3,
  Settings,
  UserCircle,
  ShieldCheck,
  FileText,
  DoorOpen,
} from 'lucide-react';
import type { AppModule } from '@/config/roles';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  module: AppModule;
}

export interface NavGroup {
  title: string;
  module: AppModule;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    module: 'overview',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, module: 'overview' },
      { label: 'Calendar & Schedule', to: '/calendar', icon: Calendar, module: 'overview' },
      { label: 'Pending Approvals', to: '/approvals', icon: CheckSquare, module: 'approvals' },
    ],
  },
  {
    title: 'Admission CRM',
    module: 'crm',
    items: [
      { label: 'Enquiries', to: '/crm/enquiries', icon: UserPlus, module: 'crm' },
      { label: 'Lead Pipeline', to: '/crm/pipeline', icon: Kanban, module: 'crm' },
      { label: 'Counselling', to: '/crm/counselling', icon: CalendarClock, module: 'crm' },
      { label: 'Follow-ups', to: '/crm/follow-ups', icon: PhoneCall, module: 'crm' },
      { label: 'Demo Classes', to: '/crm/demo-classes', icon: Presentation, module: 'crm' },
    ],
  },
  {
    title: 'Students',
    module: 'students',
    items: [
      { label: 'Student Directory', to: '/students', icon: Users, module: 'students' },
      { label: 'New Admission', to: '/students/new', icon: UserPlus, module: 'students' },
      { label: 'ID Cards', to: '/students/id-cards', icon: IdCard, module: 'students' },
      { label: 'Renewals & Alumni', to: '/students/renewals', icon: RefreshCw, module: 'students' },
    ],
  },
  {
    title: 'Courses & Batches',
    module: 'courses',
    items: [
      { label: 'Course Catalogue', to: '/courses', icon: BookOpen, module: 'courses' },
      { label: 'Packages & Fees', to: '/courses/packages', icon: Layers, module: 'courses' },
      { label: 'Subjects & Syllabus', to: '/courses/syllabus', icon: ListTree, module: 'courses' },
      { label: 'Batches & Waiting List', to: '/batches', icon: Layers, module: 'batches' },
      { label: 'Classrooms', to: '/batches/classrooms', icon: DoorOpen, module: 'batches' },
      { label: 'Timetable', to: '/timetable', icon: Clock, module: 'batches' },
    ],
  },
  {
    title: 'Academics & LMS',
    module: 'academics',
    items: [
      { label: 'Daily Attendance', to: '/attendance', icon: ClipboardCheck, module: 'attendance' },
      { label: 'Attendance Register', to: '/attendance/register', icon: FileSpreadsheet, module: 'attendance' },
      { label: 'Class Sessions', to: '/academics/sessions', icon: Clock, module: 'academics' },
      { label: 'Assignments', to: '/academics/assignments', icon: NotebookPen, module: 'academics' },
      { label: 'Doubt Clearing', to: '/academics/doubts', icon: HelpCircle, module: 'academics' },
      { label: 'Study Materials', to: '/learning/materials', icon: FolderOpen, module: 'learning' },
      { label: 'Learning Modules', to: '/learning/modules', icon: PlayCircle, module: 'learning' },
    ],
  },
  {
    title: 'Tests & Performance',
    module: 'exams',
    items: [
      { label: 'Exam Dashboard', to: '/exams', icon: Award, module: 'exams' },
      { label: 'Question Bank', to: '/exams/question-bank', icon: Database, module: 'exams' },
      { label: 'Test Builder & Series', to: '/exams/tests', icon: FileText, module: 'exams' },
      { label: 'Results & Ranks', to: '/exams/results', icon: Award, module: 'exams' },
      { label: 'Performance Analytics', to: '/performance', icon: TrendingUp, module: 'performance' },
    ],
  },
  {
    title: 'Fees & Finance',
    module: 'finance',
    items: [
      { label: 'Finance Dashboard', to: '/finance', icon: IndianRupee, module: 'finance' },
      { label: 'Fee Collection', to: '/finance/collections', icon: CreditCard, module: 'finance' },
      { label: 'Invoices & Receipts', to: '/finance/invoices', icon: Receipt, module: 'finance' },
      { label: 'Fee Structures', to: '/finance/fee-structures', icon: Layers, module: 'finance' },
      { label: 'Discounts & Refunds', to: '/finance/discounts', icon: Percent, module: 'finance' },
      { label: 'Expenses & Cashbook', to: '/finance/expenses', icon: Wallet, module: 'finance' },
    ],
  },
  {
    title: 'Staff & Growth',
    module: 'faculty',
    items: [
      { label: 'Faculty & Staff', to: '/faculty', icon: GraduationCap, module: 'faculty' },
      { label: 'Payroll', to: '/payroll', icon: Banknote, module: 'faculty' },
      { label: 'Marketing Campaigns', to: '/marketing', icon: Megaphone, module: 'marketing' },
      { label: 'Referrals', to: '/marketing/referrals', icon: Share2, module: 'marketing' },
      { label: 'Communication', to: '/communication', icon: Bell, module: 'communication' },
    ],
  },
  {
    title: 'Operations',
    module: 'services',
    items: [
      { label: 'Inventory & Stock', to: '/inventory', icon: Package, module: 'inventory' },
      { label: 'Vendors & Purchases', to: '/inventory/vendors', icon: Truck, module: 'inventory' },
      { label: 'Hostel & Rooms', to: '/hostel', icon: Building2, module: 'hostel' },
      { label: 'Support Tickets', to: '/support', icon: LifeBuoy, module: 'services' },
      { label: 'Certificates', to: '/services/certificates', icon: FileBadge, module: 'services' },
      { label: 'Events & Workshops', to: '/services/events', icon: Sparkles, module: 'services' },
    ],
  },
  {
    title: 'Reports & Portals',
    module: 'reports',
    items: [
      { label: 'Report Centre', to: '/reports', icon: BarChart3, module: 'reports' },
      { label: 'Student Portal', to: '/portal/student', icon: UserCircle, module: 'overview' },
      { label: 'Faculty Portal', to: '/portal/faculty', icon: GraduationCap, module: 'overview' },
      { label: 'Counsellor Portal', to: '/portal/counsellor', icon: PhoneCall, module: 'overview' },
      { label: 'Parent Portal', to: '/portal/parent', icon: ShieldCheck, module: 'overview' },
      { label: 'Settings', to: '/settings', icon: Settings, module: 'settings' },
    ],
  },
];
