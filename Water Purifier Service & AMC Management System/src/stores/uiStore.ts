import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserRole } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface UIState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  activeRole: UserRole;
  activeBranchId: string; // 'all' or branch id
  globalSearchOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setActiveRole: (role: UserRole) => void;
  setActiveBranchId: (branchId: string) => void;
  setGlobalSearchOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      activeRole: 'admin',
      activeBranchId: 'all',
      globalSearchOpen: false,
      setTheme: (theme) => set({ theme }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
    }),
    {
      name: 'poeage-aquacare-ui',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        activeRole: state.activeRole,
        activeBranchId: state.activeBranchId,
      }),
    }
  )
);
