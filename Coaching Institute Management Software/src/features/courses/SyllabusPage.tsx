import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { formatPercent, safePercent } from '@/utils/format';

export function SyllabusPage() {
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const topics = useLiveQuery(() => db.syllabusTopics.toArray(), []) ?? [];
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');

  const activeCourseId = selectedCourseId || courses[0]?.id || '';
  const courseSubjects = useMemo(() => subjects.filter((s) => s.courseId === activeCourseId), [subjects, activeCourseId]);
  const courseTopics = useMemo(() => topics.filter((t) => t.courseId === activeCourseId), [topics, activeCourseId]);
  const completedCount = courseTopics.filter((t) => t.status === 'Completed').length;
  const pct = safePercent(completedCount, courseTopics.length, 1);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Subjects & Syllabus Progress"
        description={`Configurable curriculum hierarchy • Completion: ${formatPercent(pct)} (${completedCount}/${courseTopics.length} topics)`}
        actions={
          <select value={activeCourseId} onChange={(e) => setSelectedCourseId(e.target.value)} className="h-9 rounded-lg border border-[var(--border-color)] bg-[var(--surface)] px-3 text-xs font-medium">
            {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        }
      />

      <div className="space-y-4">
        {courseSubjects.map((sub) => {
          const sTopics = courseTopics.filter((t) => t.subjectId === sub.id).sort((a, b) => a.sequence - b.sequence);
          return (
            <div key={sub.id} className="card-surface p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">{sub.name}</h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">{sub.code} • {sub.plannedHours} planned hours</p>
                </div>
                <span className="font-num text-xs font-semibold text-[var(--primary)]">
                  {sTopics.filter((t) => t.status === 'Completed').length}/{sTopics.length} done
                </span>
              </div>
              <div className="divide-y divide-[var(--border-color)]">
                {sTopics.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                    <div>
                      <div className="font-medium text-[var(--text-primary)]">{t.chapterName}: {t.topicName}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">{t.unitName} • {t.difficulty} • {t.plannedHours} hrs</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={t.status} />
                      {t.status !== 'Completed' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            await db.syllabusTopics.update(t.id, { status: 'Completed' });
                            toast.success('Topic marked completed.');
                          }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Complete
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
