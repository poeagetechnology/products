import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserRoleId } from '@/config/roles';

interface AppState {
  theme: 'light' | 'dark' | 'system';
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  activeRole: UserRoleId;
  activeBranchId: string; // 'all' or branch id
  activeClientId: string; // 'all' or client id
  tableDensity: 'comfortable' | 'compact';
  searchOpen: boolean;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setActiveRole: (role: UserRoleId) => void;
  setActiveBranchId: (id: string) => void;
  setActiveClientId: (id: string) => void;
  setTableDensity: (density: 'comfortable' | 'compact') => void;
  setSearchOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      activeRole: 'administrator',
      activeBranchId: 'all',
      activeClientId: 'all',
      tableDensity: 'comfortable',
      searchOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setActiveClientId: (activeClientId) => set({ activeClientId }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
    }),
    {
      name: 'poeage-growthdesk-prefs',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        activeRole: state.activeRole,
        activeBranchId: state.activeBranchId,
        tableDensity: state.tableDensity,
      }),
    },
  ),
);
