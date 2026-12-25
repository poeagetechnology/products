import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useAppStore } from '@/stores/appStore';
import { seedDatabaseIfEmpty } from '@/database/seed';
import { AppShell } from '@/components/layout/AppShell';
import { BrandLogo, PoweredByPoeage } from '@/components/branding/Branding';
import { BRANDING } from '@/config/branding';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { Button, EmptyState } from '@/components/ui/primitives';

import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { TodayClinicPage } from '@/features/today/TodayClinicPage';
import { PatientsPage } from '@/features/patients/PatientsPage';
import { PatientRegisterPage } from '@/features/patients/PatientRegisterPage';
import { PatientProfilePage } from '@/features/patients/PatientProfilePage';
import { AppointmentsPage } from '@/features/appointments/AppointmentsPage';
import { DentalChartPage } from '@/features/dental-chart/DentalChartPage';
import { ConsultationsPage } from '@/features/consultations/ConsultationsPage';
import { TreatmentPlansPage } from '@/features/treatment-plans/TreatmentPlansPage';
import { TreatmentSessionsPage } from '@/features/treatment-sessions/TreatmentSessionsPage';
import {
  ChairsPage, DentalLabPage, DentistsPage, EquipmentPage, FollowUpsPage,
  ImagingPage, ImplantsPage, OrthodonticsPage, PrescriptionsPage, ProceduresPage, SterilizationPage,
} from '@/features/dental-ops/DentalOpsPages';
import {
  BillingPage, EstimatesPage, ExpensesPage, InsurancePage, PaymentsPage,
} from '@/features/finance/FinancePages';
import {
  InventoryPage, MedicinesPage, ProcurementPage, SuppliersPage,
} from '@/features/inventory/InventoryPages';
import {
  AttendancePage, EmployeesPage, FeedbackPage, LeavePage, PayrollPage,
} from '@/features/hr/HrPages';
import { ReportsPage } from '@/features/reports/ReportsPage';
import {
  ActivityHistoryPage, HelpPage, NotificationsPage, SettingsPage,
} from '@/features/system/SystemPages';

const NotFoundPage: React.FC = () => (
  <EmptyState
    title="Page Not Found"
    description="The requested route does not exist in Poeage Dental Clinic & Patient Management System."
    action={<Button onClick={() => (window.location.href = '/dashboard')}>Return to Dashboard</Button>}
  />
);

export const App: React.FC = () => {
  const { theme, dbReady, dbError, setDbReady } = useAppStore();

  // Apply light/dark theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Initialize & seed Dexie database once
  useEffect(() => {
    let active = true;
    seedDatabaseIfEmpty()
      .then(() => {
        if (active) setDbReady(true, null);
      })
      .catch((err) => {
        console.error('Database initialization failed:', err);
        if (active) setDbReady(false, err instanceof Error ? err.message : 'IndexedDB initialization error.');
      });
    return () => {
      active = false;
    };
  }, [setDbReady]);

  if (dbError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="max-w-md rounded-card border border-danger/30 bg-surface p-6 text-center space-y-3">
          <BrandLogo size="lg" className="justify-center" />
          <h1 className="font-heading text-lg font-bold text-text-primary">Database Initialization Error</h1>
          <p className="text-xs text-text-secondary">{dbError}</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </div>
    );
  }

  if (!dbReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 gap-4">
        <BrandLogo size="xl" />
        <div className="text-center space-y-1">
          <h1 className="font-heading text-xl font-bold text-text-primary">{BRANDING.productName}</h1>
          <p className="text-xs text-text-secondary">{BRANDING.productTagline}</p>
        </div>
        <div className="h-1.5 w-48 overflow-hidden rounded-full bg-border">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
        </div>
        <p className="text-[11px] text-text-muted">Preparing local IndexedDB demonstration workspace…</p>
        <PoweredByPoeage />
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
            <Route path="/today" element={<TodayClinicPage />} />
            <Route path="/appointments" element={<AppointmentsPage />} />
            <Route path="/patients" element={<PatientsPage />} />
            <Route path="/patients/new" element={<PatientRegisterPage />} />
            <Route path="/patients/:id" element={<PatientProfilePage />} />
            <Route path="/dental-chart" element={<DentalChartPage />} />
            <Route path="/consultations" element={<ConsultationsPage />} />
            <Route path="/treatment-plans" element={<TreatmentPlansPage />} />
            <Route path="/treatment-sessions" element={<TreatmentSessionsPage />} />
            <Route path="/orthodontics" element={<OrthodonticsPage />} />
            <Route path="/implants" element={<ImplantsPage />} />
            <Route path="/imaging" element={<ImagingPage />} />
            <Route path="/prescriptions" element={<PrescriptionsPage />} />
            <Route path="/dentists" element={<DentistsPage />} />
            <Route path="/chairs" element={<ChairsPage />} />
            <Route path="/procedures" element={<ProceduresPage />} />
            <Route path="/dental-lab" element={<DentalLabPage />} />
            <Route path="/sterilization" element={<SterilizationPage />} />
            <Route path="/equipment" element={<EquipmentPage />} />
            <Route path="/follow-ups" element={<FollowUpsPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/medicines" element={<MedicinesPage />} />
            <Route path="/suppliers" element={<SuppliersPage />} />
            <Route path="/procurement" element={<ProcurementPage />} />
            <Route path="/estimates" element={<EstimatesPage />} />
            <Route path="/billing" element={<BillingPage />} />
            <Route path="/payments" element={<PaymentsPage />} />
            <Route path="/insurance" element={<InsurancePage />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/employees" element={<EmployeesPage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/leave" element={<LeavePage />} />
            <Route path="/payroll" element={<PayrollPage />} />
            <Route path="/feedback" element={<FeedbackPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/activity" element={<ActivityHistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppShell>
        <Toaster richColors position="bottom-right" />
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
