import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { DeveloperCredit } from '@/components/common/DeveloperCredit';
import { SIDEBAR_NAV_GROUPS } from '@/constants/navigation';
import { BRANDING } from '@/constants/branding';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/app.store';
import { usePreferenceStore } from '@/stores/preference.store';
import { todayISO } from '@/utils/format';
import { cn } from '@/utils/cn';

function NavIcon({ name, className }: { name: string; className?: string }) {
  const IconComp = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name];
  if (!IconComp) return <Icons.Circle className={className} />;
  return <IconComp className={className} />;
}

export function Sidebar() {
  const location = useLocation();
  const { sidebarCollapsed, toggleSidebar, activeRole } = usePreferenceStore();
  const { mobileSidebarOpen, setMobileSidebarOpen } = useAppStore();
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const counts = useLiveQuery(async () => {
    const today = todayISO();
    const [overdue, pendingDocs, unreadNotifications, pendingReviews] = await Promise.all([
      db.complianceInstances
        .filter((c) => !c.isArchived && c.status !== 'Completed' && c.status !== 'Filing Recorded' && (c.revisedDueDate || c.originalDueDate) < today)
        .count(),
      db.documentRequests
        .filter((d) => !d.isArchived && (d.status === 'Requested' || d.status === 'Partially Received'))
        .count(),
      db.notifications.filter((n) => !n.isRead && !n.isDismissed).count(),
      db.tasks.filter((t) => !t.isArchived && t.status === 'Under Review').count(),
    ]);
    return { overdue, pendingDocs, unreadNotifications, pendingReviews };
  }, []) ?? { overdue: 0, pendingDocs: 0, unreadNotifications: 0, pendingReviews: 0 };

  const visibleGroups =
    activeRole === 'client_demo_user'
      ? SIDEBAR_NAV_GROUPS.filter((g) => g.id === 'clients').map((g) => ({
          ...g,
          items: g.items.filter((i) => i.path === '/client-portal'),
        }))
      : SIDEBAR_NAV_GROUPS;

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col bg-navy text-slate-200 select-none">
        {/* Brand header */}
        <div className={cn('flex h-14 items-center border-b border-white/10 px-3', collapsed ? 'justify-center' : 'justify-between')}>
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size="sm" />
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate font-heading text-sm font-bold text-white leading-tight">
                  Poeage CA Manager
                </div>
                <div className="truncate text-[10px] text-slate-400 leading-tight">
                  {BRANDING.company} • Demo
                </div>
              </div>
            )}
          </div>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            !collapsed && (
              <button
                type="button"
                onClick={toggleSidebar}
                className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Navigation groups */}
        <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-2" aria-label="Main navigation">
          {visibleGroups.map((group) => {
            const isGroupCollapsed = !collapsed && collapsedGroups[group.id];
            return (
              <div key={group.id}>
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="flex w-full items-center justify-between px-2 py-1 text-[10px] font-semibold tracking-wider text-slate-400 hover:text-white transition-colors"
                  >
                    <span>{group.label}</span>
                    {isGroupCollapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                )}
                {!isGroupCollapsed && (
                  <div className="mt-0.5 space-y-0.5">
                    {group.items.map((item) => {
                      const active =
                        item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path);
                      const badgeCount = item.badgeKey ? counts[item.badgeKey] : 0;
                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          title={collapsed ? item.label : undefined}
                          onClick={() => isMobile && setMobileSidebarOpen(false)}
                          className={cn(
                            'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors',
                            collapsed && 'justify-center px-1.5',
                            active
                              ? 'bg-tealbrand text-white shadow-sm'
                              : 'text-slate-300 hover:bg-white/10 hover:text-white',
                          )}
                        >
                          <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                          {!collapsed && (
                            <>
                              <span className="flex-1 truncate">{item.label}</span>
                              {badgeCount > 0 && (
                                <span
                                  className={cn(
                                    'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                                    item.badgeKey === 'overdue'
                                      ? 'bg-red-500/90 text-white'
                                      : 'bg-white/15 text-slate-100',
                                  )}
                                >
                                  {badgeCount > 99 ? '99+' : badgeCount}
                                </span>
                              )}
                            </>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom footer / expand button */}
        <div className="border-t border-white/10 p-2.5">
          {collapsed ? (
            <button
              type="button"
              onClick={toggleSidebar}
              className="flex w-full items-center justify-center rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex flex-col items-start gap-0.5 px-1">
              <DeveloperCredit />
              <span className="text-[10px] text-slate-400">{BRANDING.tagline}</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-border transition-all duration-200',
          sidebarCollapsed ? 'w-16' : 'w-64',
        )}
      >
        <div className="sticky top-0 h-screen">{renderContent(false)}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative z-10 h-full w-64 max-w-[82vw] shadow-2xl">{renderContent(true)}</div>
        </div>
      )}
    </>
  );
}
