import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { NAV_GROUPS } from '@/config/navigation';
import { canAccessModule } from '@/config/roles';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';
import { useUIStore } from '@/stores/uiStore';
import { db } from '@/database/db';
import { cn } from '@/utils/cn';
import { calculateAvailablePartQty } from '@/domain/calculations';

export function ApplicationSidebar() {
  const { sidebarCollapsed, toggleSidebar, mobileMenuOpen, setMobileMenuOpen, activeRole, activeBranchId, setActiveBranchId } = useUIStore();
  const location = useLocation();
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const branches = useLiveQuery(() => db.branches.toArray(), [], []);
  const badges = useLiveQuery(async () => {
    const [leads, jobs, srv, ntf, inv, bal, products, res] = await Promise.all([
      db.leads.toArray(),
      db.workshopJobCards.toArray(),
      db.serviceRequests.toArray(),
      db.notifications.toArray(),
      db.invoices.toArray(),
      db.inventoryBalances.toArray(),
      db.products.toArray(),
      db.reservations.toArray(),
    ]);
    const prodMap = new Map(products.map((p) => [p.id, p]));
    const lowStockCount = bal.filter((b) => {
      const p = prodMap.get(b.productId);
      return p && calculateAvailablePartQty(b) < p.reorderLevel;
    }).length;
    return {
      leads: leads.filter((l) => !['Won', 'Lost'].includes(l.status)).length,
      jobs: jobs.filter((j) => !['Closed', 'Delivered', 'Cancelled'].includes(j.status)).length,
      serviceRequests: srv.filter((s) => !['Resolved', 'Closed', 'Cancelled'].includes(s.status)).length,
      notifications: ntf.filter((n) => !n.read && !n.dismissed).length,
      collections: inv.filter((i) => i.status === 'Overdue').length,
      lowStock: lowStockCount,
      reservations: res.filter((r) => r.status === 'Active' || r.status === 'Expiring Soon').length,
    };
  }, [], { leads: 0, jobs: 0, serviceRequests: 0, notifications: 0, collections: 0, lowStock: 0, reservations: 0 });

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderContent = (isMobile = false) => {
    const isRail = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col bg-[var(--sidebar-bg)] text-[var(--sidebar-fg)] border-r border-[var(--sidebar-border)]">
        {/* Top Brand */}
        <div className={cn('flex items-center justify-between gap-2 border-b border-[var(--sidebar-border)] px-3.5 h-16 shrink-0', isRail && 'justify-center px-2')}>
          <NavLink to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="min-w-0">
            <BrandLogo size="md" showText={!isRail} inverted />
          </NavLink>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-[6px] p-1.5 text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            !isRail && (
              <button
                type="button"
                onClick={toggleSidebar}
                title="Collapse sidebar"
                className="rounded-[6px] p-1.5 text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Expand button when collapsed */}
        {isRail && (
          <div className="flex justify-center py-2 border-b border-[var(--sidebar-border)] shrink-0">
            <button
              type="button"
              onClick={toggleSidebar}
              title="Expand sidebar"
              className="rounded-[6px] p-1.5 text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Branch Selector */}
        {!isRail && (
          <div className="px-3 py-2.5 border-b border-[var(--sidebar-border)] shrink-0">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--sidebar-muted)] mb-1">
              Active Branch
            </label>
            <select
              value={activeBranchId}
              onChange={(e) => setActiveBranchId(e.target.value)}
              className="w-full rounded-[6px] border border-[var(--sidebar-border)] bg-black/20 px-2.5 py-1.5 text-[12px] text-white focus:border-[#F4BE4F] focus:outline-none"
            >
              <option value="all" className="text-black">All Branches ({branches.length})</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id} className="text-black">
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-2">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => canAccessModule(activeRole, item.key));
            if (visibleItems.length === 0) return null;
            const isGroupCollapsed = Boolean(collapsedGroups[group.id]);

            return (
              <div key={group.id}>
                {!isRail && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--sidebar-muted)] hover:text-white transition-colors"
                  >
                    <span className="truncate">{group.label}</span>
                    {isGroupCollapsed ? <ChevronRight className="h-3 w-3 shrink-0" /> : <ChevronDown className="h-3 w-3 shrink-0" />}
                  </button>
                )}
                {(!isGroupCollapsed || isRail) && (
                  <ul className="mt-0.5 space-y-0.5">
                    {visibleItems.map((item) => {
                      const Icon = item.icon;
                      const isActive =
                        location.pathname === item.path ||
                        (item.path !== '/dashboard' && location.pathname.startsWith(item.path + '/'));
                      const badgeCount = item.badgeKey ? badges[item.badgeKey] : 0;

                      return (
                        <li key={item.key}>
                          <NavLink
                            to={item.path}
                            onClick={() => setMobileMenuOpen(false)}
                            title={isRail ? item.label : undefined}
                            className={cn(
                              'flex items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150',
                              isRail && 'justify-center px-2 py-2',
                              isActive
                                ? 'bg-[var(--sidebar-active)] text-[var(--sidebar-active-fg)] shadow-sm'
                                : 'text-[var(--sidebar-fg)]/85 hover:bg-[var(--sidebar-hover)] hover:text-white',
                            )}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            {!isRail && (
                              <>
                                <span className="truncate flex-1">{item.label}</span>
                                {badgeCount > 0 && (
                                  <span
                                    className={cn(
                                      'rounded-full px-1.5 py-0 text-[10px] font-semibold tabular-nums leading-4',
                                      item.badgeKey === 'collections' || item.badgeKey === 'lowStock'
                                        ? 'bg-[#E6A425] text-[#243522]'
                                        : 'bg-white/15 text-white',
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

        {/* Footer Attribution */}
        <div className={cn('border-t border-[var(--sidebar-border)] px-3.5 py-2.5 shrink-0', isRail && 'px-1 text-center')}>
          {isRail ? (
            <span className="text-[10px] font-mono text-[var(--sidebar-muted)]">Poeage</span>
          ) : (
            <div className="space-y-0.5">
              <div className="text-[10px] text-[var(--sidebar-muted)]">Poeage AgroMach v1.0.0</div>
              <DeveloperCredit inverted />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-[width] duration-200 h-screen sticky top-0 z-30',
          sidebarCollapsed ? 'w-[72px]' : 'w-[265px]',
        )}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-[275px] max-w-[85vw] h-full shadow-elevated">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
