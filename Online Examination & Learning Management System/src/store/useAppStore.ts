import { create } from 'zustand';
import { STORAGE_KEYS } from '@/config/brand';
import type { RoleId } from '@/types/models';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  activeRole: RoleId;
  activeUserName: string;
  activeLearnerId: string;
  activeInstructorId: string;
  activeInstitutionId: string; // 'all' or institution id
  activeSessionId: string;
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  globalSearchOpen: boolean;
  readingScale: number;
  setRole: (role: RoleId) => void;
  setInstitution: (institutionId: string) => void;
  setSession: (sessionId: string) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setReadingScale: (scale: number) => void;
}

const getStored = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const saveStored = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
};

const ROLE_NAMES: Record<RoleId, string> = {
  super_admin: 'Dr. Aravindhan Sundaram (Super Admin)',
  institution_admin: 'Prof. Meenakshi Krishnan (Inst. Admin)',
  academic_coordinator: 'Dr. Karthik Subramanian (Academic Coord.)',
  learning_program_manager: 'Ms. Ananya Balasubramanian (Program Mgr.)',
  course_creator: 'Prof. Nandhini Raman (Course Creator)',
  instructor: 'Dr. Karthik Subramanian (Instructor)',
  subject_expert: 'Dr. Priya Natarajan (Subject Expert)',
  content_reviewer: 'Prof. Swathi Nair (Content Reviewer)',
  exam_controller: 'Dr. Vignesh Iyer (Exam Controller)',
  question_bank_manager: 'Prof. Deepak Venkatesh (QB Manager)',
  exam_coordinator: 'Mr. Prakash Murugan (Exam Coord.)',
  examiner: 'Prof. Surya Narayan (Examiner)',
  evaluator: 'Dr. Kavya Subramanian (Evaluator)',
  results_approver: 'Dr. Aravindhan Sundaram (Results Approver)',
  training_manager: 'Ms. Divya Krishnan (Training Mgr.)',
  learner: 'Aarav Subramanian (Learner)',
  parent_guardian: 'Mr. Subramanian Raman (Parent/Guardian)',
  student_support: 'Ms. Harini Selvam (Support Exec.)',
  report_viewer: 'Mr. Balaji Iyer (Report Viewer)',
};

export function applyThemeToDom(theme: ThemeMode): void {
  const root = document.documentElement;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
  root.classList.toggle('dark', isDark);
}

const initialTheme = getStored<ThemeMode>(STORAGE_KEYS.theme, 'light');
const initialSession = getStored<{ role: RoleId; institutionId: string; sessionId: string }>(
  STORAGE_KEYS.session,
  { role: 'super_admin', institutionId: 'all', sessionId: 'sess_2' }
);
const initialSidebarCollapsed = getStored<boolean>(STORAGE_KEYS.sidebarCollapsed, false);
const initialPrefs = getStored<{ readingScale: number }>(STORAGE_KEYS.preferences, { readingScale: 1 });

export const useAppStore = create<AppState>((set) => ({
  activeRole: initialSession.role || 'super_admin',
  activeUserName: ROLE_NAMES[initialSession.role || 'super_admin'],
  activeLearnerId: 'lrn_1',
  activeInstructorId: 'instr_1',
  activeInstitutionId: initialSession.institutionId || 'all',
  activeSessionId: initialSession.sessionId || 'sess_2',
  theme: initialTheme,
  sidebarCollapsed: initialSidebarCollapsed,
  mobileMenuOpen: false,
  globalSearchOpen: false,
  readingScale: initialPrefs.readingScale || 1,

  setRole: (role) =>
    set((s) => {
      saveStored(STORAGE_KEYS.session, {
        role,
        institutionId: s.activeInstitutionId,
        sessionId: s.activeSessionId,
      });
      return { activeRole: role, activeUserName: ROLE_NAMES[role] };
    }),

  setInstitution: (institutionId) =>
    set((s) => {
      saveStored(STORAGE_KEYS.session, {
        role: s.activeRole,
        institutionId,
        sessionId: s.activeSessionId,
      });
      return { activeInstitutionId: institutionId };
    }),

  setSession: (sessionId) =>
    set((s) => {
      saveStored(STORAGE_KEYS.session, {
        role: s.activeRole,
        institutionId: s.activeInstitutionId,
        sessionId,
      });
      return { activeSessionId: sessionId };
    }),

  setTheme: (theme) => {
    saveStored(STORAGE_KEYS.theme, theme);
    applyThemeToDom(theme);
    set({ theme });
  },

  toggleSidebar: () =>
    set((s) => {
      const next = !s.sidebarCollapsed;
      saveStored(STORAGE_KEYS.sidebarCollapsed, next);
      return { sidebarCollapsed: next };
    }),

  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  setGlobalSearchOpen: (open) => set({ globalSearchOpen: open }),

  setReadingScale: (scale) => {
    const clamped = Math.min(1.4, Math.max(0.85, scale));
    document.documentElement.style.setProperty('--reading-scale', String(clamped));
    saveStored(STORAGE_KEYS.preferences, { readingScale: clamped });
    set({ readingScale: clamped });
  },
}));
