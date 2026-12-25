import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Menu, Moon, Plus, Search, Shield, Sun, Monitor } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { ROLE_LIST, ROLES, type UserRole } from '@/config/roles';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/branding/BrandLogo';

export function AppHeader() {
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    currentRole,
    setCurrentRole,
    setMobileMenuOpen,
    setGlobalSearchOpen,
    selectedBranchId,
  } = useAppStore();

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const unreadCount = useLiveQuery(() => db.notifications.filter((n) => !n.isRead && !n.isDismissed).count(), []) ?? 0;

  const activeBranchName =
    selectedBranchId === 'all'
      ? 'All Branches'
      : branches.find((b) => b.id === selectedBranchId)?.name || 'All Branches';

  const roleDef = ROLES[currentRole];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setGlobalSearchOpen]);

  const cycleTheme = () => {
    const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
    setTheme(next);
  };

  return (
    <header className="sticky top-0 z-30 h-14 border-b bg-card/95 backdrop-blur px-3 sm:px-5 flex items-center justify-between gap-2 shrink-0 no-print">
      <div className="flex items-center gap-2.5 min-w-0">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden h-8 w-8"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <div className="lg:hidden">
          <BrandLogo size="sm" showText />
        </div>

        <button
          onClick={() => setGlobalSearchOpen(true)}
          className="hidden sm:flex items-center gap-2 h-8 w-56 md:w-72 rounded-md border bg-secondary/40 px-2.5 text-xs text-muted-foreground hover:bg-secondary/70 transition-colors"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate flex-1 text-left">Search leads, projects, serials...</span>
          <kbd className="hidden md:inline-flex items-center rounded border bg-card px-1.5 text-[10px] font-mono-tech text-muted-foreground">
            Ctrl K
          </kbd>
        </button>

        <span className="hidden xl:inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
          {activeBranchName}
        </span>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="sm:hidden h-8 w-8"
          onClick={() => setGlobalSearchOpen(true)}
          aria-label="Global search"
        >
          <Search className="h-4 w-4" />
        </Button>

        {/* Quick Create */}
        <div className="relative group hidden md:block">
          <select
            aria-label="Quick create"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                navigate(e.target.value);
                e.target.value = '';
              }
            }}
            className="h-8 rounded-md bg-primary text-primary-foreground text-xs font-medium pl-2.5 pr-6 cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="" disabled className="bg-card text-foreground">
              + Quick Create
            </option>
            <option value="/leads" className="bg-card text-foreground">New Solar Lead</option>
            <option value="/solar-estimates/new" className="bg-card text-foreground">System Estimate</option>
            <option value="/quotations" className="bg-card text-foreground">New Proposal</option>
            <option value="/projects" className="bg-card text-foreground">Installation Project</option>
            <option value="/service-requests" className="bg-card text-foreground">Service Request</option>
            <option value="/invoices" className="bg-card text-foreground">Customer Invoice</option>
          </select>
        </div>

        <Button
          variant="default"
          size="icon"
          className="md:hidden h-8 w-8"
          onClick={() => navigate('/solar-estimates/new')}
          aria-label="New Solar Estimate"
        >
          <Plus className="h-4 w-4" />
        </Button>

        {/* Simulated Role Switcher */}
        <div className="hidden sm:flex items-center gap-1 rounded-md border bg-secondary/40 px-2 h-8">
          <Shield className="h-3.5 w-3.5 text-primary shrink-0" />
          <select
            aria-label="Switch simulated role"
            value={currentRole}
            onChange={(e) => setCurrentRole(e.target.value as UserRole)}
            className="bg-transparent text-xs font-medium text-foreground focus:outline-none cursor-pointer"
            title="Simulated frontend role switcher (not production security)"
          >
            {ROLE_LIST.map((r) => (
              <option key={r.id} value={r.id} className="bg-card text-foreground">
                {r.label}
              </option>
            ))}
          </select>
        </div>

        {/* Theme Switcher */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={cycleTheme}
          title={`Theme: ${theme} (click to cycle)`}
          aria-label={`Switch theme (current: ${theme})`}
        >
          {theme === 'light' ? <Sun className="h-4 w-4" /> : theme === 'dark' ? <Moon className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
        </Button>

        {/* Notifications */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 relative"
          onClick={() => navigate('/notifications')}
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>

        {/* User Avatar pill */}
        <div
          className="hidden md:flex items-center gap-2 pl-2 border-l text-right"
          title={`Simulated Session: ${roleDef.defaultUserName} (${roleDef.label})`}
        >
          <div className="leading-tight">
            <div className="text-xs font-semibold text-foreground">{roleDef.defaultUserName.split(' ')[0]}</div>
            <div className="text-[10px] text-muted-foreground">{roleDef.label}</div>
          </div>
          <div className="h-7 w-7 rounded-full bg-primary/15 text-primary font-semibold text-xs flex items-center justify-center">
            {roleDef.defaultUserName.slice(0, 2).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  );
}
