import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { NAV_GROUPS } from '@/config/navigation';
import { canAccessModule } from '@/config/roles';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { useUIStore } from '@/stores/uiStore';
import { db } from '@/database/db';
import { daysUntil } from '@/utils/format';

export function Sidebar() {
  const location = useLocation();
  const {
    sidebarCollapsed,
    toggleSidebar,
    mobileNavOpen,
    setMobileNavOpen,
    activeRole,
    activeBranchId,
    setActiveBranchId,
  } = useUIStore();

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const badges = useLiveQuery(async () => {
    const [openRequests, pendingInstalls, comps, amcs, unreadNotifs, balances, products] = await Promise.all([
      db.serviceRequests.filter((r) => !['Resolved', 'Closed', 'Cancelled'].includes(r.status)).count(),
      db.installations.filter((r) => !['Completed', 'Cancelled'].includes(r.status)).count(),
      db.purifierComponents.toArray(),
      db.amcContracts.toArray(),
      db.notifications.filter((n) => !n.read && !n.dismissed).count(),
      db.inventoryBalances.toArray(),
      db.products.toArray(),
    ]);
    const overdueFilters = comps.filter(
      (c) =>
        !['Replacement Recorded', 'Deferred', 'Not Applicable'].includes(c.status) &&
        daysUntil(c.nextReviewDate) <= 7
    ).length;
    const expiringAmc = amcs.filter(
      (a) =>
        !['Cancelled', 'Renewed', 'Draft'].includes(a.status) &&
        daysUntil(a.expiryDate) >= -15 &&
        daysUntil(a.expiryDate) <= 30
    ).length;
    const prodMap = new Map(products.map((p) => [p.id, p.minStock]));
    const lowStock = balances.filter((b) => b.onHandQty - b.reservedQty <= (prodMap.get(b.productId) ?? 5)).length;
    return { openRequests, pendingInstalls, overdueFilters, expiringAmc, unreadNotifs, lowStock };
  }, []);

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderContent = (isMobile: boolean) => {
    const collapsed = isMobile ? false : sidebarCollapsed;
    return (
      <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
        {/* Top brand bar */}
        <div className={`flex items-center justify-between h-14 px-3 border-b border-sidebar-border shrink-0 ${collapsed ? 'justify-center' : ''}`}>
          <NavLink to="/dashboard" className="min-w-0 flex items-center" onClick={() => setMobileNavOpen(false)}>
            <BrandLogo size={collapsed ? 'sm' : 'md'} showText={!collapsed} inverted />
          </NavLink>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="h-8 w-8 rounded-[6px] flex items-center justify-center text-sidebar-muted hover:text-white hover:bg-white/10"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Branch selector */}
        {!collapsed && (
          <div className="px-3 py-2.5 border-b border-sidebar-border shrink-0">
            <label htmlFor={isMobile ? 'branch-mob' : 'branch-desk'} className="block text-[10px] uppercase tracking-wider text-sidebar-muted mb-1">
              Operating Branch
            </label>
            <select
              id={isMobile ? 'branch-mob' : 'branch-desk'}
              value={activeBranchId}
              onChange={(e) => setActiveBranchId(e.target.value)}
              className="w-full h-8 rounded-[6px] bg-white/10 border border-white/15 text-xs text-white px-2 focus:outline-none focus:ring-1 focus:ring-[#62CEE3]"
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

        {/* Nav Groups */}
        <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-3" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((i) => canAccessModule(activeRole, i.id));
            if (visibleItems.length === 0) return null;
            const isGroupCollapsed = !collapsed && collapsedGroups[group.id];
            return (
              <div key={group.id}>
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted hover:text-white transition-colors"
                  >
                    <span className="truncate">{group.label}</span>
                    {isGroupCollapsed ? <ChevronRight className="h-3 w-3 shrink-0" /> : <ChevronDown className="h-3 w-3 shrink-0" />}
                  </button>
                )}
                {!isGroupCollapsed && (
                  <ul className="space-y-0.5 mt-0.5">
                    {visibleItems.map((item) => {
                      const Icon = item.icon;
                      const active = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path + '/'));
                      const badgeCount = item.badgeKey && badges ? badges[item.badgeKey] : 0;
                      return (
                        <li key={item.id}>
                          <NavLink
                            to={item.path}
                            onClick={() => setMobileNavOpen(false)}
                            title={collapsed ? item.label : undefined}
                            className={`flex items-center gap-2.5 rounded-[7px] px-2.5 py-1.5 text-[13px] transition-colors ${
                              active
                                ? 'bg-sidebar-active text-white font-medium shadow-sm'
                                : 'text-[#DCEBF2] hover:bg-white/10 hover:text-white'
                            } ${collapsed ? 'justify-center px-0' : ''}`}
                          >
                            <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#62CEE3]' : 'text-sidebar-muted'}`} aria-hidden="true" />
                            {!collapsed && (
                              <>
                                <span className="truncate flex-1">{item.label}</span>
                                {badgeCount > 0 && (
                                  <span
                                    className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-semibold tabular-nums ${
                                      item.badgeKey === 'overdueFilters' || item.badgeKey === 'lowStock'
                                        ? 'bg-red-500/90 text-white'
                                        : item.badgeKey === 'expiringAmc'
                                        ? 'bg-amber-500/90 text-white'
                                        : 'bg-[#0B9DAD] text-white'
                                    }`}
                                  >
                                    {badgeCount > 99 ? '99+' : badgeCount}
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

        {/* Bottom footer */}
        <div className={`border-t border-sidebar-border px-3 py-2.5 shrink-0 ${collapsed ? 'flex justify-center' : 'space-y-1.5'}`}>
          {!isMobile && (
            <button
              type="button"
              onClick={toggleSidebar}
              className="w-full flex items-center justify-center gap-2 h-8 rounded-[6px] text-xs text-sidebar-muted hover:text-white hover:bg-white/10 transition-colors"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <><PanelLeftClose className="h-4 w-4" /><span>Collapse Sidebar</span></>}
            </button>
          )}
          {!collapsed && (
            <div className="text-center pt-0.5">
              <DeveloperCredit inverted />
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
        className={`hidden lg:block shrink-0 h-full transition-all duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[260px]'
        }`}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 w-[270px] max-w-[85vw] h-full shadow-2xl">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
