import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DemoRoleId } from '@/types/erp';

export type ThemeMode = 'light' | 'dark' | 'system';
export type DensityMode = 'comfortable' | 'compact';
export type LangCode = 'en' | 'ta';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  selectedCampusId: string; // 'all' or campus.id
  selectedAcademicYearId: string;
  demoRole: DemoRoleId;
  activeLanguage: LangCode;
  tableDensity: DensityMode;
  commandPaletteOpen: boolean;
  selectedParentStudentId: string;
  favorites: string[];

  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setSelectedCampusId: (campusId: string) => void;
  setSelectedAcademicYearId: (yearId: string) => void;
  setDemoRole: (role: DemoRoleId) => void;
  setLanguage: (lang: LangCode) => void;
  setTableDensity: (density: DensityMode) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setSelectedParentStudentId: (id: string) => void;
  toggleFavorite: (route: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      selectedCampusId: 'all',
      selectedAcademicYearId: '',
      demoRole: 'super_admin',
      activeLanguage: 'en',
      tableDensity: 'compact',
      commandPaletteOpen: false,
      selectedParentStudentId: '',
      favorites: ['/dashboard', '/students', '/attendance/daily', '/fees/collection', '/examinations/marks'],

      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),
      setSelectedCampusId: (selectedCampusId) => set({ selectedCampusId }),
      setSelectedAcademicYearId: (selectedAcademicYearId) => set({ selectedAcademicYearId }),
      setDemoRole: (demoRole) => set({ demoRole }),
      setLanguage: (activeLanguage) => set({ activeLanguage }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
      setSelectedParentStudentId: (selectedParentStudentId) => set({ selectedParentStudentId }),
      toggleFavorite: (route) =>
        set((s) => ({
          favorites: s.favorites.includes(route)
            ? s.favorites.filter((r) => r !== route)
            : [...s.favorites, route],
        })),
    }),
    {
      name: 'poeage-school360-prefs-v1',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        selectedCampusId: state.selectedCampusId,
        selectedAcademicYearId: state.selectedAcademicYearId,
        demoRole: state.demoRole,
        activeLanguage: state.activeLanguage,
        tableDensity: state.tableDensity,
        selectedParentStudentId: state.selectedParentStudentId,
        favorites: state.favorites,
      }),
    }
  )
);
