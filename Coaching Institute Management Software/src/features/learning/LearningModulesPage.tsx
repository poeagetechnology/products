import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Circle, Bookmark, PlayCircle } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { formatPercent, safePercent } from '@/utils/format';

export function LearningModulesPage() {
  const studentId = useAppStore((s) => s.demoStudentId);
  const [courseFilter, setCourseFilter] = useState('');

  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const lessons = useLiveQuery(() => db.lessons.toArray(), []) ?? [];

  const activeCourseId = courseFilter || courses[0]?.id || '';
  const courseLessons = lessons.filter((l) => l.courseId === activeCourseId).sort((a, b) => a.displayOrder - b.displayOrder);
  const completedCount = courseLessons.filter((l) => l.completedByStudentIds.includes(studentId)).length;
  const progress = safePercent(completedCount, courseLessons.length, 0) ?? 0;

  const toggleComplete = async (lessonId: string, list: string[]) => {
    const exists = list.includes(studentId);
    const next = exists ? list.filter((x) => x !== studentId) : [...list, studentId];
    await db.lessons.update(lessonId, { completedByStudentIds: next });
    toast.success(exists ? 'Marked incomplete.' : 'Lesson completed!');
  };

  const toggleBookmark = async (lessonId: string, list: string[]) => {
    const exists = list.includes(studentId);
    const next = exists ? list.filter((x) => x !== studentId) : [...list, studentId];
    await db.lessons.update(lessonId, { bookmarkedByStudentIds: next });
    toast.success(exists ? 'Bookmark removed.' : 'Lesson bookmarked.');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="LMS Learning Modules"
        description={`Interactive course progress for demo learner (${formatPercent(progress, 0)} completed).`}
        actions={
          <select value={activeCourseId} onChange={(e) => setCourseFilter(e.target.value)} className="h-9 rounded-lg border border-[var(--border-color)] bg-[var(--surface)] px-3 text-xs font-medium">
            {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        }
      />

      <div className="card-surface p-4">
        <div className="mb-1.5 flex justify-between text-xs font-semibold">
          <span>Course Completion Progress</span>
          <span className="font-num text-[var(--primary)]">{completedCount}/{courseLessons.length} lessons ({progress}%)</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-[var(--bg)]">
          <div className="h-full rounded-full bg-[var(--primary)] transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="space-y-2.5">
        {courseLessons.map((les) => {
          const done = les.completedByStudentIds.includes(studentId);
          const bookmarked = les.bookmarkedByStudentIds.includes(studentId);
          return (
            <div key={les.id} className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-start gap-3">
                <button onClick={() => toggleComplete(les.id, les.completedByStudentIds)} className="mt-0.5 cursor-pointer text-[var(--primary)]" aria-label="Toggle lesson completion">
                  {done ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <Circle className="h-5 w-5 text-[var(--text-secondary)]" />}
                </button>
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--text-secondary)]">
                    <PlayCircle className="h-3.5 w-3.5 text-[var(--primary)]" />
                    {les.moduleName} • {les.type} • {les.durationMinutes} min
                  </div>
                  <h3 className={`mt-0.5 text-sm font-bold ${done ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--text-primary)]'}`}>
                    {les.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">{les.description}</p>
                </div>
              </div>
              <button onClick={() => toggleBookmark(les.id, les.bookmarkedByStudentIds)} className={`cursor-pointer rounded-lg border p-2 ${bookmarked ? 'border-amber-400 bg-amber-500/10 text-amber-600' : 'border-[var(--border-color)] text-[var(--text-secondary)]'}`} aria-label="Bookmark lesson">
                <Bookmark className="h-4 w-4" fill={bookmarked ? 'currentColor' : 'none'} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
