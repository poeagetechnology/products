import * as React from "react";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { seedDatabaseIfEmpty } from "@/database/seed";
import { BRAND } from "@/config/brand";
import { DeveloperCredit } from "@/components/common/DeveloperCredit";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const theme = useAppStore((s) => s.theme);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === "dark" ||
      (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.classList.toggle("dark", isDark);
  }, [theme]);

  React.useEffect(() => {
    let mounted = true;
    seedDatabaseIfEmpty(false)
      .catch((err) => {
        console.error("Failed to initialize IndexedDB:", err);
      })
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FAF8F5] dark:bg-[#121211] p-6 text-center">
        <img
          src={BRAND.developerLogoUrl}
          alt={BRAND.developerName}
          className="h-14 w-14 rounded-2xl object-contain bg-white p-1.5 shadow-sm"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
        <div className="space-y-1">
          <h1 className="font-heading text-xl font-bold text-[#292524] dark:text-[#F5F3EF]">
            {BRAND.productShortName}
          </h1>
          <p className="text-xs text-[#78716C]">{BRAND.productTagline}</p>
        </div>
        <div className="h-1.5 w-48 overflow-hidden rounded-full bg-[#E7E1DA] dark:bg-[#302E2A]">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-[#C2412D]" />
        </div>
        <p className="text-[11px] text-[#78716C]">Initializing local IndexedDB restaurant workspace…</p>
        <DeveloperCredit className="mt-4" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      {children}
      <Toaster position="top-right" richColors closeButton />
    </BrowserRouter>
  );
}
