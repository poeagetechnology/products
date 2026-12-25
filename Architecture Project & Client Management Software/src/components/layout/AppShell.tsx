import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  Compass,
  FileSignature,
  FolderOpen,
  HardHat,
  IndianRupee,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { BRANDING } from '@/config/branding';
import { NAVIGATION_GROUPS } from '@/config/navigation';
import { getRoleById, ROLES, type RoleId } from '@/config/permissions';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, Select } from '@/components/ui/primitives';
import { cn } from '@/utils/format';
import { CommandSearchModal } from './CommandSearchModal';

const ICONS: Record<string, React.ReactNode> = {
  LayoutDashboard: <LayoutDashboard className="h-4 w-4 shrink-0" />,
  Users: <Users className="h-4 w-4 shrink-0" />,
  FileSignature: <FileSignature className="h-4 w-4 shrink-0" />,
  Building2: <Building2 className="h-4 w-4 shrink-0" />,
  Compass: <Compass className="h-4 w-4 shrink-0" />,
  PenTool: <PenTool className="h-4 w-4 shrink-0" />,
  Layers: <Layers className="h-4 w-4 shrink-0" />,
  Network: <Network className="h-4 w-4 shrink-0" />,
  ShieldCheck: <ShieldCheck className="h-4 w-4 shrink-0" />,
  Briefcase: <Briefcase className="h-4 w-4 shrink-0" />,
  HardHat: <HardHat className="h-4 w-4 shrink-0" />,
  UserCog: <UserCog className="h-4 w-4 shrink-0" />,
  IndianRupee: <IndianRupee className="h-4 w-4 shrink-0" />,
  FolderOpen: <FolderOpen className="h-4 w-4 shrink-0" />,
  BarChart3: <BarChart3 className="h-4 w-4 shrink-0" />,
  Settings: <Settings className="h-4 w-4 shrink-0" />,
};

const QUICK_CREATE_ITEMS = [
  { label: 'New Enquiry', path: '/enquiries' },
  { label: 'New Client', path: '/clients' },
  { label: 'Fee Estimator', path: '/fee-estimator' },
  { label: 'New Proposal', path: '/proposals' },
  { label: 'New Project', path: '/projects' },
  { label: 'Add Drawing', path: '/drawings' },
  { label: 'New Transmittal', path: '/transmittals' },
  { label: 'Create RFI', path: '/construction/rfis' },
  { label: 'Site Observation', path: '/construction/site-observations' },
  { label: 'Create Fee Invoice', path: '/finance/invoices' },
  { label: 'Record Payment', path: '/finance/payments' },
  { label: 'Record Timesheet', path: '/team/timesheets' },
];

