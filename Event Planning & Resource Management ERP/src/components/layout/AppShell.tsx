import { useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, Menu, X,
  Search, Plus, Bell, Sun, Moon, Settings, ShieldCheck, CheckSquare,
  CalendarDays, Radio, LayoutDashboard,
} from 'lucide-react';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { NAVIGATION_GROUPS, findNavByPath } from '@/config/navigation';
import { DEMO_ROLES, canAccessModule, type DemoRoleId } from '@/config/roles';
import { useAppStore } from '@/stores/appStore';
import { BrandLogo, PoweredByAttribution } from '@/components/ui/BrandLogo';
import { GlobalSearchModal } from './GlobalSearchModal';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';

const QUICK_CREATE = [
  { label: 'New Enquiry', path: '/leads?create=1' },
  { label: 'New Event', path: '/events?create=1' },
  { label: 'New Quotation', path: '/quotations?create=1' },
  { label: 'New Client', path: '/clients?create=1' },
  { label: 'New Task', path: '/tasks?create=1' },
  { label: 'New Resource Reservation', path: '/resources/reservations?create=1' },
  { label: 'New Purchase Order', path: '/purchase-orders?create=1' },
  { label: 'New Invoice', path: '/finance/invoices?create=1' },
  { label: 'Record Expense', path: '/finance/expenses?create=1' },
  { label: 'Record Payment', path: '/finance/client-payments?create=1' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme, setTheme, sidebarCollapsed, toggleSidebar, mobileMenuOpen, setMobileMenuOpen,
    activeBranchId, setActiveBranchId, activeRoleId, setActiveRole, activeUserName,
    setSearchOpen,
  } = useAppStore();

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    NAVIGATION_GROUPS.forEach((g) => (init[g.id] = true));
    return init;
  });
  const [quickOpen, setQuickOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const unreadCount = useLiveQuery(() => db.notifications.filter((n) => !n.isRead).count(), []) ?? 0;

  const { group: currentGroup, item: currentItem } = findNavByPath(location.pathname);

  const visibleGroups = NAVIGATION_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => canAccessModule(activeRoleId, item.moduleKey)),
  })).filter((g) => g.items.length > 0);

  const toggleGroup = (id: string) => setOpenGroups((p) => ({ ...p, [id]: !p[id] }));

  const cycleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const SidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-text select-none">
      {/* Brand header */}
      <div className={cn('flex h-16 items-center border-b border-sidebar-border px-3', sidebarCollapsed && !isMobile ? 'justify-center' : 'justify-between')}>
        <button
          type="button"
          onClick={() => {
            navigate('/dashboard');
            if (isMobile) setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 min-w-0 text-left"
        >
          <BrandLogo size="sm" surface="dark" />
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0">
              <div className="truncate font-heading text-sm font-bold text-white leading-tight">{BRAND.shortName}</div>
              <div className="truncate text-[10px] text-sidebar-muted leading-tight">Event Operations ERP</div>
            </div>
          )}
        </button>
        {isMobile && (
          <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation" className="text-sidebar-muted hover:text-white p-1">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Branch Selector */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="border-b border-sidebar-border px-3 py-2.5">
          <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">Branch</label>
          <select
            value={activeBranchId}
            onChange={(e) => setActiveBranchId(e.target.value)}
            aria-label="Select business branch"
            className="h-8 w-full rounded-md border border-sidebar-border bg-white/5 px-2 text-xs text-white focus:border-indigo-400 focus:outline-none"
          >
            <option value="ALL" className="bg-slate-900 text-white">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id} className="bg-slate-900 text-white">
                {b.name} ({b.code})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-1.5" aria-label="Main navigation">
        {visibleGroups.map((group) => {
          const isOpen = openGroups[group.id] ?? true;
          return (
            <div key={group.id}>
              {(!sidebarCollapsed || isMobile) ? (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center justify-between rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted hover:text-white"
                >
                  <span>{group.label}</span>
                  {isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                </button>
              ) : (
                <div className="my-1.5 border-t border-sidebar-border" />
              )}
              {(isOpen || (sidebarCollapsed && !isMobile)) && (
                <div className="mt-0.5 space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        title={item.label}
                        onClick={() => isMobile && setMobileMenuOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                            sidebarCollapsed && !isMobile && 'justify-center px-2',
                            isActive
                              ? 'bg-sidebar-active text-sidebar-active-text'
                              : 'text-sidebar-text hover:bg-white/5 hover:text-white',
                          )
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {(!sidebarCollapsed || isMobile) && <span className="truncate">{item.label}</span>}
                        {(!sidebarCollapsed || isMobile) && item.path === '/notifications' && unreadCount > 0 && (
                          <span className="ml-auto rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                            {unreadCount}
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

      {/* Footer */}
      <div className="border-t border-sidebar-border p-3 space-y-2">
        {canAccessModule(activeRoleId, 'settings') && (
          <NavLink
            to="/settings"
            onClick={() => isMobile && setMobileMenuOpen(false)}
            className={cn(
              'flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-sidebar-text hover:bg-white/5 hover:text-white',
              sidebarCollapsed && !isMobile && 'justify-center',
            )}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {(!sidebarCollapsed || isMobile) && <span>Software Settings</span>}
          </NavLink>
        )}
        {(!sidebarCollapsed || isMobile) && <PoweredByAttribution light />}
      </div>
    </div>
  );

  const activeBranchName =
    activeBranchId === 'ALL'
      ? 'All Branches'
      : branches.find((b) => b.id === activeBranchId)?.name || 'Coimbatore HQ';

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:flex-col transition-all duration-200 border-r border-sidebar-border',
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[264px]',
        )}
      >
        {SidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-elevated">
            {SidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col transition-all duration-200',
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[264px]',
        )}
      >
        {/* Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 sm:px-5 backdrop-blur-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-border text-foreground hover:bg-secondary lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
              className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-btn text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>

            <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
              <span className="truncate">{currentGroup?.label || 'Operations'}</span>
              <span>/</span>
              <span className="truncate font-semibold text-foreground">{currentItem?.label || 'Dashboard'}</span>
            </div>

            <span className="hidden xl:inline-flex items-center rounded-full border border-border bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {activeBranchName}
            </span>
          </div>

          {/* Header actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Search button */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-btn border border-border bg-secondary/50 px-2.5 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
              aria-label="Global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search…</span>
              <kbd className="hidden lg:inline rounded border border-border bg-card px-1 text-[10px] font-mono">⌘K</kbd>
            </button>

            {/* Quick Create */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setQuickOpen((v) => !v);
                  setRoleOpen(false);
                }}
                className="inline-flex h-9 items-center gap-1 rounded-btn bg-primary px-2.5 sm:px-3 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Create</span>
              </button>
              {quickOpen && (
                <div
                  className="absolute right-0 z-40 mt-1.5 w-56 rounded-card border border-border bg-popover p-1.5 shadow-elevated"
                  onMouseLeave={() => setQuickOpen(false)}
                >
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Quick Create</div>
                  {QUICK_CREATE.map((qc) => (
                    <button
                      key={qc.path}
                      type="button"
                      onClick={() => {
                        setQuickOpen(false);
                        navigate(qc.path);
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-foreground hover:bg-secondary"
                    >
                      <Plus className="h-3 w-3 text-primary" />
                      {qc.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <span className="hidden 2xl:inline text-xs text-muted-foreground tabular-nums px-1">
              {formatDate(new Date().toISOString())}
            </span>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-btn border border-border text-foreground hover:bg-secondary"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-slate-950">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={cycleTheme}
              aria-label="Toggle light or dark theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-border text-foreground hover:bg-secondary"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setRoleOpen((v) => !v);
                  setQuickOpen(false);
                }}
                className="flex h-9 items-center gap-2 rounded-btn border border-border bg-card px-2 hover:bg-secondary"
                aria-label="Demo role and profile menu"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                  {activeUserName.split(' ').map((w) => w[0]).join('').slice(0, 2)}
                </div>
                <div className="hidden md:block text-left leading-none">
                  <div className="text-[11px] font-semibold text-foreground">{activeUserName.split(' ')[0]}</div>
                  <div className="text-[10px] text-muted-foreground">{DEMO_ROLES[activeRoleId].label}</div>
                </div>
                <ChevronDown className="hidden md:block h-3 w-3 text-muted-foreground" />
              </button>
              {roleOpen && (
                <div
                  className="absolute right-0 z-40 mt-1.5 w-72 rounded-card border border-border bg-popover p-2 shadow-elevated"
                  onMouseLeave={() => setRoleOpen(false)}
                >
                  <div className="border-b border-border px-2 pb-2 mb-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      <ShieldCheck className="h-3.5 w-3.5" /> Demo Role Switcher
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Simulated frontend permissions only — not production authentication.
                    </p>
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-0.5">
                    {(Object.keys(DEMO_ROLES) as DemoRoleId[]).map((rId) => {
                      const r = DEMO_ROLES[rId];
                      const active = rId === activeRoleId;
                      return (
                        <button
                          key={rId}
                          type="button"
                          onClick={() => {
                            setActiveRole(rId);
                            setRoleOpen(false);
                          }}
                          className={cn(
                            'w-full rounded-md px-2.5 py-1.5 text-left transition-colors',
                            active ? 'bg-primary/10 text-primary' : 'hover:bg-secondary text-foreground',
                          )}
                        >
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span>{r.label}</span>
                            {active && <span className="text-[10px] font-bold">ACTIVE</span>}
                          </div>
                          <div className="text-[10px] text-muted-foreground line-clamp-1">{r.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Compact demo disclosure banner */}
        <div className="border-b border-amber-200/70 bg-amber-50/70 px-4 py-1 text-center text-[11px] text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200 no-print">
          {BRAND.demoNotice}
        </div>

        {/* Page Content */}
        <main className="flex-1 p-3 sm:p-5 lg:p-7 pb-20 lg:pb-8 min-w-0">
          {children}
        </main>

        {/* Mobile Bottom Shortcuts */}
        <nav className="fixed bottom-0 inset-x-0 z-20 flex h-14 items-center justify-around border-t border-border bg-card lg:hidden no-print">
          <NavLink to="/dashboard" className={({ isActive }) => cn('flex flex-col items-center gap-0.5 text-[10px]', isActive ? 'text-primary font-semibold' : 'text-muted-foreground')}>
            <LayoutDashboard className="h-4 w-4" /> Dashboard
          </NavLink>
          <NavLink to="/tasks" className={({ isActive }) => cn('flex flex-col items-center gap-0.5 text-[10px]', isActive ? 'text-primary font-semibold' : 'text-muted-foreground')}>
            <CheckSquare className="h-4 w-4" /> My Tasks
          </NavLink>
          <NavLink to="/event-calendar" className={({ isActive }) => cn('flex flex-col items-center gap-0.5 text-[10px]', isActive ? 'text-primary font-semibold' : 'text-muted-foreground')}>
            <CalendarDays className="h-4 w-4" /> Calendar
          </NavLink>
          <NavLink to="/live-event" className={({ isActive }) => cn('flex flex-col items-center gap-0.5 text-[10px]', isActive ? 'text-primary font-semibold' : 'text-muted-foreground')}>
            <Radio className="h-4 w-4" /> Live Ops
          </NavLink>
        </nav>
      </div>

      <GlobalSearchModal />
    </div>
  );
}
