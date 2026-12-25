import { useNavigate, useLocation } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Menu,
  Search,
  Plus,
  Bell,
  Sun,
  Moon,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { findNavItemByPath } from '@/config/navigation';
import { ROLES, getRole, type UserRoleId } from '@/config/roles';
import { useAppStore } from '@/stores/useAppStore';
import { db } from '@/database/db';
import { BrandLogo } from '@/components/branding/BrandLogo';

export function Header() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const setMobileMenuOpen = useAppStore((s) => s.setMobileMenuOpen);
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const activeRole = useAppStore((s) => s.activeRole);
  const setActiveRole = useAppStore((s) => s.setActiveRole);

  const unreadCount = useLiveQuery(
    () => db.notifications.filter((n) => !n.read && !n.dismissed).count(),
    [],
  ) ?? 0;

  const { group, item } = findNavItemByPath(pathname);
  const currentRole = getRole(activeRole);
  const isDark = theme === 'dark';

  const quickCreateActions = [
    { label: 'New Lead', path: '/leads' },
    { label: 'Register Client', path: '/clients' },
    { label: 'Create Campaign', path: '/campaigns' },
    { label: 'New Creative Brief', path: '/creative-briefs' },
    { label: 'Schedule Content', path: '/content-calendar' },
    { label: 'Create Client Report', path: '/client-reports' },
    { label: 'Create Invoice', path: '/invoices' },
    { label: 'Record Payment', path: '/payments' },
  ];

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-border bg-card/95 backdrop-blur px-3 sm:px-5 no-print">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="lg:hidden flex-shrink-0">
          <BrandLogo collapsed size="sm" showText={false} />
        </div>

        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-[12.5px] min-w-0">
          <span className="text-muted-foreground truncate">
            {group?.label ?? 'Workspace'}
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 flex-shrink-0" />
          <span className="font-semibold text-foreground truncate">
            {item?.label ?? 'Poeage GrowthDesk'}
          </span>
        </nav>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Global Search Trigger */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-background px-2.5 text-[12px] text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          aria-label="Open global search"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Search...</span>
          <kbd className="hidden md:inline rounded border border-border bg-muted px-1 py-0.5 text-[10px] font-mono">
            Ctrl+K
          </kbd>
        </button>

        {/* Quick Create */}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-2.5 text-[12px] font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quick Create</span>
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className="z-50 min-w-[190px] rounded-lg border border-border bg-popover p-1 shadow-lg"
            >
              {quickCreateActions.map((a) => (
                <DropdownMenu.Item
                  key={a.path}
                  onSelect={() => navigate(a.path)}
                  className="cursor-pointer rounded-md px-2.5 py-1.5 text-[12.5px] text-foreground hover:bg-secondary focus:bg-secondary focus:outline-none"
                >
                  {a.label}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        {/* Role Switcher (Simulated Frontend Role) */}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              title="Switch simulated demo role"
              className="hidden md:inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-[12px] font-medium text-foreground hover:bg-secondary transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              <span>{currentRole.shortLabel}</span>
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className="z-50 w-64 max-h-80 overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-lg"
            >
              <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border mb-1">
                Simulated Role (Frontend Demo)
              </div>
              {ROLES.map((r) => (
                <DropdownMenu.Item
                  key={r.id}
                  onSelect={() => setActiveRole(r.id as UserRoleId)}
                  className={`cursor-pointer rounded-md px-2.5 py-1.5 text-[12px] focus:outline-none ${
                    r.id === activeRole
                      ? 'bg-accent text-accent-foreground font-semibold'
                      : 'text-foreground hover:bg-secondary'
                  }`}
                >
                  <div>{r.label}</div>
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        {/* Notifications */}
        <button
          type="button"
          onClick={() => navigate('/notifications')}
          aria-label="Open notifications"
          className="relative inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EB6C72] px-1 text-[10px] font-bold text-white tabular-nums">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
