import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleId } from '@/constants/branding';
import { getCurrentFinancialYear } from '@/utils/format';

export type ThemeMode = 'light' | 'dark' | 'system';

interface PreferenceState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  financialYear: string;
  activeRole: RoleId;
  activeClientPortalId: string;
  activeBranchFilter: string;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setFinancialYear: (fy: string) => void;
  setActiveRole: (role: RoleId) => void;
  setActiveClientPortalId: (id: string) => void;
  setActiveBranchFilter: (branchId: string) => void;
}

export const usePreferenceStore = create<PreferenceState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      financialYear: getCurrentFinancialYear(),
      activeRole: 'super_admin',
      activeClientPortalId: 'cl-0001',
      activeBranchFilter: 'all',
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setFinancialYear: (financialYear) => set({ financialYear }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setActiveClientPortalId: (activeClientPortalId) => set({ activeClientPortalId }),
      setActiveBranchFilter: (activeBranchFilter) => set({ activeBranchFilter }),
    }),
    {
      name: 'poeage-ca-preferences',
    },
  ),
);
