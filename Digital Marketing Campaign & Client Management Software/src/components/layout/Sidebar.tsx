import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { NAV_GROUPS } from '@/config/navigation';
import { getRole } from '@/config/roles';
import { useAppStore } from '@/stores/useAppStore';
import { db } from '@/database/db';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { cn } from '@/utils/cn';

export function Sidebar() {
  const { pathname } = useLocation();
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const mobileMenuOpen = useAppStore((s) => s.mobileMenuOpen);
  const setMobileMenuOpen = useAppStore((s) => s.setMobileMenuOpen);
  const activeRole = useAppStore((s) => s.activeRole);
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const setActiveBranchId = useAppStore((s) => s.setActiveBranchId);

  const role = getRole(activeRole);
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  const counts = useLiveQuery(async () => {
    const [pendingApprovals, openLeads, overdueInvoices, unreadNotifications, revisionRequests] =
      await Promise.all([
        db.approvals.where('status').anyOf('Awaiting Review', 'Submitted — Demo Record').count(),
        db.leads.where('status').anyOf('New', 'Contacted', 'Qualified', 'Discovery Scheduled').count(),
        db.invoices.where('status').equals('Overdue').count(),
        db.notifications.filter((n) => !n.read && !n.dismissed).count(),
        db.revisions.where('status').anyOf('Requested', 'Assigned', 'In Progress').count(),
      ]);
    return { pendingApprovals, openLeads, overdueInvoices, unreadNotifications, revisionRequests };
  }, []) ?? {
    pendingApprovals: 0,
    openLeads: 0,
    overdueInvoices: 0,
    unreadNotifications: 0,
    revisionRequests: 0,
  };

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    NAV_GROUPS.forEach((g) => {
      initial[g.id] = true;
    });
    return initial;
  });

  const visibleGroups = NAV_GROUPS.filter((g) => role.allowedGroups.includes(g.id));

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const sidebarInner = (isMobile = false) => (
    <div
      className="flex h-full flex-col text-white"
      style={{ backgroundColor: 'var(--sidebar-bg)' }}
    >
      {/* Top Branding */}
      <div
        className={cn(
          'flex h-16 items-center justify-between border-b px-3.5',
          collapsed && !isMobile && 'justify-center px-2',
        )}
        style={{ borderColor: 'var(--sidebar-border)' }}
      >
        <NavLink to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="min-w-0">
          <BrandLogo collapsed={collapsed && !isMobile} size="md" invertText />
        </NavLink>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        ) : !collapsed ? (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Collapse sidebar"
            className="rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white transition-colors"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && !isMobile && (
        <div className="flex justify-center py-2 border-b" style={{ borderColor: 'var(--sidebar-border)' }}>
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            className="rounded-md p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Branch Workspace Selector */}
      {(!collapsed || isMobile) && (
        <div className="px-3 py-2.5 border-b" style={{ borderColor: 'var(--sidebar-border)' }}>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/50 mb-1">
            Branch Workspace
          </label>
          <select
            value={activeBranchId}
            onChange={(e) => setActiveBranchId(e.target.value)}
            className="h-8 w-full rounded-md border border-white/15 bg-white/10 px-2.5 text-[12px] text-white focus:outline-none focus:ring-1 focus:ring-poeage-dark-accent"
          >
            <option value="all" className="text-slate-900">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id} className="text-slate-900">
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-2" aria-label="Main navigation">
        {visibleGroups.map((group) => {
          const isOpen = openGroups[group.id] !== false;
          return (
            <div key={group.id}>
              {(!collapsed || isMobile) && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center justify-between px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white/45 hover:text-white/80 transition-colors"
                >
                  <span className="truncate">{group.label}</span>
                  {isOpen ? (
                    <ChevronDown className="h-3 w-3 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="h-3 w-3 flex-shrink-0" />
                  )}
                </button>
              )}
              {(isOpen || (collapsed && !isMobile)) && (
                <ul className="mt-0.5 space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.path || pathname.startsWith(`${item.path}/`);
                    const badgeCount = item.badgeKey ? counts[item.badgeKey] : 0;
                    return (
                      <li key={item.id}>
                        <NavLink
                          to={item.path}
                          title={collapsed && !isMobile ? item.label : undefined}
                          onClick={() => setMobileMenuOpen(false)}
                          className={cn(
                            'group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-colors',
                            collapsed && !isMobile && 'justify-center px-1.5',
                            active
                              ? 'bg-[#6944B3] text-white shadow-sm'
                              : 'text-white/75 hover:bg-white/10 hover:text-white',
                          )}
                        >
                          <Icon className={cn('h-4 w-4 flex-shrink-0', active ? 'text-white' : 'text-white/65 group-hover:text-white')} />
                          {(!collapsed || isMobile) && (
                            <>
                              <span className="truncate flex-1">{item.label}</span>
                              {badgeCount > 0 && (
                                <span
                                  className={cn(
                                    'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                                    active ? 'bg-white/25 text-white' : 'bg-[#EB6C72] text-white',
                                  )}
                                >
                                  {badgeCount}
                                </span>
                              )}
                            </>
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

      {/* Bottom Attribution */}
      <div
        className={cn(
          'border-t px-3 py-2.5 text-center',
          collapsed && !isMobile && 'px-1',
        )}
        style={{ borderColor: 'var(--sidebar-border)' }}
      >
        {collapsed && !isMobile ? (
          <a
            href="https://poeagetechnology.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] font-bold text-white/60 hover:text-white"
            title="Powered by Poeage"
          >
            Poeage
          </a>
        ) : (
          <DeveloperCredit inverted />
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block flex-shrink-0 h-screen sticky top-0 transition-[width] duration-200 z-30 no-print',
          collapsed ? 'w-[72px]' : 'w-[260px]',
        )}
      >
        {sidebarInner(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-[275px] max-w-[85vw] h-full shadow-2xl">
            {sidebarInner(true)}
          </div>
        </div>
      )}
    </>
  );
}
