import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { OperationsPage, TodayActivityPage } from '@/features/operations/OperationsPage';
import { ReservationCalendarPage } from '@/features/reservations/ReservationCalendarPage';
import { AvailabilitySearchPage } from '@/features/availability/AvailabilitySearchPage';
import { NewReservationPage } from '@/features/reservations/NewReservationPage';
import { ReservationsPage } from '@/features/reservations/ReservationsPage';
import { GroupReservationsPage, WaitlistPage } from '@/features/groups/GroupReservationsPage';
import {
  ArrivalsPage,
  CheckInPage,
  InHouseGuestsPage,
  DeparturesPage,
  CheckOutPage,
  GuestDirectoryPage,
  GuestRequestsPage,
} from '@/features/front-office/FrontOfficePages';
import { RoomStatusBoardPage } from '@/features/rooms/RoomStatusBoardPage';
import {
  RoomDirectoryPage,
  RoomTypesPage,
  FloorsBuildingsPage,
  PropertiesPage,
  RoomTransfersPage,
} from '@/features/rooms/PropertyManagementPages';
import {
  RatePlansPage,
  SeasonalRatesPage,
  RateCalendarPage,
  PackagesPage,
  BookingPoliciesPage,
} from '@/features/rate-plans/RateManagementPages';
import {
  HousekeepingDashboardPage,
  CleaningTasksPage,
  LaundryLinenPage,
  LostFoundPage,
} from '@/features/housekeeping/HousekeepingPages';
import { MaintenancePage, EquipmentPage } from '@/features/maintenance/MaintenancePages';
import {
  RestaurantPOSPage,
  TableManagementPage,
  RoomServicePage,
  MenuManagementPage,
} from '@/features/restaurant/RestaurantPages';
import { AmenitiesPage, EventsPage } from '@/features/events/ServicesEventsPages';
import {
  FoliosPage,
  InvoicesPage,
  PaymentsPage,
  CorporateAccountsPage,
  ExpensesPage,
  CashierPage,
  NightAuditPage,
} from '@/features/finance/FinancePages';
import {
  InventoryPage,
  StockManagementPage,
  SuppliersPage,
  PurchaseOrdersPage,
  EmployeesPage,
  AttendancePage,
  LeaveManagementPage,
  PayrollPage,
  FeedbackPage,
} from '@/features/admin/AdminModulesPages';
import { ReportsPage } from '@/features/reports/ReportsPages';
import {
  NotificationsPage,
  ActivityHistoryPage,
  SettingsPage,
  HelpPage,
  AboutSoftwarePage,
  NotFoundPage,
} from '@/features/settings/SystemPages';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'operations', element: <OperationsPage /> },
      { path: 'today-activity', element: <TodayActivityPage /> },

      // Reservations
      { path: 'reservation-calendar', element: <ReservationCalendarPage /> },
      { path: 'availability', element: <AvailabilitySearchPage /> },
      { path: 'reservations', element: <ReservationsPage /> },
      { path: 'reservations/new', element: <NewReservationPage /> },
      { path: 'groups', element: <GroupReservationsPage /> },
      { path: 'waitlist', element: <WaitlistPage /> },

      // Front Office
      { path: 'arrivals', element: <ArrivalsPage /> },
      { path: 'check-in', element: <CheckInPage /> },
      { path: 'in-house', element: <InHouseGuestsPage /> },
      { path: 'departures', element: <DeparturesPage /> },
      { path: 'check-out', element: <CheckOutPage /> },
      { path: 'guests', element: <GuestDirectoryPage /> },
      { path: 'guest-requests', element: <GuestRequestsPage /> },

      // Property Management
      { path: 'room-status', element: <RoomStatusBoardPage /> },
      { path: 'rooms', element: <RoomDirectoryPage /> },
      { path: 'room-types', element: <RoomTypesPage /> },
      { path: 'floors-buildings', element: <FloorsBuildingsPage /> },
      { path: 'properties', element: <PropertiesPage /> },
      { path: 'room-transfers', element: <RoomTransfersPage /> },
      { path: 'maintenance', element: <MaintenancePage /> },

      // Rate Management
      { path: 'rate-plans', element: <RatePlansPage /> },
      { path: 'seasonal-rates', element: <SeasonalRatesPage /> },
      { path: 'rate-calendar', element: <RateCalendarPage /> },
      { path: 'packages', element: <PackagesPage /> },
      { path: 'booking-policies', element: <BookingPoliciesPage /> },

      // Housekeeping
      { path: 'housekeeping', element: <HousekeepingDashboardPage /> },
      { path: 'cleaning-tasks', element: <CleaningTasksPage /> },
      { path: 'room-inspection', element: <HousekeepingDashboardPage /> },
      { path: 'laundry', element: <LaundryLinenPage /> },
      { path: 'lost-found', element: <LostFoundPage /> },

      // F&B
      { path: 'restaurant', element: <RestaurantPOSPage /> },
      { path: 'restaurant/tables', element: <TableManagementPage /> },
      { path: 'room-service', element: <RoomServicePage /> },
      { path: 'restaurant/menu', element: <MenuManagementPage /> },

      // Guest Services
      { path: 'amenities', element: <AmenitiesPage /> },
      { path: 'transport', element: <AmenitiesPage /> },
      { path: 'activities', element: <AmenitiesPage /> },
      { path: 'events', element: <EventsPage /> },

      // Finance
      { path: 'folios', element: <FoliosPage /> },
      { path: 'invoices', element: <InvoicesPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'corporate', element: <CorporateAccountsPage /> },
      { path: 'refunds', element: <PaymentsPage /> },
      { path: 'expenses', element: <ExpensesPage /> },
      { path: 'cashier', element: <CashierPage /> },
      { path: 'night-audit', element: <NightAuditPage /> },

      // Inventory & Procurement
      { path: 'inventory', element: <InventoryPage /> },
      { path: 'suppliers', element: <SuppliersPage /> },
      { path: 'purchase-orders', element: <PurchaseOrdersPage /> },
      { path: 'stock-management', element: <StockManagementPage /> },

      // Administration & HR
      { path: 'employees', element: <EmployeesPage /> },
      { path: 'shifts', element: <EmployeesPage /> },
      { path: 'attendance', element: <AttendancePage /> },
      { path: 'leave', element: <LeaveManagementPage /> },
      { path: 'payroll', element: <PayrollPage /> },
      { path: 'equipment', element: <EquipmentPage /> },
      { path: 'feedback', element: <FeedbackPage /> },

      // BI
      { path: 'reports', element: <ReportsPage mode="all" /> },
      { path: 'reports/revenue', element: <ReportsPage mode="revenue" /> },
      { path: 'reports/occupancy', element: <ReportsPage mode="occupancy" /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'activity', element: <ActivityHistoryPage /> },

      // System
      { path: 'settings', element: <SettingsPage /> },
      { path: 'help', element: <HelpPage /> },
      { path: 'about', element: <AboutSoftwarePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
