import React, { useMemo } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  ChevronDown,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { BRANDING } from '@/config/branding';
import { ALL_NAV_ITEMS, NAV_GROUPS } from '@/config/navigation';
import { ROLES, canAccessModule, getRole } from '@/config/roles';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DemoEnvironmentNotice, PoweredByPoeage } from '@/components/branding/BrandingPieces';
import { GlobalSearchModal } from './GlobalSearchModal';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';

export const AppShell: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const mobileNavOpen = useAppStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useAppStore((s) => s.setMobileNavOpen);
  const selectedBranchId = useAppStore((s) => s.selectedBranchId);
  const setSelectedBranchId = useAppStore((s) => s.setSelectedBranchId);
  const activeRole = useAppStore((s) => s.activeRole);
  const setActiveRole = useAppStore((s) => s.setActiveRole);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const compactTables = useAppStore((s) => s.compactTables);
  const setGlobalSearchOpen = useAppStore((s) => s.setGlobalSearchOpen);

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const unreadNotifs =
    useLiveQuery(
      () => db.notifications.filter((n) => !n.read && !n.dismissed).count(),
      []
    ) ?? 0;

  const roleDef = getRole(activeRole);

  const currentPageLabel = useMemo(() => {
    const match = ALL_NAV_ITEMS.find(
      (i) => i.path.split('?')[0] === location.pathname
    );
    return match?.label ?? 'Workspace';
  }, [location.pathname]);

  const quickCreateLinks = [
    { label: 'New Sale (POS)', to: '/pos' },
    { label: 'New Custom Cake Order', to: '/custom-cakes' },
    { label: 'Add Product', to: '/products' },
    { label: 'Add Raw Material', to: '/ingredients' },
    { label: 'Create Recipe', to: '/recipes' },
    { label: 'Create Production Order', to: '/production-orders' },
    { label: 'Record Wastage', to: '/wastage' },
    { label: 'Add Purchase Order', to: '/purchase-orders' },
    { label: 'Record Expense', to: '/expenses' },
    { label: 'Register Customer', to: '/customers' },
  ];

  const renderSidebarContent = (collapsed: boolean, onNavClick?: () => void) => (
    <div className="flex h-full flex-col bg-sidebar text-[var(--color-sidebar-text)]">
      {/* Logo Header */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-white/10 px-3',
          collapsed ? 'justify-center' : 'justify-between gap-2'
        )}
      >
        <Link
          to="/dashboard"
          onClick={onNavClick}
          className="flex items-center gap-2.5 min-w-0"
        >
          <BrandLogo size={collapsed ? 'xs' : 'sm'} />
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-heading text-sm font-bold leading-tight text-white truncate">
                {BRANDING.shortName}
              </div>
              <div className="text-[10px] text-[var(--color-sidebar-muted)] truncate">
                Bakery Operations Studio
              </div>
            </div>
          )}
        </Link>
        {onNavClick && (
          <button
            type="button"
            onClick={onNavClick}
            className="rounded-md p-1.5 text-[var(--color-sidebar-muted)] hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) =>
            canAccessModule(activeRole, item.module)
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title}>
              {!collapsed && (
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-sidebar-muted)]/80">
                  {group.title}
                </div>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const targetPath = item.path.split('?')[0];
                  const active =
                    location.pathname === targetPath &&
                    (!item.path.includes('?tab=') || location.search === `?${item.path.split('?')[1]}`);
                  return (
                    <NavLink
                      key={item.path + item.label}
                      to={item.path}
                      onClick={onNavClick}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                        collapsed && 'justify-center px-0',
                        active
                          ? 'bg-sidebar-active text-white shadow-xs'
                          : 'text-[var(--color-sidebar-text)]/85 hover:bg-white/8 hover:text-white'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Footer attribution */}
      <div className={cn('shrink-0 border-t border-white/10 p-3', collapsed && 'text-center px-1')}>
        {!collapsed ? (
          <>
            <div className="text-[10px] text-[var(--color-sidebar-muted)] mb-1 truncate">
              {BRANDING.defaultBakeryName}
            </div>
            <PoweredByPoeage invert />
          </>
        ) : (
          <a
            href={BRANDING.companyWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[9px] font-bold text-[#EBC184] hover:underline"
            title={`Powered by ${BRANDING.companyName}`}
          >
            L1
          </a>
        )}
      </div>
    </div>
  );

  return (
    <div className={cn('min-h-screen flex bg-app text-app', compactTables && 'compact-tables')}>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print hidden lg:block shrink-0 transition-[width] duration-200 border-r border-black/10 sticky top-0 h-screen',
          sidebarCollapsed ? 'w-[72px]' : 'w-[248px]'
        )}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-[270px] max-w-[85vw] h-full shadow-2xl">
            {renderSidebarContent(false, () => setMobileNavOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-app bg-surface/95 backdrop-blur-sm px-3 sm:px-5">
          {/* Left: Toggles + Breadcrumb */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden rounded-lg p-2 text-app-secondary hover:bg-surface-secondary hover:text-app cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              className="hidden lg:inline-flex rounded-lg p-2 text-app-secondary hover:bg-surface-secondary hover:text-app cursor-pointer"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-app-muted">
                <span className="hidden sm:inline">{BRANDING.shortName}</span>
                <span className="hidden sm:inline">/</span>
                <span className="font-semibold text-app truncate">{currentPageLabel}</span>
              </div>
              <div className="hidden md:block text-[11px] text-app-muted tabular-nums">
                {formatDate(new Date(), 'EEEE, dd MMM yyyy')}
              </div>
            </div>
          </div>

          {/* Right: Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Search trigger */}
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-app bg-app px-2.5 py-1.5 text-xs text-app-muted hover:border-[var(--color-primary)] hover:text-app cursor-pointer"
              title="Global Search (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Search anything...</span>
              <kbd className="hidden xl:inline rounded bg-surface-secondary px-1.5 py-0.5 text-[10px] font-medium">
                Ctrl+K
              </kbd>
            </button>

            {/* Branch selector */}
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              aria-label="Active Branch"
              className="hidden sm:block rounded-lg border border-app bg-app px-2.5 py-1.5 text-xs font-medium text-app max-w-[165px] cursor-pointer"
            >
              <option value="all">All Branches (4)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            {/* Role switcher */}
            <div className="hidden md:flex items-center gap-1 rounded-lg border border-app bg-surface-secondary px-2 py-1">
              <Shield className="h-3.5 w-3.5 text-primary-bakery shrink-0" />
              <select
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as any)}
                aria-label="Demonstration Role"
                className="bg-transparent text-xs font-medium text-app focus:outline-none max-w-[135px] cursor-pointer"
              >
                {ROLES.map((r) => (
                  <option key={r.code} value={r.code} className="bg-surface text-app">
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick-create dropdown */}
            <details className="relative group">
              <summary className="list-none inline-flex items-center gap-1 rounded-lg bg-primary-bakery px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer select-none">
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Create</span>
                <ChevronDown className="h-3 w-3 opacity-80" />
              </summary>
              <div className="absolute right-0 mt-1.5 w-52 rounded-xl border border-app bg-surface p-1.5 shadow-xl z-40">
                {quickCreateLinks.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={(e) => {
                      (e.currentTarget.closest('details') as HTMLDetailsElement)?.removeAttribute('open');
                      navigate(q.to);
                    }}
                    className="flex w-full items-center rounded-lg px-2.5 py-2 text-left text-xs font-medium text-app hover:bg-surface-secondary cursor-pointer"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </details>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative rounded-lg border border-app bg-app p-2 text-app-secondary hover:text-app cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#c24148] px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadNotifs > 9 ? '9+' : unreadNotifs}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-app bg-app p-2 text-app-secondary hover:text-app cursor-pointer"
              aria-label="Toggle theme"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* User badge */}
            <div
              className="hidden xl:flex items-center gap-2 rounded-lg bg-surface-secondary px-2.5 py-1 text-xs"
              title={`Simulated Role: ${roleDef.name}`}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sidebar text-[10px] font-bold text-white">
                {roleDef.defaultUser.slice(0, 2).toUpperCase()}
              </span>
              <span className="font-medium text-app truncate max-w-[100px]">
                {roleDef.defaultUser.split(' ')[0]}
              </span>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto">
          <DemoEnvironmentNotice compact className="mb-4 no-print" />
          <Outlet />
        </main>
      </div>

      <GlobalSearchModal />
    </div>
  );
};
