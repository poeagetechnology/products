import React from 'react';
import { createBrowserRouter, Link, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { OrganizationsPage } from '@/features/organizations/OrganizationsPage';
import { LearnersPage } from '@/features/learners/LearnersPage';
import { LearnerDetailPage } from '@/features/learners/LearnerDetailPage';
import { InstructorsPage } from '@/features/instructors/InstructorsPage';
import { CoursesPage } from '@/features/courses/CoursesPage';
import { CourseFormPage } from '@/features/courses/CourseFormPage';
import { CourseDetailPage } from '@/features/courses/CourseDetailPage';
import { CourseBuilderPage } from '@/features/course-builder/CourseBuilderPage';
import {
  ContentLibraryPage,
  CourseCategoriesPage,
  EnrollmentsPage,
  LearningPathsPage,
} from '@/features/courses/LearningPathsAndContentPage';
import { LearningPlayerPage } from '@/features/learning-player/LearningPlayerPage';
import { AttendancePage, CalendarPage, VirtualClassesPage } from '@/features/virtual-classes/VirtualClassesPage';
import { QuestionBankPage } from '@/features/question-bank/QuestionBankPage';
import { QuestionBuilderPage } from '@/features/question-bank/QuestionBuilderPage';
import { QuestionImportPage } from '@/features/question-bank/QuestionImportPage';
import { CandidatesPage, ExaminationsPage, ExamTemplatesPage } from '@/features/exam-builder/ExaminationsPage';
import { ExamBuilderPage } from '@/features/exam-builder/ExamBuilderPage';
import { ExamInstructionsPage } from '@/features/exam-player/ExamInstructionsPage';
import { ExamPlayerPage } from '@/features/exam-player/ExamPlayerPage';
import { EvaluationsPage } from '@/features/evaluation/EvaluationsPage';
import { AssignmentsPage, ProjectsPage, RubricsPage } from '@/features/assignments/AssignmentsPage';
import { ResultDetailPage, ResultsPage } from '@/features/results/ResultsPage';
import { CompetenciesPage, GradebookPage, RankingsPage } from '@/features/gradebook/GradebookPage';
import { AnalyticsPage, QuestionAnalyticsPage, ReportsCenterPage } from '@/features/analytics/AnalyticsPage';
import { CertificateLookupPage, CertificatesPage } from '@/features/certificates/CertificatesPage';
import {
  ActivityHistoryPage,
  AnnouncementsPage,
  ApprovalsPage,
  DiscussionsPage,
  SupportPage,
} from '@/features/community/CommunityPages';
import {
  EvaluatorPortalPage,
  InstructorPortalPage,
  LearnerPortalPage,
  ParentPortalPage,
} from '@/features/portals/PortalsPages';
import { SettingsPage } from '@/features/settings/SettingsPage';

const NotFoundPage: React.FC = () => (
  <div className="flex flex-col items-center justify-center py-24 text-center space-y-3">
    <p className="text-5xl font-bold font-mono text-primary">404</p>
    <h1 className="text-xl font-semibold">Page Not Found</h1>
    <p className="text-sm text-muted-foreground max-w-md">
      The requested route does not exist in Poeage LearnExam360.
    </p>
    <Link to="/dashboard" className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground">
      Return to Dashboard
    </Link>
  </div>
);

export const router = createBrowserRouter([
  // Focused Exam Player Routes (outside Admin Sidebar)
  { path: '/exam/instructions/:registrationId', element: <ExamInstructionsPage /> },
  { path: '/exam/attempt/:attemptId', element: <ExamPlayerPage /> },

  // Main Application Shell
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'calendar', element: <CalendarPage /> },
      { path: 'approvals', element: <ApprovalsPage /> },
      { path: 'activity', element: <ActivityHistoryPage /> },

      // Organization
      { path: 'organizations', element: <OrganizationsPage initialTab="institutions" /> },
      { path: 'departments', element: <OrganizationsPage initialTab="departments" /> },
      { path: 'groups', element: <OrganizationsPage initialTab="groups" /> },
      { path: 'roles', element: <OrganizationsPage initialTab="roles" /> },
      { path: 'instructors', element: <InstructorsPage /> },
      { path: 'learners', element: <LearnersPage /> },
      { path: 'learners/:id', element: <LearnerDetailPage /> },

      // LMS & Courses
      { path: 'courses', element: <CoursesPage /> },
      { path: 'courses/categories', element: <CourseCategoriesPage /> },
      { path: 'courses/new', element: <CourseFormPage /> },
      { path: 'courses/:id', element: <CourseDetailPage /> },
      { path: 'courses/:id/builder', element: <CourseBuilderPage /> },
      { path: 'learning-paths', element: <LearningPathsPage /> },
      { path: 'enrollments', element: <EnrollmentsPage /> },
      { path: 'content-library', element: <ContentLibraryPage /> },
      { path: 'learning/:enrollmentId', element: <LearningPlayerPage /> },
      { path: 'learning/:enrollmentId/lesson/:lessonId', element: <LearningPlayerPage /> },

      // Virtual Learning
      { path: 'classes', element: <VirtualClassesPage /> },
      { path: 'attendance', element: <AttendancePage /> },

      // Question Bank
      { path: 'question-bank', element: <QuestionBankPage /> },
      { path: 'question-bank/new', element: <QuestionBuilderPage /> },
      { path: 'question-bank/:id/edit', element: <QuestionBuilderPage /> },
      { path: 'question-bank/import', element: <QuestionImportPage /> },

      // Examinations
      { path: 'examinations', element: <ExaminationsPage /> },
      { path: 'examinations/new', element: <ExamBuilderPage /> },
      { path: 'examinations/templates', element: <ExamTemplatesPage /> },
      { path: 'examinations/:id', element: <ExaminationsPage /> },
      { path: 'candidates', element: <CandidatesPage /> },

      // Assessment & Evaluation
      { path: 'assignments', element: <AssignmentsPage /> },
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'rubrics', element: <RubricsPage /> },
      { path: 'evaluations', element: <EvaluationsPage /> },

      // Results & Gradebook
      { path: 'results', element: <ResultsPage /> },
      { path: 'results/:id', element: <ResultDetailPage /> },
      { path: 'gradebook', element: <GradebookPage /> },
      { path: 'rankings', element: <RankingsPage /> },
      { path: 'competencies', element: <CompetenciesPage /> },

      // Community & Support
      { path: 'discussions', element: <DiscussionsPage /> },
      { path: 'announcements', element: <AnnouncementsPage /> },
      { path: 'support', element: <SupportPage /> },

      // Certification
      { path: 'certificates', element: <CertificatesPage /> },
      { path: 'certificate-lookup', element: <CertificateLookupPage /> },

      // Analytics & Reports
      { path: 'analytics', element: <AnalyticsPage /> },
      { path: 'analytics/questions', element: <QuestionAnalyticsPage /> },
      { path: 'reports', element: <ReportsCenterPage /> },

      // Portals
      { path: 'portal/learner', element: <LearnerPortalPage /> },
      { path: 'portal/instructor', element: <InstructorPortalPage /> },
      { path: 'portal/evaluator', element: <EvaluatorPortalPage /> },
      { path: 'portal/parent', element: <ParentPortalPage /> },

      // Settings
      { path: 'settings', element: <SettingsPage /> },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
