import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Menu,
  Search,
  Plus,
  Bell,
  Sun,
  Moon,
  Monitor,
  Shield,
  ChevronRight,
} from 'lucide-react';
import { ALL_NAV_ITEMS } from '@/config/navigation';
import { ROLE_LIST, ROLES, type UserRole } from '@/config/roles';
import { useUIStore, type ThemeMode } from '@/stores/uiStore';
import { db } from '@/database/db';
import { BrandLogo } from '@/components/branding/BrandLogo';

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    activeRole,
    setActiveRole,
    setMobileNavOpen,
    setGlobalSearchOpen,
    activeBranchId,
  } = useUIStore();

  const [quickOpen, setQuickOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const quickRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const notifications = useLiveQuery(
    () => db.notifications.filter((n) => !n.dismissed).reverse().limit(8).toArray(),
    []
  ) ?? [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (quickRef.current && !quickRef.current.contains(e.target as Node)) setQuickOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const currentNav = ALL_NAV_ITEMS.find(
    (item) => location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path + '/'))
  );
  const activeBranchName =
    activeBranchId === 'all' ? 'All Branches' : branches.find((b) => b.id === activeBranchId)?.name || 'All Branches';

  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    setTheme(order[(order.indexOf(theme) + 1) % order.length]);
  };

  const quickActions = [
    { label: 'New Service Request', path: '/service-requests?new=1' },
    { label: 'Add Customer', path: '/customers?new=1' },
    { label: 'Add Lead / Enquiry', path: '/leads?new=1' },
    { label: 'Schedule Installation', path: '/installations?new=1' },
    { label: 'Create Work Order', path: '/work-orders?new=1' },
    { label: 'Create AMC Contract', path: '/amc-contracts?new=1' },
    { label: 'Create Invoice', path: '/invoices?new=1' },
    { label: 'Record Payment', path: '/payments?new=1' },
  ];

  const markAllRead = async () => {
    const unread = await db.notifications.filter((n) => !n.read).toArray();
    await db.transaction('rw', db.notifications, async () => {
      for (const n of unread) {
        await db.notifications.update(n.id, { read: true });
      }
    });
  };

  return (
    <header className="h-14 border-b border-border bg-card px-3 sm:px-5 flex items-center justify-between gap-2 shrink-0 no-print">
      {/* Left: mobile menu + logo + breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="lg:hidden h-8 w-8 rounded-[8px] flex items-center justify-center hover:bg-secondary text-foreground"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="lg:hidden">
          <BrandLogo size="sm" />
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
          <Link to="/dashboard" className="hover:text-foreground">Poeage AquaCare</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="font-medium text-foreground truncate">{currentNav?.label || 'Workspace'}</span>
          <span className="hidden xl:inline-flex ml-2 px-2 py-0.5 rounded-full bg-secondary text-[10px] font-medium text-primary border border-border">
            {activeBranchName}
          </span>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Global search button */}
        <button
          type="button"
          onClick={() => setGlobalSearchOpen(true)}
          className="h-8 px-2.5 rounded-[8px] border border-border bg-secondary/50 hover:bg-secondary text-xs text-muted-foreground flex items-center gap-2 transition-colors"
          aria-label="Global search"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Search...</span>
          <kbd className="hidden md:inline-flex items-center rounded border border-border bg-card px-1 text-[10px] font-mono">
            Ctrl+K
          </kbd>
        </button>

        {/* Quick Create */}
        <div className="relative" ref={quickRef}>
          <button
            type="button"
            onClick={() => setQuickOpen((o) => !o)}
            className="h-8 px-2.5 rounded-[8px] bg-primary text-primary-foreground text-xs font-medium flex items-center gap-1 hover:opacity-90"
            aria-label="Quick create"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Quick Create</span>
          </button>
          {quickOpen && (
            <div className="absolute right-0 mt-1.5 w-52 rounded-[10px] border border-border bg-popover shadow-lg py-1.5 z-40">
              <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Create Record
              </div>
              {quickActions.map((qa) => (
                <button
                  key={qa.path}
                  type="button"
                  onClick={() => {
                    setQuickOpen(false);
                    navigate(qa.path);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-foreground hover:bg-secondary"
                >
                  {qa.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className="relative h-8 w-8 rounded-[8px] border border-border bg-card hover:bg-secondary flex items-center justify-center text-foreground"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#DC2626] text-white text-[9px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 mt-1.5 w-80 max-w-[90vw] rounded-[10px] border border-border bg-popover shadow-lg z-40 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-secondary/40">
                <span className="text-xs font-semibold">Operational Alerts</span>
                <button type="button" onClick={markAllRead} className="text-[11px] text-primary hover:underline">
                  Mark all read
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-border">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-muted-foreground">No alerts right now</div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={async () => {
                        await db.notifications.update(n.id, { read: true });
                        setNotifOpen(false);
                        if (n.relatedPath) navigate(n.relatedPath);
                      }}
                      className={`w-full text-left px-3 py-2.5 hover:bg-secondary/60 ${!n.read ? 'bg-[#DDF5F3]/30 dark:bg-[#153A44]/40' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-foreground truncate">{n.title}</span>
                        <span className="text-[10px] text-muted-foreground shrink-0">{n.category}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                    </button>
                  ))
                )}
              </div>
              <Link
                to="/notifications"
                onClick={() => setNotifOpen(false)}
                className="block text-center py-2 text-xs font-medium text-primary border-t border-border hover:bg-secondary/40"
              >
                View all notifications
              </Link>
            </div>
          )}
        </div>

        {/* Theme switch */}
        <button
          type="button"
          onClick={cycleTheme}
          className="h-8 w-8 rounded-[8px] border border-border bg-card hover:bg-secondary flex items-center justify-center text-foreground"
          title={`Theme: ${theme} (click to switch)`}
          aria-label="Switch theme"
        >
          {theme === 'light' ? <Sun className="h-4 w-4" /> : theme === 'dark' ? <Moon className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
        </button>

        {/* Simulated Role selector */}
        <div className="hidden md:flex items-center gap-1.5 border border-border rounded-[8px] bg-card px-2 h-8" title="Simulated frontend role switcher">
          <Shield className="h-3.5 w-3.5 text-primary shrink-0" />
          <select
            value={activeRole}
            onChange={(e) => setActiveRole(e.target.value as UserRole)}
            className="bg-transparent text-xs font-medium text-foreground focus:outline-none cursor-pointer"
            aria-label="Simulated user role"
          >
            {ROLE_LIST.map((r) => (
              <option key={r.id} value={r.id} className="bg-card text-foreground">
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <span className="md:hidden text-[10px] font-medium px-1.5 py-0.5 rounded bg-secondary text-primary">
          {ROLES[activeRole].label.split(' ')[0]}
        </span>
      </div>
    </header>
  );
}
