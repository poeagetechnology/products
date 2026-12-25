import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserRole, PermissionAction } from '@/config/constants';
import { ROLE_PERMISSIONS } from '@/config/constants';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  selectedBranchId: string; // 'all' or specific branch id
  activeRole: UserRole;
  activeUserName: string;
  compactTables: boolean;
  searchOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setSelectedBranchId: (branchId: string) => void;
  setActiveRole: (role: UserRole, userName?: string) => void;
  setCompactTables: (compact: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  can: (action: PermissionAction) => boolean;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      selectedBranchId: 'all',
      activeRole: 'Super Administrator',
      activeUserName: 'Karthik Sundaram',
      compactTables: false,
      searchOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((s) => ({
          theme: s.theme === 'dark' ? 'light' : 'dark',
        })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setSelectedBranchId: (selectedBranchId) => set({ selectedBranchId }),
      setActiveRole: (activeRole, userName) =>
        set((s) => ({ activeRole, activeUserName: userName ?? s.activeUserName })),
      setCompactTables: (compactTables) => set({ compactTables }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      can: (action) => {
        const role = get().activeRole;
        return ROLE_PERMISSIONS[role]?.[action] ?? false;
      },
    }),
    {
      name: 'poeage-travel-crm-prefs-v1',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        selectedBranchId: state.selectedBranchId,
        activeRole: state.activeRole,
        activeUserName: state.activeUserName,
        compactTables: state.compactTables,
      }),
    },
  ),
);
