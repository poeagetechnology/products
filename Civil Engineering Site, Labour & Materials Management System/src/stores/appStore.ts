import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleKey } from '../config/permissions';
import type { TableDensity, ThemeMode } from '../config/theme';
import { todayISO } from '../utils/format';

interface AppState {
  activeRole: RoleKey;
  activeSiteId: string; // 'all' or site id
  activeBranchId: string; // 'all' or branch id
  activeDate: string;
  theme: ThemeMode;
  tableDensity: TableDensity;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  globalSearchOpen: boolean;
  quickCreateOpen: boolean;
  recentSiteIds: string[];

  setActiveRole: (role: RoleKey) => void;
  setActiveSiteId: (siteId: string) => void;
  setActiveBranchId: (branchId: string) => void;
  setActiveDate: (date: string) => void;
  setTheme: (theme: ThemeMode) => void;
  setTableDensity: (density: TableDensity) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setQuickCreateOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      activeRole: 'super_admin',
      activeSiteId: 'all',
      activeBranchId: 'all',
      activeDate: todayISO(),
      theme: 'light',
      tableDensity: 'comfortable',
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      globalSearchOpen: false,
      quickCreateOpen: false,
      recentSiteIds: [],

      setActiveRole: (activeRole) => set({ activeRole }),
      setActiveSiteId: (activeSiteId) => {
        const prev = get().recentSiteIds.filter((id) => id !== activeSiteId);
        const recentSiteIds = activeSiteId !== 'all' ? [activeSiteId, ...prev].slice(0, 5) : prev;
        set({ activeSiteId, recentSiteIds });
      },
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setActiveDate: (activeDate) => set({ activeDate }),
      setTheme: (theme) => set({ theme }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebarCollapsed: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),
      setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
      setQuickCreateOpen: (quickCreateOpen) => set({ quickCreateOpen }),
    }),
    {
      name: 'poeage-civil-preferences',
      partialize: (state) => ({
        activeRole: state.activeRole,
        activeSiteId: state.activeSiteId,
        activeBranchId: state.activeBranchId,
        theme: state.theme,
        tableDensity: state.tableDensity,
        sidebarCollapsed: state.sidebarCollapsed,
        recentSiteIds: state.recentSiteIds,
      }),
    },
  ),
);
