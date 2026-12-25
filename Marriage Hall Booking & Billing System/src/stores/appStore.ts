import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DemoRoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  activeRole: DemoRoleId;
  activeBranchId: string; // 'all' or branch id
  globalSearchOpen: boolean;
  tableDensity: 'comfortable' | 'compact';
  recentRecords: Array<{ label: string; path: string; module: string; at: string }>;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setActiveRole: (role: DemoRoleId) => void;
  setActiveBranchId: (branchId: string) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setTableDensity: (density: 'comfortable' | 'compact') => void;
  addRecentRecord: (item: { label: string; path: string; module: string }) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      activeRole: 'super_admin',
      activeBranchId: 'all',
      globalSearchOpen: false,
      tableDensity: 'comfortable',
      recentRecords: [],
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      addRecentRecord: (item) =>
        set((s) => ({
          recentRecords: [
            { ...item, at: new Date().toISOString() },
            ...s.recentRecords.filter((r) => r.path !== item.path),
          ].slice(0, 12),
        })),
    }),
    {
      name: 'poeage-hall-manager-prefs',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        activeRole: state.activeRole,
        activeBranchId: state.activeBranchId,
        tableDensity: state.tableDensity,
        recentRecords: state.recentRecords,
      }),
    }
  )
);
