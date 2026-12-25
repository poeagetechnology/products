import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ensureDatabaseSeeded } from '@/db/seed/seedData';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { DeveloperCredit, PoeageLogo } from '@/components/shared/Branding';
import { BRAND } from '@/config/brand';
import { Button } from '@/components/ui/primitives';

// Pages
import { CalendarPage, DashboardPage, NotificationsPage, TasksPage } from '@/features/dashboard/DashboardPages';
import { EnquiriesPage, FollowUpsPage, GatePassesPage, SupportRequestsPage, VisitorsPage } from '@/features/front-office/FrontOfficePages';
import { AdmissionTestsPage, ApplicationsPage, SeatCapacityPage } from '@/features/admissions/AdmissionsPages';
import {
  AlumniPage,
  CertificatesPage,
  EnrollmentsPage,
  GuardiansPage,
  PromotionsPage,
  StudentIdCardsPage,
  StudentProfilePage,
  StudentsListPage,
  TransfersPage,
} from '@/features/students/StudentsPages';
import {
  AcademicYearsPage,
  ClassroomsPage,
  CurriculumPage,
  GradesPage,
  HomeworkPage,
  LessonPlansPage,
  SectionsPage,
  StudyMaterialsPage,
  SubjectsPage,
  SubstitutionsPage,
  TeacherAssignmentsPage,
  TermsPage,
  TimetablePage,
} from '@/features/academics/AcademicsPages';
import { AttendanceCorrectionsPage, AttendanceReportsPage, DailyAttendancePage, StudentLeavesPage } from '@/features/attendance/AttendancePages';
import {
  ExamGroupsPage,
  ExamSchedulePage,
  ExamTypesPage,
  GradingConfigPage,
  HallTicketsPage,
  MarksEntryPage,
  PerformanceAnalyticsPage,
  ReportCardsPage,
  ResultsPage,
} from '@/features/examinations/ExaminationsPages';
import {
  BudgetsPage,
  CashbookPage,
  ConcessionsPage,
  ExpensesPage,
  FeeCategoriesPage,
  FeeCollectionPage,
  FeeDemandsPage,
  FeeStructuresPage,
  FinanceDashboardPage,
  OutstandingFeesPage,
  ReceiptsPage,
  RefundsPage,
} from '@/features/fees/FeesFinancePages';
import {
  DepartmentsPage,
  DesignationsPage,
  EmployeeAttendancePage,
  EmployeeLeavesPage,
  EmployeesPage,
  PayrollPage,
  PayslipsPage,
  TeacherWorkloadPage,
} from '@/features/hr/HrPages';
import {
  AssetsPage,
  HostelAllocationsPage,
  HostelLeavePage,
  HostelRoomsPage,
  HostelsPage,
  HousesClubsPage,
  InventoryItemsPage,
  LibraryCataloguePage,
  LibraryCopiesPage,
  LibraryIssuePage,
  LibraryReservationsPage,
  LibraryReturnPage,
  PurchaseOrdersPage,
  RoutesPage,
  StockTransactionsPage,
  SuppliersPage,
  TransportAllocationsPage,
  VehicleMaintenancePage,
  VehiclesPage,
  WelfarePage,
} from '@/features/operations/OperationsPages';
import {
  AnnouncementsPage,
  MessageTemplatesPage,
  ParentMeetingsPage,
  ParentWorkspacePage,
  SimulatedMessagesPage,
  StudentWorkspacePage,
  TeacherWorkspacePage,
} from '@/features/communication/CommunicationPortalsPages';
import { CustomReportBuilderPage, ReportsCentrePage } from '@/features/reports/ReportsPages';
import {
  AboutPage,
  ActivityHistoryPage,
  AppearanceSettingsPage,
  BackupRestorePage,
  CampusesPage,
  NumberingFormatsPage,
  RolesPermissionsPage,
  SchoolProfilePage,
} from '@/features/settings/SettingsPages';

function NotFoundPage() {
  return (
    <div className="py-16 text-center space-y-3">
      <h1 className="text-4xl font-bold text-[#4338CA]">404</h1>
      <p className="text-sm text-[#64748B]">The requested ERP page was not found.</p>
      <Link to="/dashboard">
        <Button size="sm">Return to Dashboard</Button>
      </Link>
    </div>
  );
}

