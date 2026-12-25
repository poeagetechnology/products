export type BaseEntity = {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  status?: string;
  archivedAt?: string | null;
};

export type RoleId =
  | 'super_admin'
  | 'institution_admin'
  | 'academic_coordinator'
  | 'learning_program_manager'
  | 'course_creator'
  | 'instructor'
  | 'subject_expert'
  | 'content_reviewer'
  | 'exam_controller'
  | 'question_bank_manager'
  | 'exam_coordinator'
  | 'examiner'
  | 'evaluator'
  | 'results_approver'
  | 'training_manager'
  | 'learner'
  | 'parent_guardian'
  | 'student_support'
  | 'report_viewer';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'assign'
  | 'review'
  | 'approve'
  | 'publish'
  | 'evaluate'
  | 'export'
  | 'print'
  | 'manage_settings';

export type InstitutionType =
  | 'School'
  | 'College'
  | 'University'
  | 'Coaching Institute'
  | 'Corporate Training Organization'
  | 'Independent Training Centre'
  | 'Certification Organization'
  | 'Custom';

export interface Institution extends BaseEntity {
  code: string;
  name: string;
  type: InstitutionType;
  logoUrl?: string;
  address: string;
  email: string;
  phone: string;
  website: string;
  administrator: string;
  status: 'Active' | 'Inactive' | 'Archived';
  primaryColor?: string;
}

export interface Department extends BaseEntity {
  code: string;
  name: string;
  institutionId: string;
  headName: string;
  description: string;
  status: 'Active' | 'Inactive';
}

export interface AcademicSession extends BaseEntity {
  name: string;
  institutionId: string;
  startDate: string;
  endDate: string;
  status: 'Active' | 'Upcoming' | 'Completed';
}

export type GroupCategory =
  | 'School class'
  | 'College semester'
  | 'Academic section'
  | 'Coaching batch'
  | 'Training cohort'
  | 'Employee group'
  | 'Certification group'
  | 'Custom learning group';

export interface LearnerGroup extends BaseEntity {
  code: string;
  name: string;
  category: GroupCategory;
  institutionId: string;
  departmentId: string;
  sessionId: string;
  coordinatorId: string;
  capacity: number;
  startDate: string;
  endDate: string;
  status: 'Active' | 'Completed' | 'Archived';
}

export interface GroupMembership extends BaseEntity {
  learnerId: string;
  groupId: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  status: 'Active' | 'Transferred' | 'Completed';
}

export type LearnerStatus =
  | 'Active'
  | 'Pending Enrollment'
  | 'Temporarily Inactive'
  | 'Completed'
  | 'Withdrawn'
  | 'Archived';

export interface Learner extends BaseEntity {
  learnerCode: string;
  name: string;
  avatarUrl?: string;
  email: string;
  mobile: string;
  institutionId: string;
  departmentId: string;
  groupId: string;
  sessionId: string;
  registrationDate: string;
  educationLevel: string;
  guardianName?: string;
  guardianPhone?: string;
  preferences?: string;
  status: LearnerStatus;
}

export interface Instructor extends BaseEntity {
  instructorCode: string;
  name: string;
  avatarUrl?: string;
  email: string;
  phone: string;
  institutionId: string;
  departmentId: string;
  specialization: string;
  qualification: string;
  experienceYears: number;
  availability: 'Available' | 'Limited' | 'On Leave';
  roleLabel: string;
  status: 'Active' | 'Inactive';
}

export interface UserAccount extends BaseEntity {
  name: string;
  email: string;
  roleId: RoleId;
  institutionId: string;
  departmentId?: string;
  linkedLearnerId?: string;
  linkedInstructorId?: string;
  status: 'Active' | 'Inactive';
}

export interface CourseCategory extends BaseEntity {
  name: string;
  parentId?: string | null;
  description: string;
  icon: string;
  displayOrder: number;
  status: 'Active' | 'Archived';
}

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels';
export type LearningMode =
  | 'Self-paced'
  | 'Instructor-led'
  | 'Blended learning'
  | 'Scheduled cohort'
  | 'Assessment-only';
export type CourseStatus =
  | 'Draft'
  | 'Under Review'
  | 'Approved'
  | 'Published'
  | 'Unpublished'
  | 'Archived';

