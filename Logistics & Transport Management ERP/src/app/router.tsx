import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '@/app/layouts/AppLayout'
import { RouteErrorBoundary } from '@/components/ui/RouteErrorBoundary'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { CommandCentrePage } from '@/features/command-centre/CommandCentrePage'
import { BookingsPage } from '@/features/bookings/BookingsPage'
import { TrackingPage } from '@/features/tracking/TrackingPage'
import { LoadPlanningPage } from '@/features/load-planning/LoadPlanningPage'
import { PackageRegistryPage } from '@/features/packages/PackageRegistryPage'
import { TripsPage } from '@/features/trips/TripsPage'
import { InvoicesPage } from '@/features/finance/InvoicesPage'
import { ProfitabilityPage } from '@/features/profitability/ProfitabilityPage'
import { DriverWorkspacePage } from '@/features/driver-workspace/DriverWorkspacePage'
import { BackupRestorePage } from '@/features/backup-restore/BackupRestorePage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { ReportCentrePage } from '@/features/reports/ReportCentrePage'
import { RouteNetworkPage } from '@/features/routes/RouteNetworkPage'
import {
  ActivityHistoryView,
  BranchesView,
  CargoReceivingView,
  CashCounterView,
  CodView,
  CollectionsView,
  CompanyExpensesView,
  ConsolidationsView,
  CustodyView,
  CustomersView,
  DeliveriesView,
  DriverAdvancesView,
  DriversView,
  EnquiriesView,
  ExceptionsView,
  FleetView,
  FuelView,
  HubsView,
  HubTransfersView,
  MaintenanceView,
  ManifestsView,
  NotificationsView,
  PickupRequestsView,
  PodsView,
  QuotationsView,
  RateCardsView,
  ReturnsView,
  RolesView,
  StaffView,
  TripExpensesView,
  TripSettlementsView,
  VehicleDocsView,
  VendorInvoicesView,
  VendorPaymentsView,
  VendorsView,
  WorkOrdersView,
} from '@/app/moduleViews'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'command-centre', element: <CommandCentrePage /> },
      { path: 'calendar', element: <TripsPage mode="planning" /> },
      { path: 'notifications', element: <NotificationsView /> },

      // Bookings & Customers
      { path: 'enquiries', element: <EnquiriesView /> },
      { path: 'customers', element: <CustomersView /> },
      { path: 'quotations', element: <QuotationsView /> },
      { path: 'bookings', element: <BookingsPage /> },
      { path: 'consignments', element: <BookingsPage /> },
      { path: 'rate-cards', element: <RateCardsView /> },
      { path: 'contracts', element: <RateCardsView /> },

      // Pickup & Dispatch
      { path: 'pickup-requests', element: <PickupRequestsView /> },
      { path: 'pickup-scheduling', element: <PickupRequestsView /> },
      { path: 'cargo-receiving', element: <CargoReceivingView /> },
      { path: 'load-planning', element: <LoadPlanningPage /> },
      { path: 'dispatch', element: <TripsPage mode="planning" /> },
      { path: 'trip-sheets', element: <TripsPage mode="sheets" /> },
      { path: 'manifests', element: <ManifestsView /> },

      // Consignment Operations
      { path: 'shipments', element: <BookingsPage /> },
      { path: 'tracking', element: <TrackingPage /> },
      { path: 'packages', element: <PackageRegistryPage /> },
      { path: 'exceptions', element: <ExceptionsView /> },
      { path: 'delayed-shipments', element: <ExceptionsView /> },
      { path: 'failed-deliveries', element: <DeliveriesView mode="failed" /> },
      { path: 'returns', element: <ReturnsView /> },

      // Routes & Trips
      { path: 'routes', element: <RouteNetworkPage /> },
      { path: 'trip-planning', element: <TripsPage mode="planning" /> },
      { path: 'active-trips', element: <TripsPage mode="active" /> },
      { path: 'completed-trips', element: <TripsPage mode="completed" /> },
      { path: 'multi-stop-trips', element: <TripsPage mode="multi_stop" /> },
      { path: 'trip-expenses', element: <TripExpensesView /> },
      { path: 'trip-settlements', element: <TripSettlementsView /> },

      // Fleet Management
      { path: 'fleet', element: <FleetView mode="all" /> },
      { path: 'vehicle-availability', element: <FleetView mode="available" /> },
      { path: 'vehicle-allocation', element: <TripsPage mode="planning" /> },
      { path: 'drivers', element: <DriversView /> },
      { path: 'driver-assignments', element: <DriversView /> },
      { path: 'driver-workspace', element: <DriverWorkspacePage /> },
      { path: 'fuel', element: <FuelView /> },
      { path: 'maintenance', element: <MaintenanceView /> },
      { path: 'vehicle-documents', element: <VehicleDocsView /> },
      { path: 'fleet-utilisation', element: <FleetView mode="all" /> },

      // Hubs & Warehouses
      { path: 'hubs', element: <HubsView /> },
      { path: 'warehouses', element: <HubsView /> },
      { path: 'inbound-cargo', element: <CargoReceivingView /> },
      { path: 'cargo-custody', element: <CustodyView /> },
      { path: 'consolidations', element: <ConsolidationsView /> },
      { path: 'cross-docking', element: <HubTransfersView mode="cross_dock" /> },
      { path: 'hub-transfers', element: <HubTransfersView mode="all" /> },
      { path: 'outbound-cargo', element: <ManifestsView /> },
      { path: 'warehouse-audits', element: <CustodyView /> },

      // Delivery Operations
      { path: 'delivery-scheduling', element: <DeliveriesView mode="all" /> },
      { path: 'deliveries', element: <DeliveriesView mode="all" /> },
      { path: 'proof-of-delivery', element: <PodsView /> },
      { path: 'delivery-exceptions', element: <DeliveriesView mode="failed" /> },
      { path: 'cod', element: <CodView /> },
      { path: 'reverse-logistics', element: <ReturnsView /> },

      // Procurement & Vendors
      { path: 'vendors', element: <VendorsView mode="all" /> },
      { path: 'hired-vehicles', element: <FleetView mode="hired" /> },
      { path: 'work-orders', element: <WorkOrdersView /> },
      { path: 'vendor-invoices', element: <VendorInvoicesView mode="all" /> },
      { path: 'vendor-payments', element: <VendorPaymentsView /> },
      { path: 'workshops', element: <VendorsView mode="workshops" /> },

      // Finance
      { path: 'invoices', element: <InvoicesPage mode="invoices" /> },
      { path: 'collections', element: <CollectionsView /> },
      { path: 'receivables', element: <InvoicesPage mode="receivables" /> },
      { path: 'payables', element: <VendorInvoicesView mode="payables" /> },
      { path: 'driver-advances', element: <DriverAdvancesView /> },
      { path: 'settlements', element: <TripSettlementsView /> },
      { path: 'expenses', element: <CompanyExpensesView /> },
      { path: 'cash-counter', element: <CashCounterView /> },
      { path: 'daybook', element: <CashCounterView /> },
      { path: 'profitability', element: <ProfitabilityPage /> },

      // Reports
      { path: 'reports', element: <ReportCentrePage /> },
      { path: 'reports/shipments', element: <ReportCentrePage /> },
      { path: 'reports/fleet', element: <ReportCentrePage /> },
      { path: 'reports/finance', element: <ReportCentrePage /> },
      { path: 'reports/branches', element: <ReportCentrePage /> },

      // Administration
      { path: 'branches', element: <BranchesView /> },
      { path: 'staff', element: <StaffView /> },
      { path: 'roles', element: <RolesView /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'activity-history', element: <ActivityHistoryView /> },
      { path: 'import-export', element: <BackupRestorePage /> },
      { path: 'backup-restore', element: <BackupRestorePage /> },

      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
