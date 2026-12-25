import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleCode } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppUIState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  selectedBranchId: string; // 'all' or branch id
  activeRole: RoleCode;
  compactTables: boolean;
  globalSearchOpen: boolean;
  dbReady: boolean;

  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setSelectedBranchId: (branchId: string) => void;
  setActiveRole: (role: RoleCode) => void;
  setCompactTables: (compact: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setDbReady: (ready: boolean) => void;
}

export const useAppStore = create<AppUIState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      selectedBranchId: 'all',
      activeRole: 'super_admin',
      compactTables: false,
      globalSearchOpen: false,
      dbReady: false,

      setTheme: (theme) => set({ theme }),
      toggleTheme: () => {
        const cur = get().theme;
        set({ theme: cur === 'dark' ? 'light' : 'dark' });
      },
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setSelectedBranchId: (selectedBranchId) => set({ selectedBranchId }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setCompactTables: (compactTables) => set({ compactTables }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
      setDbReady: (dbReady) => set({ dbReady }),
    }),
    {
      name: 'poeage-bakery-erp-prefs',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        selectedBranchId: state.selectedBranchId,
        activeRole: state.activeRole,
        compactTables: state.compactTables,
      }),
    }
  )
);
