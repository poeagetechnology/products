import { type ReactNode, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Plus,
  Search,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { NAV_SECTIONS, findNavItemByPath } from '@/config/navigation';
import { ROLE_LIST, ROLES, hasPermission, type RoleId } from '@/config/roles';
import { BRAND } from '@/config/brand';
import { useAppStore, type ReportingPeriod } from '@/stores/appStore';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { GlobalSearch } from '@/components/navigation/GlobalSearch';
import { cn } from '@/lib/utils';

export function AppShell({ children }: { children: ReactNode }) {
  const {
    theme,
    sidebarCollapsed,
    mobileMenuOpen,
    selectedBranchId,
    simulatedRole,
    simulatedStaffName,
    reportingPeriod,
    setTheme,
    toggleSidebar,
    setMobileMenuOpen,
    setSelectedBranchId,
    setSimulatedRole,
    setReportingPeriod,
    setCommandOpen,
  } = useAppStore();

  const location = useLocation();
  const navigate = useNavigate();

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const unreadCount = useLiveQuery(
    () => db.notifications.filter((n) => !n.read && !n.dismissed).count(),
    []
  ) ?? 0;

  // Apply theme class to document element
  useEffect(() => {
    const root = document.documentElement;
    const resolveDark = () =>
      theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', resolveDark());
  }, [theme]);

  // Close mobile menu on navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  const currentNav = findNavItemByPath(location.pathname);

  const renderNavContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground select-none">
      {/* Brand header */}
      <div className="h-[60px] px-3.5 flex items-center justify-between border-b border-sidebar-border shrink-0">
        <NavLink to="/" className="min-w-0 text-white hover:opacity-95 transition-opacity">
          <BrandLogo compact={collapsed} />
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-sidebar-muted hover:text-white hover:bg-sidebar-active"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable navigation sections */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4" aria-label="Main navigation">
        {NAV_SECTIONS.map((section) => {
          const visibleItems = section.items.filter(
            (item) => !item.permission || hasPermission(simulatedRole, item.permission)
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={section.title}>
              {!collapsed && (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-[0.08em] text-sidebar-muted/80 uppercase">
                  {section.title}
                </div>
              )}
              <ul className="space-y-0.5">
                {visibleItems.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[12.5px] font-medium transition-colors duration-150',
                          collapsed && 'justify-center px-0',
                          isActive
                            ? 'bg-sidebar-active text-white shadow-sm'
                            : 'text-sidebar-foreground/85 hover:bg-sidebar-active/55 hover:text-white'
                        )
                      }
                    >
                      <item.icon className="h-4 w-4 shrink-0 opacity-90" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Footer attribution & collapse button */}
      <div className="p-3 border-t border-sidebar-border shrink-0 space-y-2">
        {!collapsed && <DeveloperCredit light />}
        <button
          type="button"
          onClick={toggleSidebar}
          className="hidden lg:flex w-full items-center justify-center gap-1.5 h-8 rounded-md text-[12px] text-sidebar-muted hover:text-white hover:bg-sidebar-active transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <><ChevronLeft className="h-4 w-4" /><span>Collapse</span></>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop collapsible sidebar */}
      <aside
        className={cn(
          'hidden lg:block fixed inset-y-0 left-0 z-30 transition-[width] duration-200 border-r border-sidebar-border no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]'
        )}
      >
        {renderNavContent(sidebarCollapsed)}
      </aside>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full shadow-elevated z-10">
            {renderNavContent(false)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-[margin] duration-200',
          sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[264px]'
        )}
      >
        {/* Sticky header */}
        <header className="sticky top-0 z-20 h-[60px] bg-card/95 backdrop-blur border-b border-border px-3 sm:px-5 flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-md border border-border hover:bg-surface"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0 hidden sm:block">
              <div className="text-[11px] text-muted-foreground leading-none truncate">
                {currentNav?.section ?? 'OVERVIEW'}
              </div>
              <div className="text-[13.5px] font-semibold text-foreground leading-tight mt-0.5 truncate">
                {currentNav?.label ?? 'Dashboard'}
              </div>
            </div>

            <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25 shrink-0">
              {BRAND.demoBadge}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-md border border-border bg-background hover:bg-surface text-[12.5px] text-muted-foreground transition-colors"
              aria-label="Open global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search…</span>
              <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-code rounded bg-surface border border-border">
                Ctrl K
              </kbd>
            </button>

            {/* Branch Selector */}
            <div className="hidden md:flex items-center relative">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                aria-label="Select dealership branch"
                className="h-9 pl-8 pr-3 rounded-md border border-border bg-background text-[12.5px] font-medium focus:outline-none focus:ring-2 focus:ring-ring/40 max-w-[175px]"
              >
                <option value="all">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.shortName}
                  </option>
                ))}
              </select>
            </div>

            {/* Period Selector */}
            <select
              value={reportingPeriod}
              onChange={(e) => setReportingPeriod(e.target.value as ReportingPeriod)}
              aria-label="Select reporting period"
              className="hidden xl:block h-9 px-2.5 rounded-md border border-border bg-background text-[12.5px] font-medium focus:outline-none focus:ring-2 focus:ring-ring/40"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="120d">Last 120 Days</option>
              <option value="all">All Time</option>
            </select>

            {/* Quick Create */}
            <button
              type="button"
              onClick={() => navigate('/leads')}
              className="hidden sm:inline-flex items-center gap-1 h-9 px-3 rounded-md bg-primary hover:bg-primary-hover text-primary-foreground text-[12.5px] font-medium transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">New Lead</span>
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative h-9 w-9 inline-flex items-center justify-center rounded-md border border-border bg-background hover:bg-surface transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Simulated Role Switcher */}
            <div className="hidden sm:flex items-center relative">
              <Shield className="h-3.5 w-3.5 text-primary absolute left-2.5 pointer-events-none" />
              <select
                value={simulatedRole}
                onChange={(e) => setSimulatedRole(e.target.value as RoleId)}
                aria-label="Simulate operational role"
                title={`Active simulated user: ${simulatedStaffName} (${ROLES[simulatedRole].label})`}
                className="h-9 pl-8 pr-2.5 rounded-md border border-border bg-background text-[12.5px] font-medium focus:outline-none focus:ring-2 focus:ring-ring/40 max-w-[155px]"
              >
                {ROLE_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-border bg-background hover:bg-surface transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>

        {/* Subtle Footer */}
        <footer className="border-t border-border bg-card/50 px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted-foreground no-print">
          <span>
            {BRAND.shortName} • {BRAND.demoNotice.split('.')[0]}. Fictional local data only.
          </span>
          <DeveloperCredit />
        </footer>
      </div>

      <GlobalSearch />
    </div>
  );
}
