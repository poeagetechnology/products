import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleId } from '@/types/models';

export interface AppState {
  theme: 'light' | 'dark' | 'system';
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  tableDensity: 'compact' | 'comfortable';
  activeFinancialYear: string;
  roleId: RoleId;
  activeActorName: string;
  demoDonorId: string;
  demoVolunteerId: string;
  globalSearchOpen: boolean;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  setMobileSidebarOpen: (v: boolean) => void;
  setTableDensity: (d: 'compact' | 'comfortable') => void;
  setActiveFinancialYear: (fy: string) => void;
  setRoleId: (roleId: RoleId) => void;
  setDemoDonorId: (id: string) => void;
  setDemoVolunteerId: (id: string) => void;
  setGlobalSearchOpen: (v: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      tableDensity: 'comfortable',
      activeFinancialYear: 'FY 2026-27',
      roleId: 'super_admin',
      activeActorName: 'Kavitha Subramanian',
      demoDonorId: 'dnr-0001',
      demoVolunteerId: 'vol-001',
      globalSearchOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      setActiveFinancialYear: (activeFinancialYear) => set({ activeFinancialYear }),
      setRoleId: (roleId) => set({ roleId }),
      setDemoDonorId: (demoDonorId) => set({ demoDonorId }),
      setDemoVolunteerId: (demoVolunteerId) => set({ demoVolunteerId }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
    }),
    {
      name: 'poeage-ngo-ui-prefs',
      partialize: (s) => ({
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        tableDensity: s.tableDensity,
        activeFinancialYear: s.activeFinancialYear,
        roleId: s.roleId,
        demoDonorId: s.demoDonorId,
        demoVolunteerId: s.demoVolunteerId,
      }),
    }
  )
);
