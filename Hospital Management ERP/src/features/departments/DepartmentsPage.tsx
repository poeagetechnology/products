import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import type { Department } from '@/types/models';
import { DataTable } from '@/components/data-table/DataTable';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';

export const DepartmentsPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [departments, doctors, employees, encounters] = await Promise.all([
      db.departments.toArray(),
      db.doctors.toArray(),
      db.employees.toArray(),
      db.encounters.toArray(),
    ]);
    return { departments, doctors, employees, encounters };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;
  const docMap = new Map(data.doctors.map((d) => [d.id, d.name]));

  const columns: ColumnDef<Department, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ row }) => <span className="font-mono text-xs font-semibold">{row.original.code}</span> },
    { accessorKey: 'name', header: 'Department Name', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { id: 'head', header: 'Department Head', cell: ({ row }) => (row.original.headDoctorId ? docMap.get(row.original.headDoctorId) ?? '—' : '—') },
    { accessorKey: 'floorLocation', header: 'Location' },
    {
      id: 'doctors',
      header: 'Doctors',
      cell: ({ row }) => <span className="tabular-nums">{data.doctors.filter((d) => d.departmentId === row.original.id).length}</span>,
    },
    {
      id: 'staff',
      header: 'Staff',
      cell: ({ row }) => <span className="tabular-nums">{data.employees.filter((e) => e.departmentId === row.original.id).length}</span>,
    },
    {
      id: 'encounters',
      header: 'Encounters',
      cell: ({ row }) => <span className="tabular-nums">{data.encounters.filter((e) => e.departmentId === row.original.id).length}</span>,
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Department Management"
        description="Fictional multispeciality hospital departments, locations, linked clinicians, and administrative services."
      />
      <DataTable data={data.departments} columns={columns} searchPlaceholder="Search department name, code..." />
    </div>
  );
};
