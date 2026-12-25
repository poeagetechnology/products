import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserRoleId } from '@/config/roles';
import { BRAND_CONFIG } from '@/config/brand';

export interface AppState {
  activeRole: UserRoleId;
  activeUserName: string;
  activeBranchId: string; // 'all' or branch id
  academicSession: string;
  theme: 'light' | 'dark' | 'system';
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  activeParentChildId: string;
  activeTeacherClassroomId: string;
  parentReadingSize: 'normal' | 'large';
  tableDensity: 'comfortable' | 'compact';
  setActiveRole: (role: UserRoleId, userName?: string) => void;
  setActiveBranchId: (branchId: string) => void;
  setAcademicSession: (session: string) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  toggleSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setActiveParentChildId: (childId: string) => void;
  setActiveTeacherClassroomId: (classroomId: string) => void;
  setParentReadingSize: (size: 'normal' | 'large') => void;
  setTableDensity: (density: 'comfortable' | 'compact') => void;
}

const DEFAULT_ROLE_NAMES: Record<UserRoleId, string> = {
  super_admin: 'Meenakshi Sundaram',
  owner: 'Karthikeyan Raman',
  centre_director: 'Anitha Krishnan',
  branch_manager: 'Senthil Kumar',
  principal: 'Lakshmi Narayanan',
  academic_coordinator: 'Divya Bharathi',
  admission_coordinator: 'Priya Venkatesh',
  receptionist: 'Kavitha Rajan',
  lead_teacher: 'Revathi Balasubramanian',
  classroom_teacher: 'Nandhini Selvam',
  teaching_assistant: 'Deepika Mohan',
  daycare_caregiver: 'Shanthi Palanisamy',
  childcare_supervisor: 'Vasanthi Murugan',
  safeguarding_staff: 'Dr. Uma Maheshwari',
  wellness_staff: 'Sister Jeyanthi',
  accountant: 'Balaji Subramanian',
  transport_coordinator: 'Murugesan K.',
  kitchen_coordinator: 'Selvi Natarajan',
  inventory_manager: 'Ramesh Babu',
  parent_comm_coordinator: 'Gayathri Devi',
  parent: 'Suresh & Kavya Nair (Demo Parent)',
  authorized_guardian: 'Raghavan Iyer (Grandparent Demo)',
  authorized_pickup: 'Vikram Menon (Pickup Demo)',
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeRole: 'super_admin',
      activeUserName: DEFAULT_ROLE_NAMES.super_admin,
      activeBranchId: 'all',
      academicSession: BRAND_CONFIG.defaultAcademicSession,
      theme: BRAND_CONFIG.defaultTheme,
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      activeParentChildId: 'CH-001',
      activeTeacherClassroomId: 'CLS-01',
      parentReadingSize: 'normal',
      tableDensity: 'comfortable',
      setActiveRole: (role, userName) =>
        set({
          activeRole: role,
          activeUserName: userName ?? DEFAULT_ROLE_NAMES[role] ?? 'Demo User',
        }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setAcademicSession: (academicSession) => set({ academicSession }),
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),
      setActiveParentChildId: (activeParentChildId) => set({ activeParentChildId }),
      setActiveTeacherClassroomId: (activeTeacherClassroomId) => set({ activeTeacherClassroomId }),
      setParentReadingSize: (parentReadingSize) => set({ parentReadingSize }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
    }),
    {
      name: 'poeage-littlesteps360-prefs',
    }
  )
);
