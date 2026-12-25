import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  Bell,
  Boxes,
  Briefcase,
  Building2,
  Camera,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  FolderOpen,
  HardHat,
  IndianRupee,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sun,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { BRANDING } from '../../config/branding';
import { NAVIGATION, type NavItem } from '../../config/navigation';
import { canAccessModule, getRole, ROLES, type RoleKey } from '../../config/permissions';
import { db } from '../../database/db';
import { computeInventoryBalances } from '../../services/business/calculations';
import { useAppStore } from '../../stores/appStore';
import { cn } from '../../utils/cn';
import { GlobalSearchModal } from './GlobalSearchModal';
import { QuickCreateModal } from './QuickCreateModal';

const GROUP_ICONS: Record<string, typeof LayoutDashboard> = {
  LayoutDashboard,
  Building2,
  ClipboardList,
  TrendingUp,
  HardHat,
  Wallet,
  Briefcase,
  Boxes,
  ShoppingCart,
  Truck,
  IndianRupee,
  ShieldCheck,
  FolderOpen,
  Users,
  BarChart3,
  Settings,
};

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const location = useLocation();
  const {
    activeRole,
    activeSiteId,
    activeDate,
    theme,
    sidebarCollapsed,
    mobileSidebarOpen,
    setActiveRole,
    setActiveSiteId,
    setActiveDate,
    setTheme,
    toggleSidebarCollapsed,
    setMobileSidebarOpen,
    setGlobalSearchOpen,
    setQuickCreateOpen,
  } = useAppStore();

  const role = getRole(activeRole);
  const [expandedGroups, setExpandedGroups] = useState<string[]>([
    'overview',
    'sites',
    'planning',
    'labour',
    'materials',
  ]);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Live operational counts for sidebar badges
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const stockTx = useLiveQuery(() => db.stockTransactions.toArray(), []) ?? [];
  const materialRequests = useLiveQuery(() => db.materialRequests.toArray(), []) ?? [];
  const issues = useLiveQuery(() => db.siteIssues.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const safety = useLiveQuery(() => db.safetyRecords.toArray(), []) ?? [];
  const activities = useLiveQuery(() => db.workActivities.toArray(), []) ?? [];
  const notifications = useLiveQuery(() => db.notifications.toArray(), []) ?? [];

  const badges = useMemo(() => {
    const inv = computeInventoryBalances(stockTx);
    let lowStock = 0;
    for (const row of inv.values()) {
      const mat = materials.find((m) => m.id === row.materialId);
      if (mat && row.closingQty <= mat.reorderLevel) lowStock++;
    }
    return {
      lowStock,
      pendingRequests: materialRequests.filter((r) => r.status === 'submitted' || r.status === 'purchase_required').length,
      openIssues: issues.filter((i) => i.status === 'open' || i.status === 'in_progress').length,
      pendingAttendance: attendance.filter((a) => a.approvalStatus === 'submitted').length,
      openSafety: safety.filter((s) => s.recordType === 'observation' && s.status !== 'closed').length,
      delayedActivities: activities.filter((a) => a.status === 'delayed' || a.status === 'blocked').length,
      unreadNotifications: notifications.filter((n) => !n.read).length,
    };
  }, [stockTx, materials, materialRequests, issues, attendance, safety, activities, notifications]);

  const activeSite = useMemo(
    () => sites.find((s) => s.id === activeSiteId),
    [sites, activeSiteId],
  );

  // Auto-expand active route's navigation group
  useEffect(() => {
    const match = NAVIGATION.find((g) =>
      g.items.some((item) => location.pathname === item.path || location.pathname.startsWith(item.path + '/')),
    );
    if (match && !expandedGroups.includes(match.id)) {
      setExpandedGroups((prev) => [...prev, match.id]);
    }
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id],
    );
  };

  const currentPageLabel = useMemo(() => {
    for (const g of NAVIGATION) {
      for (const item of g.items) {
        if (location.pathname === item.path) return { group: g.title, page: item.label };
      }
    }
    const seg = location.pathname.split('/').filter(Boolean);
    return {
      group: seg[0]?.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Overview',
      page: seg[1]?.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Operations',
    };
  }, [location.pathname]);

  const visibleNavigation = useMemo(
    () =>
      NAVIGATION.map((g) => ({
        ...g,
        items: g.items.filter((item) => canAccessModule(activeRole, item.module)),
      })).filter((g) => g.items.length > 0),
    [activeRole],
  );

  const renderBadge = (item: NavItem) => {
    if (!item.badgeKey) return null;
    const count = badges[item.badgeKey];
    if (!count) return null;
    return (
      <span className="ml-auto rounded-full bg-orange-500/90 px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
        {count > 99 ? '99+' : count}
      </span>
    );
  };

  const sidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col bg-[var(--poeage-sidebar-bg)] text-[var(--poeage-sidebar-text)]">
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between gap-2 border-b border-[var(--poeage-sidebar-border)] px-3">
          <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <img
              src={BRANDING.localLogoUrl}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = BRANDING.remoteLogoUrl;
              }}
              alt="Poeage"
              className="h-8 w-8 shrink-0 rounded-md bg-white object-contain p-0.5"
            />
            {!collapsed && (
              <div className="min-w-0 leading-tight">
                <p className="truncate font-heading text-sm font-bold text-white">
                  Poeage Civil Site
                </p>
                <p className="truncate text-[10px] text-[var(--poeage-sidebar-muted)]">
                  Site, Labour &amp; Materials
                </p>
              </div>
            )}
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="rounded p-1 text-[var(--poeage-sidebar-muted)] hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Active Site Indicator */}
        {!collapsed && (
          <div className="border-b border-[var(--poeage-sidebar-border)] px-3 py-2 bg-black/15">
            <p className="text-[10px] uppercase tracking-wider text-[var(--poeage-sidebar-muted)]">
              Active Site Scope
            </p>
            <p className="truncate text-xs font-semibold text-teal-300 mt-0.5">
              {activeSite ? activeSite.name : `All Sites (${sites.length})`}
            </p>
          </div>
        )}

        {/* Nav Groups */}
        <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-1" aria-label="Main Navigation">
          {visibleNavigation.map((group) => {
            const Icon = GROUP_ICONS[group.icon] ?? LayoutDashboard;
            const isExpanded = expandedGroups.includes(group.id);
            const hasActive = group.items.some((i) => location.pathname === i.path);
            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() => (collapsed ? setMobileSidebarOpen(false) : toggleGroup(group.id))}
                  title={collapsed ? group.title : undefined}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors',
                    hasActive
                      ? 'bg-white/10 text-white'
                      : 'text-[var(--poeage-sidebar-text)] hover:bg-white/5',
                    collapsed && 'justify-center px-0',
                  )}
                >
                  <Icon className={cn('h-4 w-4 shrink-0', hasActive ? 'text-teal-300' : 'text-[var(--poeage-sidebar-muted)]')} />
                  {!collapsed && (
                    <>
                      <span className="truncate flex-1 text-left">{group.title}</span>
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5 text-[var(--poeage-sidebar-muted)]" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-[var(--poeage-sidebar-muted)]" />
                      )}
                    </>
                  )}
                </button>
                {!collapsed && isExpanded && (
                  <div className="mt-0.5 ml-3 space-y-0.5 border-l border-[var(--poeage-sidebar-border)] pl-2.5">
                    {group.items.map((item) => (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === '/sites' || item.path === '/labour' || item.path === '/materials' || item.path === '/contractors' || item.path === '/equipment' || item.path === '/documents' || item.path === '/clients' || item.path === '/reports'}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px] transition-colors',
                            isActive
                              ? 'bg-[var(--poeage-sidebar-active)] font-semibold text-white'
                              : 'text-[var(--poeage-sidebar-muted)] hover:bg-white/5 hover:text-white',
                          )
                        }
                      >
                        <span className="truncate">{item.label}</span>
                        {renderBadge(item)}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer branding + collapse button */}
        <div className="border-t border-[var(--poeage-sidebar-border)] p-2.5 space-y-2">
          {!collapsed && (
            <div className="px-1 text-[11px] leading-snug">
              <p className="text-[var(--poeage-sidebar-muted)]">{BRANDING.poweredByText}</p>
              <p className="text-[var(--poeage-sidebar-muted)] mt-0.5">
                {BRANDING.developerCreditPrefix}
                <a
                  href={BRANDING.officialWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold poeage-gradient-text hover:underline"
                >
                  {BRANDING.developerCreditLinkText}
                </a>
              </p>
            </div>
          )}
          {!isMobile && (
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-white/5 py-1.5 text-xs text-[var(--poeage-sidebar-muted)] hover:bg-white/10 hover:text-white transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4" />
                  <span>Collapse</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-bg">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-[width] duration-200 border-r border-border no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[252px]',
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-slate-950/60 no-print"
          onClick={() => setMobileSidebarOpen(false)}
        >
          <aside className="w-[268px] h-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-surface px-3 sm:px-4 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="rounded-md p-1.5 text-text-secondary hover:bg-surface-muted lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 leading-tight">
              <p className="hidden sm:block text-[10px] font-medium uppercase tracking-wider text-text-secondary">
                {currentPageLabel.group}
              </p>
              <p className="truncate font-heading text-sm font-bold text-text">
                {currentPageLabel.page}
              </p>
            </div>
          </div>

          {/* Center / Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Global Site Selector */}
            <select
              value={activeSiteId}
              onChange={(e) => setActiveSiteId(e.target.value)}
              aria-label="Global site selector"
              className="max-w-[140px] sm:max-w-[200px] rounded-md border border-border bg-surface-muted px-2 py-1.5 text-xs font-medium text-text focus:border-primary focus:outline-none"
            >
              <option value="all">All Sites ({sites.length})</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            {/* Date Selector */}
            <input
              type="date"
              value={activeDate}
              onChange={(e) => setActiveDate(e.target.value)}
              aria-label="Active operational date"
              className="hidden md:block rounded-md border border-border bg-surface-muted px-2 py-1.5 text-xs text-text focus:border-primary focus:outline-none"
            />

            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-muted px-2.5 py-1.5 text-xs text-text-secondary hover:text-text hover:border-primary/40"
              title="Global search (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Search</span>
              <kbd className="hidden xl:inline rounded bg-surface px-1 py-0.5 text-[10px] border border-border">
                ⌘K
              </kbd>
            </button>

            {/* Quick Create */}
            <button
              type="button"
              onClick={() => setQuickCreateOpen(true)}
              className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark dark:text-slate-950"
              title="Quick create"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quick</span>
            </button>

            {/* Notifications */}
            <Link
              to="/notifications"
              className="relative rounded-md p-1.5 text-text-secondary hover:bg-surface-muted hover:text-text"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              {badges.unreadNotifications > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                  {badges.unreadNotifications}
                </span>
              )}
            </Link>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="rounded-md p-1.5 text-text-secondary hover:bg-surface-muted hover:text-text"
              title="Toggle light/dark mode"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Demo Role Switcher */}
            <div className="hidden md:flex items-center gap-1.5 rounded-md border border-border bg-surface-muted px-2 py-1">
              <img
                src={BRANDING.localLogoUrl}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = BRANDING.remoteLogoUrl;
                }}
                alt=""
                className="h-5 w-5 rounded bg-white object-contain p-0.5"
              />
              <select
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as RoleKey)}
                aria-label="Demo role switcher"
                className="max-w-[140px] bg-transparent text-xs font-medium text-text focus:outline-none"
                title={`Demo Session: ${role.userName} (${role.designation})`}
              >
                {ROLES.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-5 pb-20 lg:pb-6 blueprint-grid print-full">
          <div className="mx-auto max-w-[1600px]">{children}</div>
        </main>

        {/* Mobile Field Quick-Action Dock */}
        <nav
          className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-border bg-surface py-1.5 lg:hidden no-print"
          aria-label="Mobile field shortcuts"
        >
          {[
            { to: '/labour/attendance', icon: ClipboardCheck, label: 'Attend.' },
            { to: '/materials/requests', icon: Boxes, label: 'Materials' },
            { to: '/progress/daily-reports', icon: ClipboardList, label: 'DPR' },
            { to: '/finance/expenses', icon: IndianRupee, label: 'Expenses' },
            { to: '/progress/photos', icon: Camera, label: 'Photos' },
          ].map((m) => (
            <NavLink
              key={m.to}
              to={m.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium rounded-md',
                  isActive ? 'text-primary' : 'text-text-secondary',
                )
              }
            >
              <m.icon className="h-4 w-4" />
              <span>{m.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <GlobalSearchModal />
      <QuickCreateModal />
    </div>
  );
}
