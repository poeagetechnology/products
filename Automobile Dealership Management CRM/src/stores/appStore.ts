import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';
export type TableDensity = 'compact' | 'normal' | 'comfortable';
export type ReportingPeriod = '7d' | '30d' | '90d' | '120d' | 'all';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  selectedBranchId: string; // 'all' or branch id
  simulatedRole: RoleId;
  simulatedStaffName: string;
  tableDensity: TableDensity;
  reportingPeriod: ReportingPeriod;
  commandOpen: boolean;
  recentSearches: string[];
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setSelectedBranchId: (branchId: string) => void;
  setSimulatedRole: (role: RoleId) => void;
  setTableDensity: (density: TableDensity) => void;
  setReportingPeriod: (period: ReportingPeriod) => void;
  setCommandOpen: (open: boolean) => void;
  addRecentSearch: (query: string) => void;
}

const ROLE_DEFAULT_NAMES: Record<RoleId, string> = {
  admin: 'Arjun Karthik',
  owner: 'Vikramaditya Rao',
  gm: 'Meenakshi Sundaram',
  sales_manager: 'Prakash Narayanan',
  sales_consultant: 'Kavya Ramesh',
  inventory_manager: 'Senthil Murugan',
  fi_executive: 'Divya Krishnan',
  delivery_coordinator: 'Harish Balaji',
  after_sales: 'Nandhini Raj',
  accountant: 'Raghavendra Iyer',
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      selectedBranchId: 'all',
      simulatedRole: 'admin',
      simulatedStaffName: ROLE_DEFAULT_NAMES.admin,
      tableDensity: 'normal',
      reportingPeriod: '120d',
      commandOpen: false,
      recentSearches: [],
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setSelectedBranchId: (selectedBranchId) => set({ selectedBranchId }),
      setSimulatedRole: (simulatedRole) =>
        set({ simulatedRole, simulatedStaffName: ROLE_DEFAULT_NAMES[simulatedRole] }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      setReportingPeriod: (reportingPeriod) => set({ reportingPeriod }),
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      addRecentSearch: (query) =>
        set((s) => {
          const trimmed = query.trim();
          if (!trimmed) return s;
          return {
            recentSearches: [trimmed, ...s.recentSearches.filter((q) => q !== trimmed)].slice(0, 6),
          };
        }),
    }),
    {
      name: 'poeage-autodrive-prefs',
      partialize: (s) => ({
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        selectedBranchId: s.selectedBranchId,
        simulatedRole: s.simulatedRole,
        simulatedStaffName: s.simulatedStaffName,
        tableDensity: s.tableDensity,
        reportingPeriod: s.reportingPeriod,
        recentSearches: s.recentSearches,
      }),
    }
  )
);
