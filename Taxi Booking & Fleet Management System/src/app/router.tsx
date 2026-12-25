import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { DispatchPage } from '@/features/dispatch/DispatchPage';
import { TodaysOperationsPage } from '@/features/operations/TodaysOperationsPage';
import { TripCalendarPage } from '@/features/calendar/TripCalendarPage';
import { BookingsListPage } from '@/features/bookings/BookingsListPage';
import { NewBookingPage } from '@/features/bookings/NewBookingPage';
import { BookingDetailPage } from '@/features/bookings/BookingDetailPage';
import { FareCalculatorPage } from '@/features/fare-calculator/FareCalculatorPage';
import { DriverAvailabilityPage, FleetAvailabilityPage } from '@/features/fleet/FleetAvailabilityPage';
import {
  AdditionalChargesPage,
  AssignmentsPage,
  CorporatePage,
  CouponsPage,
  CustomersPage,
  DocumentsPage,
  DriversPage,
  EnquiriesPage,
  FuelPage,
  MaintenancePage,
  RoutesPage,
  ServiceLocationsPage,
  ServiceTypesPage,
  TariffsPage,
  VehicleCategoriesPage,
  VehiclesPage,
  VendorsPage,
} from '@/features/generic/MasterDirectoryPages';
import {
  AttendancePage,
  CashHandoverPage,
  DriverSettlementsPage,
  EmployeesPage,
  ExpensesPage,
  FeedbackPage,
  InvoicesPage,
  LeaveManagementPage,
  MultiCityPage,
  PaymentsPage,
  PayrollPage,
  ProfitabilityPage,
  RefundsPage,
  SupportTicketsPage,
  TripProgressPage,
  TripSheetsPage,
  VendorSettlementsPage,
} from '@/features/generic/OperationsFinancePages';
import { ReportsPage } from '@/features/reports/ReportsPage';
import {
  AboutSoftwarePage,
  ActivityHistoryPage,
  HelpPage,
  NotificationsPage,
  SettingsPage,
} from '@/features/system/SystemPages';

function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <p className="font-heading text-[48px] font-bold text-primary leading-none">404</p>
      <h1 className="font-heading text-[22px] font-bold mt-2">Page Not Found</h1>
      <p className="text-[13px] text-muted-foreground mt-1">The requested route does not exist inside Poeage Fleet.</p>
    </div>
  );
}

export function AppRouter() {
  return (
    <AppShell>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/dispatch" element={<DispatchPage />} />
          <Route path="/operations" element={<TodaysOperationsPage />} />
          <Route path="/calendar" element={<TripCalendarPage mode="bookings" />} />

          {/* Bookings */}
          <Route path="/bookings" element={<BookingsListPage preset="all" />} />
          <Route path="/bookings/new" element={<NewBookingPage />} />
          <Route path="/bookings/upcoming" element={<BookingsListPage preset="upcoming" />} />
          <Route path="/bookings/pending-assignments" element={<BookingsListPage preset="pending_assignment" />} />
          <Route path="/bookings/active" element={<BookingsListPage preset="active" />} />
          <Route path="/bookings/completed" element={<BookingsListPage preset="completed" />} />
          <Route path="/bookings/cancelled" element={<BookingsListPage preset="cancelled" />} />
          <Route path="/bookings/:id" element={<BookingDetailPage />} />

          {/* Customers */}
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/enquiries" element={<EnquiriesPage />} />
          <Route path="/corporate" element={<CorporatePage />} />
          <Route path="/feedback" element={<FeedbackPage />} />

          {/* Drivers */}
          <Route path="/drivers" element={<DriversPage />} />
          <Route path="/driver-availability" element={<DriverAvailabilityPage />} />
          <Route path="/driver-assignments" element={<AssignmentsPage />} />
          <Route path="/driver-attendance" element={<AttendancePage personType="driver" />} />
          <Route path="/driver-documents" element={<DocumentsPage entityType="driver" />} />
          <Route path="/driver-settlements" element={<DriverSettlementsPage />} />

          {/* Fleet */}
          <Route path="/vehicles" element={<VehiclesPage />} />
          <Route path="/fleet" element={<FleetAvailabilityPage />} />
          <Route path="/vehicle-categories" element={<VehicleCategoriesPage />} />
          <Route path="/vehicle-assignments" element={<AssignmentsPage />} />
          <Route path="/fleet-calendar" element={<TripCalendarPage mode="fleet" />} />
          <Route path="/vehicle-documents" element={<DocumentsPage entityType="vehicle" />} />
          <Route path="/maintenance" element={<MaintenancePage />} />
          <Route path="/fuel" element={<FuelPage />} />

          {/* Vendors */}
          <Route path="/vendors" element={<VendorsPage />} />
          <Route path="/vendor-vehicles" element={<VehiclesPage />} />
          <Route path="/vendor-drivers" element={<DriversPage />} />
          <Route path="/vendor-assignments" element={<AssignmentsPage vendorOnly />} />
          <Route path="/vendor-settlements" element={<VendorSettlementsPage />} />

          {/* Pricing & Routes */}
          <Route path="/service-types" element={<ServiceTypesPage />} />
          <Route path="/locations" element={<ServiceLocationsPage />} />
          <Route path="/routes" element={<RoutesPage />} />
          <Route path="/fare-calculator" element={<FareCalculatorPage />} />
          <Route path="/tariffs" element={<TariffsPage />} />
          <Route path="/additional-charges" element={<AdditionalChargesPage />} />
          <Route path="/coupons" element={<CouponsPage />} />

          {/* Trip Operations */}
          <Route path="/trip-sheets" element={<TripSheetsPage />} />
          <Route path="/pickup-coordination" element={<TodaysOperationsPage />} />
          <Route path="/trip-progress" element={<TripProgressPage />} />
          <Route path="/multi-city" element={<MultiCityPage />} />
          <Route path="/trip-exceptions" element={<TripProgressPage exceptionsOnly />} />
          <Route path="/help-desk" element={<SupportTicketsPage />} />

          {/* Finance */}
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/payments" element={<PaymentsPage />} />
          <Route path="/refunds" element={<RefundsPage />} />
          <Route path="/driver-payouts" element={<DriverSettlementsPage />} />
          <Route path="/vendor-payables" element={<VendorSettlementsPage />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/cash-handover" element={<CashHandoverPage />} />
          <Route path="/profitability" element={<ProfitabilityPage />} />

          {/* Administration */}
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/attendance" element={<AttendancePage personType="employee" />} />
          <Route path="/leave" element={<LeaveManagementPage />} />
          <Route path="/payroll" element={<PayrollPage />} />

          {/* BI & System */}
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/activity" element={<ActivityHistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/about" element={<AboutSoftwarePage />} />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </ErrorBoundary>
    </AppShell>
  );
}
