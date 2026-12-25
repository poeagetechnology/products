import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { MathText } from '@/components/common/MathText';
import { generateId } from '@/utils';
import type { Lesson, LessonType, LearningModule } from '@/types/models';

export const CourseBuilderPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const course = useLiveQuery(() => (id ? db.courses.get(id) : undefined), [id]);
  const modules = useLiveQuery(() => (id ? db.modules.where('courseId').equals(id).sortBy('displayOrder') : []), [id]) ?? [];
  const lessons = useLiveQuery(() => (id ? db.lessons.where('courseId').equals(id).sortBy('displayOrder') : []), [id]) ?? [];

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [newModTitle, setNewModTitle] = useState('');
  const [newLessonTitle, setNewLessonTitle] = useState('');

  const selectedLesson = lessons.find((l) => l.id === selectedLessonId) ?? lessons[0] ?? null;

  if (!course) {
    return <div className="p-10 text-center text-sm text-muted-foreground">Loading course builder...</div>;
  }

  const addModule = async () => {
    const title = newModTitle.trim() || `Module ${modules.length + 1}: New Section`;
    const now = new Date().toISOString();
    const mod: LearningModule = {
      id: generateId('mod'),
      courseId: course.id,
      courseVersion: course.currentVersion,
      sectionTitle: 'Curriculum',
      title,
      description: 'New learning module',
      objectives: [],
      displayOrder: modules.length + 1,
      isRequired: true,
      unlockRule: modules.length === 0 ? 'immediate' : 'previous_completed',
      createdAt: now,
      updatedAt: now,
      createdBy: 'admin',
      updatedBy: 'admin',
    };
    await db.modules.put(mod);
    setNewModTitle('');
    toast.success(`Added module "${title}".`);
  };

  const addLesson = async (moduleId: string) => {
    const modLessons = lessons.filter((l) => l.moduleId === moduleId);
    const title = newLessonTitle.trim() || `Lesson ${modLessons.length + 1}: New Lesson`;
    const now = new Date().toISOString();
    const lesson: Lesson = {
      id: generateId('les'),
      courseId: course.id,
      moduleId,
      title,
      type: 'rich_text',
      description: 'Draft lesson',
      content: `<p>Write your lesson content for <strong>${title}</strong> here.</p>`,
      estimatedMinutes: 20,
      displayOrder: modLessons.length + 1,
      completionRequirement: 'mark_complete',
      isRequired: true,
      createdAt: now,
      updatedAt: now,
      createdBy: 'admin',
      updatedBy: 'admin',
    };
    await db.lessons.put(lesson);
    setSelectedLessonId(lesson.id);
    setNewLessonTitle('');
    toast.success(`Added lesson "${title}".`);
  };

  const moveLesson = async (lesson: Lesson, dir: -1 | 1) => {
    const siblings = lessons.filter((l) => l.moduleId === lesson.moduleId).sort((a, b) => a.displayOrder - b.displayOrder);
    const idx = siblings.findIndex((s) => s.id === lesson.id);
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= siblings.length) return;
    const other = siblings[swapIdx];
    await db.lessons.update(lesson.id, { displayOrder: other.displayOrder });
    await db.lessons.update(other.id, { displayOrder: lesson.displayOrder });
  };

  const updateLessonField = async (patch: Partial<Lesson>) => {
    if (!selectedLesson) return;
    await db.lessons.update(selectedLesson.id, { ...patch, updatedAt: new Date().toISOString() });
  };

  const deleteLesson = async (lessonId: string) => {
    await db.lessons.delete(lessonId);
    if (selectedLessonId === lessonId) setSelectedLessonId(null);
    toast.success('Lesson deleted.');
  };

  return (
    <div className="space-y-4">
      <Link to={`/courses/${course.id}`} className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Course Details
      </Link>
      <PageHeader
        title={`Course Builder: ${course.title}`}
        description="3-pane visual curriculum designer with keyboard-accessible reordering and LaTeX math preview."
        badge={<StatusBadge status={course.status} />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[540px]">
        {/* Left: Structure */}
        <div className="lg:col-span-4 rounded-lg border bg-card p-3 flex flex-col gap-3">
          <div className="flex gap-1.5">
            <input
              value={newModTitle}
              onChange={(e) => setNewModTitle(e.target.value)}
              placeholder="New module title..."
              className="h-8 flex-1 rounded-md border bg-background px-2.5 text-xs"
            />
            <button onClick={addModule} className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground">
              <Plus className="h-3.5 w-3.5" /> Module
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3">
            {modules.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">Add your first module above.</p>
            ) : (
              modules.map((m) => {
                const mLessons = lessons.filter((l) => l.moduleId === m.id).sort((a, b) => a.displayOrder - b.displayOrder);
                return (
                  <div key={m.id} className="rounded-md border bg-muted/20 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold truncate">{m.title}</p>
                      <button
                        onClick={() => addLesson(m.id)}
                        className="text-[10px] font-medium text-primary hover:underline shrink-0"
                      >
                        + Lesson
                      </button>
                    </div>
                    <div className="space-y-1">
                      {mLessons.map((l, idx) => (
                        <div
                          key={l.id}
                          onClick={() => setSelectedLessonId(l.id)}
                          className={`flex items-center justify-between gap-1 rounded px-2 py-1.5 text-xs cursor-pointer transition-colors ${
                            selectedLesson?.id === l.id ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'
                          }`}
                        >
                          <span className="truncate flex-1">{l.title}</span>
                          <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveLesson(l, -1)}
                              className="p-0.5 opacity-70 hover:opacity-100 disabled:opacity-20"
                              aria-label="Move lesson up"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === mLessons.length - 1}
                              onClick={() => moveLesson(l, 1)}
                              className="p-0.5 opacity-70 hover:opacity-100 disabled:opacity-20"
                              aria-label="Move lesson down"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Center: Editor */}
        <div className="lg:col-span-5 rounded-lg border bg-card p-4 space-y-3">
          {!selectedLesson ? (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              Select a lesson from the outline to edit content.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Lesson Content Editor</h3>
                <button
                  onClick={() => deleteLesson(selectedLesson.id)}
                  className="inline-flex h-7 items-center gap-1 rounded border border-red-200 px-2 text-[11px] text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Lesson Title</label>
                <input
                  value={selectedLesson.title}
                  onChange={(e) => updateLessonField({ title: e.target.value })}
                  className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Content (Safe HTML / Notes)</label>
                <textarea
                  rows={8}
                  value={selectedLesson.content}
                  onChange={(e) => updateLessonField({ content: e.target.value })}
                  className="w-full rounded-md border bg-background p-3 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Mathematical Expression (LaTeX / KaTeX)</label>
                <input
                  value={selectedLesson.mathExpression ?? ''}
                  onChange={(e) => updateLessonField({ mathExpression: e.target.value })}
                  placeholder="e.g., E = mc^2"
                  className="h-9 w-full rounded-md border bg-background px-3 text-xs font-mono"
                />
                {selectedLesson.mathExpression && (
                  <div className="mt-2 rounded-md border bg-muted/30 p-3">
                    <MathText expression={selectedLesson.mathExpression} displayMode />
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Right: Settings */}
        <div className="lg:col-span-3 rounded-lg border bg-card p-4 space-y-3">
          <h3 className="text-sm font-semibold">Lesson Settings</h3>
          {selectedLesson ? (
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-medium block mb-1">Lesson Type</label>
                <select
                  value={selectedLesson.type}
                  onChange={(e) => updateLessonField({ type: e.target.value as LessonType })}
                  className="h-8 w-full rounded-md border bg-background px-2"
                >
                  {['rich_text', 'video', 'pdf', 'audio', 'math', 'slide', 'interactive', 'quiz', 'assignment', 'download'].map((t) => (
                    <option key={t} value={t}>{t.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium block mb-1">Estimated Minutes</label>
                <input
                  type="number"
                  min={1}
                  value={selectedLesson.estimatedMinutes}
                  onChange={(e) => updateLessonField({ estimatedMinutes: Number(e.target.value) })}
                  className="h-8 w-full rounded-md border bg-background px-2 font-mono"
                />
              </div>
              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={selectedLesson.isRequired}
                  onChange={(e) => updateLessonField({ isRequired: e.target.checked })}
                />
                Required for course completion
              </label>
              <button
                onClick={() => toast.success('Lesson changes saved automatically to IndexedDB.')}
                className="w-full inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary text-primary-foreground font-medium mt-4"
              >
                <Save className="h-3.5 w-3.5" /> Save Changes
              </button>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No lesson selected.</p>
          )}
        </div>
      </div>
    </div>
  );
};
