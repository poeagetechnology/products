import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DemoRoleId } from '@/config/roles';

interface AppState {
  selectedBranchId: string; // 'all' or branch id
  activeRoleId: DemoRoleId;
  activeUserName: string;
  activeUserEmail: string;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  theme: 'light' | 'dark';
  tableDensity: 'comfortable' | 'compact';
  commandSearchOpen: boolean;
  setSelectedBranchId: (id: string) => void;
  setActiveRoleId: (roleId: DemoRoleId) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileSidebarOpen: (open: boolean) => void;
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setTableDensity: (density: 'comfortable' | 'compact') => void;
  setCommandSearchOpen: (open: boolean) => void;
}

const ROLE_USER_MAP: Record<DemoRoleId, { name: string; email: string }> = {
  super_admin: { name: 'Kavitha Selvam', email: 'admin.demo@example.com' },
  business_owner: { name: 'Meenakshi Sundaram', email: 'owner.demo@example.com' },
  branch_manager: { name: 'Anitha Murugan', email: 'manager.demo@example.com' },
  receptionist: { name: 'Archana Kumar', email: 'reception.demo@example.com' },
  beautician: { name: 'Anjali Devi', email: 'anjali.demo@example.com' },
  bridal_artist: { name: 'Sowmiya Raj', email: 'sowmiya.demo@example.com' },
  cashier: { name: 'Divya Krishnan', email: 'cashier.demo@example.com' },
  inventory_manager: { name: 'Karthik Rajan', email: 'inventory.demo@example.com' },
  accountant: { name: 'Prakash Nair', email: 'accounts.demo@example.com' },
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      selectedBranchId: 'all',
      activeRoleId: 'super_admin',
      activeUserName: ROLE_USER_MAP.super_admin.name,
      activeUserEmail: ROLE_USER_MAP.super_admin.email,
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      theme: 'light',
      tableDensity: 'comfortable',
      commandSearchOpen: false,
      setSelectedBranchId: (selectedBranchId) => set({ selectedBranchId }),
      setActiveRoleId: (activeRoleId) => {
        const user = ROLE_USER_MAP[activeRoleId];
        set({
          activeRoleId,
          activeUserName: user.name,
          activeUserEmail: user.email,
        });
      },
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
      setTheme: (theme) => set({ theme }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      setCommandSearchOpen: (commandSearchOpen) => set({ commandSearchOpen }),
    }),
    {
      name: 'poeage-beauty-preferences',
      partialize: (state) => ({
        selectedBranchId: state.selectedBranchId,
        activeRoleId: state.activeRoleId,
        activeUserName: state.activeUserName,
        activeUserEmail: state.activeUserEmail,
        sidebarCollapsed: state.sidebarCollapsed,
        theme: state.theme,
        tableDensity: state.tableDensity,
      }),
    },
  ),
);
