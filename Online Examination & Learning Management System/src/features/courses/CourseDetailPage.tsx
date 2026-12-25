import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle2, Edit3, Play, Send, UserPlus } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { generateId } from '@/utils';
import { logActivity } from '@/services/activity.service';
import { useAppStore } from '@/store/useAppStore';

export const CourseDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { activeLearnerId } = useAppStore();

  const course = useLiveQuery(() => (id ? db.courses.get(id) : undefined), [id]);
  const modules = useLiveQuery(() => (id ? db.modules.where('courseId').equals(id).sortBy('displayOrder') : []), [id]) ?? [];
  const lessons = useLiveQuery(() => (id ? db.lessons.where('courseId').equals(id).sortBy('displayOrder') : []), [id]) ?? [];
  const enrollments = useLiveQuery(() => (id ? db.enrollments.where('courseId').equals(id).toArray() : []), [id]) ?? [];

  if (!course) {
    return <div className="p-10 text-center text-sm text-muted-foreground">Course not found or loading...</div>;
  }

  const updateStatus = async (status: typeof course.status) => {
    const now = new Date().toISOString();
    await db.courses.update(course.id, { status, updatedAt: now });
    await logActivity('Courses', `Status → ${status}`, course.code, `Updated "${course.title}" status to ${status}.`);
    toast.success(`Course status updated to ${status}.`);
  };

  const handleOpenOrEnroll = async () => {
    const existing = enrollments.find((e) => e.learnerId === activeLearnerId);
    if (existing) {
      navigate(`/learning/${existing.id}`);
      return;
    }
    const now = new Date().toISOString();
    const enrId = generateId('enr');
    await db.enrollments.put({
      id: enrId,
      enrollmentCode: `ENR-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      learnerId: activeLearnerId,
      courseId: course.id,
      courseVersion: course.currentVersion,
      institutionId: course.institutionId,
      groupId: 'grp_1',
      instructorId: course.instructorId,
      enrolledDate: now.slice(0, 10),
      accessStartDate: now.slice(0, 10),
      accessEndDate: '2027-06-30',
      enrollmentType: 'Self',
      progressPct: 0,
      completedLessonsCount: 0,
      totalRequiredLessons: lessons.filter((l) => l.isRequired).length,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: activeLearnerId,
      updatedBy: activeLearnerId,
    });
    toast.success('Enrolled demo learner into course.');
    navigate(`/learning/${enrId}`);
  };

  return (
    <div className="space-y-5">
      <Link to="/courses" className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Course Catalogue
      </Link>

      <PageHeader
        title={course.title}
        description={`${course.code} • v${course.currentVersion} • ${course.difficulty} • ${course.estimatedHours} hours • ${course.learningMode}`}
        badge={<StatusBadge status={course.status} />}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to={`/courses/${course.id}/builder`}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium hover:bg-muted"
            >
              <Edit3 className="h-3.5 w-3.5" /> Course Builder
            </Link>
            {course.status === 'Draft' && (
              <button
                onClick={() => updateStatus('Under Review')}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-purple-600 px-3 text-xs font-medium text-white hover:bg-purple-700"
              >
                <Send className="h-3.5 w-3.5" /> Submit for Review
              </button>
            )}
            {(course.status === 'Under Review' || course.status === 'Approved') && (
              <button
                onClick={() => updateStatus('Published')}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Publish
              </button>
            )}
            <button
              onClick={handleOpenOrEnroll}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
            >
              {enrollments.some((e) => e.learnerId === activeLearnerId) ? (
                <><Play className="h-3.5 w-3.5" /> Open Player</>
              ) : (
                <><UserPlus className="h-3.5 w-3.5" /> Enroll &amp; Learn</>
              )}
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-lg border bg-card p-5 space-y-2">
            <h3 className="text-sm font-semibold">Course Overview</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{course.description}</p>
            <h4 className="text-xs font-semibold pt-2">Learning Objectives</h4>
            <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
              {course.objectives.map((o, i) => <li key={i}>{o}</li>)}
            </ul>
          </div>

          <div className="rounded-lg border bg-card p-5 space-y-3">
            <h3 className="text-sm font-semibold">Curriculum Outline ({modules.length} modules, {lessons.length} lessons)</h3>
            {modules.length === 0 ? (
              <p className="text-xs text-muted-foreground">No modules yet. Open Course Builder to add modules and lessons.</p>
            ) : (
              <div className="space-y-3">
                {modules.map((m) => {
                  const mLessons = lessons.filter((l) => l.moduleId === m.id);
                  return (
                    <div key={m.id} className="rounded-md border p-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">{m.title}</p>
                        <span className="text-[11px] font-mono text-muted-foreground">{mLessons.length} lessons</span>
                      </div>
                      <ul className="mt-2 space-y-1.5">
                        {mLessons.map((l) => (
                          <li key={l.id} className="flex items-center justify-between text-xs text-muted-foreground rounded bg-muted/40 px-2.5 py-1.5">
                            <span>{l.title}</span>
                            <span className="font-mono text-[10px] uppercase">{l.type.replace('_', ' ')} • {l.estimatedMinutes}m</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border bg-card p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold">Course Statistics</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-md bg-muted/50 p-3">
                <p className="text-lg font-bold font-mono">{enrollments.length}</p>
                <p className="text-muted-foreground">Enrollments</p>
              </div>
              <div className="rounded-md bg-muted/50 p-3">
                <p className="text-lg font-bold font-mono">{enrollments.filter((e) => e.status === 'Completed').length}</p>
                <p className="text-muted-foreground">Completed</p>
              </div>
            </div>
            <div className="pt-2 border-t space-y-1.5 text-muted-foreground">
              <p><strong className="text-foreground">Completion Threshold:</strong> {course.completionThreshold}%</p>
              <p><strong className="text-foreground">Language:</strong> {course.language}</p>
              <p><strong className="text-foreground">Certificate:</strong> {course.certificateAvailable ? 'Enabled' : 'Disabled'}</p>
              <p><strong className="text-foreground">Version:</strong> v{course.currentVersion}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
