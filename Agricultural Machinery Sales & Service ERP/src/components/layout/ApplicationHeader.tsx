import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  ChevronRight,
  Menu,
  Moon,
  Plus,
  Search,
  Shield,
  Sun,
  Monitor,
} from 'lucide-react';
import { findNavItemByPath, NAV_GROUPS } from '@/config/navigation';
import { ROLE_LIST, ROLES, type DemoRoleId } from '@/config/roles';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { useUIStore } from '@/stores/uiStore';
import { db } from '@/database/db';
import { toast } from 'sonner';

export function ApplicationHeader() {
  const {
    theme,
    setTheme,
    setMobileMenuOpen,
    setGlobalSearchOpen,
    activeRole,
    setActiveRole,
  } = useUIStore();
  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = useLiveQuery(
    () => db.notifications.filter((n) => !n.read && !n.dismissed).count(),
    [],
    0,
  );

  const navItem = findNavItemByPath(location.pathname);
  const parentGroup = NAV_GROUPS.find((g) => g.items.some((i) => i.key === navItem?.key));

  const cycleTheme = () => {
    const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
    setTheme(next);
    toast.info(`Theme switched to ${next} mode`);
  };

  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/95 backdrop-blur px-3.5 md:px-5 shrink-0">
      {/* Left: Mobile menu + Breadcrumbs */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden rounded-[6px] border border-border p-1.5 text-foreground hover:bg-surface-secondary"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="lg:hidden">
          <BrandLogo size="sm" />
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-[12px] text-text-secondary min-w-0">
          <Link to="/dashboard" className="hover:text-foreground font-medium truncate">
            Poeage AgroMach
          </Link>
          {parentGroup && (
            <>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-text-muted" />
              <span className="truncate">{parentGroup.label}</span>
            </>
          )}
          {navItem && (
            <>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-text-muted" />
              <span className="font-semibold text-foreground truncate">{navItem.label}</span>
            </>
          )}
        </div>
      </div>

      {/* Right: Search, Quick Create, Role Switcher, Theme, Notifications */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setGlobalSearchOpen(true)}
          className="hidden md:inline-flex items-center gap-2 rounded-[6px] border border-border bg-background px-3 py-1.5 text-[12px] text-text-muted hover:border-primary/50 hover:text-foreground transition-colors w-48 lg:w-60 justify-between"
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            <Search className="h-3.5 w-3.5 shrink-0" />
            Search ERP…
          </span>
          <kbd className="rounded bg-surface-secondary px-1.5 py-0.5 text-[10px] font-mono text-text-secondary">
            Ctrl K
          </kbd>
        </button>
        <button
          type="button"
          onClick={() => setGlobalSearchOpen(true)}
          className="md:hidden rounded-[6px] border border-border p-1.5 text-text-secondary hover:bg-surface-secondary"
          aria-label="Global search"
        >
          <Search className="h-4 w-4" />
        </button>

        {/* Quick Create */}
        <button
          type="button"
          onClick={() => navigate('/leads')}
          className="hidden sm:inline-flex items-center gap-1 rounded-[6px] bg-primary px-2.5 py-1.5 text-[12px] font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
        >
          <Plus className="h-3.5 w-3.5" />
          New Enquiry
        </button>

        {/* Simulated Role Switcher */}
        <div className="hidden xl:flex items-center gap-1.5 rounded-[6px] border border-border bg-background px-2 py-1">
          <Shield className="h-3.5 w-3.5 text-primary shrink-0" />
          <select
            aria-label="Simulated demo role"
            value={activeRole}
            onChange={(e) => {
              const next = e.target.value as DemoRoleId;
              setActiveRole(next);
              toast.info(`Switched to simulated role: ${ROLES[next].label}`);
            }}
            className="bg-transparent text-[12px] font-medium text-foreground focus:outline-none cursor-pointer"
          >
            {ROLE_LIST.map((r) => (
              <option key={r.id} value={r.id} className="text-black bg-white">
                {r.label}
              </option>
            ))}
          </select>
        </div>

        {/* Notifications */}
        <Link
          to="/notifications"
          className="relative rounded-[6px] border border-border p-1.5 text-text-secondary hover:bg-surface-secondary hover:text-foreground transition-colors"
          title="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[9px] font-bold text-white tabular-nums">
              {unreadCount}
            </span>
          )}
        </Link>

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={cycleTheme}
          title={`Theme: ${theme} (click to switch)`}
          className="rounded-[6px] border border-border p-1.5 text-text-secondary hover:bg-surface-secondary hover:text-foreground transition-colors"
        >
          <ThemeIcon className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
