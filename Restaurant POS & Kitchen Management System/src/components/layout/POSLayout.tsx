import { Link, Outlet, useNavigate } from "react-router-dom";
import { ArrowLeft, ChefHat, LayoutGrid, Moon, Sun, Utensils } from "lucide-react";
import { BRAND } from "@/config/brand";
import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { DeveloperCredit } from "@/components/common/DeveloperCredit";

export function POSLayout() {
  const navigate = useNavigate();
  const { theme, setTheme } = useAppStore();

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <header className="flex h-13 shrink-0 items-center justify-between border-b border-border bg-[var(--sidebar)] px-3 text-white">
        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/dashboard")}
            className="text-white hover:bg-white/10 hover:text-white h-8 px-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Admin</span>
          </Button>
          <div className="h-5 w-px bg-white/15" />
          <Link to="/pos" className="flex items-center gap-2">
            <img
              src={BRAND.developerLogoUrl}
              alt={BRAND.developerName}
              className="h-6 w-6 rounded bg-white p-0.5 object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <span className="font-heading text-sm font-bold">{BRAND.productShortName} POS</span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <DeveloperCredit compact className="hidden md:flex text-zinc-400 mr-2" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/dining/floor-plan")}
            className="text-white hover:bg-white/10 hover:text-white h-8"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Floor Plan</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/orders/held")}
            className="text-white hover:bg-white/10 hover:text-white h-8"
          >
            <Utensils className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Held</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/kitchen")}
            className="text-amber-300 hover:bg-white/10 hover:text-amber-200 h-8"
          >
            <ChefHat className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">KDS</span>
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="text-white hover:bg-white/10 hover:text-white"
          >
            {theme === "dark" ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </header>
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