export interface Course extends BaseEntity {
  code: string;
  title: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  institutionId: string;
  departmentId: string;
  thumbnailColor: string;
  instructorId: string;
  difficulty: DifficultyLevel;
  estimatedHours: number;
  objectives: string[];
  prerequisites: string[];
  targetAudience: string;
  learningMode: LearningMode;
  language: string;
  completionThreshold: number; // percent
  enrollmentType: 'Open' | 'Approval' | 'Assigned';
  enrollmentLimit: number;
  availabilityStart: string;
  availabilityEnd: string;
  certificateAvailable: boolean;
  currentVersion: number;
  status: CourseStatus;
}

export interface CourseVersion extends BaseEntity {
  courseId: string;
  versionNumber: number;
  summary: string;
  snapshotTitle: string;
  isPublished: boolean;
  publishedAt?: string | null;
  status: CourseStatus;
}

export interface LearningModule extends BaseEntity {
  courseId: string;
  courseVersion: number;
  sectionTitle: string;
  title: string;
  description: string;
  objectives: string[];
  displayOrder: number;
  isRequired: boolean;
  unlockRule: 'immediate' | 'previous_completed' | 'scheduled' | 'assessment_passed';
  unlockDate?: string | null;
}

export type LessonType =
  | 'rich_text'
  | 'pdf'
  | 'video'
  | 'audio'
  | 'slide'
  | 'image'
  | 'math'
  | 'interactive'
  | 'download'
  | 'quiz'
  | 'assignment'
  | 'external';

export interface Lesson extends BaseEntity {
  courseId: string;
  moduleId: string;
  title: string;
  type: LessonType;
  description: string;
  content: string; // HTML/Markdown/LaTeX safe content
  mathExpression?: string;
  resourceId?: string | null;
  estimatedMinutes: number;
  displayOrder: number;
  completionRequirement: 'view' | 'mark_complete' | 'playback_threshold' | 'pass_quiz';
  playbackThresholdPct?: number;
  isRequired: boolean;
  prerequisiteLessonId?: string | null;
  linkedExamId?: string | null;
}

export interface CourseReview extends BaseEntity {
  courseId: string;
  courseVersion: number;
  reviewerId: string;
  reviewDate: string;
  qualityComments: string;
  contentIssues?: string;
  accessibilityComments?: string;
  decision: 'Approved' | 'Rejected' | 'Returned';
}

export interface ContentAsset extends BaseEntity {
  code: string;
  title: string;
  description: string;
  assetType: 'PDF' | 'Image' | 'Video' | 'Audio' | 'Presentation' | 'Spreadsheet' | 'Document' | 'Worksheet' | 'Link';
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  ownerId: string;
  institutionId: string;
  category: string;
  tags: string[];
  version: number;
  externalUrl?: string;
  blobKey?: string;
  status: 'Active' | 'Archived';
}

export interface LearningPath extends BaseEntity {
  code: string;
  title: string;
  description: string;
  institutionId: string;
  categoryId: string;
  targetAudience: string;
  estimatedHours: number;
  courseIds: string[];
  requiredCourseIds: string[];
  completionCriteria: string;
  status: 'Draft' | 'Published' | 'Archived';
}

export interface LearningPathEnrollment extends BaseEntity {
  pathId: string;
  learnerId: string;
  enrolledDate: string;
  progressPct: number;
  status: 'Active' | 'Completed' | 'Withdrawn';
}

export type EnrollmentStatus =
  | 'Pending'
  | 'Active'
  | 'Completed'
  | 'Expired'
  | 'Suspended'
  | 'Withdrawn';

export interface CourseEnrollment extends BaseEntity {
  enrollmentCode: string;
  learnerId: string;
  courseId: string;
  courseVersion: number;
  institutionId: string;
  groupId: string;
  instructorId: string;
  enrolledDate: string;
  accessStartDate: string;
  accessEndDate: string;
  enrollmentType: 'Admin' | 'Instructor' | 'Group' | 'Self' | 'LearningPath';
  progressPct: number;
  completedLessonsCount: number;
  totalRequiredLessons: number;
  lastAccessedAt?: string | null;
  completedAt?: string | null;
  status: EnrollmentStatus;
}

export interface LessonProgress extends BaseEntity {
  enrollmentId: string;
  learnerId: string;
  courseId: string;
  lessonId: string;
  startedAt: string;
  lastAccessedAt: string;
  completedAt?: string | null;
  completionStatus: 'Not Started' | 'In Progress' | 'Completed';
  playbackPositionSec: number;
  trackedDurationSec: number;
  overrideReason?: string;
}

