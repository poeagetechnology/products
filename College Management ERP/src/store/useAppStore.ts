import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { RoleId } from '@/config/roles'

export type ThemeMode = 'light' | 'dark' | 'system'
export type TableDensity = 'compact' | 'comfortable'

interface AppState {
  theme: ThemeMode
  sidebarCollapsed: boolean
  activeRole: RoleId
  activeCampusId: string // 'all' or campus id
  activeAcademicYearId: string
  activeSemester: number | 'all'
  tableDensity: TableDensity
  demoStudentId: string
  dbReady: boolean
  setTheme: (theme: ThemeMode) => void
  toggleSidebar: () => void
  setSidebarCollapsed: (v: boolean) => void
  setActiveRole: (role: RoleId) => void
  setActiveCampusId: (campusId: string) => void
  setActiveAcademicYearId: (id: string) => void
  setActiveSemester: (sem: number | 'all') => void
  setTableDensity: (density: TableDensity) => void
  setDemoStudentId: (id: string) => void
  setDbReady: (ready: boolean) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      activeRole: 'super_admin',
      activeCampusId: 'all',
      activeAcademicYearId: 'ay-2026-27',
      activeSemester: 'all',
      tableDensity: 'comfortable',
      demoStudentId: 'stu-0001',
      dbReady: false,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setActiveCampusId: (activeCampusId) => set({ activeCampusId }),
      setActiveAcademicYearId: (activeAcademicYearId) => set({ activeAcademicYearId }),
      setActiveSemester: (activeSemester) => set({ activeSemester }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      setDemoStudentId: (demoStudentId) => set({ demoStudentId }),
      setDbReady: (dbReady) => set({ dbReady }),
    }),
    {
      name: 'poeage-campus360-prefs',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        activeRole: state.activeRole,
        activeCampusId: state.activeCampusId,
        activeAcademicYearId: state.activeAcademicYearId,
        activeSemester: state.activeSemester,
        tableDensity: state.tableDensity,
        demoStudentId: state.demoStudentId,
      }),
    },
  ),
)
