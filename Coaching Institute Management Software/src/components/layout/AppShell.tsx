import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sun,
  UserCog,
  X,
} from 'lucide-react';
import * as Popover from '@radix-ui/react-popover';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { NAV_GROUPS } from '@/config/navigation';
import { ROLES, ROLE_MAP, canAccessModule } from '@/config/roles';
import { useAppStore } from '@/store/appStore';
import { Logo } from '@/components/common/Logo';
import { DeveloperCredit } from '@/components/common/DeveloperCredit';
import { GlobalSearchDialog } from '@/components/layout/GlobalSearchDialog';
import { cn } from '@/utils/cn';
import { toInitials } from '@/utils/format';

export function AppShell() {
  const {
    activeRole,
    activeBranchId,
    academicSession,
    theme,
    sidebarCollapsed,
    mobileMenuOpen,
    setActiveRole,
    setActiveBranchId,
    setTheme,
    toggleSidebar,
    setMobileMenuOpen,
    setGlobalSearchOpen,
  } = useAppStore();

  const navigate = useNavigate();
  const location = useLocation();
  const roleDef = ROLE_MAP[activeRole];

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const notifications = useLiveQuery(() => db.notifications.reverse().limit(12).toArray(), []) ?? [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(NAV_GROUPS.map((g) => [g.title, true]))
  );

  // Sync dark theme class on document root
  useEffect(() => {
    const root = document.documentElement;
    const apply = (dark: boolean) => root.classList.toggle('dark', dark);
    if (theme === 'dark') apply(true);
    else if (theme === 'light') apply(false);
    else {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches);
      const handler = (e: MediaQueryListEvent) => apply(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, [theme]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  const visibleGroups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => {
      if (item.to === '/hostel' && settings && !settings.hostelEnabled) return false;
      return canAccessModule(activeRole, item.module);
    }),
  })).filter((g) => g.items.length > 0);

  const toggleGroup = (title: string) =>
    setExpandedGroups((prev) => ({ ...prev, [title]: !prev[title] }));

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    await Promise.all(unread.map((n) => db.notifications.update(n.id, { read: true })));
  };

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col bg-[var(--sidebar)]">
      {/* Brand header */}
      <div className={cn('flex h-14 shrink-0 items-center border-b border-[var(--border-color)] px-3', collapsed ? 'justify-center' : 'justify-between')}>
        <button
          onClick={() => navigate(roleDef.defaultRoute)}
          className="flex min-w-0 cursor-pointer items-center gap-2.5 text-left"
        >
          <Logo size="sm" />
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-extrabold leading-tight text-[var(--text-primary)]">
                {BRAND.shortName}
              </div>
              <div className="truncate text-[10px] font-medium text-[var(--text-secondary)]">
                {settings?.instituteShortName ?? 'Poeage Aspire'}
              </div>
            </div>
          )}
        </button>
        {!collapsed && (
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg)] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Primary navigation">
        {visibleGroups.map((group) => {
          const isOpen = collapsed || expandedGroups[group.title] !== false;
          return (
            <div key={group.title} className="mb-3">
              {!collapsed && (
                <button
                  onClick={() => toggleGroup(group.title)}
                  className="mb-1 flex w-full cursor-pointer items-center justify-between px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <span>{group.title}</span>
                  {isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                </button>
              )}
              {isOpen && (
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-colors',
                            collapsed && 'justify-center px-0 py-2',
                            isActive
                              ? 'bg-[var(--primary)]/12 text-[var(--primary)] font-semibold'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg)] hover:text-[var(--text-primary)]'
                          )
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer user + developer credit */}
      <div className="shrink-0 border-t border-[var(--border-color)] p-3">
        {!collapsed && (
          <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-[var(--bg)] p-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[11px] font-bold text-[var(--primary-foreground)]">
              {toInitials(roleDef.demoUserName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {roleDef.demoUserName}
              </div>
              <div className="truncate text-[10px] text-[var(--text-secondary)]">
                {roleDef.shortName} • Demo
              </div>
            </div>
          </div>
        )}
        <DeveloperCredit compact={collapsed} />
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--bg)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print hidden h-full shrink-0 border-r border-[var(--border-color)] transition-all duration-200 lg:block',
          sidebarCollapsed ? 'w-16' : 'w-60'
        )}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/45" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 h-full w-64 border-r border-[var(--border-color)] shadow-2xl">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="no-print flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--surface)] px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg)] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              onClick={toggleSidebar}
              className="hidden cursor-pointer rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg)] lg:block"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>

            {/* Branch Selector */}
            <select
              value={activeBranchId}
              onChange={(e) => setActiveBranchId(e.target.value)}
              aria-label="Select branch"
              className="h-8 max-w-[160px] rounded-lg border border-[var(--border-color)] bg-[var(--bg)] px-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none sm:max-w-[200px]"
            >
              <option value="all">All Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <span className="hidden rounded-md bg-[var(--primary)]/10 px-2 py-1 text-[11px] font-semibold text-[var(--primary)] xl:inline-flex">
              AY {academicSession}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Global Search Trigger */}
            <button
              onClick={() => setGlobalSearchOpen(true)}
              className="flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg)] px-2.5 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--primary)]/50 hover:text-[var(--text-primary)]"
              aria-label="Global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search…</span>
              <kbd className="hidden rounded border border-[var(--border-color)] bg-[var(--surface)] px-1 text-[10px] font-mono md:inline">
                Ctrl K
              </kbd>
            </button>

            {/* Quick Create */}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  className="flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-[var(--primary)] px-2.5 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-92"
                  aria-label="Quick create"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Quick Add</span>
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content align="end" sideOffset={6} className="z-50 min-w-[180px] rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-1.5 shadow-xl">
                  {[
                    { label: 'New Enquiry', to: '/crm/enquiries' },
                    { label: 'New Student Admission', to: '/students/new' },
                    { label: 'Collect Fee', to: '/finance/collections' },
                    { label: 'Mark Attendance', to: '/attendance' },
                    { label: 'Create Test / Quiz', to: '/exams/tests' },
                  ].map((act) => (
                    <DropdownMenu.Item
                      key={act.to}
                      onSelect={() => navigate(act.to)}
                      className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] outline-none hover:bg-[var(--bg)]"
                    >
                      {act.label}
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            {/* Notifications */}
            <Popover.Root>
              <Popover.Trigger asChild>
                <button
                  className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg)] text-[var(--text-primary)] hover:border-[var(--primary)]/50"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F97360] px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content align="end" sideOffset={6} className="z-50 w-80 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-display text-xs font-bold text-[var(--text-primary)]">Notifications</span>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="cursor-pointer text-[11px] font-medium text-[var(--primary)] hover:underline">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-64 space-y-1.5 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          db.notifications.update(n.id, { read: true });
                          if (n.link) navigate(n.link);
                        }}
                        className={cn(
                          'w-full cursor-pointer rounded-lg border p-2 text-left transition-colors hover:bg-[var(--bg)]',
                          n.read ? 'border-transparent opacity-75' : 'border-[var(--primary)]/20 bg-[var(--primary)]/5'
                        )}
                      >
                        <div className="text-xs font-semibold text-[var(--text-primary)]">{n.title}</div>
                        <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{n.message}</div>
                      </button>
                    ))}
                  </div>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>

            {/* Theme toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg)] text-[var(--text-primary)] hover:border-[var(--primary)]/50"
              aria-label="Toggle dark mode"
              title="Toggle light/dark mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Demo Role Switcher */}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg)] px-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--primary)]/50">
                  <UserCog className="h-3.5 w-3.5 text-[var(--primary)]" />
                  <span className="hidden max-w-[100px] truncate md:inline">{roleDef.shortName}</span>
                  <ChevronDown className="h-3 w-3 opacity-60" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content align="end" sideOffset={6} className="z-50 max-h-80 w-64 overflow-y-auto rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-1.5 shadow-2xl">
                  <div className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Switch Demo Role (17)
                  </div>
                  {ROLES.map((r) => (
                    <DropdownMenu.Item
                      key={r.id}
                      onSelect={() => {
                        setActiveRole(r.id);
                        navigate(r.defaultRoute);
                      }}
                      className={cn(
                        'cursor-pointer rounded-lg px-2.5 py-1.5 text-left outline-none hover:bg-[var(--bg)]',
                        r.id === activeRole && 'bg-[var(--primary)]/12 text-[var(--primary)]'
                      )}
                    >
                      <div className="text-xs font-semibold">{r.name}</div>
                      <div className="text-[10px] text-[var(--text-secondary)]">{r.demoUserName} • {r.scope} scope</div>
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>

        {/* Main Scrollable Workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-5 lg:p-6">
          <div className="mx-auto max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>

      <GlobalSearchDialog />
    </div>
  );
}
