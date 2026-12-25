import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { NotFoundPage } from '@/components/common/NotFound';

const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const CalendarPage = lazy(() => import('@/features/dashboard/CalendarPage').then((m) => ({ default: m.CalendarPage })));
const ApprovalsPage = lazy(() => import('@/features/approvals/ApprovalsPage').then((m) => ({ default: m.ApprovalsPage })));

const EnquiriesPage = lazy(() => import('@/features/crm/EnquiriesPage').then((m) => ({ default: m.EnquiriesPage })));
const LeadPipelinePage = lazy(() => import('@/features/crm/LeadPipelinePage').then((m) => ({ default: m.LeadPipelinePage })));
const CounsellingPage = lazy(() => import('@/features/crm/CounsellingPage').then((m) => ({ default: m.CounsellingPage })));
const FollowUpsPage = lazy(() => import('@/features/crm/FollowUpsPage').then((m) => ({ default: m.FollowUpsPage })));
const DemoClassesPage = lazy(() => import('@/features/crm/DemoClassesPage').then((m) => ({ default: m.DemoClassesPage })));

const StudentsDirectoryPage = lazy(() => import('@/features/students/StudentsDirectoryPage').then((m) => ({ default: m.StudentsDirectoryPage })));
const NewAdmissionPage = lazy(() => import('@/features/students/NewAdmissionPage').then((m) => ({ default: m.NewAdmissionPage })));
const StudentProfilePage = lazy(() => import('@/features/students/StudentProfilePage').then((m) => ({ default: m.StudentProfilePage })));
const IdCardsPage = lazy(() => import('@/features/students/IdCardsPage').then((m) => ({ default: m.IdCardsPage })));
const RenewalsPage = lazy(() => import('@/features/students/RenewalsPage').then((m) => ({ default: m.RenewalsPage })));

const CoursesPage = lazy(() => import('@/features/courses/CoursesPage').then((m) => ({ default: m.CoursesPage })));
const PackagesPage = lazy(() => import('@/features/courses/PackagesPage').then((m) => ({ default: m.PackagesPage })));
const SyllabusPage = lazy(() => import('@/features/courses/SyllabusPage').then((m) => ({ default: m.SyllabusPage })));

const BatchesPage = lazy(() => import('@/features/batches/BatchesPage').then((m) => ({ default: m.BatchesPage })));
const ClassroomsPage = lazy(() => import('@/features/batches/ClassroomsPage').then((m) => ({ default: m.ClassroomsPage })));
const TimetablePage = lazy(() => import('@/features/batches/TimetablePage').then((m) => ({ default: m.TimetablePage })));

const DailyAttendancePage = lazy(() => import('@/features/attendance/DailyAttendancePage').then((m) => ({ default: m.DailyAttendancePage })));
const AttendanceRegisterPage = lazy(() => import('@/features/attendance/AttendanceRegisterPage').then((m) => ({ default: m.AttendanceRegisterPage })));

const ClassSessionsPage = lazy(() => import('@/features/academics/ClassSessionsPage').then((m) => ({ default: m.ClassSessionsPage })));
const AssignmentsPage = lazy(() => import('@/features/academics/AssignmentsPage').then((m) => ({ default: m.AssignmentsPage })));
const DoubtsPage = lazy(() => import('@/features/academics/DoubtsPage').then((m) => ({ default: m.DoubtsPage })));

const StudyMaterialsPage = lazy(() => import('@/features/learning/StudyMaterialsPage').then((m) => ({ default: m.StudyMaterialsPage })));
const LearningModulesPage = lazy(() => import('@/features/learning/LearningModulesPage').then((m) => ({ default: m.LearningModulesPage })));

const ExamDashboardPage = lazy(() => import('@/features/exams/ExamDashboardPage').then((m) => ({ default: m.ExamDashboardPage })));
const QuestionBankPage = lazy(() => import('@/features/exams/QuestionBankPage').then((m) => ({ default: m.QuestionBankPage })));
const TestsListPage = lazy(() => import('@/features/exams/TestsListPage').then((m) => ({ default: m.TestsListPage })));
const TestPlayerPage = lazy(() => import('@/features/exams/TestPlayerPage').then((m) => ({ default: m.TestPlayerPage })));
const ResultsPage = lazy(() => import('@/features/exams/ResultsPage').then((m) => ({ default: m.ResultsPage })));
const PerformancePage = lazy(() => import('@/features/exams/PerformancePage').then((m) => ({ default: m.PerformancePage })));

const FinanceDashboardPage = lazy(() => import('@/features/finance/FinanceDashboardPage').then((m) => ({ default: m.FinanceDashboardPage })));
const FeeCollectionPage = lazy(() => import('@/features/finance/FeeCollectionPage').then((m) => ({ default: m.FeeCollectionPage })));
const InvoicesReceiptsPage = lazy(() => import('@/features/finance/InvoicesReceiptsPage').then((m) => ({ default: m.InvoicesReceiptsPage })));
const FeeStructuresPage = lazy(() => import('@/features/finance/FeeStructuresPage').then((m) => ({ default: m.FeeStructuresPage })));
const DiscountsRefundsPage = lazy(() => import('@/features/finance/DiscountsRefundsPage').then((m) => ({ default: m.DiscountsRefundsPage })));
const ExpensesPage = lazy(() => import('@/features/finance/ExpensesPage').then((m) => ({ default: m.ExpensesPage })));

