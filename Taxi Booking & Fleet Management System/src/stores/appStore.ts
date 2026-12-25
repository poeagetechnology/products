import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppUIState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  selectedBranchId: string; // 'all' or branch id
  activeRoleId: RoleId;
  activeUserName: string;
  compactTable: boolean;
  globalSearchOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
  setSelectedBranchId: (branchId: string) => void;
  setActiveRoleId: (roleId: RoleId) => void;
  setCompactTable: (compact: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
}

export const useAppStore = create<AppUIState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      selectedBranchId: 'all',
      activeRoleId: 'super_admin',
      activeUserName: 'Karthik Rajendran',
      compactTable: false,
      globalSearchOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setSelectedBranchId: (selectedBranchId) => set({ selectedBranchId }),
      setActiveRoleId: (activeRoleId) => set({ activeRoleId }),
      setCompactTable: (compactTable) => set({ compactTable }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
    }),
    {
      name: 'poeage-fleet-ui-prefs',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        selectedBranchId: state.selectedBranchId,
        activeRoleId: state.activeRoleId,
        compactTable: state.compactTable,
      }),
    }
  )
);
