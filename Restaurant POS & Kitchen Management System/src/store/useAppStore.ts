import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { RoleId } from "@/types";
import { todayISO } from "@/lib/utils";

interface AppStoreState {
  theme: "light" | "dark" | "system";
  activeBranchId: string; // "all" or branch id
  activeRoleId: RoleId;
  activeUserName: string;
  businessDate: string;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  globalSearchOpen: boolean;
  selectedStationId: string;
  setTheme: (theme: "light" | "dark" | "system") => void;
  setActiveBranchId: (id: string) => void;
  setActiveRoleId: (id: RoleId, userName?: string) => void;
  setBusinessDate: (date: string) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setSelectedStationId: (id: string) => void;
}

export const useAppStore = create<AppStoreState>()(
  persist(
    (set) => ({
      theme: "light",
      activeBranchId: "all",
      activeRoleId: "super_admin",
      activeUserName: "Arjun Krishnan (Admin)",
      businessDate: todayISO(),
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      globalSearchOpen: false,
      selectedStationId: "all",
      setTheme: (theme) => set({ theme }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setActiveRoleId: (activeRoleId, userName) =>
        set((s) => ({
          activeRoleId,
          activeUserName: userName ?? s.activeUserName,
        })),
      setBusinessDate: (businessDate) => set({ businessDate }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
      setSelectedStationId: (selectedStationId) => set({ selectedStationId }),
    }),
    {
      name: "poeage_dineflow360_prefs",
      partialize: (state) => ({
        theme: state.theme,
        activeBranchId: state.activeBranchId,
        activeRoleId: state.activeRoleId,
        activeUserName: state.activeUserName,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