export interface Bookmark extends BaseEntity {
  learnerId: string;
  contentType: 'lesson' | 'question' | 'resource' | 'course';
  contentId: string;
  title: string;
  collection: string;
  notes?: string;
}

export interface PersonalNote extends BaseEntity {
  learnerId: string;
  lessonId?: string;
  courseId?: string;
  title: string;
  content: string;
}

export interface LearningSession extends BaseEntity {
  code: string;
  title: string;
  courseId: string;
  instructorId: string;
  groupId: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: 'In-person' | 'Online meeting reference' | 'Recorded session' | 'Hybrid';
  meetingUrl?: string;
  recordingUrl?: string;
  resources: string[];
  feedbackCount: number;
  avgRating: number;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled' | 'Rescheduled';
}

export interface SessionAttendance extends BaseEntity {
  sessionId: string;
  learnerId: string;
  courseId: string;
  attendanceStatus: 'Present' | 'Absent' | 'Late' | 'Excused' | 'Not Marked';
  recordedBy: string;
  recordedAt: string;
  notes?: string;
}

export interface CalendarEvent extends BaseEntity {
  title: string;
  category:
    | 'Course commencement'
    | 'Lesson release'
    | 'Scheduled class'
    | 'Assignment deadline'
    | 'Quiz availability'
    | 'Examination'
    | 'Evaluation deadline'
    | 'Result publication'
    | 'Certificate event'
    | 'Instructor meeting'
    | 'Workshop';
  institutionId: string;
  courseId?: string;
  groupId?: string;
  instructorId?: string;
  startDate: string;
  endDate: string;
  description?: string;
  referenceId?: string;
}

export type QuestionType =
  | 'single_mcq'
  | 'multiple_mcq'
  | 'true_false'
  | 'yes_no'
  | 'fill_blank'
  | 'numerical'
  | 'short_answer'
  | 'descriptive'
  | 'matching'
  | 'ordering'
  | 'passage'
  | 'assertion_reason'
  | 'image_based'
  | 'scenario'
  | 'case_study'
  | 'file_submission';

export type QuestionDifficulty = 'Easy' | 'Moderate' | 'Difficult' | 'Expert';
export type QuestionStatus =
  | 'Draft'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Published'
  | 'Archived';

export interface QuestionOption {
  id: string;
  text: string;
  isCorrect?: boolean;
}

export interface MatchingPair {
  id: string;
  left: string;
  right: string;
}

export interface Question extends BaseEntity {
  code: string;
  title: string;
  content: string;
  mathExpression?: string;
  passageText?: string;
  institutionId: string;
  subject: string;
  unit?: string;
  chapter: string;
  topic: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  learningOutcomeId?: string;
  options: QuestionOption[];
  correctAnswer: any; // string | string[] | boolean | number | Record<string,string>
  numericalTolerance?: number;
  acceptedAnswers?: string[];
  matchingPairs?: MatchingPair[];
  orderingItems?: string[];
  explanation: string;
  positiveMarks: number;
  negativeMarks: number;
  suggestedTimeSec: number;
  partialCredit?: boolean;
  allowOptionShuffle?: boolean;
  tags: string[];
  authorId: string;
  reviewerId?: string;
  version: number;
  rubricId?: string;
  reviewStatus: 'Pending' | 'Approved' | 'Rejected' | 'Returned';
  status: QuestionStatus;
}

export interface QuestionReview extends BaseEntity {
  questionId: string;
  questionVersion: number;
  reviewerId: string;
  contentAccuracyOk: boolean;
  answerOk: boolean;
  difficultyOk: boolean;
  languageOk: boolean;
  comments: string;
  decision: 'Approved' | 'Rejected' | 'Returned';
}

export interface MarkingPolicy extends BaseEntity {
  name: string;
  questionType: QuestionType | 'all';
  positiveMarks: number;
  incorrectPenalty: number;
  unansweredScore: number;
  partialCreditRule: 'none' | 'proportional';
  minQuestionScore: number;
  roundingDecimals: number;
}

export interface ExamTemplate extends BaseEntity {
  name: string;
  examType: string;
  durationMinutes: number;
  totalMarks: number;
  passingPct: number;
  negativeMarking: boolean;
  navigationMode: 'free' | 'sequential' | 'section_restricted';
  attemptLimit: number;
  resultPublicationMode: 'immediate' | 'manual' | 'scheduled';
  description: string;
}

