import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils';

export const CourseCategoriesPage: React.FC = () => {
  const categories = useLiveQuery(() => db.courseCategories.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const rows = useMemo(
    () => categories.map((c) => ({ ...c, courseCount: courses.filter((cr) => cr.categoryId === c.id).length })),
    [categories, courses]
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Course Categories" description="Hierarchical taxonomy for organizing courses and learning paths." />
      <DataTable
        data={rows}
        exportFilename="poeage-course-categories"
        columns={[
          { accessorKey: 'displayOrder', header: 'Order', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'name', header: 'Category Name', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
          { accessorKey: 'description', header: 'Description' },
          { accessorKey: 'courseCount', header: 'Courses', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
};

export const LearningPathsPage: React.FC = () => {
  const paths = useLiveQuery(() => db.learningPaths.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c.title])), [courses]);

  return (
    <div className="space-y-5">
      <PageHeader title="Learning Paths" description="Sequential multi-course tracks guiding learners toward structured mastery." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {paths.map((lp) => (
          <div key={lp.id} className="rounded-lg border bg-card p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono text-primary font-semibold">{lp.code}</p>
                <h3 className="text-base font-semibold">{lp.title}</h3>
              </div>
              <StatusBadge status={lp.status} />
            </div>
            <p className="text-xs text-muted-foreground">{lp.description}</p>
            <div className="space-y-1.5 pt-2 border-t">
              <p className="text-[11px] font-semibold text-muted-foreground">Included Courses ({lp.courseIds.length})</p>
              {lp.courseIds.map((cid, i) => (
                <Link key={cid} to={`/courses/${cid}`} className="block rounded bg-muted/40 px-2.5 py-1.5 text-xs hover:bg-muted">
                  {i + 1}. {courseMap.get(cid) ?? cid}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const EnrollmentsPage: React.FC = () => {
  const enrollments = useLiveQuery(() => db.enrollments.toArray(), []) ?? [];
  const learners = useLiveQuery(() => db.learners.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const lMap = new Map(learners.map((l) => [l.id, l.name]));
    const cMap = new Map(courses.map((c) => [c.id, c.title]));
    return enrollments.map((e) => ({
      ...e,
      learnerName: lMap.get(e.learnerId) ?? e.learnerId,
      courseTitle: cMap.get(e.courseId) ?? e.courseId,
    }));
  }, [enrollments, learners, courses]);

  return (
    <div className="space-y-5">
      <PageHeader title="Course Enrollments" description={`${rows.length} learner-course enrollments with progress and access tracking.`} />
      <DataTable
        data={rows}
        exportFilename="poeage-enrollments"
        columns={[
          { accessorKey: 'enrollmentCode', header: 'Enrollment ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'learnerName', header: 'Learner' },
          { accessorKey: 'courseTitle', header: 'Course' },
          { accessorKey: 'enrollmentType', header: 'Type' },
          { accessorKey: 'progressPct', header: 'Progress', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}%</span> },
          { accessorKey: 'accessEndDate', header: 'Access Expiry', cell: ({ getValue }) => <span className="font-mono text-xs">{formatDate(String(getValue()))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
};

export const ContentLibraryPage: React.FC = () => {
  const assets = useLiveQuery(() => db.contentAssets.toArray(), []) ?? [];
  const totalMb = (assets.reduce((s, a) => s + a.fileSizeBytes, 0) / (1024 * 1024)).toFixed(1);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Content Library"
        description={`${assets.length} centralized digital assets (${totalMb} MB simulated metadata).`}
      />
      <DataTable
        data={assets}
        exportFilename="poeage-content-library"
        columns={[
          { accessorKey: 'code', header: 'Asset ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'title', header: 'Title', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
          { accessorKey: 'assetType', header: 'Type' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'fileName', header: 'File', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'fileSizeBytes', header: 'Size', cell: ({ getValue }) => <span className="font-mono text-xs">{(Number(getValue()) / 1024).toFixed(0)} KB</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
};
