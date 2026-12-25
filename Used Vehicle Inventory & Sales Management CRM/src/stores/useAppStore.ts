import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserRole } from '@/types/models';
import { ROLE_DEFINITIONS } from '@/config/permissions';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  selectedBranchId: string; // 'all' or branch UUID
  dateRangeDays: number; // 30, 90, 120, 365
  currentRole: UserRole;
  searchOpen: boolean;
  compareVehicleIds: string[];
  tableDensity: 'comfortable' | 'compact';

  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setSelectedBranchId: (id: string) => void;
  setDateRangeDays: (days: number) => void;
  setCurrentRole: (role: UserRole) => void;
  setSearchOpen: (open: boolean) => void;
  toggleCompareVehicle: (id: string) => void;
  clearCompareVehicles: () => void;
  setTableDensity: (d: 'comfortable' | 'compact') => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      selectedBranchId: 'all',
      dateRangeDays: 120,
      currentRole: 'administrator',
      searchOpen: false,
      compareVehicleIds: [],
      tableDensity: 'compact',

      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
      setSelectedBranchId: (selectedBranchId) => set({ selectedBranchId }),
      setDateRangeDays: (dateRangeDays) => set({ dateRangeDays }),
      setCurrentRole: (currentRole) => set({ currentRole }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      toggleCompareVehicle: (id) =>
        set((s) => {
          if (s.compareVehicleIds.includes(id)) {
            return { compareVehicleIds: s.compareVehicleIds.filter((x) => x !== id) };
          }
          if (s.compareVehicleIds.length >= 4) {
            return { compareVehicleIds: [...s.compareVehicleIds.slice(1), id] };
          }
          return { compareVehicleIds: [...s.compareVehicleIds, id] };
        }),
      clearCompareVehicles: () => set({ compareVehicleIds: [] }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
    }),
    {
      name: 'poeage-autovault-preferences',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        selectedBranchId: state.selectedBranchId,
        dateRangeDays: state.dateRangeDays,
        currentRole: state.currentRole,
        tableDensity: state.tableDensity,
      }),
    }
  )
);

export function usePermission(key: keyof typeof ROLE_DEFINITIONS['administrator']['permissions']): boolean {
  const role = useAppStore((s) => s.currentRole);
  return ROLE_DEFINITIONS[role]?.permissions[key] ?? false;
}
