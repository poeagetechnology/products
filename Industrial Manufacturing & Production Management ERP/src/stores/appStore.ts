import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppUIState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  activePlantId: string; // 'all' or specific plantId
  activeShift: string;
  activeRole: RoleId;
  searchOpen: boolean;
  tableDensity: 'compact' | 'comfortable';
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
  setActivePlantId: (plantId: string) => void;
  setActiveShift: (shift: string) => void;
  setActiveRole: (role: RoleId) => void;
  setSearchOpen: (open: boolean) => void;
  setTableDensity: (density: 'compact' | 'comfortable') => void;
}

export const useAppStore = create<AppUIState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      activePlantId: 'all',
      activeShift: 'Shift A (06:00–14:00)',
      activeRole: 'admin',
      searchOpen: false,
      tableDensity: 'compact',
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setActivePlantId: (activePlantId) => set({ activePlantId }),
      setActiveShift: (activeShift) => set({ activeShift }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
    }),
    {
      name: 'poeage-forgeworks-ui-prefs',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        activePlantId: state.activePlantId,
        activeShift: state.activeShift,
        activeRole: state.activeRole,
        tableDensity: state.tableDensity,
      }),
    }
  )
);