export interface ExamSection {
  id: string;
  name: string;
  subject: string;
  instructions: string;
  questionCount: number;
  requiredCount: number;
  maxMarks: number;
  durationMinutes?: number;
  isOptional: boolean;
  positiveMarks: number;
  negativeMarks: number;
  questionIds: string[];
}

export interface ExamQuestionSnapshot {
  snapshotId: string;
  questionId: string;
  questionVersion: number;
  sectionId: string;
  order: number;
  code: string;
  title: string;
  content: string;
  mathExpression?: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  subject: string;
  topic: string;
  options: QuestionOption[];
  correctAnswer: any;
  numericalTolerance?: number;
  acceptedAnswers?: string[];
  matchingPairs?: MatchingPair[];
  orderingItems?: string[];
  explanation: string;
  positiveMarks: number;
  negativeMarks: number;
  partialCredit?: boolean;
  allowOptionShuffle?: boolean;
}

export type ExaminationStatus =
  | 'Draft'
  | 'Under Review'
  | 'Approved'
  | 'Published'
  | 'Closed'
  | 'Cancelled'
  | 'Archived';

export interface Examination extends BaseEntity {
  code: string;
  title: string;
  examType: string;
  institutionId: string;
  departmentId: string;
  courseId?: string;
  targetGroupIds: string[];
  description: string;
  instructions: string;
  durationMinutes: number;
  maxMarks: number;
  passingPct: number;
  availabilityStart: string;
  availabilityEnd: string;
  attemptLimit: number;
  navigationMode: 'free' | 'sequential' | 'section_restricted';
  randomizeQuestions: boolean;
  randomizeOptions: boolean;
  allowNegativeMarking: boolean;
  resultPublicationMode: 'immediate' | 'after_evaluation' | 'manual';
  allowAnswerReview: boolean;
  requiresEvaluation: boolean;
  isPractice: boolean;
  sections: ExamSection[];
  questionSnapshots: ExamQuestionSnapshot[];
  version: number;
  status: ExaminationStatus;
}

export interface CandidateRegistration extends BaseEntity {
  candidateCode: string;
  learnerId: string;
  examId: string;
  examVersion: number;
  institutionId: string;
  groupId: string;
  registrationDate: string;
  eligibilityStatus: 'Eligible' | 'Conditional' | 'Ineligible';
  approvedAttemptLimit: number;
  extraTimeMinutes: number;
  reducedMotion?: boolean;
  fontScale?: number;
  centreName?: string;
  roomNumber?: string;
  seatNumber?: string;
  registrationStatus: 'Registered' | 'Approved' | 'Withdrawn';
}

export type AttemptStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Submitted'
  | 'Time Expired'
  | 'Pending Evaluation'
  | 'Evaluated'
  | 'Cancelled'
  | 'Invalidated';

export interface ExamAttempt extends BaseEntity {
  attemptCode: string;
  registrationId: string;
  learnerId: string;
  examId: string;
  examVersion: number;
  seed: string;
  questionOrder: string[]; // snapshotIds
  optionOrderMap: Record<string, string[]>; // snapshotId -> optionIds
  currentQuestionIndex: number;
  responses: Record<string, any>; // snapshotId -> response
  reviewFlags: Record<string, boolean>;
  visitedFlags: Record<string, boolean>;
  startedAt: string;
  allowedDurationMinutes: number;
  approvedExtraTimeMinutes: number;
  effectiveDeadline: string;
  lastSavedAt: string;
  submittedAt?: string | null;
  completionReason?: 'manual_submit' | 'time_expired' | 'invalidated';
  focusEventsCount: number;
  focusEvents: Array<{ timestamp: string; type: 'visibility_hidden' | 'fullscreen_exit' }>;
  objectiveMarksObtained: number;
  descriptiveMarksObtained: number;
  totalMarksObtained: number;
  maxMarks: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  invalidationReason?: string;
  status: AttemptStatus;
}

export interface QuestionEvaluation extends BaseEntity {
  attemptId: string;
  snapshotId: string;
  questionId: string;
  learnerId: string;
  examId: string;
  evaluatorId?: string;
  maxMarks: number;
  awardedMarks: number | null;
  penaltyApplied: number;
  isObjective: boolean;
  criterionScores?: Record<string, number>;
  feedback?: string;
  evaluatedAt?: string | null;
  reviewStatus: 'Pending' | 'Draft' | 'Submitted' | 'Approved' | 'Returned';
}

