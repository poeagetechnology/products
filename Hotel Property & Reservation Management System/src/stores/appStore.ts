import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { UserRoleId, PermissionAction } from '@/config/roles';
import { getRoleDefinition } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppUIState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  compactTables: boolean;
  selectedPropertyId: string; // 'all' or property id
  activeRoleId: UserRoleId;
  globalSearchOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
  setCompactTables: (compact: boolean) => void;
  setSelectedPropertyId: (propertyId: string) => void;
  setActiveRoleId: (roleId: UserRoleId) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  hasPermission: (action: PermissionAction, customMatrix?: Record<UserRoleId, PermissionAction[]>) => boolean;
  canAccessModule: (module: string) => boolean;
}

export const useAppStore = create<AppUIState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      compactTables: false,
      selectedPropertyId: 'prop-poeage-erode',
      activeRoleId: 'super_admin',
      globalSearchOpen: false,

      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
      setCompactTables: (compact) => set({ compactTables: compact }),
      setSelectedPropertyId: (propertyId) => set({ selectedPropertyId: propertyId }),
      setActiveRoleId: (roleId) => set({ activeRoleId: roleId }),
      setGlobalSearchOpen: (open) => set({ globalSearchOpen: open }),

      hasPermission: (action, customMatrix) => {
        const roleId = get().activeRoleId;
        if (customMatrix && customMatrix[roleId]) {
          return customMatrix[roleId].includes(action);
        }
        return getRoleDefinition(roleId).defaultPermissions.includes(action);
      },

      canAccessModule: (module) => {
        const role = getRoleDefinition(get().activeRoleId);
        if (role.modules === '*') return true;
        return role.modules.includes(module);
      },
    }),
    {
      name: 'poeage-hotel-pms-ui-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        compactTables: s.compactTables,
        selectedPropertyId: s.selectedPropertyId,
        activeRoleId: s.activeRoleId,
      }),
    }
  )
);

export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof window === 'undefined') return;
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
  root.classList.toggle('dark', isDark);
}
