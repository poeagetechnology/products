import * as React from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Bell,
  Building2,
  ChefHat,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShoppingCart,
  Sun,
  UserCircle,
  X,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { NAV_SECTIONS } from "@/config/navigation";
import { ROLES, getRoleById } from "@/config/roles";
import { db } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { DeveloperCredit } from "@/components/common/DeveloperCredit";
import { GlobalSearch } from "./GlobalSearch";
import type { RoleId } from "@/types";

export function AdminLayout() {
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    activeBranchId,
    setActiveBranchId,
    activeRoleId,
    setActiveRoleId,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    setGlobalSearchOpen,
    businessDate,
  } = useAppStore();

  const [notifOpen, setNotifOpen] = React.useState(false);

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const settings = useLiveQuery(() => db.settings.get("global"), []);
  const notifications = useLiveQuery(
    () => db.notifications.orderBy("createdAt").reverse().limit(12).toArray(),
    []
  ) ?? [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const activeRole = getRoleById(activeRoleId);

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    await Promise.all(unread.map((n) => db.notifications.update(n.id, { read: true })));
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[var(--sidebar)] text-[var(--sidebar-foreground)]">
      {/* Brand Header */}
      <div className="flex h-15 items-center justify-between gap-2 border-b border-[var(--sidebar-border)] px-3.5 shrink-0">
        <Link
          to="/dashboard"
          className="flex items-center gap-2.5 min-w-0"
          onClick={() => isMobile && setMobileSidebarOpen(false)}
        >
          <img
            src={BRAND.developerLogoUrl}
            alt={BRAND.developerName}
            className="h-8 w-8 rounded-lg object-contain bg-white/95 p-0.5 shrink-0"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0">
              <div className="font-heading text-sm font-bold leading-tight truncate text-white">
                {BRAND.productShortName}
              </div>
              <div className="text-[10px] text-[var(--sidebar-muted)] truncate">
                {settings?.restaurantName ?? BRAND.demoRestaurantName}
              </div>
            </div>
          )}
        </Link>
        {isMobile ? (
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="rounded-md p-1 text-[var(--sidebar-muted)] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden lg:inline-flex rounded-md p-1 text-[var(--sidebar-muted)] hover:bg-white/10 hover:text-white cursor-pointer"
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="space-y-0.5">
            {(!sidebarCollapsed || isMobile) && (
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--sidebar-muted)]">
                {section.title}
              </div>
            )}
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/dashboard" || item.to === "/orders" || item.to === "/inventory" || item.to === "/finance" || item.to === "/kitchen"}
                  onClick={() => isMobile && setMobileSidebarOpen(false)}
                  title={sidebarCollapsed && !isMobile ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                      isActive
                        ? "bg-primary text-white shadow-xs"
                        : "text-[#D6D3D1] hover:bg-white/8 hover:text-white",
                      sidebarCollapsed && !isMobile && "justify-center px-2"
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {(!sidebarCollapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer credit */}
      <div className="border-t border-[var(--sidebar-border)] px-3.5 py-2.5 shrink-0">
        {(!sidebarCollapsed || isMobile) ? (
          <DeveloperCredit compact className="text-[var(--sidebar-muted)]" />
        ) : (
          <a
            href={BRAND.developerWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="flex justify-center text-[10px] font-bold text-[#65D6B1]"
            title="Crafted By Poeage"
          >
            LO
          </a>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:block sticky top-0 h-screen shrink-0 transition-[width] duration-200 z-30",
          sidebarCollapsed ? "w-[68px]" : "w-[248px]"
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <aside className="relative z-10 w-[264px] max-w-[85vw] h-full shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-15 items-center justify-between gap-2 border-b border-border bg-card/95 backdrop-blur-sm px-3 sm:px-5 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden shrink-0"
              onClick={() => setMobileSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>

            {/* Branch Selector */}
            <div className="hidden sm:flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
              <Select
                value={activeBranchId}
                onChange={(e) => setActiveBranchId(e.target.value)}
                className="h-8 w-[170px] text-xs font-medium"
                aria-label="Select branch"
              >
                <option value="all">All Branches (3)</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </div>

            {/* Global Search Trigger */}
            <button
              onClick={() => setGlobalSearchOpen(true)}
              className="flex h-8 items-center gap-2 rounded-lg border border-border bg-muted/40 px-2.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer sm:w-[210px] justify-between"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline">Search orders, items...</span>
              </span>
              <kbd className="hidden md:inline rounded border border-border bg-card px-1 text-[10px]">Ctrl K</kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="hidden xl:inline-flex items-center rounded-md bg-muted px-2 py-1 text-[11px] font-mono-num text-muted-foreground">
              {businessDate}
            </span>

            <Button size="sm" onClick={() => navigate("/pos")} className="h-8 px-2.5 sm:px-3">
              <ShoppingCart className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">POS</span>
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate("/kitchen")} className="h-8 px-2.5 sm:px-3">
              <ChefHat className="h-3.5 w-3.5 text-[#D97706]" />
              <span className="hidden sm:inline">KDS</span>
            </Button>

            {/* Notifications */}
            <div className="relative">
              <Button variant="ghost" size="icon" className="h-8 w-8 relative" onClick={() => setNotifOpen((v) => !v)}>
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 z-50 w-80 rounded-xl border border-border bg-card p-3 shadow-xl">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold">Notifications</span>
                      <button onClick={markAllRead} className="text-[11px] text-primary hover:underline cursor-pointer">
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto space-y-1.5">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-muted-foreground">No notifications</p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={async () => {
                              await db.notifications.update(n.id, { read: true });
                              setNotifOpen(false);
                              if (n.route) navigate(n.route);
                            }}
                            className={cn(
                              "w-full text-left rounded-lg p-2 text-xs hover:bg-muted transition-colors cursor-pointer",
                              !n.read && "bg-primary/5 border border-primary/15"
                            )}
                          >
                            <div className="font-semibold text-foreground">{n.title}</div>
                            <div className="text-muted-foreground mt-0.5">{n.message}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Theme toggle */}
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleTheme} title="Toggle theme">
              {theme === "dark" ? <Sun className="h-4 w-4 text-[#FBBF24]" /> : <Moon className="h-4 w-4" />}
            </Button>

            {/* Demo Role Switcher */}
            <div className="hidden md:flex items-center gap-1.5 pl-1 border-l border-border">
              <UserCircle className="h-4 w-4 text-muted-foreground shrink-0" />
              <Select
                value={activeRoleId}
                onChange={(e) => {
                  const rid = e.target.value as RoleId;
                  const role = getRoleById(rid);
                  setActiveRoleId(rid, role.name);
                  if (rid === "waiter" || rid === "captain") navigate("/portal/waiter");
                  else if (rid === "cashier") navigate("/portal/cashier");
                  else if (rid === "head_chef") navigate("/portal/kitchen");
                  else if (rid === "inventory_manager") navigate("/portal/inventory");
                }}
                className="h-8 w-[148px] text-xs"
                title={`Active Demo Role: ${activeRole.name}`}
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 max-w-[1680px] w-full mx-auto">
          <Outlet />
        </main>

        {/* Subtle bottom bar */}
        <footer className="border-t border-border bg-card/50 px-5 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted-foreground no-print">
          <span>
            {BRAND.productShortName} v{BRAND.version} • Local IndexedDB Demonstration Mode (No external backend)
          </span>
          <DeveloperCredit compact />
        </footer>
      </div>

      <GlobalSearch />
    </div>
  );
}
