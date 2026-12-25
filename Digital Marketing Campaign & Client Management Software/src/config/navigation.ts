import {
  LayoutDashboard,
  UserPlus,
  Kanban,
  Building2,
  Users,
  Package,
  FileText,
  FileSignature,
  Palette,
  ClipboardList,
  Compass,
  Briefcase,
  Megaphone,
  CalendarRange,
  Target,
  Wallet,
  Lightbulb,
  FilePenLine,
  Image,
  Video,
  PenTool,
  FolderOpen,
  CalendarDays,
  Send,
  CheckCircle2,
  RefreshCcw,
  Radio,
  Layers,
  Sparkles,
  BarChart3,
  Gauge,
  FlaskConical,
  Contact,
  TrendingUp,
  Share2,
  Search,
  KeyRound,
  Globe,
  Mail,
  Star,
  CheckSquare,
  Workflow,
  UsersRound,
  CalendarClock,
  Clock,
  UserCheck,
  Award,
  ListChecks,
  Repeat,
  FileBarChart,
  RotateCcw,
  LifeBuoy,
  ReceiptIndianRupee,
  FileSpreadsheet,
  CreditCard,
  AlertCircle,
  WalletCards,
  Store,
  Banknote,
  Calculator,
  PieChart,
  LineChart,
  Bell,
  Files,
  History,
  Settings,
  Info,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  badgeKey?: 'pendingApprovals' | 'openLeads' | 'overdueInvoices' | 'unreadNotifications' | 'revisionRequests';
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'business_development',
    label: 'Business Development',
    items: [
      { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { id: 'leads', label: 'Leads & Enquiries', path: '/leads', icon: UserPlus, badgeKey: 'openLeads' },
      { id: 'sales-pipeline', label: 'Sales Pipeline', path: '/sales-pipeline', icon: Kanban },
      { id: 'clients', label: 'Clients', path: '/clients', icon: Building2 },
      { id: 'client-contacts', label: 'Client Contacts', path: '/client-contacts', icon: Users },
      { id: 'service-packages', label: 'Service Packages', path: '/service-packages', icon: Package },
      { id: 'proposals', label: 'Proposals & Quotations', path: '/proposals', icon: FileText },
      { id: 'agreements', label: 'Service Agreements', path: '/agreements', icon: FileSignature },
    ],
  },
  {
    id: 'client_campaign',
    label: 'Client & Campaign Management',
    items: [
      { id: 'brand-profiles', label: 'Client Brand Profiles', path: '/brand-profiles', icon: Palette },
      { id: 'marketing-briefs', label: 'Marketing Briefs', path: '/marketing-briefs', icon: ClipboardList },
      { id: 'strategy', label: 'Marketing Strategy', path: '/strategy', icon: Compass },
      { id: 'campaign-portfolio', label: 'Campaign Portfolio', path: '/campaign-portfolio', icon: Briefcase },
      { id: 'campaigns', label: 'Campaigns', path: '/campaigns', icon: Megaphone },
      { id: 'campaign-calendar', label: 'Campaign Calendar', path: '/campaign-calendar', icon: CalendarRange },
      { id: 'audiences', label: 'Audience Planning', path: '/audiences', icon: Target },
      { id: 'budgets', label: 'Budget Planning', path: '/budgets', icon: Wallet },
    ],
  },
  {
    id: 'content_creative',
    label: 'Content & Creative Studio',
    items: [
      { id: 'content-ideas', label: 'Content Ideas', path: '/content-ideas', icon: Lightbulb },
      { id: 'creative-briefs', label: 'Creative Briefs', path: '/creative-briefs', icon: FilePenLine },
      { id: 'design-production', label: 'Poster & Design Production', path: '/design-production', icon: Image },
      { id: 'video-production', label: 'Video & Reel Production', path: '/video-production', icon: Video },
      { id: 'content-writing', label: 'Content Writing', path: '/content-writing', icon: PenTool },
      { id: 'creative-library', label: 'Creative Asset Library', path: '/creative-library', icon: FolderOpen },
      { id: 'content-calendar', label: 'Content Calendar', path: '/content-calendar', icon: CalendarDays },
      { id: 'publishing-schedule', label: 'Publishing Schedule', path: '/publishing-schedule', icon: Send },
      { id: 'approvals', label: 'Client Approvals', path: '/approvals', icon: CheckCircle2, badgeKey: 'pendingApprovals' },
      { id: 'revisions', label: 'Revision Requests', path: '/revisions', icon: RefreshCcw, badgeKey: 'revisionRequests' },
    ],
  },
  {
    id: 'digital_advertising',
    label: 'Digital Advertising',
    items: [
      { id: 'paid-campaigns', label: 'Paid Media Campaigns', path: '/paid-campaigns', icon: Radio },
      { id: 'ad-groups', label: 'Ad Groups & Ad Sets', path: '/ad-groups', icon: Layers },
      { id: 'advertisements', label: 'Advertisement Creatives', path: '/advertisements', icon: Sparkles },
      { id: 'performance', label: 'Advertisement Performance', path: '/performance', icon: BarChart3 },
      { id: 'budget-pacing', label: 'Budget Pacing', path: '/budget-pacing', icon: Gauge },
      { id: 'experiments', label: 'Campaign Experiments', path: '/experiments', icon: FlaskConical },
      { id: 'campaign-leads', label: 'Lead Management', path: '/campaign-leads', icon: Contact },
      { id: 'conversions', label: 'Conversion Tracking', path: '/conversions', icon: TrendingUp },
    ],
  },
  {
    id: 'organic_marketing',
    label: 'Organic Marketing',
    items: [
      { id: 'social-performance', label: 'Social Media Performance', path: '/social-performance', icon: Share2 },
      { id: 'seo-projects', label: 'SEO Projects', path: '/seo-projects', icon: Search },
      { id: 'keywords', label: 'Keyword Tracking', path: '/keywords', icon: KeyRound },
      { id: 'website-analytics', label: 'Website Analytics', path: '/website-analytics', icon: Globe },
      { id: 'email-planning', label: 'Email Campaign Planning', path: '/email-planning', icon: Mail },
      { id: 'influencers', label: 'Influencer Collaborations', path: '/influencers', icon: Star },
    ],
  },
  {
    id: 'team_operations',
    label: 'Team Operations',
    items: [
      { id: 'tasks', label: 'Projects & Tasks', path: '/tasks', icon: CheckSquare },
      { id: 'production-pipeline', label: 'Production Pipeline', path: '/production-pipeline', icon: Workflow },
      { id: 'team', label: 'Team Members', path: '/team', icon: UsersRound },
      { id: 'resources', label: 'Resource Allocation', path: '/resources', icon: CalendarClock },
      { id: 'timesheets', label: 'Timesheets', path: '/timesheets', icon: Clock },
      { id: 'attendance', label: 'Attendance', path: '/attendance', icon: UserCheck },
      { id: 'employee-performance', label: 'Employee Performance', path: '/employee-performance', icon: Award },
    ],
  },
  {
    id: 'client_services',
    label: 'Client Services',
    items: [
      { id: 'monthly-deliverables', label: 'Monthly Deliverables', path: '/monthly-deliverables', icon: ListChecks },
      { id: 'retainers', label: 'Service Retainers', path: '/retainers', icon: Repeat },
      { id: 'client-reports', label: 'Client Reports', path: '/client-reports', icon: FileBarChart },
      { id: 'renewals', label: 'Renewal Management', path: '/renewals', icon: RotateCcw },
      { id: 'client-support', label: 'Client Support Requests', path: '/client-support', icon: LifeBuoy },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
    items: [
      { id: 'ad-spend', label: 'Advertising Spend Ledger', path: '/ad-spend', icon: ReceiptIndianRupee },
      { id: 'invoices', label: 'Invoices', path: '/invoices', icon: FileSpreadsheet, badgeKey: 'overdueInvoices' },
      { id: 'payments', label: 'Client Payments', path: '/payments', icon: CreditCard },
      { id: 'collections', label: 'Outstanding Collections', path: '/collections', icon: AlertCircle },
      { id: 'expenses', label: 'Agency Expenses', path: '/expenses', icon: WalletCards },
      { id: 'vendors', label: 'Vendors', path: '/vendors', icon: Store },
      { id: 'vendor-payments', label: 'Vendor Payments', path: '/vendor-payments', icon: Banknote },
      { id: 'campaign-costing', label: 'Campaign Costing', path: '/campaign-costing', icon: Calculator },
      { id: 'profitability', label: 'Client Profitability', path: '/profitability', icon: PieChart },
    ],
  },
  {
    id: 'business_intelligence',
    label: 'Business Intelligence',
    items: [
      { id: 'reports', label: 'Reports & Analytics', path: '/reports', icon: LineChart },
      { id: 'notifications', label: 'Notifications', path: '/notifications', icon: Bell, badgeKey: 'unreadNotifications' },
      { id: 'documents', label: 'Documents', path: '/documents', icon: Files },
      { id: 'activity', label: 'Activity History', path: '/activity', icon: History },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      { id: 'settings', label: 'Settings', path: '/settings', icon: Settings },
      { id: 'about', label: 'About Poeage GrowthDesk', path: '/about', icon: Info },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export function findNavItemByPath(pathname: string): { group?: NavGroup; item?: NavItem } {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (pathname === item.path || pathname.startsWith(`${item.path}/`)) {
        return { group, item };
      }
    }
  }
  return {};
}
