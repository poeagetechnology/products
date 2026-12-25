import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, Clock, Grid3X3, List, Plus, Users } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/common/DataTable';

export const CoursesPage: React.FC = () => {
  const navigate = useNavigate();
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const categories = useLiveQuery(() => db.courseCategories.toArray(), []) ?? [];
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.enrollments.toArray(), []) ?? [];

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const instrMap = useMemo(() => new Map(instructors.map((i) => [i.id, i.name])), [instructors]);

  const rows = useMemo(() => {
    const counts = new Map<string, number>();
    enrollments.forEach((e) => counts.set(e.courseId, (counts.get(e.courseId) ?? 0) + 1));

    return courses
      .filter((c) => (statusFilter === 'all' ? true : c.status === statusFilter))
      .filter((c) => (categoryFilter === 'all' ? true : c.categoryId === categoryFilter))
      .map((c) => ({
        ...c,
        categoryName: catMap.get(c.categoryId) ?? 'General',
        instructorName: instrMap.get(c.instructorId) ?? '—',
        enrollmentCount: counts.get(c.id) ?? 0,
      }));
  }, [courses, enrollments, catMap, instrMap, statusFilter, categoryFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Course Catalogue"
        description={`${rows.length} internal courses across ${categories.length} categories.`}
        actions={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border bg-card p-0.5">
              <button
                type="button"
                onClick={() => setView('grid')}
                className={`rounded p-1.5 ${view === 'grid' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                aria-label="Card view"
              >
                <Grid3X3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setView('table')}
                className={`rounded p-1.5 ${view === 'table' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                aria-label="Table view"
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
            <Link
              to="/courses/new"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-3.5 w-3.5" /> New Course
            </Link>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="h-8 rounded-md border bg-card px-2.5 text-xs">
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 rounded-md border bg-card px-2.5 text-xs">
          <option value="all">All Statuses</option>
          <option value="Published">Published</option>
          <option value="Under Review">Under Review</option>
          <option value="Draft">Draft</option>
          <option value="Archived">Archived</option>
        </select>
      </div>

      {view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {rows.map((course) => (
            <Link
              key={course.id}
              to={`/courses/${course.id}`}
              className="group flex flex-col rounded-lg border bg-card overflow-hidden hover:border-primary/40 hover:shadow-sm transition-all"
            >
              <div
                className="h-20 p-3.5 flex flex-col justify-between text-white"
                style={{ backgroundColor: course.thumbnailColor || '#4338CA' }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-semibold bg-white/20 px-1.5 py-0.5 rounded">
                    {course.code}
                  </span>
                  <span className="text-[10px] font-medium bg-black/20 px-1.5 py-0.5 rounded">
                    {course.difficulty}
                  </span>
                </div>
                <p className="text-[11px] opacity-90 truncate">{course.categoryName}</p>
              </div>
              <div className="flex-1 p-3.5 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                    {course.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{course.shortDescription}</p>
                </div>
                <div className="space-y-2 pt-2 border-t text-[11px] text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {course.estimatedHours}h</span>
                    <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> {course.enrollmentCount}</span>
                    <StatusBadge status={course.status} />
                  </div>
                  <p className="truncate flex items-center gap-1">
                    <BookOpen className="h-3 w-3 shrink-0" /> {course.instructorName}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <DataTable
          data={rows}
          exportFilename="poeage-courses"
          onRowClick={(row) => navigate(`/courses/${row.id}`)}
          columns={[
            { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
            { accessorKey: 'title', header: 'Course Title', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
            { accessorKey: 'categoryName', header: 'Category' },
            { accessorKey: 'instructorName', header: 'Instructor' },
            { accessorKey: 'difficulty', header: 'Level' },
            { accessorKey: 'estimatedHours', header: 'Hours', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}h</span> },
            { accessorKey: 'enrollmentCount', header: 'Enrolled', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
            { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          ]}
        />
      )}
    </div>
  );
};
