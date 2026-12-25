import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bell, Menu, Moon, Search, Sun, UserCog } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { FINANCIAL_YEARS, ROLE_IDS, ROLE_LABELS, type RoleId } from '@/constants/branding';
import { ALL_NAV_ITEMS } from '@/constants/navigation';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/app.store';
import { usePreferenceStore } from '@/stores/preference.store';

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setSearchOpen, setMobileSidebarOpen } = useAppStore();
  const { theme, setTheme, financialYear, setFinancialYear, activeRole, setActiveRole } = usePreferenceStore();

  const unreadCount =
    useLiveQuery(() => db.notifications.filter((n) => !n.isRead && !n.isDismissed).count(), []) ?? 0;

  const currentNav = ALL_NAV_ITEMS.find((n) =>
    n.path === '/' ? location.pathname === '/' : location.pathname.startsWith(n.path),
  );

  // Ctrl+K shortcut for global search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setSearchOpen]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-card/95 px-3 backdrop-blur sm:px-5">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 lg:hidden">
          <BrandLogo size="sm" />
        </div>
        <div className="min-w-0 hidden sm:block">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>{currentNav?.group || 'WORKSPACE'}</span>
            <span>/</span>
            <span className="font-semibold text-foreground truncate">{currentNav?.label || 'Detail View'}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Global search button */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-8 items-center gap-2 rounded-md border border-input bg-background px-2.5 text-xs text-muted-foreground hover:border-tealbrand hover:text-foreground transition-colors sm:w-52"
          aria-label="Open global search"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline flex-1 text-left truncate">Search anything...</span>
          <kbd className="hidden sm:inline rounded border border-border bg-muted px-1 text-[10px] font-medium">
            Ctrl+K
          </kbd>
        </button>

        {/* Financial Year selector */}
        <select
          value={financialYear}
          onChange={(e) => setFinancialYear(e.target.value)}
          aria-label="Select Financial Year"
          className="hidden md:block h-8 rounded-md border border-input bg-background px-2 text-xs font-medium text-foreground focus:border-tealbrand focus:outline-none"
        >
          {FINANCIAL_YEARS.map((fy) => (
            <option key={fy} value={fy}>
              FY {fy}
            </option>
          ))}
        </select>

        {/* Demo role selector */}
        <div className="hidden xl:flex items-center gap-1 rounded-md border border-input bg-background px-2 h-8">
          <UserCog className="h-3.5 w-3.5 text-tealbrand shrink-0" />
          <select
            value={activeRole}
            onChange={(e) => {
              const role = e.target.value as RoleId;
              setActiveRole(role);
              if (role === 'client_demo_user') navigate('/client-portal');
            }}
            aria-label="Switch demo role"
            className="bg-transparent text-xs font-medium text-foreground focus:outline-none"
          >
            {ROLE_IDS.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </div>

        {/* Notifications */}
        <button
          type="button"
          onClick={() => navigate('/notifications')}
          className="relative flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white tabular-nums">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          aria-label="Toggle light/dark theme"
          title="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
