import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { initializeDatabase } from '@/database/seed';
import { useAppStore } from '@/store/useAppStore';
import { BRAND } from '@/config/brand';
import { AppShell } from '@/components/layout/AppShell';
import { DeveloperCredit } from '@/components/common/DeveloperCredit';

import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { EnquiriesPage } from '@/features/crm/EnquiriesPage';
import { PipelinePage } from '@/features/crm/PipelinePage';
import { CounsellingPage, DemosPage } from '@/features/crm/CounsellingDemosPage';
import { StudentsPage, EnrollmentsPage } from '@/features/students/StudentsPage';
import { NewAdmissionPage } from '@/features/students/NewAdmissionPage';
import { StudentProfilePage } from '@/features/students/StudentProfilePage';
import { CoursesPage, CoursePackagesPage, CurriculumPage, SkillsPage } from '@/features/courses/CoursesPage';
import { BatchesPage } from '@/features/batches/BatchesPage';
import { LabsDashboardPage } from '@/features/labs/LabsDashboardPage';
import { WorkstationMapPage } from '@/features/labs/WorkstationMapPage';
import { LabReservationsPage } from '@/features/labs/LabReservationsPage';
import { ComputersPage } from '@/features/labs/ComputersPage';
import { SoftwarePage } from '@/features/labs/SoftwarePage';
import { MaintenancePage } from '@/features/labs/MaintenancePage';
import {
  TrainingSessionsPage,
  AttendancePage,
  PracticalExercisesPage,
  LearningMaterialsPage,
  DoubtsPage,
} from '@/features/training/TrainingPages';
import { CodingWorkspacePage } from '@/features/training/CodingWorkspacePage';
import { ProjectsPage, CertificatesPage } from '@/features/projects/ProjectsCertsPages';
import { AssessmentsPage, QuestionBankPage, ResultsPage } from '@/features/assessments/AssessmentsPages';
import { ExamPlayerPage } from '@/features/assessments/ExamPlayerPage';
import {
  FinanceDashboardPage,
  FeeCollectionsPage,
  InstallmentsPage,
  ExpensesPage,
} from '@/features/finance/FinancePages';
import { TrainersPage, PayrollPage } from '@/features/hr/HrPages';
import {
  PlacementsPage,
  RecruitersPage,
  InternshipsPage,
  CorporatePage,
  MarketingPage,
  InventoryPage,
  ProcurementPage,
} from '@/features/operations/OperationsPages';
import { ApprovalsPage, CommunicationPage, TimetablePage } from '@/features/system/SystemPages';
import { StudentPortalPage, TrainerPortalPage, LabAdminPortalPage } from '@/features/portals/PortalsPages';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

function NotFoundPage() {
  return (
    <div className="surface-card mx-auto mt-16 max-w-md p-8 text-center space-y-3">
      <p className="font-mono-num text-3xl font-bold text-blue-700 dark:text-sky-400">404</p>
      <h2 className="font-heading text-lg font-bold">Page Not Found</h2>
      <p className="text-xs text-[var(--text-secondary)]">
        The requested route does not exist in Poeage TechAcademy360.
      </p>
      <Link to="/dashboard" className="inline-block rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white">
        Return to Dashboard
      </Link>
    </div>
  );
}

