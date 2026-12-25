import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { seedDatabase } from '@/database/seed/seedData';
import { useAppStore } from '@/stores/useAppStore';
import { AppShell } from '@/components/layout/AppShell';
import { BrandLogo, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { BRANDING } from '@/lib/branding';

import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ProductionsPage, NewProductionPage, ProjectDetailPage } from '@/features/productions/ProductionsPage';
import { ScriptsPage } from '@/features/scripts/ScriptsPage';
import { ScenesPage } from '@/features/scenes/ScenesPage';
import { ArtistsPage, NewArtistPage, ArtistDetailPage } from '@/features/artists/ArtistsPage';
import { CastingPipelinePage, CastingCallsPage, ApplicationsPage, AuditionsPage, EngagementsPage, CharactersPage } from '@/features/casting/CastingPipelinePage';
import { CrewPage, CrewAssignmentsPage } from '@/features/crew/CrewPage';
import { StripboardPage } from '@/features/stripboard/StripboardPage';
import { ShootSchedulePage, CallSheetsPage, DailyReportsPage, StoryboardsPage, ContinuityPage, ChecklistsPage } from '@/features/shoot-schedule/ShootingOpsPage';
import { LocationsPage, SetsPage, PropsPage, CostumesPage, EquipmentPage, LogisticsPage } from '@/features/equipment/ResourcesPage';
import { MediaLibraryPage, PostProductionPage } from '@/features/post-production/PostProductionPage';
import { BudgetsPage, ArtistPaymentsPage, CrewPaymentsPage, VendorsPage, ExpensesPage, PettyCashPage, InvoicesPage } from '@/features/budgets/FinancePage';
import { EmployeesPage, AttendancePage, PayrollPage, ReportsPage, NotificationsPage, ActivityPage, SettingsPage, HelpPage, AboutPage } from '@/features/settings/SystemPages';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
          <div className="max-w-md rounded-xl border border-border bg-card p-6 text-center space-y-3">
            <h2 className="text-lg font-bold">Something went wrong</h2>
            <p className="text-xs text-muted-foreground">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function NotFoundPage() {
  return (
    <div className="py-16 text-center space-y-3">
      <div className="font-display text-5xl font-bold text-primary">404</div>
      <h2 className="text-lg font-semibold">Workspace route not found</h2>
      <p className="text-xs text-muted-foreground">Return to the Poeage Film Production Command Centre.</p>
      <a href="/dashboard" className="inline-block rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground">
        Open Dashboard
      </a>
    </div>
  );
}

export function App() {
  const theme = useAppStore((s) => s.theme);
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  useEffect(() => {
    let mounted = true;
    seedDatabase(false)
      .then(() => {
        if (mounted) setReady(true);
      })
      .catch((err) => {
        if (mounted) setInitError(err instanceof Error ? err.message : 'Failed to initialize local IndexedDB.');
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (initError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#101216] text-[#F4F3F1] p-6">
        <div className="max-w-md rounded-xl border border-[#323944] bg-[#191D23] p-6 text-center space-y-3">
          <BrandLogo size="lg" className="mx-auto" />
          <h1 className="font-display text-lg font-bold">Database Initialization Error</h1>
          <p className="text-xs text-[#ADB4BF]">{initError}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#101216] text-[#F4F3F1] gap-4 p-6">
        <BrandLogo size="lg" />
        <div className="text-center space-y-1">
          <h1 className="font-display text-xl font-bold tracking-tight">{BRANDING.productName}</h1>
          <p className="text-xs text-[#C9A56A]">{BRANDING.productTagline}</p>
          <p className="text-[11px] text-[#84909E] pt-2">Initializing local IndexedDB demonstration workspace…</p>
        </div>
        <div className="h-1 w-48 rounded-full bg-[#232831] overflow-hidden">
          <div className="h-full w-2/3 rounded-full bg-[#D44B45] animate-pulse" />
        </div>
        <PoweredByPoeage className="pt-4" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/production-overview" element={<DashboardPage />} />
            <Route path="/calendar" element={<ShootSchedulePage />} />
            <Route path="/tasks" element={<ChecklistsPage />} />

            <Route path="/productions" element={<ProductionsPage />} />
            <Route path="/productions/new" element={<NewProductionPage />} />
            <Route path="/productions/:id" element={<ProjectDetailPage />} />
            <Route path="/milestones" element={<ChecklistsPage />} />
            <Route path="/documents" element={<MediaLibraryPage />} />

            <Route path="/scripts" element={<ScriptsPage />} />
            <Route path="/scripts/:id" element={<ScriptsPage />} />
            <Route path="/scenes" element={<ScenesPage />} />
            <Route path="/characters" element={<CharactersPage />} />
            <Route path="/storyboards" element={<StoryboardsPage />} />
            <Route path="/checklists" element={<ChecklistsPage />} />

            <Route path="/artists" element={<ArtistsPage />} />
            <Route path="/artists/new" element={<NewArtistPage />} />
            <Route path="/artists/:id" element={<ArtistDetailPage />} />
            <Route path="/casting-calls" element={<CastingCallsPage />} />
            <Route path="/casting" element={<CastingPipelinePage />} />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/auditions" element={<AuditionsPage />} />
            <Route path="/character-casting" element={<CharactersPage />} />
            <Route path="/engagements" element={<EngagementsPage />} />

            <Route path="/crew" element={<CrewPage />} />
            <Route path="/crew-assignments" element={<CrewAssignmentsPage />} />

            <Route path="/stripboard" element={<StripboardPage />} />
            <Route path="/shoot-schedule" element={<ShootSchedulePage />} />
            <Route path="/call-sheets" element={<CallSheetsPage />} />
            <Route path="/daily-reports" element={<DailyReportsPage />} />
            <Route path="/continuity" element={<ContinuityPage />} />

            <Route path="/locations" element={<LocationsPage />} />
            <Route path="/sets" element={<SetsPage />} />
            <Route path="/props" element={<PropsPage />} />
            <Route path="/costumes" element={<CostumesPage />} />

            <Route path="/equipment" element={<EquipmentPage />} />
            <Route path="/transportation" element={<LogisticsPage type="transport" />} />
            <Route path="/catering" element={<LogisticsPage type="catering" />} />
            <Route path="/accommodation" element={<LogisticsPage type="accommodation" />} />

            <Route path="/media-library" element={<MediaLibraryPage />} />
            <Route path="/post-production" element={<PostProductionPage />} />
            <Route path="/vfx" element={<PostProductionPage discipline="VFX" />} />
            <Route path="/sound" element={<PostProductionPage discipline="Sound" />} />
            <Route path="/music" element={<PostProductionPage discipline="Music" />} />
            <Route path="/colour-grading" element={<PostProductionPage discipline="Colour Grading" />} />
            <Route path="/deliverables" element={<PostProductionPage discipline="Deliverable" />} />

            <Route path="/budgets" element={<BudgetsPage />} />
            <Route path="/artist-payments" element={<ArtistPaymentsPage />} />
            <Route path="/crew-payments" element={<CrewPaymentsPage />} />
            <Route path="/vendors" element={<VendorsPage />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/petty-cash" element={<PettyCashPage />} />
            <Route path="/invoices" element={<InvoicesPage />} />

            <Route path="/employees" element={<EmployeesPage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/payroll" element={<PayrollPage />} />

            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/activity" element={<ActivityPage />} />

            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="/about" element={<AboutPage />} />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppShell>
        <Toaster position="bottom-right" richColors theme={theme === 'light' ? 'light' : 'dark'} />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
