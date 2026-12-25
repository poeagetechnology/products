import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { type ModuleKey, type PermissionAction, type UserRoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  theme: ThemeMode;
  compactTable: boolean;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  globalSearchOpen: boolean;
  selectedBranchId: string; // 'all' or branch id
  activeRole: UserRoleId;
  customPermissions: Partial<Record<UserRoleId, Partial<Record<ModuleKey, PermissionAction[]>>>>;
  dbReady: boolean;
  dbError: string | null;

  setTheme: (theme: ThemeMode) => void;
  setCompactTable: (compact: boolean) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setSelectedBranchId: (branchId: string) => void;
  setActiveRole: (role: UserRoleId) => void;
  setRolePermission: (role: UserRoleId, module: ModuleKey, actions: PermissionAction[]) => void;
  resetCustomPermissions: () => void;
  setDbReady: (ready: boolean, error?: string | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      compactTable: false,
      sidebarCollapsed: false,
      mobileNavOpen: false,
      globalSearchOpen: false,
      selectedBranchId: 'all',
      activeRole: 'super_admin',
      customPermissions: {},
      dbReady: false,
      dbError: null,

      setTheme: (theme) => set({ theme }),
      setCompactTable: (compactTable) => set({ compactTable }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
      setSelectedBranchId: (selectedBranchId) => set({ selectedBranchId }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setRolePermission: (role, module, actions) =>
        set((s) => ({
          customPermissions: {
            ...s.customPermissions,
            [role]: {
              ...(s.customPermissions[role] || {}),
              [module]: actions,
            },
          },
        })),
      resetCustomPermissions: () => set({ customPermissions: {} }),
      setDbReady: (dbReady, error = null) => set({ dbReady, dbError: error }),
    }),
    {
      name: 'poeage-dental-ui-prefs-v1',
      partialize: (state) => ({
        theme: state.theme,
        compactTable: state.compactTable,
        sidebarCollapsed: state.sidebarCollapsed,
        selectedBranchId: state.selectedBranchId,
        activeRole: state.activeRole,
        customPermissions: state.customPermissions,
      }),
    }
  )
);
