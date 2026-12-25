import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ensureDatabaseSeeded } from '@/database/seed/seedData';
import { useAppStore } from '@/stores/useAppStore';
import { BRANDING } from '@/config/branding';
import { AppShell } from '@/components/layout/AppShell';
import { BrandLogo, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { TodayOperationsPage } from '@/features/operations/TodayOperationsPage';
import { TasksPage } from '@/features/tasks/TasksPage';
import { CalendarPage } from '@/features/calendar/CalendarPage';
import { LeadsPage } from '@/features/leads/LeadsPage';
import { PipelinePage } from '@/features/pipeline/PipelinePage';
import { EnquiriesPage } from '@/features/enquiries/EnquiriesPage';
import { FollowUpsPage } from '@/features/follow-ups/FollowUpsPage';
import { CustomersPage } from '@/features/customers/CustomersPage';
import { CorporateClientsPage } from '@/features/corporate/CorporateClientsPage';
import { DestinationsPage } from '@/features/destinations/DestinationsPage';
import { PackagesPage } from '@/features/packages/PackagesPage';
import { ItineraryBuilderPage } from '@/features/itineraries/ItineraryBuilderPage';
import { QuotationsPage } from '@/features/quotations/QuotationsPage';
import { DeparturesPage } from '@/features/departures/DeparturesPage';
import { NewBookingPage } from '@/features/bookings/NewBookingPage';
import { BookingsPage } from '@/features/bookings/BookingsPage';
import { TravelersPage } from '@/features/travelers/TravelersPage';
import { CancellationsRefundsPage } from '@/features/refunds/CancellationsRefundsPage';
import {
  DocumentTrackerPage,
  GroundTransportPage,
  GuidesPage,
  HotelsOpsPage,
  RoomingListPage,
  TransportOpsPage,
  VouchersPage,
} from '@/features/operations/TravelOpsPages';
import {
  SupplierOrdersPage,
  SupplierSettlementsPage,
  SuppliersPage,
} from '@/features/suppliers/SuppliersPages';
import {
  CommissionsPage,
  ExpensesPage,
  InstallmentsPage,
  InvoicesPage,
  PaymentsPage,
  ProfitabilityPage,
} from '@/features/finance/FinancePages';
import {
  AttendancePage,
  EmployeesPage,
  FeedbackPage,
  LeavePage,
  PayrollPage,
} from '@/features/hr/HrPages';
import { ReportsPage } from '@/features/reports/ReportsPage';
import {
  AboutSoftwarePage,
  ActivityHistoryPage,
  HelpGuidePage,
  NotFoundPage,
  NotificationsPage,
  SettingsPage,
} from '@/features/system/SystemPages';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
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
        <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center bg-background text-foreground">
          <BrandLogo className="mb-4 border border-border" />
          <h1 className="font-heading text-xl font-bold">Application Recovery</h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-btn bg-primary px-4 py-2 text-sm font-medium text-white"
          >
            Reload Workspace
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => {
  const theme = useAppStore((s) => s.theme);
  const [ready, setReady] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  useEffect(() => {
    ensureDatabaseSeeded()
      .then(() => setReady(true))
      .catch((err) => {
        console.error('Database initialization error:', err);
        setBootError(err instanceof Error ? err.message : 'IndexedDB failed to initialize.');
      });
  }, []);

  if (bootError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center text-foreground">
        <BrandLogo className="mb-4 border border-border" />
        <h1 className="font-heading text-xl font-bold text-danger">Database Initialization Error</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{bootError}</p>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#132C45] text-white p-6">
        <BrandLogo onDark className="h-14 px-4 mb-5" imgClassName="h-10 max-w-[200px]" />
        <div className="font-heading text-xl font-bold tracking-tight">{BRANDING.productName}</div>
        <div className="mt-1 text-sm text-sky-200/90">{BRANDING.productTagline}</div>
        <div className="mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-white/15">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-[#E68152]" />
        </div>
        <div className="mt-3 text-xs text-slate-300">Initializing local IndexedDB workspace...</div>
        <PoweredByPoeage onDark className="mt-8" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster richColors position="top-right" closeButton />
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/operations/today" element={<TodayOperationsPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/calendar" element={<CalendarPage />} />

            {/* Sales & CRM */}
            <Route path="/leads" element={<LeadsPage />} />
            <Route path="/enquiries" element={<EnquiriesPage />} />
            <Route path="/pipeline" element={<PipelinePage />} />
            <Route path="/follow-ups" element={<FollowUpsPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/corporate" element={<CorporateClientsPage />} />

            {/* Tour Planning */}
            <Route path="/destinations" element={<DestinationsPage />} />
            <Route path="/packages" element={<PackagesPage />} />
            <Route path="/itineraries" element={<ItineraryBuilderPage />} />
            <Route path="/customized-tours" element={<ItineraryBuilderPage />} />
            <Route path="/quotations" element={<QuotationsPage />} />
            <Route path="/departures" element={<DeparturesPage />} />

            {/* Bookings */}
            <Route path="/bookings/new" element={<NewBookingPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
            <Route path="/bookings/calendar" element={<CalendarPage />} />
            <Route path="/bookings/confirmations" element={<BookingsPage title="Booking Confirmations — Demo" />} />
            <Route path="/travelers" element={<TravelersPage />} />
            <Route path="/cancellations" element={<CancellationsRefundsPage />} />

            {/* Travel Operations */}
            <Route path="/operations/departures" element={<DeparturesPage />} />
            <Route path="/operations/manifests" element={<TravelersPage />} />
            <Route path="/operations/rooming" element={<RoomingListPage />} />
            <Route path="/operations/hotels" element={<HotelsOpsPage />} />
            <Route path="/operations/flights" element={<TransportOpsPage modeFilter="Flight" />} />
            <Route path="/operations/rail-bus" element={<TransportOpsPage modeFilter="RailBus" />} />
            <Route path="/operations/ground" element={<GroundTransportPage />} />
            <Route path="/operations/guides" element={<GuidesPage />} />
            <Route path="/operations/documents" element={<DocumentTrackerPage />} />
            <Route path="/operations/vouchers" element={<VouchersPage />} />
            <Route path="/operations/completion" element={<BookingsPage title="Tour Completion Register" />} />

            {/* Suppliers */}
            <Route path="/suppliers" element={<SuppliersPage />} />
            <Route path="/suppliers/hotels" element={<SuppliersPage categoryFilter="Hotel" title="Hotel Partners" />} />
            <Route path="/suppliers/transport" element={<SuppliersPage categoryFilter="Transport" title="Transport Partners" />} />
            <Route path="/suppliers/dmc" element={<SuppliersPage categoryFilter="Destination Management" title="DMC Partners" />} />
            <Route path="/suppliers/orders" element={<SupplierOrdersPage />} />
            <Route path="/suppliers/settlements" element={<SupplierSettlementsPage />} />

            {/* Finance */}
            <Route path="/finance/costing" element={<ItineraryBuilderPage />} />
            <Route path="/billing" element={<InvoicesPage />} />
            <Route path="/finance/payments" element={<PaymentsPage />} />
            <Route path="/finance/installments" element={<InstallmentsPage />} />
            <Route path="/finance/supplier-payments" element={<SupplierSettlementsPage />} />
            <Route path="/finance/refunds" element={<CancellationsRefundsPage />} />
            <Route path="/finance/expenses" element={<ExpensesPage />} />
            <Route path="/finance/profitability" element={<ProfitabilityPage />} />
            <Route path="/finance/commissions" element={<CommissionsPage />} />

            {/* HR & Administration */}
            <Route path="/hr/employees" element={<EmployeesPage />} />
            <Route path="/hr/attendance" element={<AttendancePage />} />
            <Route path="/hr/leave" element={<LeavePage />} />
            <Route path="/hr/payroll" element={<PayrollPage />} />
            <Route path="/hr/feedback" element={<FeedbackPage />} />

            {/* Insights & System */}
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/activity" element={<ActivityHistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/help" element={<HelpGuidePage />} />
            <Route path="/about" element={<AboutSoftwarePage />} />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </ErrorBoundary>
  );
};