export interface RubricCriterion {
  id: string;
  name: string;
  description: string;
  maxMarks: number;
  weight: number;
  levels: Array<{ label: string; score: number; description: string }>;
}

export interface Rubric extends BaseEntity {
  code: string;
  title: string;
  assessmentType: 'Assignment' | 'Project' | 'Descriptive Exam';
  description: string;
  criteria: RubricCriterion[];
  totalMaxMarks: number;
  status: 'Active' | 'Archived';
}

export interface Assignment extends BaseEntity {
  code: string;
  title: string;
  courseId: string;
  moduleId?: string;
  instructorId: string;
  groupIds: string[];
  instructions: string;
  assignedDate: string;
  dueDate: string;
  maxMarks: number;
  rubricId?: string;
  submissionType: 'text' | 'file' | 'project' | 'mixed';
  allowLateSubmission: boolean;
  status: 'Draft' | 'Published' | 'Open' | 'Closed' | 'Archived';
}

export interface AssignmentSubmission extends BaseEntity {
  assignmentId: string;
  learnerId: string;
  courseId: string;
  content: string;
  fileName?: string;
  submittedAt?: string | null;
  isLate: boolean;
  marksObtained: number | null;
  maxMarks: number;
  criterionScores?: Record<string, number>;
  feedback?: string;
  evaluatedBy?: string;
  evaluatedAt?: string | null;
  status: 'Draft' | 'Submitted' | 'Late' | 'Evaluated' | 'Returned';
}

export interface ProjectAssessment extends BaseEntity {
  code: string;
  title: string;
  courseId: string;
  instructorId: string;
  learnerIds: string[];
  isGroupProject: boolean;
  objectives: string;
  deliverables: string;
  startDate: string;
  dueDate: string;
  milestones: Array<{ id: string; title: string; dueDate: string; completed: boolean }>;
  maxMarks: number;
  awardedMarks: number | null;
  rubricId?: string;
  status: 'Assigned' | 'In Progress' | 'Submitted' | 'Evaluated';
}

export type ResultStatus =
  | 'Pending Evaluation'
  | 'Evaluated'
  | 'Under Review'
  | 'Approved'
  | 'Published'
  | 'Withheld'
  | 'Corrected';

export interface TestResult extends BaseEntity {
  resultCode: string;
  learnerId: string;
  registrationId: string;
  examId: string;
  examVersion: number;
  attemptId: string;
  maxMarks: number;
  obtainedMarks: number;
  percentage: number;
  accuracyPct: number;
  attemptRatePct: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  passStatus: 'Pass' | 'Fail' | 'Pending';
  grade: string;
  gradePoint: number;
  approvedBy?: string;
  publishedAt?: string | null;
  correctionNote?: string;
  status: ResultStatus;
}

export interface GradeScaleItem {
  label: string;
  minPct: number;
  maxPct: number;
  gradePoint: number;
  passStatus: 'Pass' | 'Fail';
  description: string;
}

export interface GradeScale extends BaseEntity {
  name: string;
  institutionId: string;
  isDefault: boolean;
  items: GradeScaleItem[];
}

export interface ReassessmentRequest extends BaseEntity {
  code: string;
  learnerId: string;
  examId: string;
  resultId: string;
  questionRef?: string;
  requestType:
    | 'Marks review'
    | 'Descriptive answer re-evaluation'
    | 'Scoring correction'
    | 'Assessment issue'
    | 'Result clarification';
  reason: string;
  assignedReviewerId?: string;
  resolution?: string;
  originalMarks?: number;
  revisedMarks?: number;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Rejected' | 'Corrected' | 'Closed';
}

export interface LearningOutcome extends BaseEntity {
  code: string;
  courseId: string;
  moduleId?: string;
  description: string;
  competencyCategory: string;
  targetAttainmentPct: number;
  achievedPct: number;
  evidenceCount: number;
}

export interface RevisionPlan extends BaseEntity {
  learnerId: string;
  courseId: string;
  subject: string;
  topic: string;
  gap: string;
  suggestedAction: string;
  targetDate: string;
  source: 'System' | 'Instructor' | 'Learner';
  status: 'Pending' | 'In Progress' | 'Completed';
}

