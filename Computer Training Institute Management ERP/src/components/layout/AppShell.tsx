import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ChevronDown,
  ChevronRight,
  Menu,
  Moon,
  Sun,
  Search,
  Bell,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  UserCog,
  Building2,
  X,
} from 'lucide-react';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { NAV_GROUPS } from '@/config/navigation';
import { ROLES, getRole, type RoleId } from '@/config/roles';
import { useAppStore } from '@/store/useAppStore';
import { DeveloperCredit } from '@/components/common/DeveloperCredit';
import { GlobalSearch } from '@/components/common/GlobalSearch';
import { cn } from '@/utils/format';

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    activeRoleId,
    activeBranchId,
    activeSessionId,
    theme,
    sidebarCollapsed,
    mobileMenuOpen,
    setActiveRole,
    setActiveBranch,
    setActiveSession,
    setTheme,
    toggleSidebar,
    setMobileMenuOpen,
    setSearchOpen,
  } = useAppStore();

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.academicSessions.toArray(), []) ?? [];
  const pendingApprovals = useLiveQuery(
    () => db.approvals.where('status').equals('Pending').count(),
    []
  ) ?? 0;

  const activeRole = getRole(activeRoleId);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(NAV_GROUPS.map((g) => [g.group, true]))
  );
  const [quickOpen, setQuickOpen] = useState(false);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setQuickOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  const toggleGroup = (name: string) =>
    setOpenGroups((prev) => ({ ...prev, [name]: !prev[name] }));

  const visibleNav = NAV_GROUPS.filter((g) => activeRole.visibleGroups.includes(g.group));

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[var(--bg-sidebar)] text-[var(--sidebar-text)]">
      {/* Brand header */}
      <div className="flex h-15 items-center justify-between border-b border-white/10 px-3.5">
        <Link to="/dashboard" className="flex min-w-0 items-center gap-2.5">
          <img
            src={BRAND.logoUrl}
            alt="Poeage Logo"
            className="h-8 w-8 shrink-0 rounded-md bg-white/10 object-contain p-0.5"
          />
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0 leading-tight">
              <p className="font-heading truncate text-sm font-bold text-white">
                {BRAND.shortName}
              </p>
              <p className="truncate text-[10px] text-sky-300/90">Training ERP • DEMO</p>
            </div>
          )}
        </Link>
        {isMobile && (
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="rounded p-1 text-slate-300 hover:bg-white/10"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1.5" aria-label="Primary navigation">
        {visibleNav.map((group) => {
          const isOpen = openGroups[group.group] ?? true;
          return (
            <div key={group.group}>
              {(!sidebarCollapsed || isMobile) && (
                <button
                  onClick={() => toggleGroup(group.group)}
                  className="flex w-full items-center justify-between rounded px-2 py-1 text-[10px] font-semibold tracking-wider text-slate-400 hover:text-slate-200"
                >
                  <span className="truncate">{group.group}</span>
                  {isOpen ? (
                    <ChevronDown className="h-3 w-3 shrink-0" />
                  ) : (
                    <ChevronRight className="h-3 w-3 shrink-0" />
                  )}
                </button>
              )}
              {(isOpen || (sidebarCollapsed && !isMobile)) && (
                <div className="mt-0.5 space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active =
                      location.pathname === item.to ||
                      (item.to !== '/dashboard' &&
                        item.to !== '/labs' &&
                        item.to !== '/finance' &&
                        item.to !== '/assessments' &&
                        item.to !== '/placements' &&
                        location.pathname.startsWith(item.to + '/'));
                    return (
                      <Link
                        key={`${group.group}-${item.to}-${item.label}`}
                        to={item.to}
                        title={sidebarCollapsed && !isMobile ? item.label : undefined}
                        className={cn(
                          'flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors',
                          active
                            ? 'bg-[var(--sidebar-active)] text-sky-300'
                            : 'text-slate-300 hover:bg-[var(--sidebar-hover)] hover:text-white',
                          sidebarCollapsed && !isMobile && 'justify-center px-0'
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {(!sidebarCollapsed || isMobile) && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Active user + developer credit */}
      <div className="border-t border-white/10 p-3 space-y-2">
        {(!sidebarCollapsed || isMobile) && (
          <div className="rounded-lg bg-white/5 px-2.5 py-2">
            <p className="truncate text-xs font-semibold text-white">{activeRole.userName}</p>
            <p className="truncate text-[10px] text-sky-300">{activeRole.name} (Demo)</p>
          </div>
        )}
        <div className={cn('flex items-center', sidebarCollapsed && !isMobile ? 'justify-center' : 'justify-between')}>
          <DeveloperCredit variant="sidebar" compact={sidebarCollapsed && !isMobile} />
        </div>
      </div>
    </div>
  );

  const cycleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  return (
    <div className="flex min-h-screen w-full bg-[var(--bg-app)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print sticky top-0 hidden h-screen shrink-0 transition-all duration-200 lg:block',
          sidebarCollapsed ? 'w-16' : 'w-64'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-10 w-72 shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 flex h-15 items-center justify-between gap-2 border-b bg-[var(--bg-surface)] px-3 sm:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              onClick={toggleSidebar}
              className="hidden rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] lg:flex"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4.5 w-4.5" />
              ) : (
                <PanelLeftClose className="h-4.5 w-4.5" />
              )}
            </button>

            {/* Global Search Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-lg border bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:border-blue-400 sm:w-56 md:w-64"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden truncate sm:inline">Search ERP...</span>
              <kbd className="ml-auto hidden rounded border bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Branch Selector */}
            <div className="hidden items-center gap-1 rounded-lg border bg-[var(--bg-elevated)] px-2 py-1 md:flex">
              <Building2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <select
                value={activeBranchId}
                onChange={(e) => setActiveBranch(e.target.value)}
                aria-label="Select branch"
                className="bg-transparent text-xs font-medium text-[var(--text-primary)] focus:outline-none"
              >
                <option value="ALL">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.city}
                  </option>
                ))}
              </select>
            </div>

            {/* Session Selector */}
            <select
              value={activeSessionId}
              onChange={(e) => setActiveSession(e.target.value)}
              aria-label="Select academic session"
              className="hidden rounded-lg border bg-[var(--bg-elevated)] px-2 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none xl:block"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  Session {s.name}
                </option>
              ))}
            </select>

            {/* Role Switcher */}
            <div className="flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/70 px-2 py-1 dark:border-blue-900 dark:bg-blue-950/40">
              <UserCog className="h-3.5 w-3.5 shrink-0 text-blue-700 dark:text-sky-300" />
              <select
                value={activeRoleId}
                onChange={(e) => {
                  const id = e.target.value as RoleId;
                  setActiveRole(id);
                  navigate(getRole(id).defaultRoute);
                }}
                aria-label="Switch demonstration role"
                className="max-w-[120px] sm:max-w-[160px] bg-transparent text-xs font-semibold text-blue-800 dark:text-sky-200 focus:outline-none"
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id} className="text-slate-900">
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Create */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => setQuickOpen((o) => !o)}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Quick</span>
              </button>
              {quickOpen && (
                <div className="surface-card absolute right-0 mt-1.5 w-48 p-1.5 shadow-xl z-40">
                  {[
                    ['Add Enquiry', '/crm/enquiries'],
                    ['New Admission', '/students/new'],
                    ['Reserve Lab', '/labs/reservations'],
                    ['Raise Ticket', '/maintenance'],
                    ['Collect Fee', '/finance/collections'],
                    ['Coding Practice', '/practicals/EXR-001/workspace'],
                  ].map(([label, to]) => (
                    <Link
                      key={to}
                      to={to}
                      onClick={() => setQuickOpen(false)}
                      className="block rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications / Approvals */}
            <Link
              to="/approvals"
              className="relative rounded-lg border bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              title="Pending Approvals & Notifications"
            >
              <Bell className="h-4 w-4" />
              {pendingApprovals > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {pendingApprovals}
                </span>
              )}
            </Link>

            {/* Theme Toggle */}
            <button
              onClick={cycleTheme}
              className="rounded-lg border bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Toggle theme"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-5 lg:p-6 max-w-full overflow-x-hidden">
          {children}
        </main>

        {/* Subtle footer */}
        <footer className="no-print flex flex-wrap items-center justify-between gap-2 border-t bg-[var(--bg-surface)] px-5 py-2.5 text-[11px] text-[var(--text-secondary)]">
          <span>
            {BRAND.demoInstitute.name} • Academic Session 2026–2027 • Local IndexedDB Demo Mode
          </span>
          <DeveloperCredit variant="footer" />
        </footer>
      </div>

      <GlobalSearch />
    </div>
  );
}
