import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DemoRoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';
export type TableDensity = 'comfortable' | 'compact';

interface UIState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  globalSearchOpen: boolean;
  activeBranchId: string; // 'all' or branch id
  activeRole: DemoRoleId;
  activeUserName: string;
  tableDensity: TableDensity;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setActiveBranchId: (branchId: string) => void;
  setActiveRole: (role: DemoRoleId) => void;
  setActiveUserName: (name: string) => void;
  setTableDensity: (density: TableDensity) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      globalSearchOpen: false,
      activeBranchId: 'all',
      activeRole: 'administrator',
      activeUserName: 'Karthik Raj (Demo Admin)',
      tableDensity: 'comfortable',
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setActiveUserName: (activeUserName) => set({ activeUserName }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
    }),
    {
      name: 'poeage-agromach-ui-prefs',
      partialize: (s) => ({
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        activeBranchId: s.activeBranchId,
        activeRole: s.activeRole,
        activeUserName: s.activeUserName,
        tableDensity: s.tableDensity,
      }),
    },
  ),
);
