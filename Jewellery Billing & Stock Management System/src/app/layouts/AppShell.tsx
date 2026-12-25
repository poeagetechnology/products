import React, { useEffect, useMemo } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  Sun,
  Moon,
  Plus,
  Building2,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { db } from '@/database/db';
import { NAVIGATION, FLAT_NAV_ITEMS } from '@/config/navigation';
import { ROLES, hasPermission } from '@/config/roles';
import { BRAND } from '@/config/brand';
import { useUIStore } from '@/stores/uiStore';
import { cn } from '@/utils/cn';
import { formatINR } from '@/utils/format';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';
import { CommandPalette } from '@/components/navigation/CommandPalette';
import { Badge, Button } from '@/components/ui/primitives';

export const AppShell: React.FC = () => {
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    selectedBranchId,
    setSelectedBranchId,
    activeRoleId,
    activeUserName,
    setActiveRole,
    setCommandPaletteOpen,
  } = useUIStore();

  const location = useLocation();
  const navigate = useNavigate();

  // Apply theme class to document element
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  const branches = useLiveQuery(() => db.branches.toArray(), [], []);
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const activeRates = useLiveQuery(
    () => db.metalRates.filter((r) => r.isActive).toArray(),
    [],
    []
  );
  const unreadNotifCount = useLiveQuery(
    () => db.notifications.filter((n) => !n.read && !n.dismissed).count(),
    [],
    0
  );
  const readyRepairsCount = useLiveQuery(
    () => db.repairOrders.filter((r) => r.status === 'READY_FOR_COLLECTION').count(),
    [],
    0
  );

  const rate22k = useMemo(
    () => activeRates.find((r) => r.purityId === 'pur-g22'),
    [activeRates]
  );
  const rate24k = useMemo(
    () => activeRates.find((r) => r.purityId === 'pur-g24'),
    [activeRates]
  );

  const currentNav = useMemo(() => {
    return (
      FLAT_NAV_ITEMS.find((i) =>
        i.to === '/' ? location.pathname === '/' : location.pathname.startsWith(i.to)
      ) ?? FLAT_NAV_ITEMS[0]
    );
  }, [location.pathname]);

  const filteredNavGroups = useMemo(() => {
    const savingsOn = settings?.enableSavingsPlanModule ?? true;
    return NAVIGATION.map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (item.requiresSavingsModule && !savingsOn) return false;
        if (item.permission && !hasPermission(activeRoleId, item.permission, settings?.customRolePermissions)) {
          return false;
        }
        return true;
      }),
    })).filter((g) => g.items.length > 0);
  }, [activeRoleId, settings]);

  const activeRole = ROLES.find((r) => r.id === activeRoleId) ?? ROLES[0];

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand Header */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-white/10 px-4',
          collapsed ? 'justify-center px-2' : 'justify-between'
        )}
      >
        <BrandLogo size={collapsed ? 'sm' : 'md'} showText={!collapsed} inverted />
        {!collapsed && (
          <button
            onClick={toggleSidebar}
            className="hidden lg:inline-flex rounded-md p-1.5 text-sidebar-muted hover:bg-white/10 hover:text-white transition-colors"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5" aria-label="Main navigation">
        {filteredNavGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-sidebar-muted">
                {group.label}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const badgeVal =
                  item.badgeKey === 'notifications'
                    ? unreadNotifCount
                    : item.badgeKey === 'repairs'
                      ? readyRepairsCount
                      : 0;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                        collapsed && 'justify-center px-2',
                        isActive
                          ? 'bg-sidebar-active text-white shadow-sm ring-1 ring-gold/30'
                          : 'text-sidebar-foreground/85 hover:bg-white/5 hover:text-white'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0 transition-colors',
                            isActive ? 'text-gold-muted' : 'text-sidebar-muted group-hover:text-white'
                          )}
                        />
                        {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                        {!collapsed && badgeVal > 0 && (
                          <span className="ml-auto rounded-full bg-gold/25 px-1.5 py-0.5 text-[10px] font-semibold text-gold-muted tabular-nums">
                            {badgeVal}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="shrink-0 border-t border-white/10 p-3">
        {collapsed ? (
          <button
            onClick={toggleSidebar}
            className="hidden lg:flex w-full items-center justify-center rounded-md p-1.5 text-sidebar-muted hover:bg-white/10 hover:text-white"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        ) : (
          <div className="flex flex-col gap-1.5 px-1">
            <div className="flex items-center justify-between text-[11px] text-sidebar-muted">
              <span>v1.0 Enterprise Demo</span>
              <span className="text-gold-muted font-medium">Local DB</span>
            </div>
            <DeveloperCredit inverted />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block sticky top-0 h-screen shrink-0 transition-all duration-200 border-r border-border/40 no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[260px]'
        )}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed left-0 top-0 bottom-0 w-[272px] shadow-elevated z-10 flex flex-col">
            <button
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 z-20 rounded-md p-1.5 text-sidebar-muted hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 h-16 shrink-0 border-b border-border bg-card/95 backdrop-blur px-3 sm:px-5 flex items-center justify-between gap-2 no-print">
          {/* Left: Mobile toggle + Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
              <span className="font-medium text-foreground/80">Poeage</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              <span className="font-semibold text-foreground truncate">{currentNav.label}</span>
            </div>

            <Badge tone="gold" className="hidden md:inline-flex">
              {BRAND.demoBadgeText}
            </Badge>
          </div>

          {/* Right: Rate ticker, Search, Branch, Quick Create, Notifs, Role, Theme */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Compact Demo Metal Rate pill */}
            {rate22k && (
              <button
                onClick={() => navigate('/metal-rates')}
                className="hidden xl:inline-flex items-center gap-2 rounded-full border border-gold/30 bg-champagne px-3 py-1 text-[11px] hover:border-gold transition-colors"
                title="View illustrative demo metal rates"
              >
                <span className="font-semibold text-gold uppercase tracking-wide">Demo Rate</span>
                <span className="tabular-nums text-foreground font-medium">
                  22K: {formatINR(rate22k.ratePerGramPaise, false)}/g
                </span>
                {rate24k && (
                  <span className="tabular-nums text-muted-foreground">
                    24K: {formatINR(rate24k.ratePerGramPaise, false)}/g
                  </span>
                )}
              </button>
            )}

            {/* Global Search */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCommandPaletteOpen(true)}
              className="text-muted-foreground"
              aria-label="Global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline text-xs">Search…</span>
              <kbd className="hidden md:inline rounded bg-secondary px-1 py-0.5 text-[10px] font-mono text-muted-foreground">
                Ctrl K
              </kbd>
            </Button>

            {/* Branch Selector */}
            <div className="hidden md:flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
              <select
                aria-label="Select branch"
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="h-8 rounded-md border border-input bg-card px-2 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="ALL">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.shortName}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Create Menu */}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <Button size="sm" className="hidden sm:inline-flex">
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">Quick Create</span>
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 w-52 rounded-lg border border-border bg-card p-1.5 shadow-elevated text-[13px]"
                >
                  {[
                    { label: 'New Jewellery Bill (POS)', to: '/pos' },
                    { label: 'Add Jewellery Item', to: '/inventory' },
                    { label: 'Update Demo Metal Rate', to: '/metal-rates' },
                    { label: 'New Old Gold Exchange', to: '/gold-exchange' },
                    { label: 'Create Purchase Order', to: '/purchase-orders' },
                    { label: 'Book Custom Order', to: '/custom-orders' },
                    { label: 'Register Repair Job', to: '/repairs' },
                  ].map((item) => (
                    <DropdownMenu.Item
                      key={item.to}
                      onSelect={() => navigate(item.to)}
                      className="flex cursor-pointer items-center rounded-md px-2.5 py-1.5 text-foreground outline-none hover:bg-secondary focus:bg-secondary"
                    >
                      {item.label}
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            {/* Notifications */}
            <Button
              variant="ghost"
              size="icon-sm"
              className="relative"
              onClick={() => navigate('/notifications')}
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--poeage-danger)] px-1 text-[9px] font-bold text-white tabular-nums">
                  {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                </span>
              )}
            </Button>

            {/* Role Switcher */}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-xs font-medium hover:bg-secondary transition-colors"
                  title="Switch simulated demonstration role"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  <span className="hidden sm:inline max-w-[96px] truncate">{activeRole.shortName}</span>
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 w-64 rounded-lg border border-border bg-card p-1.5 shadow-elevated"
                >
                  <div className="px-2.5 py-1.5 border-b border-border/70 mb-1">
                    <div className="text-[11px] font-semibold text-muted-foreground uppercase">
                      Simulated Role Switcher
                    </div>
                    <div className="text-xs font-medium text-foreground mt-0.5 truncate">
                      {activeUserName}
                    </div>
                  </div>
                  {ROLES.map((role) => (
                    <DropdownMenu.Item
                      key={role.id}
                      onSelect={() => setActiveRole(role.id)}
                      className={cn(
                        'flex flex-col cursor-pointer rounded-md px-2.5 py-1.5 outline-none hover:bg-secondary focus:bg-secondary',
                        role.id === activeRoleId && 'bg-primary/10 text-primary'
                      )}
                    >
                      <span className="text-xs font-semibold">{role.name}</span>
                      <span className="text-[10px] text-muted-foreground line-clamp-1">
                        {role.description}
                      </span>
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            {/* Theme Switcher */}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle theme"
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </header>

        {/* Workspace Content */}
        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 min-w-0 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>

        {/* Subtle Footer */}
        <footer className="shrink-0 border-t border-border/60 px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted-foreground no-print">
          <span>
            {BRAND.fullName} • Fictional demonstration data stored locally in browser IndexedDB.
          </span>
          <DeveloperCredit />
        </footer>
      </div>

      <CommandPalette />
    </div>
  );
};
