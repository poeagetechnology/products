import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleId } from '@/config/permissions';

export type ThemeMode = 'light' | 'dark' | 'system';
export type TableDensity = 'comfortable' | 'compact';

interface AppState {
  activeRole: RoleId;
  activeUserName: string;
  activeUserEmail: string;
  activeBranchId: string; // 'all' or branch id
  activeProjectId: string; // 'all' or project id
  theme: ThemeMode;
  density: TableDensity;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  commandOpen: boolean;
  quickCreateOpen: boolean;
  recentProjectIds: string[];

  setActiveRole: (role: RoleId) => void;
  setActiveBranchId: (id: string) => void;
  setActiveProjectId: (id: string) => void;
  setTheme: (theme: ThemeMode) => void;
  setDensity: (density: TableDensity) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  setQuickCreateOpen: (open: boolean) => void;
}

const ROLE_USERS: Record<RoleId, { name: string; email: string }> = {
  super_admin: { name: 'Ar. Karthik Subramanian', email: 'karthik@poeagearchstudio.in' },
  practice_owner: { name: 'Ar. Karthik Subramanian', email: 'karthik@poeagearchstudio.in' },
  principal_architect: { name: 'Ar. Meenakshi Sundaram', email: 'meenakshi@poeagearchstudio.in' },
  associate_architect: { name: 'Ar. Vijay Narayanan', email: 'vijay@poeagearchstudio.in' },
  project_architect: { name: 'Ar. Priya Dharshini', email: 'priya@poeagearchstudio.in' },
  junior_architect: { name: 'Ar. Santhosh Kumar', email: 'santhosh@poeagearchstudio.in' },
  draftsperson: { name: 'R. Murugesan', email: 'murugesan@poeagearchstudio.in' },
  bim_coordinator: { name: 'S. Deepika', email: 'deepika@poeagearchstudio.in' },
  visualization_designer: { name: 'K. Vignesh', email: 'vignesh@poeagearchstudio.in' },
  document_controller: { name: 'L. Kavitha', email: 'kavitha@poeagearchstudio.in' },
  site_architect: { name: 'Ar. Pradeep Raj', email: 'pradeep@poeagearchstudio.in' },
  practice_manager: { name: 'N. Revathi', email: 'revathi@poeagearchstudio.in' },
  bd_executive: { name: 'A. Harish', email: 'harish@poeagearchstudio.in' },
  accountant: { name: 'M. Balasubramanian', email: 'accounts@poeagearchstudio.in' },
  consultant_viewer: { name: 'Er. Ramesh Krishnan (Axis Structural)', email: 'ramesh@axisstructural.in' },
  client_viewer: { name: 'Mr. Senthil Nathan (Client)', email: 'senthil@clientdemo.in' },
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeRole: 'super_admin',
      activeUserName: ROLE_USERS.super_admin.name,
      activeUserEmail: ROLE_USERS.super_admin.email,
      activeBranchId: 'all',
      activeProjectId: 'all',
      theme: 'light',
      density: 'comfortable',
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      commandOpen: false,
      quickCreateOpen: false,
      recentProjectIds: [],

      setActiveRole: (role) =>
        set({
          activeRole: role,
          activeUserName: ROLE_USERS[role].name,
          activeUserEmail: ROLE_USERS[role].email,
        }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setActiveProjectId: (activeProjectId) =>
        set((state) => ({
          activeProjectId,
          recentProjectIds:
            activeProjectId === 'all'
              ? state.recentProjectIds
              : [activeProjectId, ...state.recentProjectIds.filter((id) => id !== activeProjectId)].slice(0, 6),
        })),
      setTheme: (theme) => set({ theme }),
      setDensity: (density) => set({ density }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      setQuickCreateOpen: (quickCreateOpen) => set({ quickCreateOpen }),
    }),
    {
      name: 'poeage-archstudio-prefs',
      partialize: (state) => ({
        activeRole: state.activeRole,
        activeUserName: state.activeUserName,
        activeUserEmail: state.activeUserEmail,
        activeBranchId: state.activeBranchId,
        activeProjectId: state.activeProjectId,
        theme: state.theme,
        density: state.density,
        sidebarCollapsed: state.sidebarCollapsed,
        recentProjectIds: state.recentProjectIds,
      }),
    },
  ),
);
