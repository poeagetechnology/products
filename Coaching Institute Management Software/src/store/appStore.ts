import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleId } from '@/config/roles';
import { BRAND } from '@/config/brand';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  activeRole: RoleId;
  activeBranchId: string; // 'all' or branch id
  academicSession: string;
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  globalSearchOpen: boolean;
  dbReady: boolean;
  demoStudentId: string;
  demoFacultyId: string;
  demoCounsellorName: string;

  setActiveRole: (role: RoleId) => void;
  setActiveBranchId: (branchId: string) => void;
  setAcademicSession: (session: string) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setDbReady: (ready: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeRole: 'super_admin',
      activeBranchId: 'all',
      academicSession: BRAND.defaultInstitute.academicSession,
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      globalSearchOpen: false,
      dbReady: false,
      demoStudentId: 'stu-0001',
      demoFacultyId: 'stf-001',
      demoCounsellorName: 'Priya Venkatesh',

      setActiveRole: (activeRole) => set({ activeRole }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setAcademicSession: (academicSession) => set({ academicSession }),
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
      setDbReady: (dbReady) => set({ dbReady }),
    }),
    {
      name: 'poeage-educoach360-prefs',
      partialize: (state) => ({
        activeRole: state.activeRole,
        activeBranchId: state.activeBranchId,
        academicSession: state.academicSession,
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
