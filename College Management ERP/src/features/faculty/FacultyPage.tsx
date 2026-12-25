import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams, Link } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { ArrowLeft, Briefcase, Clock, CheckCircle2 } from 'lucide-react'
import { db } from '@/database/db'
import { PageHeader } from '@/components/common/PageHeader'
import { KpiCard } from '@/components/common/KpiCard'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { toast } from 'sonner'
import type { Faculty, LessonPlan } from '@/types/erp'

export function FacultyPage({ mode = 'directory' }: { mode?: 'directory' | 'lesson-plans' }) {
  const navigate = useNavigate()
  const faculty = useLiveQuery(() => db.faculty.toArray(), []) || []
  const departments = useLiveQuery(() => db.departments.toArray(), []) || []
  const lessonPlans = useLiveQuery(() => db.lessonPlans.toArray(), []) || []
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) || []

  const deptMap = useMemo(() => Object.fromEntries(departments.map((d) => [d.id, d])), [departments])
  const facMap = useMemo(() => Object.fromEntries(faculty.map((f) => [f.id, f])), [faculty])
  const subMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects])

  const facCols: ColumnDef<Faculty, any>[] = [
    { accessorKey: 'employeeId', header: 'ID', cell: (i) => <span className="font-numeric font-medium">{i.getValue()}</span> },
    { accessorKey: 'fullName', header: 'Faculty Name', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { accessorKey: 'designation', header: 'Designation' },
    { id: 'dept', header: 'Dept', cell: ({ row }) => deptMap[row.original.departmentId]?.shortName || '-' },
    { accessorKey: 'qualification', header: 'Qualification' },
    { accessorKey: 'weeklyHours', header: 'Workload', cell: (i) => <span className="font-numeric">{i.getValue()} hrs/wk</span> },
    { accessorKey: 'attendanceToday', header: 'Today', cell: (i) => <StatusBadge status={i.getValue()} /> },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
  ]

  const lpCols: ColumnDef<LessonPlan, any>[] = [
    { id: 'sub', header: 'Subject', cell: ({ row }) => subMap[row.original.subjectId]?.name || row.original.subjectId },
    { id: 'fac', header: 'Faculty', cell: ({ row }) => facMap[row.original.facultyId]?.fullName || '-' },
    { accessorKey: 'unit', header: 'Unit', cell: (i) => `Unit ${i.getValue()}` },
    { accessorKey: 'topic', header: 'Topic' },
    { id: 'progress', header: 'Hours', cell: ({ row }) => <span className="font-numeric">{row.original.completedHours}/{row.original.requiredHours}h</span> },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    {
      id: 'act',
      header: 'Action',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status !== 'Completed' ? (
          <button
            type="button"
            onClick={async () => {
              await db.lessonPlans.update(row.original.id, { status: 'Completed', completedHours: row.original.requiredHours })
              toast.success('Lesson plan marked completed.')
            }}
            className="text-[11px] font-medium text-emerald-600 hover:underline cursor-pointer"
          >
            Mark Done
          </button>
        ) : <span className="text-[11px] text-[var(--text-secondary)]">Done</span>,
    },
  ]

  if (mode === 'lesson-plans') {
    const completed = lessonPlans.filter((l) => l.status === 'Completed').length
    const pct = lessonPlans.length ? Math.round((completed / lessonPlans.length) * 100) : 0
    return (
      <div className="space-y-4">
        <PageHeader title="Lesson Plans & Syllabus Tracking" subtitle="Unit-wise teaching schedule and syllabus completion monitoring" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KpiCard title="Total Lesson Units" value={lessonPlans.length} icon={Briefcase} tone="navy" />
          <KpiCard title="Completed Units" value={completed} icon={CheckCircle2} tone="emerald" />
          <KpiCard title="Completion Rate" value={`${pct}%`} icon={Clock} tone="indigo" />
        </div>
        <DataTable data={lessonPlans} columns={lpCols} searchPlaceholder="Search topic, unit..." exportFilename="poeage-lesson-plans" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Faculty Directory" subtitle="Teaching staff profiles, workload, qualifications, and attendance status" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard title="Total Faculty" value={faculty.length} icon={Briefcase} tone="navy" />
        <KpiCard title="Ph.D. Holders" value={faculty.filter((f) => f.qualification.includes('Ph.D')).length} icon={CheckCircle2} tone="indigo" />
        <KpiCard title="Present Today" value={faculty.filter((f) => f.attendanceToday === 'Present').length} icon={CheckCircle2} tone="emerald" />
        <KpiCard title="Avg Weekly Hours" value={(faculty.reduce((a, b) => a + b.weeklyHours, 0) / Math.max(1, faculty.length)).toFixed(1)} icon={Clock} tone="teal" />
      </div>
      <DataTable data={faculty} columns={facCols} searchPlaceholder="Search faculty name, ID, designation..." exportFilename="poeage-faculty" onRowClick={(f) => navigate(`/faculty/${f.id}`)} />
    </div>
  )
}

export function FacultyProfilePage() {
  const { id } = useParams()
  const fac = useLiveQuery(() => (id ? db.faculty.get(id) : undefined), [id])
  const dept = useLiveQuery(() => (fac ? db.departments.get(fac.departmentId) : undefined), [fac])

  if (!fac) {
    return (
      <div className="erp-card p-8 text-center">
        <p className="text-sm font-semibold">Faculty record not found.</p>
        <Link to="/faculty" className="mt-2 inline-block text-xs text-indigo-600 hover:underline">Back to Faculty Directory</Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Link to="/faculty" className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Faculty Directory
      </Link>
      <div className="erp-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold">{fac.fullName}</h1>
            <p className="text-xs text-[var(--text-secondary)]">{fac.designation} • {dept?.name} • {fac.employeeId}</p>
          </div>
          <StatusBadge status={fac.status} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs border-t border-[var(--border)] pt-4">
          <div><span className="text-[var(--text-secondary)]">Qualification</span><p className="font-semibold mt-0.5">{fac.qualification}</p></div>
          <div><span className="text-[var(--text-secondary)]">Experience</span><p className="font-semibold mt-0.5">{fac.experienceYears} years</p></div>
          <div><span className="text-[var(--text-secondary)]">Weekly Workload</span><p className="font-numeric font-semibold mt-0.5">{fac.weeklyHours} hrs/week</p></div>
          <div><span className="text-[var(--text-secondary)]">Email</span><p className="font-medium mt-0.5">{fac.email}</p></div>
          <div><span className="text-[var(--text-secondary)]">Phone</span><p className="font-numeric mt-0.5">{fac.phone}</p></div>
          <div><span className="text-[var(--text-secondary)]">Office</span><p className="font-medium mt-0.5">{fac.officeLocation}</p></div>
          <div className="sm:col-span-3"><span className="text-[var(--text-secondary)]">Research Interests</span><p className="font-medium mt-0.5">{fac.researchInterests}</p></div>
        </div>
      </div>
    </div>
  )
}