const FacultyPage = lazy(() => import('@/features/faculty/FacultyPage').then((m) => ({ default: m.FacultyPage })));
const PayrollPage = lazy(() => import('@/features/faculty/PayrollPage').then((m) => ({ default: m.PayrollPage })));
const MarketingPage = lazy(() => import('@/features/marketing/MarketingPage').then((m) => ({ default: m.MarketingPage })));
const ReferralsPage = lazy(() => import('@/features/marketing/ReferralsPage').then((m) => ({ default: m.ReferralsPage })));
const CommunicationPage = lazy(() => import('@/features/communication/CommunicationPage').then((m) => ({ default: m.CommunicationPage })));

const InventoryPage = lazy(() => import('@/features/inventory/InventoryPage').then((m) => ({ default: m.InventoryPage })));
const VendorsPage = lazy(() => import('@/features/inventory/VendorsPage').then((m) => ({ default: m.VendorsPage })));
const HostelPage = lazy(() => import('@/features/hostel/HostelPage').then((m) => ({ default: m.HostelPage })));
const SupportTicketsPage = lazy(() => import('@/features/services/SupportTicketsPage').then((m) => ({ default: m.SupportTicketsPage })));
const CertificatesPage = lazy(() => import('@/features/services/CertificatesPage').then((m) => ({ default: m.CertificatesPage })));
const EventsPage = lazy(() => import('@/features/services/EventsPage').then((m) => ({ default: m.EventsPage })));

const ReportsPage = lazy(() => import('@/features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));

const StudentPortalPage = lazy(() => import('@/features/portals/PortalsPages').then((m) => ({ default: m.StudentPortalPage })));
const FacultyPortalPage = lazy(() => import('@/features/portals/PortalsPages').then((m) => ({ default: m.FacultyPortalPage })));
const CounsellorPortalPage = lazy(() => import('@/features/portals/PortalsPages').then((m) => ({ default: m.CounsellorPortalPage })));
const ParentPortalPage = lazy(() => import('@/features/portals/PortalsPages').then((m) => ({ default: m.ParentPortalPage })));

function LoadingFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm text-[var(--text-secondary)]">
      Loading workspace module…
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/approvals" element={<ApprovalsPage />} />

          <Route path="/crm/enquiries" element={<EnquiriesPage />} />
          <Route path="/crm/pipeline" element={<LeadPipelinePage />} />
          <Route path="/crm/counselling" element={<CounsellingPage />} />
          <Route path="/crm/follow-ups" element={<FollowUpsPage />} />
          <Route path="/crm/demo-classes" element={<DemoClassesPage />} />

          <Route path="/students" element={<StudentsDirectoryPage />} />
          <Route path="/students/new" element={<NewAdmissionPage />} />
          <Route path="/students/id-cards" element={<IdCardsPage />} />
          <Route path="/students/renewals" element={<RenewalsPage />} />
          <Route path="/students/:id" element={<StudentProfilePage />} />

          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/packages" element={<PackagesPage />} />
          <Route path="/courses/syllabus" element={<SyllabusPage />} />

          <Route path="/batches" element={<BatchesPage />} />
          <Route path="/batches/classrooms" element={<ClassroomsPage />} />
          <Route path="/timetable" element={<TimetablePage />} />

          <Route path="/attendance" element={<DailyAttendancePage />} />
          <Route path="/attendance/register" element={<AttendanceRegisterPage />} />

          <Route path="/academics/sessions" element={<ClassSessionsPage />} />
          <Route path="/academics/assignments" element={<AssignmentsPage />} />
          <Route path="/academics/doubts" element={<DoubtsPage />} />

          <Route path="/learning/materials" element={<StudyMaterialsPage />} />
          <Route path="/learning/modules" element={<LearningModulesPage />} />

          <Route path="/exams" element={<ExamDashboardPage />} />
          <Route path="/exams/question-bank" element={<QuestionBankPage />} />
          <Route path="/exams/tests" element={<TestsListPage />} />
          <Route path="/exams/attempt/:attemptId" element={<TestPlayerPage />} />
          <Route path="/exams/results" element={<ResultsPage />} />
          <Route path="/performance" element={<PerformancePage />} />

          <Route path="/finance" element={<FinanceDashboardPage />} />
          <Route path="/finance/collections" element={<FeeCollectionPage />} />
          <Route path="/finance/invoices" element={<InvoicesReceiptsPage />} />
          <Route path="/finance/fee-structures" element={<FeeStructuresPage />} />
          <Route path="/finance/discounts" element={<DiscountsRefundsPage />} />
          <Route path="/finance/expenses" element={<ExpensesPage />} />

          <Route path="/faculty" element={<FacultyPage />} />
          <Route path="/payroll" element={<PayrollPage />} />
          <Route path="/marketing" element={<MarketingPage />} />
          <Route path="/marketing/referrals" element={<ReferralsPage />} />
          <Route path="/communication" element={<CommunicationPage />} />

          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/inventory/vendors" element={<VendorsPage />} />
          <Route path="/hostel" element={<HostelPage />} />
          <Route path="/support" element={<SupportTicketsPage />} />
          <Route path="/services/certificates" element={<CertificatesPage />} />
          <Route path="/services/events" element={<EventsPage />} />

          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />

          <Route path="/portal/student" element={<StudentPortalPage />} />
          <Route path="/portal/faculty" element={<FacultyPortalPage />} />
          <Route path="/portal/counsellor" element={<CounsellorPortalPage />} />
          <Route path="/portal/parent" element={<ParentPortalPage />} />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
