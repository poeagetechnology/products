import Dexie, { type Table } from 'dexie';
import type {
  AcademicSession,
  Achievement,
  ActivityLog,
  Announcement,
  ApplicationSettings,
  AppNotification,
  ApprovalRequest,
  Assignment,
  AssignmentSubmission,
  Bookmark,
  CalendarEvent,
  CandidateRegistration,
  Certificate,
  CertificateTemplate,
  ContentAsset,
  Course,
  CourseCategory,
  CourseEnrollment,
  CourseReview,
  CourseVersion,
  Department,
  DiscussionReply,
  DiscussionThread,
  ExamAttempt,
  Examination,
  ExamTemplate,
  GradeScale,
  GroupMembership,
  Institution,
  Instructor,
  Learner,
  LearnerGroup,
  LearningModule,
  LearningOutcome,
  LearningPath,
  LearningPathEnrollment,
  LearningSession,
  Lesson,
  LessonProgress,
  MarkingPolicy,
  PersonalNote,
  ProjectAssessment,
  Question,
  QuestionEvaluation,
  QuestionReview,
  ReassessmentRequest,
  RevisionPlan,
  Rubric,
  SessionAttendance,
  StudentDoubt,
  SupportTicket,
  TestResult,
} from '@/types/models';

export class PoeageDatabase extends Dexie {
  institutions!: Table<Institution, string>;
  departments!: Table<Department, string>;
  academicSessions!: Table<AcademicSession, string>;
  learnerGroups!: Table<LearnerGroup, string>;
  groupMemberships!: Table<GroupMembership, string>;
  learners!: Table<Learner, string>;
  instructors!: Table<Instructor, string>;
  courseCategories!: Table<CourseCategory, string>;
  courses!: Table<Course, string>;
  courseVersions!: Table<CourseVersion, string>;
  courseReviews!: Table<CourseReview, string>;
  modules!: Table<LearningModule, string>;
  lessons!: Table<Lesson, string>;
  contentAssets!: Table<ContentAsset, string>;
  learningPaths!: Table<LearningPath, string>;
  learningPathEnrollments!: Table<LearningPathEnrollment, string>;
  enrollments!: Table<CourseEnrollment, string>;
  lessonProgress!: Table<LessonProgress, string>;
  bookmarks!: Table<Bookmark, string>;
  personalNotes!: Table<PersonalNote, string>;
  learningSessions!: Table<LearningSession, string>;
  sessionAttendance!: Table<SessionAttendance, string>;
  calendarEvents!: Table<CalendarEvent, string>;
  questions!: Table<Question, string>;
  questionReviews!: Table<QuestionReview, string>;
  markingPolicies!: Table<MarkingPolicy, string>;
  examTemplates!: Table<ExamTemplate, string>;
  examinations!: Table<Examination, string>;
  candidateRegistrations!: Table<CandidateRegistration, string>;
  examAttempts!: Table<ExamAttempt, string>;
  questionEvaluations!: Table<QuestionEvaluation, string>;
  rubrics!: Table<Rubric, string>;
  assignments!: Table<Assignment, string>;
  assignmentSubmissions!: Table<AssignmentSubmission, string>;
  projectAssessments!: Table<ProjectAssessment, string>;
  testResults!: Table<TestResult, string>;
  gradeScales!: Table<GradeScale, string>;
  reassessmentRequests!: Table<ReassessmentRequest, string>;
  learningOutcomes!: Table<LearningOutcome, string>;
  revisionPlans!: Table<RevisionPlan, string>;
  discussionThreads!: Table<DiscussionThread, string>;
  discussionReplies!: Table<DiscussionReply, string>;
  studentDoubts!: Table<StudentDoubt, string>;
  announcements!: Table<Announcement, string>;
  notifications!: Table<AppNotification, string>;
  certificateTemplates!: Table<CertificateTemplate, string>;
  certificates!: Table<Certificate, string>;
  achievements!: Table<Achievement, string>;
  supportTickets!: Table<SupportTicket, string>;
  approvalRequests!: Table<ApprovalRequest, string>;
  activityLogs!: Table<ActivityLog, string>;
  settings!: Table<ApplicationSettings, string>;
  assetBlobs!: Table<{ id: string; blob: Blob; mimeType: string; fileName: string }, string>;

