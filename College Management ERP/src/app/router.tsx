import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { AdmissionsPage } from '@/features/admissions/AdmissionsPage'
import { StudentsPage, StudentProfilePage } from '@/features/students/StudentsPage'
import { AcademicsPage } from '@/features/academics/AcademicsPage'
import { FacultyPage, FacultyProfilePage } from '@/features/faculty/FacultyPage'
import { AttendancePage } from '@/features/attendance/AttendancePage'
import { TimetablePage } from '@/features/timetable/TimetablePage'
import { CalendarPage } from '@/features/calendar/CalendarPage'
import { ExaminationsPage } from '@/features/examinations/ExaminationsPage'
import { FinancePage } from '@/features/finance/FinancePage'
import { HrPage } from '@/features/hr/HrPage'
import { LibraryPage } from '@/features/library/LibraryPage'
import { PlacementsPage } from '@/features/placements/PlacementsPage'
import { OperationsPage } from '@/features/operations/OperationsPage'
import { HigherEdPage } from '@/features/higher-ed/HigherEdPage'
import { PortalsPage } from '@/features/portals/PortalsPage'
import { ReportsPage } from '@/features/reports/ReportsPage'
import { SettingsPage } from '@/features/settings/SettingsPage'

function NotFoundPage() {
  return (
    <div className="erp-card p-10 text-center space-y-3">
      <h1 className="text-2xl font-bold text-[#193B60] dark:text-white">404 — Page Not Found</h1>
      <p className="text-xs text-[var(--text-secondary)]">The requested ERP route does not exist or may have moved.</p>
      <Link to="/dashboard" className="inline-block rounded-lg bg-[#193B60] px-4 py-2 text-xs font-medium text-white">
        Return to Dashboard
      </Link>
    </div>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="approvals" element={<HigherEdPage section="approvals" />} />

          {/* Admissions */}
          <Route path="admissions" element={<AdmissionsPage mode="list" />} />
          <Route path="admissions/applications" element={<AdmissionsPage mode="list" />} />
          <Route path="admissions/applications/new" element={<AdmissionsPage mode="new" />} />
          <Route path="admissions/merit" element={<AdmissionsPage mode="merit" />} />

          {/* Students */}
          <Route path="students" element={<StudentsPage mode="list" />} />
          <Route path="students/new" element={<StudentsPage mode="new" />} />
          <Route path="students/id-cards" element={<StudentsPage mode="id-cards" />} />
          <Route path="students/promotion" element={<StudentsPage mode="promotion" />} />
          <Route path="students/alumni" element={<StudentsPage mode="alumni" />} />
          <Route path="students/:id" element={<StudentProfilePage />} />

          {/* Academics */}
          <Route path="academics/departments" element={<AcademicsPage tab="departments" />} />
          <Route path="academics/programs" element={<AcademicsPage tab="programs" />} />
          <Route path="academics/subjects" element={<AcademicsPage tab="subjects" />} />
          <Route path="academics/regulations" element={<AcademicsPage tab="regulations" />} />

          {/* Faculty */}
          <Route path="faculty" element={<FacultyPage mode="directory" />} />
          <Route path="faculty/lesson-plans" element={<FacultyPage mode="lesson-plans" />} />
          <Route path="faculty/:id" element={<FacultyProfilePage />} />

          {/* Attendance & Timetable */}
          <Route path="attendance" element={<AttendancePage mode="mark" />} />
          <Route path="attendance/register" element={<AttendancePage mode="register" />} />
          <Route path="attendance/reports" element={<AttendancePage mode="reports" />} />
          <Route path="timetable" element={<TimetablePage />} />

          {/* Examinations */}
          <Route path="examinations" element={<ExaminationsPage mode="dashboard" />} />
          <Route path="examinations/schedule" element={<ExaminationsPage mode="schedule" />} />
          <Route path="examinations/registration" element={<ExaminationsPage mode="registration" />} />
          <Route path="examinations/hall-tickets" element={<ExaminationsPage mode="hall-tickets" />} />
          <Route path="examinations/marks" element={<ExaminationsPage mode="marks" />} />
          <Route path="examinations/results" element={<ExaminationsPage mode="results" />} />
          <Route path="examinations/arrears" element={<ExaminationsPage mode="arrears" />} />

          {/* Finance */}
          <Route path="finance" element={<FinancePage mode="dashboard" />} />
          <Route path="finance/fee-structures" element={<FinancePage mode="fee-structures" />} />
          <Route path="finance/collections" element={<FinancePage mode="collections" />} />
          <Route path="finance/scholarships" element={<FinancePage mode="scholarships" />} />
          <Route path="finance/accounting" element={<FinancePage mode="accounting" />} />

          {/* HR & Payroll */}
          <Route path="hr" element={<HrPage mode="directory" />} />
          <Route path="hr/leaves" element={<HrPage mode="leaves" />} />
          <Route path="hr/payroll" element={<HrPage mode="payroll" />} />

          {/* Library */}
          <Route path="library" element={<LibraryPage mode="dashboard" />} />
          <Route path="library/books" element={<LibraryPage mode="books" />} />
          <Route path="library/circulation" element={<LibraryPage mode="circulation" />} />

          {/* Placements */}
          <Route path="placements" element={<PlacementsPage mode="dashboard" />} />
          <Route path="placements/drives" element={<PlacementsPage mode="drives" />} />
          <Route path="placements/internships" element={<PlacementsPage mode="internships" />} />

          {/* Operations */}
          <Route path="hostel" element={<OperationsPage section="hostel" />} />
          <Route path="transport" element={<OperationsPage section="transport" />} />
          <Route path="campus" element={<OperationsPage section="campus" />} />
          <Route path="campus/inventory" element={<OperationsPage section="inventory" />} />
          <Route path="campus/procurement" element={<OperationsPage section="procurement" />} />

          {/* Higher Education */}
          <Route path="research" element={<HigherEdPage section="research" />} />
          <Route path="student-services" element={<HigherEdPage section="certificates" />} />
          <Route path="student-services/grievances" element={<HigherEdPage section="grievances" />} />
          <Route path="quality" element={<HigherEdPage section="quality" />} />
          <Route path="quality/outcomes" element={<HigherEdPage section="outcomes" />} />
          <Route path="quality/surveys" element={<HigherEdPage section="surveys" />} />
          <Route path="communication" element={<HigherEdPage section="communication" />} />

          {/* Portals */}
          <Route path="portal/student" element={<PortalsPage portal="student" />} />
          <Route path="portal/faculty" element={<PortalsPage portal="faculty" />} />
          <Route path="portal/department" element={<PortalsPage portal="department" />} />
          <Route path="portal/principal" element={<PortalsPage portal="principal" />} />
          <Route path="portal/parent" element={<PortalsPage portal="parent" />} />

          {/* Reports & Settings */}
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage mode="general" />} />
          <Route path="settings/logs" element={<SettingsPage mode="logs" />} />
          <Route path="settings/backup" element={<SettingsPage mode="backup" />} />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
