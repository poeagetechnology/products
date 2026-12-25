import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { ALL_NAV_ITEMS, NAV_GROUPS } from '@/config/navigation';
import { BRAND, FINANCIAL_YEARS, ROLES } from '@/constants/ngo';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { BrandCredit, BrandLogo } from '@/components/common/Brand';
import { GlobalSearchModal } from './GlobalSearchModal';
import { cn } from '@/utils/format';
import type { RoleId } from '@/types/models';

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    activeFinancialYear,
    setActiveFinancialYear,
    roleId,
    setRoleId,
    setGlobalSearchOpen,
  } = useAppStore();

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    NAV_GROUPS.forEach((g) => {
      init[g.id] = ['workspace', 'donors', 'fundraising', 'beneficiaries', 'volunteers'].includes(g.id);
    });
    return init;
  });

  const unreadCount = useLiveQuery(
    () => db.notifications.filter((n) => !n.read).count(),
    [],
    0
  );

  const currentNav = ALL_NAV_ITEMS.find((n) => n.path === location.pathname);
  const currentRole = ROLES.find((r) => r.id === roleId) ?? ROLES[0];

  const toggleGroup = (id: string) =>
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[var(--sidebar-bg)] text-[var(--sidebar-text)]">
      {/* Brand header */}
      <div className="flex h-15 shrink-0 items-center justify-between border-b border-white/10 px-3.5">
        <button
          type="button"
          onClick={() => {
            navigate('/');
            if (isMobile) setMobileSidebarOpen(false);
          }}
          className="flex cursor-pointer items-center gap-2.5 overflow-hidden text-left"
        >
          <BrandLogo className="h-8 w-8 shrink-0 rounded-lg bg-white/95 p-0.5" />
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0 leading-tight">
              <div className="truncate font-heading text-sm font-bold text-white">
                {BRAND.shortName}
              </div>
              <div className="truncate text-[10px] text-[var(--sidebar-muted)]">
                Nila Foundation (Demo)
              </div>
            </div>
          )}
        </button>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Nav list */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => {
          const isOpen = openGroups[group.id] || group.items.some((i) => i.path === location.pathname);
          return (
            <div key={group.id} className="mb-2">
              {!sidebarCollapsed || isMobile ? (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="mb-1 flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 text-[10px] font-semibold tracking-wider text-[var(--sidebar-muted)] hover:text-white"
                >
                  <span>{group.title}</span>
                  {isOpen ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronRight className="h-3 w-3" />
                  )}
                </button>
              ) : (
                <div className="my-2 border-t border-white/10" />
              )}

              {(isOpen || (sidebarCollapsed && !isMobile)) && (
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.path}>
                        <NavLink
                          to={item.path}
                          end={item.path === '/'}
                          onClick={() => isMobile && setMobileSidebarOpen(false)}
                          title={sidebarCollapsed && !isMobile ? item.label : undefined}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors',
                              isActive
                                ? 'bg-[#166534] text-white shadow-sm'
                                : 'text-[var(--sidebar-text)]/85 hover:bg-[var(--sidebar-surface)] hover:text-white',
                              sidebarCollapsed && !isMobile && 'justify-center px-0'
                            )
                          }
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          {(!sidebarCollapsed || isMobile) && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer brand credit */}
      <div className="shrink-0 border-t border-white/10 px-3 py-2.5 text-center">
        {!sidebarCollapsed || isMobile ? (
          <BrandCredit className="text-[11px]" />
        ) : (
          <a
            href={BRAND.website}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] font-bold text-emerald-300"
            title="Poeage"
          >
            L1
          </a>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg)]">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'no-print hidden h-full shrink-0 transition-all duration-200 lg:block',
          sidebarCollapsed ? 'w-16' : 'w-64'
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky header */}
        <header className="no-print sticky top-0 z-30 flex h-15 shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              className="hidden cursor-pointer rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)] lg:block"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4.5 w-4.5" />
              ) : (
                <PanelLeftClose className="h-4.5 w-4.5" />
              )}
            </button>
            <div className="hidden items-center gap-2 sm:flex">
              <BrandLogo className="h-6 w-6" />
              <div className="h-4 w-px bg-[var(--border)]" />
            </div>
            <div className="min-w-0 truncate text-xs text-[var(--text-secondary)]">
              <span className="hidden sm:inline">{currentNav?.group ?? 'WORKSPACE'} / </span>
              <span className="font-semibold text-[var(--text-primary)]">
                {currentNav?.label ?? 'Dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Search button */}
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-xs text-[var(--text-secondary)] transition-colors hover:border-[#166534]/40"
              aria-label="Global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search...</span>
              <kbd className="hidden rounded bg-[var(--surface)] px-1 text-[10px] font-medium md:inline">
                Ctrl+K
              </kbd>
            </button>

            {/* FY Selector */}
            <select
              value={activeFinancialYear}
              onChange={(e) => setActiveFinancialYear(e.target.value)}
              className="hidden h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs font-medium text-[var(--text-primary)] md:block"
              aria-label="Financial Year"
            >
              {FINANCIAL_YEARS.map((fy) => (
                <option key={fy} value={fy}>
                  {fy}
                </option>
              ))}
            </select>

            {/* Role Switcher */}
            <div className="hidden items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2 xl:flex">
              <Shield className="h-3.5 w-3.5 text-[#166534] dark:text-emerald-400" />
              <select
                value={roleId}
                onChange={(e) => setRoleId(e.target.value as RoleId)}
                className="h-8 bg-transparent text-xs font-medium text-[var(--text-primary)] focus:outline-none"
                aria-label="Active demo role"
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id} className="bg-[var(--surface)] text-[var(--text-primary)]">
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
              aria-label="Toggle theme"
              title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Avatar */}
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="flex h-8 items-center gap-2 rounded-lg bg-[#166534]/10 px-2.5 text-xs font-semibold text-[#166534] dark:bg-emerald-500/20 dark:text-emerald-300"
              title={`${currentRole.label} (Demo Session)`}
            >
              <span className="hidden sm:inline">KS</span>
              <span className="sm:hidden">A</span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-5 lg:p-6">
          <div className="mx-auto max-w-[1600px]">{children}</div>
          <footer className="no-print mt-8 flex flex-col items-center justify-between gap-2 border-t border-[var(--border)] pt-4 text-xs text-[var(--text-secondary)] sm:flex-row">
            <div>
              {BRAND.shortName} • Demo Mode (Local IndexedDB Storage) • No real payments or statutory filings.
            </div>
            <BrandCredit />
          </footer>
        </main>
      </div>

      <GlobalSearchModal />
    </div>
  );
}
