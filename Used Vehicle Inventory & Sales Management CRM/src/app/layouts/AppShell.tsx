import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  ShieldAlert,
  X,
} from 'lucide-react';
import { db } from '@/database/db';
import { NAV_GROUPS, ALL_NAV_ITEMS } from '@/config/navigation';
import { ROLE_DEFINITIONS } from '@/config/permissions';
import { useAppStore } from '@/stores/useAppStore';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';
import { CommandPalette } from '@/components/navigation/CommandPalette';
import { cn } from '@/utils/cn';
import type { UserRole } from '@/types/models';

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    selectedBranchId,
    setSelectedBranchId,
    dateRangeDays,
    setDateRangeDays,
    currentRole,
    setCurrentRole,
    setSearchOpen,
  } = useAppStore();

  const [quickOpen, setQuickOpen] = useState(false);

  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const unreadNotifs = useLiveQuery(
    () => db.notifications.filter((n) => !n.read && !n.dismissed).count(),
    []
  ) || 0;

  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: 'light' | 'dark') => {
      root.classList.toggle('dark', mode === 'dark');
    };
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches ? 'dark' : 'light');
      const listener = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light');
      mq.addEventListener('change', listener);
      return () => mq.removeEventListener('change', listener);
    }
    apply(theme);
  }, [theme]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  const roleDef = ROLE_DEFINITIONS[currentRole];
  const currentNav = ALL_NAV_ITEMS.find(
    (item) => item.path === location.pathname || (item.path !== '/' && location.pathname.startsWith(item.path + '/'))
  );

  const sidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-text border-r border-sidebar-border">
      {/* Logo */}
      <div
        className={cn(
          'h-16 flex items-center border-b border-sidebar-border px-3.5 shrink-0',
          sidebarCollapsed && !isMobile ? 'justify-center' : 'justify-between'
        )}
      >
        <Link to="/" className="min-w-0 flex items-center">
          <BrandLogo
            size="sm"
            showText={!sidebarCollapsed || isMobile}
            subtitle="AutoVault CRM"
            inverted
          />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-md text-sidebar-muted hover:text-white hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleSidebar}
            className={cn(
              'p-1 rounded-md text-sidebar-muted hover:text-white hover:bg-white/10 transition-colors',
              sidebarCollapsed && 'hidden'
            )}
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Nav Groups */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (i) => !i.requiresPermission || roleDef.permissions[i.requiresPermission]
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              {(!sidebarCollapsed || isMobile) && (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-sidebar-muted uppercase">
                  {group.label}
                </div>
              )}
              <ul className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.path === '/'
                      ? location.pathname === '/'
                      : location.pathname === item.path ||
                        location.pathname.startsWith(item.path + '/');
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        title={sidebarCollapsed && !isMobile ? item.title : undefined}
                        className={cn(
                          'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors duration-150',
                          sidebarCollapsed && !isMobile && 'justify-center px-0',
                          active
                            ? 'bg-sidebar-active text-white shadow-sm'
                            : 'text-sidebar-text/85 hover:bg-white/5 hover:text-white'
                        )}
                      >
                        <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-[#69DDD0]' : 'text-sidebar-muted')} />
                        {(!sidebarCollapsed || isMobile) && (
                          <span className="truncate">{item.title}</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Footer credit */}
      <div className="p-3 border-t border-sidebar-border shrink-0 space-y-2">
        {sidebarCollapsed && !isMobile ? (
          <button
            type="button"
            onClick={toggleSidebar}
            className="w-full flex justify-center py-1 rounded-md text-sidebar-muted hover:text-white hover:bg-white/10"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <>
            <div className="rounded-md bg-white/5 px-2.5 py-1.5 text-[10.5px] text-sidebar-muted flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-[#DCA77D] shrink-0" />
              <span className="truncate">Simulated Demo Mode</span>
            </div>
            <DeveloperCredit inverted className="px-0.5" />
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 z-30 no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]'
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/50"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside className="w-[268px] h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Header */}
        <header className="sticky top-0 z-20 h-16 border-b border-border bg-card/95 backdrop-blur-sm px-3 sm:px-5 flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-md border border-border hover:bg-surface-secondary"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
              <Link to="/" className="hover:text-foreground transition-colors shrink-0">
                Poeage AutoVault
              </Link>
              <span>/</span>
              <span className="font-medium text-foreground truncate">
                {currentNav?.title || 'Workspace'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="h-8 px-2.5 rounded-md border border-border bg-surface-secondary/50 hover:bg-surface-secondary text-xs text-muted-foreground inline-flex items-center gap-2 transition-colors"
              aria-label="Global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Search stock, VIN…</span>
              <kbd className="hidden xl:inline font-mono-id text-[10px] px-1.5 py-0.5 rounded bg-card border border-border">
                Ctrl K
              </kbd>
            </button>

            {/* Branch Selector */}
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              aria-label="Select branch"
              className="hidden md:block h-8 max-w-[175px] rounded-md border border-border bg-card px-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">All Branches (3)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.city} Showroom
                </option>
              ))}
            </select>

            {/* Date range */}
            <select
              value={dateRangeDays}
              onChange={(e) => setDateRangeDays(Number(e.target.value))}
              aria-label="Select date range"
              className="hidden xl:block h-8 rounded-md border border-border bg-card px-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring"
            >
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
              <option value={120}>Last 120 Days</option>
              <option value={365}>Last 12 Months</option>
            </select>

            {/* Role Switcher */}
            <select
              value={currentRole}
              onChange={(e) => setCurrentRole(e.target.value as UserRole)}
              aria-label="Simulated role switcher"
              title="Simulated role (demonstration workflow restriction only)"
              className="hidden sm:block h-8 max-w-[140px] rounded-md border border-primary/30 bg-primary/5 px-2 text-xs font-medium text-primary outline-none focus:ring-2 focus:ring-ring"
            >
              {Object.values(ROLE_DEFINITIONS).map((r) => (
                <option key={r.id} value={r.id}>
                  Role: {r.shortLabel}
                </option>
              ))}
            </select>

            {/* Quick Create */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setQuickOpen((v) => !v)}
                className="h-8 px-2.5 rounded-md bg-primary text-primary-foreground hover:bg-primary-hover text-xs font-medium inline-flex items-center gap-1"
                aria-label="Quick create"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">New</span>
              </button>
              {quickOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setQuickOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-48 rounded-lg border border-border bg-card shadow-elevated z-40 py-1 text-xs">
                    {[
                      { label: 'Seller Enquiry', path: '/seller-enquiries' },
                      { label: 'Vehicle Inspection', path: '/inspections' },
                      { label: 'Vehicle Valuation', path: '/valuations' },
                      { label: 'Buyer Enquiry', path: '/buyer-enquiries' },
                      { label: 'Test Drive', path: '/test-drives' },
                      { label: 'Quotation', path: '/quotations' },
                    ].map((item) => (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => {
                          navigate(item.path);
                          setQuickOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-surface-secondary text-foreground"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative h-8 w-8 rounded-md border border-border hover:bg-surface-secondary flex items-center justify-center"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4 text-foreground" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#C84242] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifs}
                </span>
              )}
            </button>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="h-8 w-8 rounded-md border border-border hover:bg-surface-secondary flex items-center justify-center"
              aria-label="Toggle light/dark theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#DCA77D]" />
              ) : (
                <Moon className="h-4 w-4 text-foreground" />
              )}
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto animate-page-enter">
          {children}
        </main>

        {/* Subtle Footer */}
        <footer className="border-t border-border px-5 py-3 text-[11px] text-muted-foreground flex flex-col sm:flex-row items-center justify-between gap-2 no-print">
          <span>
            Poeage Used Vehicle Inventory &amp; Sales Management CRM • Fictional demonstration data only (Browser IndexedDB)
          </span>
          <DeveloperCredit />
        </footer>
      </div>

      <CommandPalette />
    </div>
  );
}
