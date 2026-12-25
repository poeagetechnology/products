import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DemoRoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';
export type DateRangePreset = 'today' | 'week' | 'month' | 'quarter' | 'all';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  activeBranchId: string; // 'all' or branch id
  activeRoleId: DemoRoleId;
  dateRangePreset: DateRangePreset;
  commandOpen: boolean;
  quickCreateOpen: boolean;
  tableDensity: 'comfortable' | 'compact';

  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  setMobileMenuOpen: (v: boolean) => void;
  setActiveBranchId: (id: string) => void;
  setActiveRoleId: (id: DemoRoleId) => void;
  setDateRangePreset: (preset: DateRangePreset) => void;
  setCommandOpen: (v: boolean) => void;
  setQuickCreateOpen: (v: boolean) => void;
  setTableDensity: (d: 'comfortable' | 'compact') => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      activeBranchId: 'all',
      activeRoleId: 'super_admin',
      dateRangePreset: 'month',
      commandOpen: false,
      quickCreateOpen: false,
      tableDensity: 'comfortable',

      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setActiveRoleId: (activeRoleId) => set({ activeRoleId }),
      setDateRangePreset: (dateRangePreset) => set({ dateRangePreset }),
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      setQuickCreateOpen: (quickCreateOpen) => set({ quickCreateOpen }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
    }),
    {
      name: 'poeage-salon-ui-prefs-v1',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        activeBranchId: state.activeBranchId,
        activeRoleId: state.activeRoleId,
        tableDensity: state.tableDensity,
      }),
    },
  ),
);