export default function App() {
  const { dbReady, setDbReady } = useAppStore();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    initializeDatabase()
      .then(() => {
        if (active) setDbReady(true, 'Ready');
      })
      .catch((err) => {
        console.error('Database initialization failed:', err);
        if (active) setError(String(err));
      });
    return () => {
      active = false;
    };
  }, [setDbReady]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F6FA] p-6">
        <div className="max-w-md rounded-xl border bg-white p-6 text-center shadow-lg">
          <h1 className="font-heading text-lg font-bold text-red-700">Local Database Error</h1>
          <p className="mt-2 text-xs text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!dbReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#17263C] text-white p-6 gap-4">
        <img
          src={BRAND.logoUrl}
          alt="Poeage Logo"
          className="h-14 w-14 rounded-xl bg-white/10 object-contain p-1.5"
        />
        <div className="text-center">
          <h1 className="font-heading text-2xl font-bold tracking-tight">{BRAND.shortName}</h1>
          <p className="mt-1 text-xs text-sky-300">{BRAND.productTagline}</p>
        </div>
        <div className="mt-2 h-1 w-48 overflow-hidden rounded-full bg-white/15">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-sky-400" />
        </div>
        <p className="text-xs text-slate-300">Initializing local IndexedDB workspace...</p>
        <div className="mt-6">
          <DeveloperCredit variant="sidebar" />
        </div>
      </div>
    );
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />

        {/* CRM */}
        <Route path="/crm/enquiries" element={<EnquiriesPage />} />
        <Route path="/crm/pipeline" element={<PipelinePage />} />
        <Route path="/crm/counselling" element={<CounsellingPage />} />
        <Route path="/crm/demos" element={<DemosPage />} />
        <Route path="/crm/follow-ups" element={<EnquiriesPage />} />

        {/* Students */}
        <Route path="/students" element={<StudentsPage />} />
        <Route path="/students/new" element={<NewAdmissionPage />} />
        <Route path="/students/enrollments" element={<EnrollmentsPage />} />
        <Route path="/students/:id" element={<StudentProfilePage />} />

        {/* Courses & Batches */}
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/courses/packages" element={<CoursePackagesPage />} />
        <Route path="/curriculum" element={<CurriculumPage />} />
        <Route path="/skills" element={<SkillsPage />} />
        <Route path="/batches" element={<BatchesPage />} />

        {/* Computer Labs */}
        <Route path="/labs" element={<LabsDashboardPage />} />
        <Route path="/labs/workstations" element={<WorkstationMapPage />} />
        <Route path="/labs/:id/workstations" element={<WorkstationMapPage />} />
        <Route path="/labs/reservations" element={<LabReservationsPage />} />
        <Route path="/computers" element={<ComputersPage />} />
        <Route path="/software" element={<SoftwarePage />} />
        <Route path="/software/licenses" element={<SoftwarePage />} />
        <Route path="/maintenance" element={<MaintenancePage />} />

        {/* Training, Coding Workspace & Learning */}
        <Route path="/timetable" element={<TimetablePage />} />
        <Route path="/training/sessions" element={<TrainingSessionsPage />} />
        <Route path="/training/doubts" element={<DoubtsPage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/practicals" element={<PracticalExercisesPage />} />
        <Route path="/practicals/:id/workspace" element={<CodingWorkspacePage />} />
        <Route path="/learning" element={<LearningMaterialsPage />} />

        {/* Projects & Certifications */}
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/certificates" element={<CertificatesPage />} />

        {/* Assessments */}
        <Route path="/assessments" element={<AssessmentsPage />} />
        <Route path="/assessments/question-bank" element={<QuestionBankPage />} />
        <Route path="/assessments/attempt/:id" element={<ExamPlayerPage />} />
        <Route path="/assessments/results" element={<ResultsPage />} />

        {/* Finance */}
        <Route path="/finance" element={<FinanceDashboardPage />} />
        <Route path="/finance/collections" element={<FeeCollectionsPage />} />
        <Route path="/finance/installments" element={<InstallmentsPage />} />
        <Route path="/finance/expenses" element={<ExpensesPage />} />

        {/* HR & Payroll */}
        <Route path="/trainers" element={<TrainersPage />} />
        <Route path="/payroll" element={<PayrollPage />} />

        {/* Career, Corporate, Marketing & Inventory */}
        <Route path="/placements" element={<PlacementsPage />} />
        <Route path="/placements/recruiters" element={<RecruitersPage />} />
        <Route path="/internships" element={<InternshipsPage />} />
        <Route path="/corporate-training" element={<CorporatePage />} />
        <Route path="/marketing" element={<MarketingPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/procurement" element={<ProcurementPage />} />

        {/* System & Portals */}
        <Route path="/approvals" element={<ApprovalsPage />} />
        <Route path="/communication" element={<CommunicationPage />} />
        <Route path="/portal/student" element={<StudentPortalPage />} />
        <Route path="/portal/trainer" element={<TrainerPortalPage />} />
        <Route path="/portal/lab-admin" element={<LabAdminPortalPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/settings" element={<SettingsPage />} />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  );
}
