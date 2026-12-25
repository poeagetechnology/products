import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DemoRoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  activeBranchId: string; // 'ALL' or branch id
  activeRoleId: DemoRoleId;
  activeUserName: string;
  activeUserId: string;
  searchOpen: boolean;
  tableDensity: 'comfortable' | 'compact';
  dashboardRange: 'today' | 'week' | 'month' | 'quarter' | 'all';
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setActiveBranchId: (branchId: string) => void;
  setActiveRole: (roleId: DemoRoleId, userName?: string, userId?: string) => void;
  setSearchOpen: (open: boolean) => void;
  setTableDensity: (density: 'comfortable' | 'compact') => void;
  setDashboardRange: (range: 'today' | 'week' | 'month' | 'quarter' | 'all') => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      activeBranchId: 'ALL',
      activeRoleId: 'super_admin',
      activeUserName: 'Aravind Krishnan',
      activeUserId: 'usr-01',
      searchOpen: false,
      tableDensity: 'comfortable',
      dashboardRange: 'all',
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setActiveRole: (activeRoleId, userName, userId) =>
        set((s) => ({
          activeRoleId,
          activeUserName: userName ?? s.activeUserName,
          activeUserId: userId ?? s.activeUserId,
        })),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      setDashboardRange: (dashboardRange) => set({ dashboardRange }),
    }),
    {
      name: 'poeage-event-erp-prefs',
      partialize: (s) => ({
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        activeBranchId: s.activeBranchId,
        activeRoleId: s.activeRoleId,
        activeUserName: s.activeUserName,
        activeUserId: s.activeUserId,
        tableDensity: s.tableDensity,
      }),
    },
  ),
);
