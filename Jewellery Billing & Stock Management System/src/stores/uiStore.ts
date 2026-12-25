import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';
export type TableDensity = 'comfortable' | 'compact';

interface UIState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  selectedBranchId: string; // 'ALL' or specific branch id
  activeRoleId: RoleId;
  activeUserName: string;
  tableDensity: TableDensity;
  recentSearches: string[];
  commandPaletteOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setSelectedBranchId: (branchId: string) => void;
  setActiveRole: (roleId: RoleId, userName?: string) => void;
  setTableDensity: (density: TableDensity) => void;
  addRecentSearch: (query: string) => void;
  setCommandPaletteOpen: (open: boolean) => void;
}

const ROLE_DEFAULT_USER: Record<RoleId, string> = {
  admin: 'Karthik Subramanian',
  owner: 'Vetri Velmurugan',
  manager: 'Anitha Rajendran',
  billing: 'Deepak Narayanan',
  inventory: 'Senthil Kumar',
  purchase: 'Meenakshi Sundaram',
  workshop: 'Murugan Achari',
  accountant: 'Lakshmi Priya',
};

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      selectedBranchId: 'ALL',
      activeRoleId: 'admin',
      activeUserName: ROLE_DEFAULT_USER.admin,
      tableDensity: 'comfortable',
      recentSearches: [],
      commandPaletteOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
      setSelectedBranchId: (selectedBranchId) => set({ selectedBranchId }),
      setActiveRole: (activeRoleId, userName) =>
        set({
          activeRoleId,
          activeUserName: userName ?? ROLE_DEFAULT_USER[activeRoleId] ?? 'Demo User',
        }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      addRecentSearch: (query) =>
        set((s) => {
          const clean = query.trim();
          if (!clean) return s;
          const next = [clean, ...s.recentSearches.filter((q) => q !== clean)].slice(0, 8);
          return { recentSearches: next };
        }),
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
    }),
    {
      name: 'poeage-jewellery-ui-prefs',
      partialize: (s) => ({
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        selectedBranchId: s.selectedBranchId,
        activeRoleId: s.activeRoleId,
        activeUserName: s.activeUserName,
        tableDensity: s.tableDensity,
        recentSearches: s.recentSearches,
      }),
    }
  )
);
