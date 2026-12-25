import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { ColumnDef } from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { generateId } from '@/utils/format'
import type { Department, DegreeProgram, Subject } from '@/types/erp'

export function AcademicsPage({ tab = 'departments' }: { tab?: 'departments' | 'programs' | 'subjects' | 'regulations' }) {
  const departments = useLiveQuery(() => db.departments.toArray(), []) || []
  const programs = useLiveQuery(() => db.programs.toArray(), []) || []
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) || []
  const regulations = useLiveQuery(() => db.regulations.toArray(), []) || []
  const academicYears = useLiveQuery(() => db.academicYears.toArray(), []) || []

  const deptMap = useMemo(() => Object.fromEntries(departments.map((d) => [d.id, d])), [departments])
  const [newDeptName, setNewDeptName] = useState('')
  const [newDeptCode, setNewDeptCode] = useState('')

  const handleAddDept = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newDeptName.trim() || !newDeptCode.trim()) return
    const now = new Date().toISOString()
    await db.departments.add({
      id: generateId('dept'),
      createdAt: now, updatedAt: now, createdBy: 'admin', updatedBy: 'admin',
      campusId: 'camp-main',
      code: newDeptCode.toUpperCase(),
      name: newDeptName,
      shortName: newDeptCode.toUpperCase(),
      hodName: 'TBA',
      establishedYear: 2026,
      email: `${newDeptCode.toLowerCase()}@poeage-its.demo.edu.in`,
      officeLocation: 'New Academic Block',
      status: 'Active',
    })
    setNewDeptName(''); setNewDeptCode('')
    toast.success('Department added successfully.')
  }

  const deptCols: ColumnDef<Department, any>[] = [
    { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-numeric font-bold">{i.getValue()}</span> },
    { accessorKey: 'name', header: 'Department Name', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { accessorKey: 'hodName', header: 'Head of Dept' },
    { accessorKey: 'establishedYear', header: 'Est.', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { accessorKey: 'officeLocation', header: 'Location' },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
  ]

  const progCols: ColumnDef<DegreeProgram, any>[] = [
    { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-numeric font-bold">{i.getValue()}</span> },
    { accessorKey: 'degreeType', header: 'Degree' },
    { accessorKey: 'name', header: 'Program Name', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { id: 'dept', header: 'Department', cell: ({ row }) => deptMap[row.original.departmentId]?.shortName || '-' },
    { accessorKey: 'approvedIntake', header: 'Intake', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { accessorKey: 'totalSemesters', header: 'Sems', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { accessorKey: 'totalCredits', header: 'Credits', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
  ]

  const subCols: ColumnDef<Subject, any>[] = [
    { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-numeric font-bold">{i.getValue()}</span> },
    { accessorKey: 'name', header: 'Subject Title', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { id: 'dept', header: 'Dept', cell: ({ row }) => deptMap[row.original.departmentId]?.shortName || '-' },
    { accessorKey: 'semester', header: 'Sem', cell: (i) => <span className="font-numeric">Sem {i.getValue()}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'credits', header: 'Credits', cell: (i) => <span className="font-numeric font-bold">{i.getValue()}</span> },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title={
          tab === 'departments' ? 'Academic Departments'
            : tab === 'programs' ? 'Degree Programs'
            : tab === 'subjects' ? 'Subjects & Curriculum'
            : 'Regulations & Academic Years'
        }
        subtitle="Configurable hierarchical academic structure supporting UG, PG, and Autonomous CBCS"
      />

      {tab === 'departments' && (
        <>
          <form onSubmit={handleAddDept} className="erp-card p-3 flex flex-wrap gap-2 items-center">
            <input value={newDeptCode} onChange={(e) => setNewDeptCode(e.target.value)} placeholder="Code (e.g. BIO)" className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs w-32" />
            <input value={newDeptName} onChange={(e) => setNewDeptName(e.target.value)} placeholder="New Department Name" className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs flex-1 min-w-[200px]" />
            <button type="submit" className="inline-flex items-center gap-1 rounded-lg bg-[#193B60] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"><Plus className="h-3.5 w-3.5" /> Add Department</button>
          </form>
          <DataTable data={departments} columns={deptCols} searchPlaceholder="Search departments..." exportFilename="poeage-departments" />
        </>
      )}

      {tab === 'programs' && (
        <DataTable data={programs} columns={progCols} searchPlaceholder="Search programs..." exportFilename="poeage-programs" />
      )}

      {tab === 'subjects' && (
        <DataTable data={subjects} columns={subCols} searchPlaceholder="Search subjects, codes..." exportFilename="poeage-subjects" />
      )}

      {tab === 'regulations' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {regulations.map((r) => (
              <div key={r.id} className="erp-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold">{r.name}</h3>
                    <p className="text-[11px] text-[var(--text-secondary)] font-numeric">{r.code} • Effective {r.effectiveYear} • {r.creditSystem}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs bg-[var(--elevated)] p-2.5 rounded-lg">
                  <div><span className="text-[var(--text-secondary)]">Int / Ext</span><p className="font-numeric font-semibold">{r.internalWeight}/{r.externalWeight}</p></div>
                  <div><span className="text-[var(--text-secondary)]">Min Attendance</span><p className="font-numeric font-semibold">{r.attendanceThreshold}%</p></div>
                  <div><span className="text-[var(--text-secondary)]">Pass Mark</span><p className="font-numeric font-semibold">{r.minTotalPass}%</p></div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {r.gradeScale.map((g) => (
                    <span key={g.letter} className="rounded border border-[var(--border)] px-2 py-0.5 text-[10px] font-numeric">
                      <strong>{g.letter}</strong> ({g.minMarks}-{g.maxMarks}) • GP {g.gradePoint}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="erp-card p-4">
            <h3 className="text-sm font-bold mb-3">Academic Years</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {academicYears.map((y) => (
                <div key={y.id} className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] p-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold">{y.label}</p>
                    <p className="text-[10px] text-[var(--text-secondary)]">{y.startDate} to {y.endDate}</p>
                  </div>
                  <StatusBadge status={y.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
