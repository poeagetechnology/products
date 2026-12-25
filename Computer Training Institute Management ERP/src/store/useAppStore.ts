import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  activeRoleId: RoleId;
  activeBranchId: string; // 'ALL' or branch id
  activeSessionId: string;
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  searchOpen: boolean;
  dbReady: boolean;
  seedingMessage: string;

  setActiveRole: (roleId: RoleId) => void;
  setActiveBranch: (branchId: string) => void;
  setActiveSession: (sessionId: string) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setDbReady: (ready: boolean, message?: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeRoleId: 'super_admin',
      activeBranchId: 'ALL',
      activeSessionId: 'SES-2026-27',
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      searchOpen: false,
      dbReady: false,
      seedingMessage: 'Initializing local database...',

      setActiveRole: (activeRoleId) => set({ activeRoleId }),
      setActiveBranch: (activeBranchId) => set({ activeBranchId }),
      setActiveSession: (activeSessionId) => set({ activeSessionId }),
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      setDbReady: (dbReady, message) =>
        set((s) => ({ dbReady, seedingMessage: message ?? s.seedingMessage })),
    }),
    {
      name: 'poeage-techacademy360-prefs',
      partialize: (state) => ({
        activeRoleId: state.activeRoleId,
        activeBranchId: state.activeBranchId,
        activeSessionId: state.activeSessionId,
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
