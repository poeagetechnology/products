import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { seedDatabaseIfEmpty } from '@/database/seed/seedData';
import { AppShell } from '@/app/layouts/AppShell';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';

import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { CommandCentrePage } from '@/features/trading-command-centre/CommandCentrePage';
import { SellerEnquiriesPage } from '@/features/seller-enquiries/SellerEnquiriesPage';
import { AcquisitionPipelinePage } from '@/features/acquisition-pipeline/AcquisitionPipelinePage';
import { InspectionsPage } from '@/features/inspections/InspectionsPage';
import { ValuationsPage } from '@/features/valuations/ValuationsPage';
import { VehicleStockPage } from '@/features/inventory/VehicleStockPage';
import { VehicleDetailPage } from '@/features/inventory/VehicleDetailPage';
import { CataloguePage } from '@/features/vehicle-catalogue/CataloguePage';
import { StockAgeingPage } from '@/features/stock-ageing/StockAgeingPage';
import { WorkshopJobsPage } from '@/features/workshop-jobs/WorkshopJobsPage';
import { BuyerMatchingPage } from '@/features/buyer-matching/BuyerMatchingPage';
import { VehicleComparisonPage } from '@/features/comparison/VehicleComparisonPage';
import { EmiCalculatorPage } from '@/features/emi-calculator/EmiCalculatorPage';
import { ProfitabilityPage } from '@/features/profitability/ProfitabilityPage';
import { ReportsCentrePage } from '@/features/reports/ReportsCentrePage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { DataManagementPage } from '@/features/data-management/DataManagementPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

import {
  AcquisitionsPage,
  ActivityHistoryPage,
  BookingsPage,
  BranchesPage,
  BrokersPage,
  BuyerEnquiriesPage,
  BuyersPage,
  CalendarPage,
  CancellationsPage,
  CashCounterPage,
  CommissionsPage,
  ComparablesPage,
  ComplaintsPage,
  ConsignmentPage,
  DaybookPage,
  DeliveriesPage,
  DocumentationPage,
  ExpensesPage,
  FinanceRequestsPage,
  FollowUpsPage,
  IdRegistryPage,
  InsurancePage,
  InvoicesPage,
  ListingsPage,
  OwnershipTransferPage,
  PriceHistoryPage,
  PricingPage,
  PurchaseAgreementsPage,
  PurchaseOffersPage,
  QualityReviewPage,
  QuotationsPage,
  ReceivablesPayablesPage,
  RefurbExpensesPage,
  ReservationsPage,
  SalesPipelinePage,
  SellerPaymentsPage,
  SellersPage,
  ServiceRequestsPage,
  StaffPage,
  StockAuditsPage,
  StockTransfersPage,
  StockyardsPage,
  TestDrivesPage,
  VehicleMastersPage,
  VehicleSourcingPage,
  WarrantiesPage,
  WorkshopPartnersPage,
} from '@/features/shared/ModuleTableViews';

