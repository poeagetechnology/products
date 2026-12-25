import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { RoleId } from '@/config/roles'

export type ThemeMode = 'light' | 'dark' | 'system'

interface AppState {
  theme: ThemeMode
  sidebarCollapsed: boolean
  mobileMenuOpen: boolean
  selectedBranchId: string // 'all' or branch id
  activeRoleId: RoleId
  activeUserName: string
  commandPaletteOpen: boolean
  dateRangeDays: 7 | 30 | 90 | 365
  setTheme: (theme: ThemeMode) => void
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setMobileMenuOpen: (open: boolean) => void
  setSelectedBranchId: (branchId: string) => void
  setActiveRoleId: (roleId: RoleId) => void
  setCommandPaletteOpen: (open: boolean) => void
  setDateRangeDays: (days: 7 | 30 | 90 | 365) => void
}

const ROLE_DEMO_USERS: Record<RoleId, string> = {
  admin: 'Karthik Sundaram (Admin)',
  owner: 'Senthil Murugan (Owner)',
  ops_manager: 'Priya Venkatesh (Ops Mgr)',
  booking_exec: 'Ananya Raj (Booking Exec)',
  dispatch_coord: 'Vignesh Kumar (Dispatcher)',
  fleet_manager: 'Ramesh Babu (Fleet Mgr)',
  driver_demo: 'Murugesan P (Driver)',
  hub_manager: 'Deepak Natarajan (Hub Mgr)',
  delivery_coord: 'Kavitha Selvam (Delivery)',
  accountant: 'Lakshmi Narayanan (Accountant)',
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      selectedBranchId: 'all',
      activeRoleId: 'admin',
      activeUserName: ROLE_DEMO_USERS.admin,
      commandPaletteOpen: false,
      dateRangeDays: 30,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setSelectedBranchId: (selectedBranchId) => set({ selectedBranchId }),
      setActiveRoleId: (activeRoleId) =>
        set({ activeRoleId, activeUserName: ROLE_DEMO_USERS[activeRoleId] }),
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
      setDateRangeDays: (dateRangeDays) => set({ dateRangeDays }),
    }),
    {
      name: 'poeage-freightflow-prefs-v1',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        selectedBranchId: state.selectedBranchId,
        activeRoleId: state.activeRoleId,
        activeUserName: state.activeUserName,
        dateRangeDays: state.dateRangeDays,
      }),
    }
  )
)
