import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleCode } from '@/types/permissions';

export type ThemeMode = 'light' | 'dark' | 'system';

interface UIState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  selectedBranchId: string; // 'all' or branch id
  activeRole: RoleCode;
  activeDemoUserName: string;
  compactTables: boolean;
  globalSearchOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setSelectedBranchId: (branchId: string) => void;
  setActiveRole: (role: RoleCode, userName?: string) => void;
  setCompactTables: (compact: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      selectedBranchId: 'all',
      activeRole: 'super_admin',
      activeDemoUserName: 'Demo Super Administrator',
      compactTables: false,
      globalSearchOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => {
        const current = get().theme;
        const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
        set({ theme: next });
      },
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setSelectedBranchId: (selectedBranchId) => set({ selectedBranchId }),
      setActiveRole: (activeRole, userName) =>
        set({
          activeRole,
          activeDemoUserName: userName ?? get().activeDemoUserName,
        }),
      setCompactTables: (compactTables) => set({ compactTables }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
    }),
    {
      name: 'poeage-hospital-erp-ui-prefs',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        selectedBranchId: state.selectedBranchId,
        activeRole: state.activeRole,
        activeDemoUserName: state.activeDemoUserName,
        compactTables: state.compactTables,
      }),
    }
  )
);