export function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    seedDatabaseIfEmpty()
      .catch((err) => console.error('Seed error:', err))
      .finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#111A1D] text-[#ECF5F2] flex flex-col items-center justify-center p-6 gap-5">
        <BrandLogo size="lg" inverted />
        <div className="text-center space-y-1">
          <h1 className="font-heading text-xl font-bold tracking-tight">Poeage AutoVault</h1>
          <p className="text-xs text-[#8FA3A0]">Every Vehicle. Every Transaction. Complete Control.</p>
        </div>
        <div className="w-48 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-2/3 bg-[#69DDD0] rounded-full animate-pulse" />
        </div>
        <p className="text-[11px] text-[#8FA3A0]">Initialising local IndexedDB workspace…</p>
        <DeveloperCredit inverted className="mt-4" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Toaster position="top-right" richColors closeButton />
      <AppShell>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/command-centre" element={<CommandCentrePage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          {/* Acquisition & Sellers */}
          <Route path="/seller-enquiries" element={<SellerEnquiriesPage />} />
          <Route path="/acquisition-pipeline" element={<AcquisitionPipelinePage />} />
          <Route path="/vehicle-sourcing" element={<VehicleSourcingPage />} />
          <Route path="/sellers" element={<SellersPage />} />
          <Route path="/inspections" element={<InspectionsPage />} />
          <Route path="/valuations" element={<ValuationsPage />} />
          <Route path="/comparables" element={<ComparablesPage />} />
          <Route path="/purchase-offers" element={<PurchaseOffersPage />} />
          <Route path="/purchase-agreements" element={<PurchaseAgreementsPage />} />
          <Route path="/acquisitions" element={<AcquisitionsPage />} />
          <Route path="/seller-payments" element={<SellerPaymentsPage />} />

          {/* Vehicle Inventory */}
          <Route path="/inventory" element={<VehicleStockPage />} />
          <Route path="/inventory/:id" element={<VehicleDetailPage />} />
          <Route path="/catalogue" element={<CataloguePage />} />
          <Route path="/vehicle-masters" element={<VehicleMastersPage />} />
          <Route path="/id-registry" element={<IdRegistryPage />} />
          <Route path="/stock-transfers" element={<StockTransfersPage />} />
          <Route path="/stock-audits" element={<StockAuditsPage />} />
          <Route path="/stock-ageing" element={<StockAgeingPage />} />

          {/* Refurbishment */}
          <Route path="/workshop-jobs" element={<WorkshopJobsPage />} />
          <Route path="/workshop-partners" element={<WorkshopPartnersPage />} />
          <Route path="/refurb-expenses" element={<RefurbExpensesPage />} />
          <Route path="/quality-review" element={<QualityReviewPage />} />

          {/* Pricing & Listings */}
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/price-history" element={<PriceHistoryPage />} />
          <Route path="/listings" element={<ListingsPage />} />
          <Route path="/listing-channels" element={<ListingsPage />} />

          {/* Sales CRM */}
          <Route path="/buyer-enquiries" element={<BuyerEnquiriesPage />} />
          <Route path="/buyers" element={<BuyersPage />} />
          <Route path="/buyer-matching" element={<BuyerMatchingPage />} />
          <Route path="/sales-pipeline" element={<SalesPipelinePage />} />
          <Route path="/follow-ups" element={<FollowUpsPage />} />
          <Route path="/comparison" element={<VehicleComparisonPage />} />
          <Route path="/test-drives" element={<TestDrivesPage />} />
          <Route path="/quotations" element={<QuotationsPage />} />
          <Route path="/reservations" element={<ReservationsPage />} />
          <Route path="/bookings" element={<BookingsPage />} />
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/cancellations" element={<CancellationsPage />} />

          {/* Finance & Docs */}
          <Route path="/finance-requests" element={<FinanceRequestsPage />} />
          <Route path="/emi-calculator" element={<EmiCalculatorPage />} />
          <Route path="/insurance" element={<InsurancePage />} />
          <Route path="/documentation" element={<DocumentationPage />} />
          <Route path="/ownership-transfer" element={<OwnershipTransferPage />} />

          {/* Consignment */}
          <Route path="/consignment" element={<ConsignmentPage />} />
          <Route path="/brokers" element={<BrokersPage />} />
          <Route path="/commissions" element={<CommissionsPage />} />

          {/* Delivery & After-Sales */}
          <Route path="/deliveries" element={<DeliveriesPage />} />
          <Route path="/delivery-calendar" element={<CalendarPage />} />
          <Route path="/warranties" element={<WarrantiesPage />} />
          <Route path="/service-requests" element={<ServiceRequestsPage />} />
          <Route path="/complaints" element={<ComplaintsPage />} />

          {/* Finance & Accounts */}
          <Route path="/profitability" element={<ProfitabilityPage />} />
          <Route path="/receivables-payables" element={<ReceivablesPayablesPage />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/cash-counter" element={<CashCounterPage />} />
          <Route path="/daybook" element={<DaybookPage />} />

          {/* Reports */}
          <Route path="/reports" element={<ReportsCentrePage />} />

          {/* Administration */}
          <Route path="/branches" element={<BranchesPage />} />
          <Route path="/stockyards" element={<StockyardsPage />} />
          <Route path="/staff" element={<StaffPage />} />
          <Route path="/activity-history" element={<ActivityHistoryPage />} />
          <Route path="/data-management" element={<DataManagementPage />} />
          <Route path="/settings" element={<SettingsPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
