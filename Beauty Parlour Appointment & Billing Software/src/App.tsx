import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { seedDatabaseIfEmpty } from '@/database/seed';
import { BRAND } from '@/config/brand';
import { BrandLogo, PoweredByFooter } from '@/components/ui/BrandLogo';
import { AppShell } from '@/components/layout/AppShell';

import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { CalendarPage } from '@/features/calendar/CalendarPage';
import {
  AllAppointmentsPage,
  AppointmentDetailPage,
  AvailabilityCheckerPage,
  MyWorkspacePage,
  NewAppointmentWizardPage,
  TodayOperationsPage,
  WalkInQueuePage,
} from '@/features/appointments/AppointmentsPages';
import {
  CustomerDetailPage,
  CustomersPage,
  EnquiriesPage,
  FeedbackPage,
  FollowUpsPage,
} from '@/features/customers/CustomerPages';
import {
  MembershipsPage,
  ServiceCataloguePage,
  ServiceCategoriesPage,
  ServicePackagesPage,
} from '@/features/services/ServicesPages';
import {
  BridalBookingsPage,
  BridalQuotationsPage,
  BridalTrialsPage,
} from '@/features/bridal/BridalPages';
import {
  AttendancePage,
  CommissionsPage,
  EmployeesPage,
  ServiceStationsPage,
  SkillsPage,
  StaffPaymentsPage,
  StaffSchedulesPage,
} from '@/features/staff/StaffPages';
import {
  BatchesPage,
  GoodsReceiptsPage,
  ProductsPage,
  PurchaseOrdersPage,
  StockAdjustmentsPage,
  StockConsumptionPage,
  StockTransfersPage,
  SupplierBillsPage,
  SupplierPaymentsPage,
  SuppliersPage,
} from '@/features/inventory/InventoryPages';
import { POSPage } from '@/features/pos/POSPage';
import {
  GiftVouchersPage,
  InvoicesPage,
  PaymentsPage,
  PromotionsPage,
  RefundsPage,
} from '@/features/billing/BillingPages';
import {
  CashbookPage,
  DailyClosingPage,
  ExpensesPage,
  FinancialOverviewPage,
} from '@/features/finance/FinancePages';
import {
  ReportsPage,
  RetentionCampaignsPage,
  RetentionLoyaltyPage,
  RetentionRenewalsPage,
} from '@/features/reports/ReportsPages';
import {
  ActivityHistoryPage,
  DocumentsPage,
  HelpAboutPage,
  NotificationsPage,
  SettingsPage,
} from '@/features/admin/AdminPages';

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
        <div className="flex min-h-screen flex-col items-center justify-center bg-bg p-6 text-center space-y-3">
          <BrandLogo size="lg" />
          <h1 className="text-xl font-bold text-text">Something went wrong</h1>
          <p className="text-sm text-text-secondary max-w-md">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    seedDatabaseIfEmpty(false)
      .catch((err) => console.error('Database init error:', err))
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F8] p-6 text-center space-y-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-[#E7DDE3]">
          <BrandLogo size="xl" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#3A2535] font-heading">{BRAND.shortName}</h1>
          <p className="text-xs text-[#605360] mt-1">{BRAND.tagline}</p>
        </div>
        <div className="h-1.5 w-48 overflow-hidden rounded-full bg-[#E7DDE3]">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-[#A44968]" />
        </div>
        <p className="text-[11px] text-[#746875]">Initializing local studio database...</p>
        <PoweredByFooter />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* Overview */}
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/today-operations" element={<TodayOperationsPage />} />
            <Route path="/my-workspace" element={<MyWorkspacePage />} />

            {/* Appointments */}
            <Route path="/appointments" element={<AllAppointmentsPage />} />
            <Route path="/appointments/new" element={<NewAppointmentWizardPage />} />
            <Route path="/appointments/:id" element={<AppointmentDetailPage />} />
            <Route path="/walk-ins" element={<WalkInQueuePage />} />
            <Route path="/availability" element={<AvailabilityCheckerPage />} />
            <Route path="/appointment-requests" element={<AllAppointmentsPage presetFilter="Requested" />} />
            <Route path="/rescheduling" element={<AllAppointmentsPage presetFilter="Rescheduled" />} />
            <Route path="/cancellations" element={<AllAppointmentsPage presetFilter="Cancelled" />} />

            {/* Customers */}
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/customers/:id" element={<CustomerDetailPage />} />
            <Route path="/enquiries" element={<EnquiriesPage />} />
            <Route path="/follow-ups" element={<FollowUpsPage />} />
            <Route path="/customer-history" element={<CustomersPage />} />
            <Route path="/feedback" element={<FeedbackPage />} />

            {/* Services & Bridal */}
            <Route path="/services" element={<ServiceCataloguePage />} />
            <Route path="/service-categories" element={<ServiceCategoriesPage />} />
            <Route path="/packages" element={<ServicePackagesPage />} />
            <Route path="/bridal-bookings" element={<BridalBookingsPage />} />
            <Route path="/bridal-quotations" element={<BridalQuotationsPage />} />
            <Route path="/bridal-trials" element={<BridalTrialsPage />} />
            <Route path="/artist-assignments" element={<BridalBookingsPage />} />
            <Route path="/memberships" element={<MembershipsPage />} />

            {/* Staff & Resources */}
            <Route path="/employees" element={<EmployeesPage />} />
            <Route path="/beauticians" element={<EmployeesPage beauticiansOnly />} />
            <Route path="/skills" element={<SkillsPage />} />
            <Route path="/staff-schedules" element={<StaffSchedulesPage />} />
            <Route path="/service-stations" element={<ServiceStationsPage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/commissions" element={<CommissionsPage />} />
            <Route path="/staff-payments" element={<StaffPaymentsPage />} />

            {/* Inventory */}
            <Route path="/inventory" element={<ProductsPage filterType="All" />} />
            <Route path="/inventory/retail" element={<ProductsPage filterType="Retail" />} />
            <Route path="/inventory/professional" element={<ProductsPage filterType="Professional" />} />
            <Route path="/inventory/stock" element={<ProductsPage filterType="LowStock" />} />
            <Route path="/inventory/consumption" element={<StockConsumptionPage />} />
            <Route path="/inventory/batches" element={<BatchesPage />} />
            <Route path="/inventory/transfers" element={<StockTransfersPage />} />
            <Route path="/inventory/adjustments" element={<StockAdjustmentsPage />} />

            {/* Procurement */}
            <Route path="/suppliers" element={<SuppliersPage />} />
            <Route path="/purchase-orders" element={<PurchaseOrdersPage />} />
            <Route path="/goods-receipts" element={<GoodsReceiptsPage />} />
            <Route path="/supplier-bills" element={<SupplierBillsPage />} />
            <Route path="/supplier-payments" element={<SupplierPaymentsPage />} />

            {/* Billing & POS */}
            <Route path="/pos" element={<POSPage />} />
            <Route path="/billing/invoices" element={<InvoicesPage filterType="All" />} />
            <Route path="/billing/retail-sales" element={<InvoicesPage filterType="Retail" />} />
            <Route path="/billing/deposits" element={<PaymentsPage kindFilter="Deposit" />} />
            <Route path="/billing/payments" element={<PaymentsPage kindFilter="All" />} />
            <Route path="/billing/package-payments" element={<PaymentsPage kindFilter="Package" />} />
            <Route path="/billing/vouchers" element={<GiftVouchersPage />} />
            <Route path="/billing/promotions" element={<PromotionsPage />} />
            <Route path="/billing/refunds" element={<RefundsPage />} />

            {/* Finance */}
            <Route path="/finance/expenses" element={<ExpensesPage />} />
            <Route path="/finance/cashbook" element={<CashbookPage />} />
            <Route path="/finance/daily-closing" element={<DailyClosingPage />} />
            <Route path="/finance/overview" element={<FinancialOverviewPage />} />

            {/* Retention */}
            <Route path="/retention/loyalty" element={<RetentionLoyaltyPage />} />
            <Route path="/retention/renewals" element={<RetentionRenewalsPage />} />
            <Route path="/retention/follow-ups" element={<FollowUpsPage />} />
            <Route path="/retention/campaigns" element={<RetentionCampaignsPage />} />

            {/* Reports */}
            <Route path="/reports" element={<Navigate to="/reports/appointments" replace />} />
            <Route path="/reports/appointments" element={<ReportsPage domain="appointments" />} />
            <Route path="/reports/services" element={<ReportsPage domain="services" />} />
            <Route path="/reports/staff" element={<ReportsPage domain="staff" />} />
            <Route path="/reports/products" element={<ReportsPage domain="products" />} />
            <Route path="/reports/customers" element={<ReportsPage domain="customers" />} />
            <Route path="/reports/financial" element={<ReportsPage domain="financial" />} />

            {/* Admin */}
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/activity" element={<ActivityHistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/help" element={<HelpAboutPage />} />

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
