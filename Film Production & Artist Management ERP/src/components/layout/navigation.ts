import {
  LayoutDashboard,
  Film,
  Calendar,
  CheckSquare,
  PlusCircle,
  GitBranch,
  FileText,
  ScrollText,
  Layers,
  Users,
  Clapperboard,
  UserPlus,
  Megaphone,
  ClipboardList,
  Video,
  Star,
  UserCheck,
  Briefcase,
  HardHat,
  Building2,
  CalendarRange,
  ListChecks,
  KanbanSquare,
  FileSpreadsheet,
  MapPin,
  Sofa,
  Package,
  Shirt,
  Sparkles,
  Camera,
  Truck,
  UtensilsCrossed,
  BedDouble,
  Image,
  Scissors,
  Wand2,
  Volume2,
  Music,
  Palette,
  PackageCheck,
  Wallet,
  CreditCard,
  Receipt,
  Landmark,
  TrendingUp,
  UserCog,
  Clock,
  CalendarOff,
  Banknote,
  Store,
  BarChart3,
  Bell,
  History,
  Settings,
  HelpCircle,
  Info,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Command Centre',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: 'Production Overview', to: '/production-overview', icon: Film },
      { label: 'Master Calendar', to: '/calendar', icon: Calendar },
      { label: 'My Tasks', to: '/tasks', icon: CheckSquare },
    ],
  },
  {
    label: 'Film Projects',
    items: [
      { label: 'All Productions', to: '/productions', icon: Film },
      { label: 'New Production', to: '/productions/new', icon: PlusCircle },
      { label: 'Project Development', to: '/milestones', icon: GitBranch },
      { label: 'Project Documents', to: '/documents', icon: FileText },
    ],
  },
  {
    label: 'Script & Pre-production',
    items: [
      { label: 'Screenplays', to: '/scripts', icon: ScrollText },
      { label: 'Scene Breakdown', to: '/scenes', icon: Layers },
      { label: 'Character Breakdown', to: '/characters', icon: Users },
      { label: 'Storyboards & Shots', to: '/storyboards', icon: Clapperboard },
      { label: 'Pre-production Checklist', to: '/checklists', icon: ListChecks },
    ],
  },
  {
    label: 'Casting & Artists',
    items: [
      { label: 'Artist Directory', to: '/artists', icon: Users },
      { label: 'Register Artist', to: '/artists/new', icon: UserPlus },
      { label: 'Casting Calls', to: '/casting-calls', icon: Megaphone },
      { label: 'Casting Pipeline', to: '/casting', icon: KanbanSquare },
      { label: 'Casting Applications', to: '/applications', icon: ClipboardList },
      { label: 'Audition Management', to: '/auditions', icon: Video },
      { label: 'Character Casting', to: '/character-casting', icon: Star },
      { label: 'Artist Engagements', to: '/engagements', icon: UserCheck },
    ],
  },
  {
    label: 'Crew Management',
    items: [
      { label: 'Crew Directory', to: '/crew', icon: HardHat },
      { label: 'Departments & Assignments', to: '/crew-assignments', icon: Briefcase },
    ],
  },
  {
    label: 'Shooting Operations',
    items: [
      { label: 'Production Stripboard', to: '/stripboard', icon: KanbanSquare },
      { label: 'Shooting Schedule', to: '/shoot-schedule', icon: CalendarRange },
      { label: 'Call Sheets', to: '/call-sheets', icon: FileSpreadsheet },
      { label: 'Daily Production Reports', to: '/daily-reports', icon: ClipboardList },
      { label: 'Continuity Records', to: '/continuity', icon: Clapperboard },
    ],
  },
  {
    label: 'Locations & Art Dept',
    items: [
      { label: 'Locations & Reservations', to: '/locations', icon: MapPin },
      { label: 'Set Management', to: '/sets', icon: Sofa },
      { label: 'Props Inventory', to: '/props', icon: Package },
      { label: 'Costumes & Styling', to: '/costumes', icon: Shirt },
    ],
  },
  {
    label: 'Production Resources',
    items: [
      { label: 'Equipment & Reservations', to: '/equipment', icon: Camera },
      { label: 'Transportation', to: '/transportation', icon: Truck },
      { label: 'Catering', to: '/catering', icon: UtensilsCrossed },
      { label: 'Accommodation', to: '/accommodation', icon: BedDouble },
    ],
  },
  {
    label: 'Post-production',
    items: [
      { label: 'Media Library', to: '/media-library', icon: Image },
      { label: 'Post-production Pipeline', to: '/post-production', icon: Scissors },
      { label: 'VFX Tracker', to: '/vfx', icon: Wand2 },
      { label: 'Sound Production', to: '/sound', icon: Volume2 },
      { label: 'Music Production', to: '/music', icon: Music },
      { label: 'Colour Grading', to: '/colour-grading', icon: Palette },
      { label: 'Final Deliverables', to: '/deliverables', icon: PackageCheck },
    ],
  },
  {
    label: 'Finance',
    items: [
      { label: 'Production Budgets', to: '/budgets', icon: Wallet },
      { label: 'Artist Fees & Payments', to: '/artist-payments', icon: CreditCard },
      { label: 'Crew Payments', to: '/crew-payments', icon: Banknote },
      { label: 'Vendors & Purchase Orders', to: '/vendors', icon: Store },
      { label: 'Production Expenses', to: '/expenses', icon: Receipt },
      { label: 'Petty Cash', to: '/petty-cash', icon: Landmark },
      { label: 'Invoices & Profitability', to: '/invoices', icon: TrendingUp },
    ],
  },
  {
    label: 'Administration',
    items: [
      { label: 'Employees', to: '/employees', icon: UserCog },
      { label: 'Attendance & Leave', to: '/attendance', icon: Clock },
      { label: 'Payroll', to: '/payroll', icon: CalendarOff },
    ],
  },
  {
    label: 'Insights',
    items: [
      { label: 'Reports & Analytics', to: '/reports', icon: BarChart3 },
      { label: 'Notifications', to: '/notifications', icon: Bell },
      { label: 'Activity History', to: '/activity', icon: History },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Settings', to: '/settings', icon: Settings },
      { label: 'Help & User Guide', to: '/help', icon: HelpCircle },
      { label: 'About Software', to: '/about', icon: Info },
    ],
  },
];

export const ROUTE_TITLES: Record<string, string> = NAV_GROUPS.flatMap((g) => g.items).reduce(
  (acc, item) => {
    acc[item.to] = item.label;
    return acc;
  },
  {} as Record<string, string>
);

export { Building2, Sparkles };
