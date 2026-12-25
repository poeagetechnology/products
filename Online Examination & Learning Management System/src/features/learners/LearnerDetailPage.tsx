import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Award, BookOpen, Mail, Phone } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils';

export const LearnerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<'overview' | 'courses' | 'results' | 'certificates'>('overview');

  const learner = useLiveQuery(() => (id ? db.learners.get(id) : undefined), [id]);
  const enrollments = useLiveQuery(() => (id ? db.enrollments.where('learnerId').equals(id).toArray() : []), [id]) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const results = useLiveQuery(() => (id ? db.testResults.where('learnerId').equals(id).toArray() : []), [id]) ?? [];
  const certs = useLiveQuery(() => (id ? db.certificates.where('learnerId').equals(id).toArray() : []), [id]) ?? [];
  const exams = useLiveQuery(() => db.examinations.toArray(), []) ?? [];

  if (!learner) {
    return (
      <div className="space-y-4">
        <Link to="/learners" className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Learner Directory
        </Link>
        <div className="rounded-lg border bg-card p-10 text-center text-sm text-muted-foreground">
          Learner record not found or loading...
        </div>
      </div>
    );
  }

  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const examMap = new Map(exams.map((e) => [e.id, e]));

  return (
    <div className="space-y-5">
      <Link to="/learners" className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Learner Directory
      </Link>

      <PageHeader
        title={learner.name}
        description={`${learner.learnerCode} • ${learner.educationLevel} • Registered ${formatDate(learner.registrationDate)}`}
        badge={<StatusBadge status={learner.status} />}
      />

      <div className="flex items-center gap-1 border-b overflow-x-auto">
        {[
          { id: 'overview', label: 'Personal Information' },
          { id: 'courses', label: `Enrolled Courses (${enrollments.length})` },
          { id: 'results', label: `Assessment Results (${results.length})` },
          { id: 'certificates', label: `Certificates (${certs.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`px-3.5 py-2 text-xs font-medium border-b-2 whitespace-nowrap ${
              tab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border bg-card p-5 space-y-3 text-sm">
            <h3 className="font-semibold">Contact &amp; Academic Details</h3>
            <div className="flex items-center gap-2 text-xs"><Mail className="h-3.5 w-3.5 text-muted-foreground" /> {learner.email}</div>
            <div className="flex items-center gap-2 text-xs"><Phone className="h-3.5 w-3.5 text-muted-foreground" /> {learner.mobile}</div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t text-xs">
              <div><span className="text-muted-foreground">Guardian:</span> {learner.guardianName ?? '—'}</div>
              <div><span className="text-muted-foreground">Guardian Phone:</span> {learner.guardianPhone ?? '—'}</div>
            </div>
          </div>
          <div className="rounded-lg border bg-card p-5 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-md bg-muted/50 p-3">
              <p className="text-2xl font-bold font-mono">{enrollments.length}</p>
              <p className="text-[11px] text-muted-foreground">Enrollments</p>
            </div>
            <div className="rounded-md bg-muted/50 p-3">
              <p className="text-2xl font-bold font-mono">{results.length}</p>
              <p className="text-[11px] text-muted-foreground">Exam Results</p>
            </div>
            <div className="rounded-md bg-muted/50 p-3">
              <p className="text-2xl font-bold font-mono">{certs.length}</p>
              <p className="text-[11px] text-muted-foreground">Certificates</p>
            </div>
            <div className="rounded-md bg-muted/50 p-3">
              <p className="text-2xl font-bold font-mono">
                {enrollments.length > 0 ? Math.round(enrollments.reduce((s, e) => s + e.progressPct, 0) / enrollments.length) : 0}%
              </p>
              <p className="text-[11px] text-muted-foreground">Avg Progress</p>
            </div>
          </div>
        </div>
      )}

      {tab === 'courses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {enrollments.map((enr) => {
            const c = courseMap.get(enr.courseId);
            return (
              <div key={enr.id} className="rounded-lg border bg-card p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{c?.title ?? enr.courseId}</p>
                    <p className="text-[11px] text-muted-foreground font-mono">{enr.enrollmentCode} • Expires {formatDate(enr.accessEndDate)}</p>
                  </div>
                  <StatusBadge status={enr.status} />
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${enr.progressPct}%` }} />
                  </div>
                  <span className="text-xs font-mono">{enr.progressPct}%</span>
                </div>
                <Link to={`/learning/${enr.id}`} className="inline-flex items-center gap-1.5 text-xs text-primary font-medium hover:underline">
                  <BookOpen className="h-3.5 w-3.5" /> Open Learning Player
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'results' && (
        <div className="space-y-2">
          {results.map((r) => (
            <Link key={r.id} to={`/results/${r.id}`} className="flex items-center justify-between rounded-lg border bg-card p-3.5 hover:bg-muted/40">
              <div>
                <p className="text-sm font-medium">{examMap.get(r.examId)?.title ?? r.examId}</p>
                <p className="text-[11px] text-muted-foreground font-mono">{r.resultCode} • {r.obtainedMarks}/{r.maxMarks} ({r.percentage}%)</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold">{r.grade}</span>
                <StatusBadge status={r.status} />
              </div>
            </Link>
          ))}
        </div>
      )}

      {tab === 'certificates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {certs.map((c) => (
            <div key={c.id} className="rounded-lg border bg-card p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Award className="h-5 w-5 text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold">{c.courseTitle}</p>
                  <p className="text-[11px] text-muted-foreground font-mono">{c.certificateNumber}</p>
                </div>
              </div>
              <StatusBadge status={c.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
