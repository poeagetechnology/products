import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  StickyNote,
} from 'lucide-react';
import { db } from '@/database/db';
import { MathText } from '@/components/common/MathText';
import { generateId, sanitizeHtml } from '@/utils';
import { recalculateEnrollmentProgress } from '@/services/progress.service';
import { logActivity } from '@/services/activity.service';

export const LearningPlayerPage: React.FC = () => {
  const { enrollmentId, lessonId: paramLessonId } = useParams<{ enrollmentId: string; lessonId?: string }>();
  const [noteText, setNoteText] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(paramLessonId ?? null);

  const enrollment = useLiveQuery(() => (enrollmentId ? db.enrollments.get(enrollmentId) : undefined), [enrollmentId]);
  const course = useLiveQuery(() => (enrollment ? db.courses.get(enrollment.courseId) : undefined), [enrollment?.courseId]);
  const modules = useLiveQuery(() => (enrollment ? db.modules.where('courseId').equals(enrollment.courseId).sortBy('displayOrder') : []), [enrollment?.courseId]) ?? [];
  const lessons = useLiveQuery(() => (enrollment ? db.lessons.where('courseId').equals(enrollment.courseId).sortBy('displayOrder') : []), [enrollment?.courseId]) ?? [];
  const progressRows = useLiveQuery(() => (enrollmentId ? db.lessonProgress.where('enrollmentId').equals(enrollmentId).toArray() : []), [enrollmentId]) ?? [];
  const notes = useLiveQuery(() => (enrollment ? db.personalNotes.where('courseId').equals(enrollment.courseId).toArray() : []), [enrollment?.courseId]) ?? [];

  const completedSet = useMemo(
    () => new Set(progressRows.filter((p) => p.completionStatus === 'Completed').map((p) => p.lessonId)),
    [progressRows]
  );

  const orderedLessons = useMemo(() => {
    const out: typeof lessons = [];
    modules.forEach((m) => {
      out.push(...lessons.filter((l) => l.moduleId === m.id).sort((a, b) => a.displayOrder - b.displayOrder));
    });
    return out.length > 0 ? out : lessons;
  }, [modules, lessons]);

  const activeLesson = orderedLessons.find((l) => l.id === selectedId) ?? orderedLessons[0] ?? null;
  const activeIdx = activeLesson ? orderedLessons.findIndex((l) => l.id === activeLesson.id) : -1;

  if (!enrollment || !course) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        Loading learning workspace...
      </div>
    );
  }

  const isCompleted = activeLesson ? completedSet.has(activeLesson.id) : false;

  const markComplete = async () => {
    if (!activeLesson) return;
    const now = new Date().toISOString();
    const existing = progressRows.find((p) => p.lessonId === activeLesson.id);
    if (existing) {
      await db.lessonProgress.update(existing.id, {
        completionStatus: 'Completed',
        completedAt: now,
        lastAccessedAt: now,
        updatedAt: now,
      });
    } else {
      await db.lessonProgress.put({
        id: generateId('lp'),
        enrollmentId: enrollment.id,
        learnerId: enrollment.learnerId,
        courseId: course.id,
        lessonId: activeLesson.id,
        startedAt: now,
        lastAccessedAt: now,
        completedAt: now,
        completionStatus: 'Completed',
        playbackPositionSec: 0,
        trackedDurationSec: activeLesson.estimatedMinutes * 60,
        createdAt: now,
        updatedAt: now,
        createdBy: enrollment.learnerId,
        updatedBy: enrollment.learnerId,
      });
    }
    const pct = await recalculateEnrollmentProgress(enrollment.id);
    await logActivity('Learning', 'Lesson Completed', activeLesson.title, `Course progress updated to ${pct}%.`);
    toast.success(`Lesson completed! Course progress: ${pct}%`);
  };

  const addBookmark = async () => {
    if (!activeLesson) return;
    const now = new Date().toISOString();
    await db.bookmarks.put({
      id: generateId('bm'),
      learnerId: enrollment.learnerId,
      contentType: 'lesson',
      contentId: activeLesson.id,
      title: activeLesson.title,
      collection: course.title,
      createdAt: now,
      updatedAt: now,
      createdBy: enrollment.learnerId,
      updatedBy: enrollment.learnerId,
    });
    toast.success('Lesson bookmarked.');
  };

  const saveNote = async () => {
    if (!activeLesson || !noteText.trim()) return;
    const now = new Date().toISOString();
    await db.personalNotes.put({
      id: generateId('note'),
      learnerId: enrollment.learnerId,
      courseId: course.id,
      lessonId: activeLesson.id,
      title: activeLesson.title,
      content: noteText.trim(),
      createdAt: now,
      updatedAt: now,
      createdBy: enrollment.learnerId,
      updatedBy: enrollment.learnerId,
    });
    setNoteText('');
    toast.success('Personal note saved locally.');
  };

  return (
    <div className="space-y-4">
      {/* Course Progress Top Bar */}
      <div className="rounded-lg border bg-card p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/courses/${course.id}`} className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline">
            <ArrowLeft className="h-3 w-3" /> Exit Player
          </Link>
          <h1 className="text-base font-semibold truncate">{course.title}</h1>
        </div>
        <div className="flex items-center gap-3 min-w-[200px]">
          <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-emerald-600 transition-all" style={{ width: `${enrollment.progressPct}%` }} />
          </div>
          <span className="text-xs font-mono font-semibold tabular-nums">{enrollment.progressPct}%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Outline Sidebar */}
        <div className="lg:col-span-4 xl:col-span-3 rounded-lg border bg-card p-3 max-h-[70vh] overflow-y-auto space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">Course Outline</h2>
          {modules.map((m) => (
            <div key={m.id} className="space-y-1">
              <p className="text-xs font-semibold text-foreground px-1">{m.title}</p>
              {orderedLessons
                .filter((l) => l.moduleId === m.id)
                .map((l) => {
                  const done = completedSet.has(l.id);
                  const active = activeLesson?.id === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setSelectedId(l.id)}
                      className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                        active ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-foreground/85'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-white' : 'text-emerald-600'}`} />
                      ) : (
                        <Circle className="h-3.5 w-3.5 shrink-0 opacity-50" />
                      )}
                      <span className="truncate flex-1">{l.title}</span>
                    </button>
                  );
                })}
            </div>
          ))}
        </div>

        {/* Lesson Viewer */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          {!activeLesson ? (
            <div className="rounded-lg border bg-card p-10 text-center text-sm text-muted-foreground">
              No lessons are available in this course yet.
            </div>
          ) : (
            <div className="rounded-lg border bg-card p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b pb-3">
                <div>
                  <span className="text-[10px] uppercase font-mono font-semibold text-primary">
                    {activeLesson.type.replace('_', ' ')} • {activeLesson.estimatedMinutes} min
                  </span>
                  <h2 className="text-lg font-semibold mt-0.5">{activeLesson.title}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={addBookmark}
                    className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs hover:bg-muted"
                  >
                    <Bookmark className="h-3.5 w-3.5" /> Bookmark
                  </button>
                  <button
                    onClick={markComplete}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium ${
                      isCompleted
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-primary text-primary-foreground hover:bg-primary/90'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> {isCompleted ? 'Completed' : 'Mark Complete'}
                  </button>
                </div>
              </div>

              <div
                className="reading-content prose prose-sm dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(activeLesson.content) }}
              />

              {activeLesson.mathExpression && (
                <div className="rounded-lg border bg-muted/30 p-4">
                  <p className="text-[10px] uppercase font-semibold text-muted-foreground mb-2">Mathematical Expression</p>
                  <MathText expression={activeLesson.mathExpression} displayMode />
                </div>
              )}

              {/* Navigation Footer */}
              <div className="flex items-center justify-between border-t pt-4">
                <button
                  disabled={activeIdx <= 0}
                  onClick={() => activeIdx > 0 && setSelectedId(orderedLessons[activeIdx - 1].id)}
                  className="inline-flex h-8 items-center gap-1 rounded-md border px-3 text-xs font-medium disabled:opacity-40 hover:bg-muted"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Previous
                </button>
                <span className="text-xs font-mono text-muted-foreground">
                  {activeIdx + 1} / {orderedLessons.length}
                </span>
                <button
                  disabled={activeIdx < 0 || activeIdx >= orderedLessons.length - 1}
                  onClick={() => activeIdx < orderedLessons.length - 1 && setSelectedId(orderedLessons[activeIdx + 1].id)}
                  className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground disabled:opacity-40 hover:bg-primary/90"
                >
                  Next Lesson <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Personal Notes */}
          <div className="rounded-lg border bg-card p-4 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <StickyNote className="h-4 w-4 text-amber-500" /> Personal Learning Notes (Private)
            </h3>
            <div className="flex gap-2">
              <input
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Write a personal note for this lesson..."
                className="h-9 flex-1 rounded-md border bg-background px-3 text-xs"
              />
              <button onClick={saveNote} className="h-9 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground">
                Save Note
              </button>
            </div>
            {notes.length > 0 && (
              <div className="space-y-2 pt-1">
                {notes.slice(0, 5).map((n) => (
                  <div key={n.id} className="rounded-md bg-muted/40 p-2.5 text-xs">
                    <p className="font-medium text-foreground">{n.title}</p>
                    <p className="text-muted-foreground mt-0.5">{n.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
