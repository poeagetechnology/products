import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Eye } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { formatDate, formatPercent, toInitials } from '@/utils/format';
import { calculateAttendancePercentage } from '@/services/business.service';
import type { Student } from '@/types/entities';

export function StudentsDirectoryPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('all');

  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const enrolments = useLiveQuery(() => db.enrolments.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];

  const attByStudent = useMemo(() => {
    const map = new Map<string, { status: any }[]>();
    attendance.forEach((a) => {
      const arr = map.get(a.studentId) ?? [];
      arr.push({ status: a.status });
      map.set(a.studentId, arr);
    });
    return map;
  }, [attendance]);

  const filtered = useMemo(
    () =>
      students.filter((s) => {
        if (branchId !== 'all' && s.branchId !== branchId) return false;
        if (statusFilter !== 'all' && s.status !== statusFilter) return false;
        return true;
      }),
    [students, branchId, statusFilter]
  );

  const columns = useMemo<ColumnDef<Student, any>[]>(
    () => [
      { accessorKey: 'studentNo', header: 'Student ID', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      {
        accessorKey: 'name',
        header: 'Student',
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/12 text-[10px] font-bold text-[var(--primary)]">
              {toInitials(row.original.name)}
            </div>
            <div>
              <div className="font-semibold">{row.original.name}</div>
              <div className="text-[11px] text-[var(--text-secondary)]">{row.original.phone}</div>
            </div>
          </div>
        ),
      },
      { accessorKey: 'branchId', header: 'Branch', cell: ({ getValue }) => branches.find((b) => b.id === getValue())?.city ?? '—' },
      {
        id: 'course',
        header: 'Course / Batch',
        cell: ({ row }) => {
          const enr = enrolments.find((e) => e.studentId === row.original.id);
          const crs = courses.find((c) => c.id === enr?.courseId);
          const bat = batches.find((b) => b.id === enr?.batchId);
          return (
            <div>
              <div className="font-medium">{crs?.code ?? '—'}</div>
              <div className="text-[11px] text-[var(--text-secondary)]">{bat?.code ?? 'Unassigned'}</div>
            </div>
          );
        },
      },
      { accessorKey: 'admissionDate', header: 'Admitted', cell: ({ getValue }) => formatDate(getValue()) },
      {
        id: 'attendance',
        header: 'Attendance',
        cell: ({ row }) => {
          const pct = calculateAttendancePercentage(attByStudent.get(row.original.id) ?? []);
          return <span className={`font-num font-semibold ${pct !== null && pct < 75 ? 'text-[#DC2626]' : ''}`}>{formatPercent(pct)}</span>;
        },
      },
      {
        id: 'feeStatus',
        header: 'Fees',
        cell: ({ row }) => {
          const stuDem = demands.filter((d) => d.studentId === row.original.id);
          const due = stuDem.reduce((s, d) => s + Math.max(0, d.netAmountPaise - d.paidAmountPaise), 0);
          return <StatusBadge status={due === 0 ? 'Paid' : stuDem.some((d) => d.status === 'Overdue') ? 'Overdue' : 'Partially Paid'} />;
        },
      },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <Link to={`/students/${row.original.id}`} onClick={(e) => e.stopPropagation()}>
            <Button variant="outline" size="sm"><Eye className="h-3.5 w-3.5" />Profile</Button>
          </Link>
        ),
      },
    ],
    [branches, enrolments, courses, batches, attByStudent, demands]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Student Directory"
        description="Complete roster of active, completed, alumni, and withdrawn students across all branches."
        actions={<Link to="/students/new"><Button><Plus className="h-4 w-4" />New Admission</Button></Link>}
      />
      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search student ID, name, phone…"
        exportTitle="Student Directory"
        exportFilename="poeage-students"
        onRowClick={(s) => navigate(`/students/${s.id}`)}
        filterSlot={
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 rounded-lg border border-[var(--border-color)] bg-[var(--bg)] px-2 text-xs">
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="On Hold">On Hold</option>
            <option value="Course Completed">Course Completed</option>
            <option value="Alumni">Alumni</option>
            <option value="Withdrawn">Withdrawn</option>
          </select>
        }
      />
    </div>
  );
}
