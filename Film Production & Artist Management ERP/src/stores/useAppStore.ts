import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserRoleId } from '@/domain/policies/roles';

export type ThemeMode = 'dark' | 'light' | 'system';

interface AppState {
  theme: ThemeMode;
  activeRole: UserRoleId;
  activeProjectId: string | 'all';
  activeBranchId: string | 'all';
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  compactTables: boolean;
  searchOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  setActiveRole: (role: UserRoleId) => void;
  setActiveProjectId: (projectId: string | 'all') => void;
  setActiveBranchId: (branchId: string | 'all') => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setCompactTables: (compact: boolean) => void;
  setSearchOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'dark',
      activeRole: 'super_admin',
      activeProjectId: 'all',
      activeBranchId: 'all',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      compactTables: false,
      searchOpen: false,
      setTheme: (theme) => set({ theme }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setActiveProjectId: (activeProjectId) => set({ activeProjectId }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setCompactTables: (compactTables) => set({ compactTables }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
    }),
    {
      name: 'poeage-film-erp-prefs',
      partialize: (state) => ({
        theme: state.theme,
        activeRole: state.activeRole,
        activeProjectId: state.activeProjectId,
        activeBranchId: state.activeBranchId,
        sidebarCollapsed: state.sidebarCollapsed,
        compactTables: state.compactTables,
      }),
    }
  )
);