export const AppShell: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    activeRole,
    activeUserName,
    activeBranchId,
    activeProjectId,
    theme,
    sidebarCollapsed,
    mobileSidebarOpen,
    quickCreateOpen,
    setActiveRole,
    setActiveBranchId,
    setActiveProjectId,
    setTheme,
    toggleSidebar,
    setMobileSidebarOpen,
    setCommandOpen,
    setQuickCreateOpen,
  } = useAppStore();

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    overview: true,
    crm: true,
    projects: true,
    design: false,
    drawings: false,
  });

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const unreadNotifs = useLiveQuery(() => db.notifications.filter((n) => !n.isRead && !n.isDismissed).count(), []) ?? 0;
  const openRfis = useLiveQuery(() => db.rfis.where('status').anyOf(['Open', 'Assigned']).count(), []) ?? 0;
  const pendingApprovals = useLiveQuery(() => db.approvalRequests.where('status').anyOf(['Requested', 'Under review']).count(), []) ?? 0;
  const openIssues = useLiveQuery(() => db.coordinationIssues.where('status').anyOf(['Open', 'Assigned']).count(), []) ?? 0;

  const badgeCounts: Record<string, number> = {
    rfis: openRfis,
    approvals: pendingApprovals,
    issues: openIssues,
  };

  const roleDef = getRoleById(activeRole);
  const visibleGroups = roleDef.allowedNavGroups
    ? NAVIGATION_GROUPS.filter((g) => roleDef.allowedNavGroups!.includes(g.id))
    : NAVIGATION_GROUPS;

  // Apply theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', prefersDark);
    }
  }, [theme]);

  // Ctrl/Cmd + K global search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setCommandOpen]);

  // Auto-expand active route's group
  useEffect(() => {
    for (const g of NAVIGATION_GROUPS) {
      if (g.items.some((i) => location.pathname === i.path || location.pathname.startsWith(i.path + '/'))) {
        setExpandedGroups((prev) => ({ ...prev, [g.id]: true }));
        break;
      }
    }
    setMobileSidebarOpen(false);
  }, [location.pathname, setMobileSidebarOpen]);

  const activeNavLabel =
    NAVIGATION_GROUPS.flatMap((g) => g.items).find((i) => location.pathname === i.path)?.label ??
    BRANDING.shortName;

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderSidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full bg-[var(--sidebar-bg)] text-[var(--sidebar-fg)] border-r border-[var(--sidebar-border)]">
        {/* Brand */}
        <div className={cn('flex items-center gap-2.5 px-3 h-14 border-b border-[var(--sidebar-border)] shrink-0', collapsed && 'justify-center px-2')}>
          <img
            src={BRANDING.logoUrl}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = BRANDING.fallbackLogoUrl;
            }}
            alt="Poeage Logo"
            className="h-8 w-8 rounded object-contain bg-white/95 p-0.5 shrink-0"
          />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold tracking-tight text-white font-display truncate">
                {BRANDING.shortName}
              </div>
              <div className="text-[10px] text-[var(--sidebar-muted)] truncate">
                {BRANDING.poweredBy}
              </div>
            </div>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="p-1 text-[var(--sidebar-muted)] hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-1">
          {visibleGroups.map((group) => {
            const isExpanded = Boolean(expandedGroups[group.id]);
            const hasActive = group.items.some(
              (i) => location.pathname === i.path || location.pathname.startsWith(i.path + '/'),
            );
            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (collapsed) {
                      navigate(group.items[0].path);
                    } else {
                      toggleGroup(group.id);
                    }
                  }}
                  title={collapsed ? group.label : undefined}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer',
                    hasActive
                      ? 'bg-[var(--sidebar-active)] text-white'
                      : 'text-[var(--sidebar-muted)] hover:bg-white/5 hover:text-white',
                    collapsed && 'justify-center px-0',
                  )}
                >
                  {ICONS[group.icon]}
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-left truncate">{group.label}</span>
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                      )}
                    </>
                  )}
                </button>
                {!collapsed && isExpanded && (
                  <div className="mt-0.5 ml-3 pl-3 border-l border-white/10 space-y-0.5">
                    {group.items.map((item) => {
                      const badge = item.badgeKey ? badgeCounts[item.badgeKey] : 0;
                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          end={item.path === '/projects' || item.path === '/drawings' || item.path === '/finance' || item.path === '/construction' || item.path === '/tenders' || item.path === '/consultants' || item.path === '/reports'}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center justify-between gap-2 px-2 py-1.5 rounded text-[12px] transition-colors',
                              isActive
                                ? 'bg-[#b85c38] text-white font-medium'
                                : 'text-[var(--sidebar-muted)] hover:text-white hover:bg-white/5',
                            )
                          }
                        >
                          <span className="truncate">{item.label}</span>
                          {badge > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-white/15 text-white tabular-nums">
                              {badge}
                            </span>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer branding */}
        <div className={cn('px-3 py-2.5 border-t border-[var(--sidebar-border)] shrink-0', collapsed && 'px-2 text-center')}>
          {!collapsed ? (
            <div className="space-y-1">
              <div className="text-[10px] text-[var(--sidebar-muted)]">{BRANDING.poweredBy}</div>
              <div className="text-[11px] text-[var(--sidebar-fg)]">
                {BRANDING.craftedByPrefix}
                <a
                  href={BRANDING.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="poeage-gradient-text hover:underline"
                >
                  {BRANDING.developerName}
                </a>
              </div>
            </div>
          ) : (
            <a
              href={BRANDING.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="poeage-gradient-text text-[10px]"
              title={`${BRANDING.craftedByPrefix}${BRANDING.developerName}`}
            >
              LO
            </a>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-all duration-200 h-full',
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]',
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[272px] h-full shrink-0">{renderSidebarContent(true)}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Header */}
        <header className="h-14 shrink-0 bg-[var(--surface)] border-b border-[var(--border)] px-3 sm:px-4 flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </Button>
            <div className="min-w-0 hidden sm:block">
              <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {activeNavLabel}
              </div>
              <div className="text-[10px] text-[var(--text-secondary)] truncate font-mono-tech">
                {roleDef.name} · {activeUserName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden md:flex items-center gap-2 h-8 px-2.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer w-48 xl:w-64"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="flex-1 text-left truncate">Search practice...</span>
              <kbd className="text-[10px] font-mono-tech px-1 py-0.5 rounded bg-[var(--surface)] border border-[var(--border)]">
                Ctrl K
              </kbd>
            </button>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setCommandOpen(true)}
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </Button>

            {/* Branch Selector */}
            <Select
              value={activeBranchId}
              onChange={(e) => setActiveBranchId(e.target.value)}
              className="hidden xl:block h-8 text-xs w-36"
              aria-label="Select branch"
            >
              <option value="all">All Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.city}
                </option>
              ))}
            </Select>

            {/* Global Project Selector */}
            <Select
              value={activeProjectId}
              onChange={(e) => setActiveProjectId(e.target.value)}
              className="hidden sm:block h-8 text-xs w-40 xl:w-48"
              aria-label="Global project selector"
            >
              <option value="all">All Projects ({projects.length})</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.projectCode} · {p.name}
                </option>
              ))}
            </Select>

            {/* Quick Create */}
            <div className="relative">
              <Button
                variant="accent"
                size="sm"
                onClick={() => setQuickCreateOpen(!quickCreateOpen)}
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Create</span>
              </Button>
              {quickCreateOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setQuickCreateOpen(false)} />
                  <div className="absolute right-0 mt-1.5 z-50 w-52 rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-xl py-1">
                    <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Quick Create
                    </div>
                    {QUICK_CREATE_ITEMS.map((it) => (
                      <button
                        key={it.label}
                        type="button"
                        onClick={() => {
                          setQuickCreateOpen(false);
                          navigate(it.path);
                        }}
                        className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-alt)] cursor-pointer"
                      >
                        {it.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Calendar shortcut */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/planning/calendar')}
              title="Practice Calendar"
              aria-label="Calendar"
            >
              <Calendar className="h-4 w-4" />
            </Button>

            {/* Notifications */}
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => navigate('/notifications')}
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#b54545] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifs > 9 ? '9+' : unreadNotifs}
                </span>
              )}
            </Button>

            {/* Theme toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              title="Toggle light/dark mode"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {/* Demo Role Switcher */}
            <Select
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as RoleId)}
              className="h-8 text-xs w-28 sm:w-36 border-[#b85c38]/40"
              aria-label="Switch demo role"
              title="Simulated Demo Role Switcher"
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.shortLabel}
                </option>
              ))}
            </Select>
          </div>
        </header>

        {/* External Viewer Notice */}
        {roleDef.isExternal && (
          <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-1.5 text-[11px] text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2 no-print">
            <span>
              Viewing as <strong>{roleDef.name}</strong> (simulated read-only / scoped external role — internal cost rates and profitability are hidden).
            </span>
            <Badge variant="accent">Demo Role</Badge>
          </div>
        )}

        {/* Main Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-5">
          <Outlet />
          <footer className="mt-8 pt-4 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)] no-print">
            <div className="flex items-center gap-2">
              <span>{BRANDING.fullName}</span>
              <span>·</span>
              <span>{BRANDING.poweredBy}</span>
            </div>
            <div>
              {BRANDING.craftedByPrefix}
              <a
                href={BRANDING.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="poeage-gradient-text hover:underline"
              >
                {BRANDING.developerName}
              </a>
            </div>
          </footer>
        </main>
      </div>

      <CommandSearchModal />
    </div>
  );
};