export function App() {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ensureDatabaseSeeded(false)
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err) => {
        if (active) setInitError((err as Error).message);
      });
    return () => {
      active = false;
    };
  }, []);

  if (initError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F5F7FB]">
        <div className="max-w-md bg-white border rounded-2xl p-6 text-center shadow-lg">
          <h2 className="text-lg font-bold text-[#DC2626]">Browser Storage Unavailable</h2>
          <p className="text-xs text-[#64748B] mt-2">{initError}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F7FB] dark:bg-[#0B1220] p-6 gap-4">
        <PoeageLogo className="scale-125" />
        <div className="text-center">
          <h1 className="text-xl font-bold font-heading text-[#172554] dark:text-[#F1F5F9]">{BRAND.productName}</h1>
          <p className="text-xs text-[#64748B] mt-1">Initializing Cauvery Valley Academy local database...</p>
        </div>
        <div className="w-48 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div className="h-full w-2/3 bg-[#4338CA] animate-pulse rounded-full" />
        </div>
        <DeveloperCredit className="mt-4" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route element={<AppShell />}>
            {/* Overview */}
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />

            {/* Front Office */}
            <Route path="/front-office/enquiries" element={<EnquiriesPage />} />
            <Route path="/front-office/follow-ups" element={<FollowUpsPage />} />
            <Route path="/front-office/visitors" element={<VisitorsPage />} />
            <Route path="/front-office/gate-passes" element={<GatePassesPage />} />
            <Route path="/front-office/appointments" element={<ParentMeetingsPage />} />
            <Route path="/front-office/requests" element={<SupportRequestsPage />} />

            {/* Admissions */}
            <Route path="/admissions/applications" element={<ApplicationsPage />} />
            <Route path="/admissions/tests" element={<AdmissionTestsPage />} />
            <Route path="/admissions/interviews" element={<AdmissionTestsPage />} />
            <Route path="/admissions/capacity" element={<SeatCapacityPage />} />

            {/* Students */}
            <Route path="/students" element={<StudentsListPage />} />
            <Route path="/students/:id" element={<StudentProfilePage />} />
            <Route path="/students/guardians" element={<GuardiansPage />} />
            <Route path="/students/enrollments" element={<EnrollmentsPage />} />
            <Route path="/students/id-cards" element={<StudentIdCardsPage />} />
            <Route path="/students/transfers" element={<TransfersPage />} />
            <Route path="/students/promotions" element={<PromotionsPage />} />
            <Route path="/students/alumni" element={<AlumniPage />} />
            <Route path="/students/certificates" element={<CertificatesPage />} />

            {/* Academics */}
            <Route path="/academics/years" element={<AcademicYearsPage />} />
            <Route path="/academics/terms" element={<TermsPage />} />
            <Route path="/academics/classes" element={<GradesPage />} />
            <Route path="/academics/sections" element={<SectionsPage />} />
            <Route path="/academics/subjects" element={<SubjectsPage />} />
            <Route path="/academics/assignments" element={<TeacherAssignmentsPage />} />
            <Route path="/academics/classrooms" element={<ClassroomsPage />} />
            <Route path="/academics/timetable" element={<TimetablePage />} />
            <Route path="/academics/substitutions" element={<SubstitutionsPage />} />
            <Route path="/academics/curriculum" element={<CurriculumPage />} />
            <Route path="/academics/lesson-plans" element={<LessonPlansPage />} />
            <Route path="/academics/homework" element={<HomeworkPage />} />
            <Route path="/academics/study-materials" element={<StudyMaterialsPage />} />

            {/* Attendance */}
            <Route path="/attendance/daily" element={<DailyAttendancePage />} />
            <Route path="/attendance/corrections" element={<AttendanceCorrectionsPage />} />
            <Route path="/attendance/leave" element={<StudentLeavesPage />} />
            <Route path="/attendance/reports" element={<AttendanceReportsPage />} />

            {/* Examinations */}
            <Route path="/examinations/types" element={<ExamTypesPage />} />
            <Route path="/examinations/groups" element={<ExamGroupsPage />} />
            <Route path="/examinations/schedule" element={<ExamSchedulePage />} />
            <Route path="/examinations/hall-tickets" element={<HallTicketsPage />} />
            <Route path="/examinations/marks" element={<MarksEntryPage />} />
            <Route path="/examinations/grading" element={<GradingConfigPage />} />
            <Route path="/examinations/results" element={<ResultsPage />} />
            <Route path="/examinations/report-cards" element={<ReportCardsPage />} />
            <Route path="/examinations/corrections" element={<MarksEntryPage />} />
            <Route path="/examinations/analytics" element={<PerformanceAnalyticsPage />} />

            {/* Fees & Finance */}
            <Route path="/fees/collection" element={<FeeCollectionPage />} />
            <Route path="/fees/categories" element={<FeeCategoriesPage />} />
            <Route path="/fees/structures" element={<FeeStructuresPage />} />
            <Route path="/fees/demands" element={<FeeDemandsPage />} />
            <Route path="/fees/receipts" element={<ReceiptsPage />} />
            <Route path="/fees/concessions" element={<ConcessionsPage />} />
            <Route path="/fees/outstanding" element={<OutstandingFeesPage />} />
            <Route path="/fees/refunds" element={<RefundsPage />} />
            <Route path="/finance/dashboard" element={<FinanceDashboardPage />} />
            <Route path="/finance/cashbook" element={<CashbookPage />} />
            <Route path="/finance/expenses" element={<ExpensesPage />} />
            <Route path="/finance/budgets" element={<BudgetsPage />} />

            {/* HR & Payroll */}
            <Route path="/hr/employees" element={<EmployeesPage />} />
            <Route path="/hr/teachers" element={<EmployeesPage teachersOnly />} />
            <Route path="/hr/departments" element={<DepartmentsPage />} />
            <Route path="/hr/designations" element={<DesignationsPage />} />
            <Route path="/hr/attendance" element={<EmployeeAttendancePage />} />
            <Route path="/hr/leave" element={<EmployeeLeavesPage />} />
            <Route path="/hr/workload" element={<TeacherWorkloadPage />} />
            <Route path="/hr/payroll" element={<PayrollPage />} />
            <Route path="/hr/payslips" element={<PayslipsPage />} />

            {/* Library */}
            <Route path="/library/catalogue" element={<LibraryCataloguePage />} />
            <Route path="/library/copies" element={<LibraryCopiesPage />} />
            <Route path="/library/issue" element={<LibraryIssuePage />} />
            <Route path="/library/return" element={<LibraryReturnPage />} />
            <Route path="/library/overdue" element={<LibraryReturnPage overdueOnly />} />
            <Route path="/library/reservations" element={<LibraryReservationsPage />} />

            {/* Transport */}
            <Route path="/transport/vehicles" element={<VehiclesPage />} />
            <Route path="/transport/routes" element={<RoutesPage />} />
            <Route path="/transport/allocations" element={<TransportAllocationsPage />} />
            <Route path="/transport/boarding" element={<TransportAllocationsPage />} />
            <Route path="/transport/maintenance" element={<VehicleMaintenancePage />} />

            {/* Hostel */}
            <Route path="/hostel/buildings" element={<HostelsPage />} />
            <Route path="/hostel/rooms" element={<HostelRoomsPage />} />
            <Route path="/hostel/allocations" element={<HostelAllocationsPage />} />
            <Route path="/hostel/leave" element={<HostelLeavePage />} />

            {/* Welfare & Activities */}
            <Route path="/welfare/medical-visits" element={<WelfarePage filterType="Medical Visit" />} />
            <Route path="/welfare/counselling" element={<WelfarePage filterType="Counselling" />} />
            <Route path="/welfare/incidents" element={<WelfarePage filterType="Incident" />} />
            <Route path="/welfare/achievements" element={<WelfarePage filterType="Achievement" />} />
            <Route path="/activities/houses" element={<HousesClubsPage />} />

            {/* Inventory & Procurement */}
            <Route path="/inventory/items" element={<InventoryItemsPage />} />
            <Route path="/inventory/transactions" element={<StockTransactionsPage />} />
            <Route path="/inventory/suppliers" element={<SuppliersPage />} />
            <Route path="/inventory/purchase-orders" element={<PurchaseOrdersPage />} />
            <Route path="/inventory/assets" element={<AssetsPage />} />

            {/* Communication */}
            <Route path="/communication/announcements" element={<AnnouncementsPage />} />
            <Route path="/communication/templates" element={<MessageTemplatesPage />} />
            <Route path="/communication/messages" element={<SimulatedMessagesPage />} />
            <Route path="/communication/parent-meetings" element={<ParentMeetingsPage />} />

            {/* Portals */}
            <Route path="/portal/teacher" element={<TeacherWorkspacePage />} />
            <Route path="/portal/parent" element={<ParentWorkspacePage />} />
            <Route path="/portal/student" element={<StudentWorkspacePage />} />

            {/* Reports */}
            <Route path="/reports" element={<ReportsCentrePage />} />
            <Route path="/reports/custom-builder" element={<CustomReportBuilderPage />} />

            {/* Settings */}
            <Route path="/settings/profile" element={<SchoolProfilePage />} />
            <Route path="/settings/campuses" element={<CampusesPage />} />
            <Route path="/settings/roles" element={<RolesPermissionsPage />} />
            <Route path="/settings/numbering" element={<NumberingFormatsPage />} />
            <Route path="/settings/appearance" element={<AppearanceSettingsPage />} />
            <Route path="/settings/backup" element={<BackupRestorePage />} />
            <Route path="/settings/activity" element={<ActivityHistoryPage />} />
            <Route path="/settings/about" element={<AboutPage />} />

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
