import { create } from 'zustand';

interface AppState {
  isDbReady: boolean;
  searchOpen: boolean;
  mobileSidebarOpen: boolean;
  activeTimer: {
    employeeId: string;
    clientId?: string;
    engagementId?: string;
    description: string;
    startedAt: number;
  } | null;
  setDbReady: (ready: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setMobileSidebarOpen: (open: boolean) => void;
  startTimer: (payload: Omit<NonNullable<AppState['activeTimer']>, 'startedAt'>) => void;
  stopTimer: () => NonNullable<AppState['activeTimer']> | null;
}

export const useAppStore = create<AppState>((set, get) => ({
  isDbReady: false,
  searchOpen: false,
  mobileSidebarOpen: false,
  activeTimer: null,
  setDbReady: (isDbReady) => set({ isDbReady }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),
  startTimer: (payload) => set({ activeTimer: { ...payload, startedAt: Date.now() } }),
  stopTimer: () => {
    const current = get().activeTimer;
    set({ activeTimer: null });
    return current;
  },
}));
