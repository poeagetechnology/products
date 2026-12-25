import React from 'react';
import { createBrowserRouter, Navigate, Link } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ParentPortalPage, TeacherPortalPage, ReceptionPortalPage, DirectorPortalPage } from '@/features/portals/PortalsPages';
import { EnquiriesPage, VisitsPage, WaitingListPage, ApplicationsPage } from '@/features/admissions/AdmissionsPages';
import { ChildDirectoryPage, NewAdmissionPage, ChildProfilePage, GuardiansPage, PickupAuthorizationsPage, ConsentsPage } from '@/features/children/ChildrenPages';
import { CheckInPage, CheckOutPage, AttendanceRegisterPage } from '@/features/attendance/AttendancePages';
import { ClassroomsPage, RoutinesPage } from '@/features/classrooms/ClassroomsPages';
import { DailyCareTimelinePage, MealsPage, NapsPage, HygienePage, DailyReportsPage } from '@/features/daily-care/DailyCarePages';
import { CurriculumPage, ActivitiesPage, ObservationsPage, PortfoliosPage, ProgressReportsPage, ParentMeetingsPage } from '@/features/learning/LearningPages';
import { WellnessPage, IncidentsPage, SafeguardingPage } from '@/features/wellness/WellnessPages';
import { MessagesPage, AnnouncementsPage, MediaAlbumsPage, ParentRequestsPage } from '@/features/communication/CommunicationPages';
import { FinanceDashboardPage, FeeCollectionsPage, ReceiptsPage, ExpensesPage, DaycarePage, DaycareBillingPage } from '@/features/finance/FinancePages';
import {
  StaffDirectoryPage, StaffShiftsPage, PayrollPage, MealsMenuPage, TransportPage,
  EventsPage, InventoryPage, MaintenancePage, VisitorsPage, ApprovalsPage, ReportsHubPage,
} from '@/features/operations/OperationsPages';
import { SettingsPage } from '@/features/settings/SettingsPage';

function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
      <p className="text-5xl font-extrabold font-heading text-primary">404</p>
      <h1 className="text-xl font-bold mt-2">Page Not Found</h1>
      <p className="text-sm text-muted-foreground mt-1 max-w-md">
        The requested route does not exist in Poeage LittleSteps360.
      </p>
      <Link
        to="/dashboard"
        className="mt-4 inline-flex items-center px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90"
      >
        Return to Dashboard
      </Link>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'approvals', element: <ApprovalsPage /> },

      // Role portals
      { path: 'portal/parent', element: <ParentPortalPage /> },
      { path: 'portal/teacher', element: <TeacherPortalPage /> },
      { path: 'portal/reception', element: <ReceptionPortalPage /> },
      { path: 'portal/director', element: <DirectorPortalPage /> },

      // Admissions
      { path: 'admissions/enquiries', element: <EnquiriesPage /> },
      { path: 'admissions/visits', element: <VisitsPage /> },
      { path: 'admissions/applications', element: <ApplicationsPage /> },
      { path: 'admissions/waiting-list', element: <WaitingListPage /> },

      // Children & Guardians
      { path: 'children', element: <ChildDirectoryPage /> },
      { path: 'children/new', element: <NewAdmissionPage /> },
      { path: 'children/:id', element: <ChildProfilePage /> },
      { path: 'guardians', element: <GuardiansPage /> },
      { path: 'pickup-authorizations', element: <PickupAuthorizationsPage /> },
      { path: 'consents', element: <ConsentsPage /> },

      // Attendance
      { path: 'attendance/check-in', element: <CheckInPage /> },
      { path: 'attendance/check-out', element: <CheckOutPage /> },
      { path: 'attendance/register', element: <AttendanceRegisterPage /> },

      // Classrooms
      { path: 'classrooms', element: <ClassroomsPage /> },
      { path: 'classrooms/routines', element: <RoutinesPage /> },

      // Daily Care
      { path: 'daily-care', element: <DailyCareTimelinePage /> },
      { path: 'daily-care/meals', element: <MealsPage /> },
      { path: 'daily-care/naps', element: <NapsPage /> },
      { path: 'daily-care/hygiene', element: <HygienePage /> },
      { path: 'daily-reports', element: <DailyReportsPage /> },

      // Early Learning & Development
      { path: 'learning/curriculum', element: <CurriculumPage /> },
      { path: 'learning/activities', element: <ActivitiesPage /> },
      { path: 'development/observations', element: <ObservationsPage /> },
      { path: 'development/portfolios', element: <PortfoliosPage /> },
      { path: 'development/reports', element: <ProgressReportsPage /> },
      { path: 'development/meetings', element: <ParentMeetingsPage /> },

      // Wellness & Safeguarding
      { path: 'wellness', element: <WellnessPage /> },
      { path: 'incidents', element: <IncidentsPage /> },
      { path: 'safeguarding', element: <SafeguardingPage /> },

      // Parent Communication
      { path: 'communications/messages', element: <MessagesPage /> },
      { path: 'communications/announcements', element: <AnnouncementsPage /> },
      { path: 'communications/media', element: <MediaAlbumsPage /> },
      { path: 'parent-requests', element: <ParentRequestsPage /> },

      // Daycare & Finance
      { path: 'daycare', element: <DaycarePage /> },
      { path: 'daycare/billing', element: <DaycareBillingPage /> },
      { path: 'finance', element: <FinanceDashboardPage /> },
      { path: 'finance/collections', element: <FeeCollectionsPage /> },
      { path: 'finance/receipts', element: <ReceiptsPage /> },
      { path: 'finance/expenses', element: <ExpensesPage /> },

      // Staff & Operations
      { path: 'staff', element: <StaffDirectoryPage /> },
      { path: 'staff/shifts', element: <StaffShiftsPage /> },
      { path: 'payroll', element: <PayrollPage /> },
      { path: 'meals/menu', element: <MealsMenuPage /> },
      { path: 'transport', element: <TransportPage /> },
      { path: 'events', element: <EventsPage /> },
      { path: 'inventory', element: <InventoryPage /> },
      { path: 'maintenance', element: <MaintenancePage /> },
      { path: 'visitors', element: <VisitorsPage /> },

      // Reports & Settings
      { path: 'reports', element: <ReportsHubPage /> },
      { path: 'settings', element: <SettingsPage /> },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
