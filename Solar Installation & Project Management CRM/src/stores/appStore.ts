import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserRole } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  currentRole: UserRole;
  selectedBranchId: string; // 'all' or branch id
  globalSearchOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setCurrentRole: (role: UserRole) => void;
  setSelectedBranchId: (branchId: string) => void;
  setGlobalSearchOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      currentRole: 'administrator',
      selectedBranchId: 'all',
      globalSearchOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setCurrentRole: (currentRole) => set({ currentRole }),
      setSelectedBranchId: (selectedBranchId) => set({ selectedBranchId }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
    }),
    {
      name: 'poeage-solarflow-ui-prefs',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        currentRole: state.currentRole,
        selectedBranchId: state.selectedBranchId,
      }),
    }
  )
);
