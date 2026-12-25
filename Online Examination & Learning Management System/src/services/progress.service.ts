import { db } from '@/database/db';
import { roundNumber } from '@/utils';

export function calculateCourseProgressPct(completedRequired: number, totalRequired: number): number {
  if (!Number.isFinite(totalRequired) || totalRequired <= 0) return 0;
  return Math.min(100, roundNumber((completedRequired / totalRequired) * 100, 1));
}

export async function recalculateEnrollmentProgress(enrollmentId: string): Promise<number> {
  const enrollment = await db.enrollments.get(enrollmentId);
  if (!enrollment) return 0;

  const lessons = await db.lessons.where('courseId').equals(enrollment.courseId).toArray();
  const requiredLessons = lessons.filter((l) => l.isRequired);
  const progressRows = await db.lessonProgress.where('enrollmentId').equals(enrollmentId).toArray();
  const completedIds = new Set(
    progressRows.filter((p) => p.completionStatus === 'Completed').map((p) => p.lessonId)
  );

  const completedRequired = requiredLessons.filter((l) => completedIds.has(l.id)).length;
  const pct = calculateCourseProgressPct(completedRequired, requiredLessons.length);
  const now = new Date().toISOString();

  await db.enrollments.update(enrollmentId, {
    completedLessonsCount: completedRequired,
    totalRequiredLessons: requiredLessons.length,
    progressPct: pct,
    status: pct >= 100 ? 'Completed' : enrollment.status === 'Pending' ? 'Active' : enrollment.status,
    completedAt: pct >= 100 ? enrollment.completedAt ?? now : enrollment.completedAt,
    lastAccessedAt: now,
    updatedAt: now,
  });

  return pct;
}