export interface DiscussionThread extends BaseEntity {
  courseId: string;
  lessonId?: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  isPinned: boolean;
  isLocked: boolean;
  acceptedReplyId?: string | null;
  replyCount: number;
  status: 'Open' | 'Resolved' | 'Archived';
}

export interface DiscussionReply extends BaseEntity {
  threadId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  content: string;
  isAccepted?: boolean;
}

export interface StudentDoubt extends BaseEntity {
  code: string;
  learnerId: string;
  courseId: string;
  lessonId?: string;
  topic: string;
  question: string;
  assignedInstructorId?: string;
  resolution?: string;
  status: 'Open' | 'Assigned' | 'In Discussion' | 'Answered' | 'Resolved' | 'Reopened';
}

export interface Announcement extends BaseEntity {
  title: string;
  body: string;
  institutionId: string;
  audience: 'All Learners' | 'All Instructors' | 'Institution' | 'Department' | 'Course' | 'Group';
  targetId?: string;
  publishedAt: string;
  channel: 'In-App' | 'Simulated Email' | 'Simulated SMS' | 'Simulated WhatsApp';
  status: 'Draft' | 'Published';
}

export interface AppNotification extends BaseEntity {
  title: string;
  message: string;
  category: 'course' | 'exam' | 'evaluation' | 'result' | 'certificate' | 'system' | 'support';
  targetRole?: RoleId | 'all';
  targetUserId?: string;
  link?: string;
  isRead: boolean;
}

export interface CertificateTemplate extends BaseEntity {
  name: string;
  title: string;
  subtitle: string;
  signatoryLabel: string;
  orientation: 'landscape' | 'portrait';
  primaryColor: string;
  accentColor: string;
  style: 'classic' | 'modern' | 'minimal';
  isDefault: boolean;
}

export interface Certificate extends BaseEntity {
  certificateNumber: string;
  referenceCode: string;
  learnerId: string;
  learnerName: string;
  courseId: string;
  courseTitle: string;
  institutionId: string;
  templateId: string;
  completionDate: string;
  issueDate: string;
  approverName: string;
  status: 'Issued' | 'Revoked' | 'Reissued';
  revocationReason?: string;
}

export interface Achievement extends BaseEntity {
  code: string;
  title: string;
  description: string;
  icon: string;
  rule: string;
  awardedCount: number;
}

export interface SupportTicket extends BaseEntity {
  ticketCode: string;
  learnerId: string;
  institutionId: string;
  category:
    | 'Course access'
    | 'Content issue'
    | 'Video playback'
    | 'Assessment issue'
    | 'Assignment submission'
    | 'Result clarification'
    | 'Certificate issue'
    | 'Account demonstration issue'
    | 'General support';
  subject: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  assignedAgent: string;
  resolution?: string;
  status: 'Open' | 'Assigned' | 'In Progress' | 'Awaiting Response' | 'Resolved' | 'Closed' | 'Reopened';
}

export interface ApprovalRequest extends BaseEntity {
  code: string;
  module:
    | 'Course publication'
    | 'Content review'
    | 'Question approval'
    | 'Examination publication'
    | 'Result publication'
    | 'Marks correction'
    | 'Certificate issuance';
  sourceId: string;
  sourceTitle: string;
  requestedBy: string;
  requestDate: string;
  assignedApprover: string;
  comment?: string;
  decision?: 'Approved' | 'Rejected' | 'Returned';
  decisionDate?: string | null;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Returned';
}

export interface ActivityLog extends BaseEntity {
  timestamp: string;
  userName: string;
  roleId: RoleId;
  institutionId: string;
  module: string;
  action: string;
  recordRef: string;
  description: string;
}

export interface ApplicationSettings {
  id: string; // 'default'
  institutionName: string;
  institutionTagline: string;
  institutionEmail: string;
  institutionWebsite: string;
  institutionLogoUrl: string;
  defaultDurationMinutes: number;
  defaultPassingPct: number;
  defaultNegativeMarking: boolean;
  defaultVideoThresholdPct: number;
  enableAchievements: boolean;
  certificatePrefix: string;
  examPrefix: string;
  learnerPrefix: string;
  theme: 'light' | 'dark' | 'system';
  readingScale: number;
  tableDensity: 'compact' | 'normal' | 'comfortable';
  updatedAt: string;
}
