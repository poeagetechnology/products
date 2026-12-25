import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils';

export const AssignmentsPage: React.FC = () => {
  const assignments = useLiveQuery(() => db.assignments.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const submissions = useLiveQuery(() => db.assignmentSubmissions.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const cMap = new Map(courses.map((c) => [c.id, c.title]));
    return assignments.map((a) => {
      const subs = submissions.filter((s) => s.assignmentId === a.id);
      return {
        ...a,
        courseTitle: cMap.get(a.courseId) ?? a.courseId,
        submissionCount: subs.length,
        evaluatedCount: subs.filter((s) => s.status === 'Evaluated').length,
      };
    });
  }, [assignments, courses, submissions]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Assignments & Submissions"
        description={`${rows.length} course assignments with ${submissions.length} learner submissions.`}
      />
      <DataTable
        data={rows}
        exportFilename="poeage-assignments"
        columns={[
          { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'title', header: 'Title', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
          { accessorKey: 'courseTitle', header: 'Course' },
          { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => <span className="font-mono text-xs">{formatDate(String(getValue()))}</span> },
          { accessorKey: 'maxMarks', header: 'Marks', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'submissionCount', header: 'Submissions', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'evaluatedCount', header: 'Evaluated', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
};

export const ProjectsPage: React.FC = () => {
  const projects = useLiveQuery(() => db.projectAssessments.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const cMap = useMemo(() => new Map(courses.map((c) => [c.id, c.title])), [courses]);

  return (
    <div className="space-y-5">
      <PageHeader title="Project Assessments" description="Individual and group capstone projects with milestones and rubric scoring." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {projects.map((p) => (
          <div key={p.id} className="rounded-lg border bg-card p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono text-primary font-semibold">{p.code} • {p.isGroupProject ? 'Group' : 'Individual'}</span>
                <h3 className="text-sm font-semibold">{p.title}</h3>
                <p className="text-xs text-muted-foreground">{cMap.get(p.courseId)}</p>
              </div>
              <StatusBadge status={p.status} />
            </div>
            <p className="text-xs text-muted-foreground">{p.objectives}</p>
            <div className="flex items-center justify-between text-xs pt-2 border-t font-mono">
              <span>Due: {formatDate(p.dueDate)}</span>
              <span>Score: {p.awardedMarks !== null ? `${p.awardedMarks}/${p.maxMarks}` : `Pending / ${p.maxMarks}`}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const RubricsPage: React.FC = () => {
  const rubrics = useLiveQuery(() => db.rubrics.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Evaluation Rubrics" description="Weighted multi-criterion rubrics for assignments, projects, and descriptive exams." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rubrics.map((r) => (
          <div key={r.id} className="rounded-lg border bg-card p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono text-primary font-semibold">{r.code} • {r.assessmentType}</span>
                <h3 className="text-sm font-semibold">{r.title}</h3>
              </div>
              <span className="font-mono text-xs font-semibold">{r.totalMaxMarks} marks</span>
            </div>
            <div className="space-y-1.5">
              {r.criteria.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded bg-muted/40 px-2.5 py-1.5 text-xs">
                  <span>{c.name}</span>
                  <span className="font-mono text-muted-foreground">{c.maxMarks} pts ({c.weight}%)</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
