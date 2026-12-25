import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';

export const InstructorsPage: React.FC = () => {
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? [];
  const departments = useLiveQuery(() => db.departments.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const evals = useLiveQuery(() => db.questionEvaluations.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const deptMap = new Map(departments.map((d) => [d.id, d.name]));
    return instructors.map((i) => ({
      ...i,
      departmentName: deptMap.get(i.departmentId) ?? '—',
      assignedCourses: courses.filter((c) => c.instructorId === i.id).length,
      pendingEvals: evals.filter((e) => e.evaluatorId === i.id && e.reviewStatus === 'Pending').length,
    }));
  }, [instructors, departments, courses, evals]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Instructor Management"
        description={`${rows.length} faculty members, subject experts, and evaluators with live workload metrics.`}
      />
      <DataTable
        data={rows}
        searchPlaceholder="Search instructors..."
        exportFilename="poeage-instructors"
        columns={[
          { accessorKey: 'instructorCode', header: 'ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'name', header: 'Full Name', cell: ({ row }) => <div><p className="font-medium">{row.original.name}</p><p className="text-[11px] text-muted-foreground">{row.original.email}</p></div> },
          { accessorKey: 'departmentName', header: 'Department' },
          { accessorKey: 'qualification', header: 'Qualification' },
          { accessorKey: 'experienceYears', header: 'Exp (Yrs)', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'assignedCourses', header: 'Courses', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'pendingEvals', header: 'Pending Evals', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'availability', header: 'Availability', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
};