  constructor() {
    super('poeage-learnexam360-db');
    this.version(1).stores({
      institutions: 'id, code, status',
      departments: 'id, code, institutionId, status',
      academicSessions: 'id, institutionId, status',
      learnerGroups: 'id, code, institutionId, departmentId, sessionId, status',
      groupMemberships: 'id, learnerId, groupId, status',
      learners: 'id, learnerCode, email, institutionId, departmentId, groupId, sessionId, status',
      instructors: 'id, instructorCode, email, institutionId, departmentId, status',
      courseCategories: 'id, parentId, displayOrder, status',
      courses: 'id, code, categoryId, institutionId, departmentId, instructorId, status',
      courseVersions: 'id, courseId, versionNumber, status',
      courseReviews: 'id, courseId, reviewerId, decision',
      modules: 'id, courseId, courseVersion, displayOrder',
      lessons: 'id, courseId, moduleId, type, displayOrder',
      contentAssets: 'id, code, assetType, institutionId, category, status',
      learningPaths: 'id, code, institutionId, categoryId, status',
      learningPathEnrollments: 'id, pathId, learnerId, status',
      enrollments: 'id, enrollmentCode, learnerId, courseId, institutionId, groupId, status',
      lessonProgress: 'id, enrollmentId, learnerId, courseId, lessonId, completionStatus',
      bookmarks: 'id, learnerId, contentType, contentId',
      personalNotes: 'id, learnerId, courseId, lessonId',
      learningSessions: 'id, code, courseId, instructorId, groupId, date, status',
      sessionAttendance: 'id, sessionId, learnerId, courseId, attendanceStatus',
      calendarEvents: 'id, category, institutionId, courseId, groupId, startDate',
      questions: 'id, code, institutionId, subject, topic, type, difficulty, status, reviewStatus',
      questionReviews: 'id, questionId, reviewerId, decision',
      markingPolicies: 'id, name, questionType',
      examTemplates: 'id, name, examType',
      examinations: 'id, code, institutionId, departmentId, courseId, isPractice, status',
      candidateRegistrations: 'id, candidateCode, learnerId, examId, institutionId, groupId, registrationStatus',
      examAttempts: 'id, attemptCode, registrationId, learnerId, examId, status',
      questionEvaluations: 'id, attemptId, snapshotId, questionId, learnerId, examId, evaluatorId, reviewStatus',
      rubrics: 'id, code, assessmentType, status',
      assignments: 'id, code, courseId, instructorId, status',
      assignmentSubmissions: 'id, assignmentId, learnerId, courseId, status',
      projectAssessments: 'id, code, courseId, instructorId, status',
      testResults: 'id, resultCode, learnerId, registrationId, examId, attemptId, status',
      gradeScales: 'id, institutionId, isDefault',
      reassessmentRequests: 'id, code, learnerId, examId, resultId, status',
      learningOutcomes: 'id, code, courseId, competencyCategory',
      revisionPlans: 'id, learnerId, courseId, status',
      discussionThreads: 'id, courseId, authorId, status',
      discussionReplies: 'id, threadId, authorId',
      studentDoubts: 'id, code, learnerId, courseId, assignedInstructorId, status',
      announcements: 'id, institutionId, audience, status',
      notifications: 'id, category, targetRole, isRead, createdAt',
      certificateTemplates: 'id, isDefault, orientation',
      certificates: 'id, certificateNumber, referenceCode, learnerId, courseId, status',
      achievements: 'id, code',
      supportTickets: 'id, ticketCode, learnerId, institutionId, priority, status',
      approvalRequests: 'id, code, module, sourceId, status',
      activityLogs: 'id, timestamp, institutionId, module, roleId',
      settings: 'id',
      assetBlobs: 'id',
    });
  }
}

export const db = new PoeageDatabase();
