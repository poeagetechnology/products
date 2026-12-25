import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { RoleKey } from '@/config/roles'

interface AppState {
  activeBranchId: string // 'all' or specific branchId
  activeRole: RoleKey
  theme: 'light' | 'dark'
  sidebarCollapsed: boolean
  mobileMenuOpen: boolean
  globalSearchOpen: boolean
  dbSeeded: boolean
  setActiveBranchId: (id: string) => void
  setActiveRole: (role: RoleKey) => void
  setTheme: (theme: 'light' | 'dark') => void
  toggleTheme: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleSidebar: () => void
  setMobileMenuOpen: (open: boolean) => void
  setGlobalSearchOpen: (open: boolean) => void
  setDbSeeded: (seeded: boolean) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeBranchId: 'all',
      activeRole: 'super_admin',
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      globalSearchOpen: false,
      dbSeeded: false,
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
      setDbSeeded: (dbSeeded) => set({ dbSeeded }),
    }),
    {
      name: 'poeage-yoga-manager-prefs',
      partialize: (state) => ({
        activeBranchId: state.activeBranchId,
        activeRole: state.activeRole,
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    },
  ),
)
