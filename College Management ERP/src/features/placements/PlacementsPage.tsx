import { useLiveQuery } from 'dexie-react-hooks'
import type { ColumnDef } from '@tanstack/react-table'
import { TrendingUp, Building2, Award, Briefcase } from 'lucide-react'
import { db } from '@/database/db'
import { calculatePlacementRate } from '@/services/placement.service'
import { PageHeader } from '@/components/common/PageHeader'
import { KpiCard } from '@/components/common/KpiCard'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDate } from '@/utils/format'
import type { PlacementDrive, PlacementApplication, Internship } from '@/types/erp'

export function PlacementsPage({ mode = 'dashboard' }: { mode?: 'dashboard' | 'drives' | 'internships' }) {
  const drives = useLiveQuery(() => db.placementDrives.toArray(), []) || []
  const apps = useLiveQuery(() => db.placementApplications.toArray(), []) || []
  const internships = useLiveQuery(() => db.internships.toArray(), []) || []
  const recruiters = useLiveQuery(() => db.recruiters.toArray(), []) || []
  const students = useLiveQuery(() => db.students.toArray(), []) || []

  const placedIds = apps.filter((a) => a.status === 'Selected').map((a) => a.studentId)
  const uniquePlaced = new Set(placedIds).size
  const eligibleCohort = Math.max(1, students.filter((s) => s.currentSemester >= 7 || s.status === 'Graduated').length)
  const rate = calculatePlacementRate(placedIds, eligibleCohort) ?? 0
  const ctcs = apps.filter((a) => a.offeredCtcLakhs).map((a) => a.offeredCtcLakhs!)
  const maxCtc = ctcs.length ? Math.max(...ctcs) : 0
  const avgCtc = ctcs.length ? ctcs.reduce((a, b) => a + b, 0) / ctcs.length : 0

  const driveCols: ColumnDef<PlacementDrive, any>[] = [
    { accessorKey: 'driveCode', header: 'Code', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { accessorKey: 'companyName', header: 'Recruiter', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { accessorKey: 'jobRole', header: 'Role' },
    { accessorKey: 'ctcLakhs', header: 'CTC (LPA)', cell: (i) => <span className="font-numeric font-bold text-emerald-600">₹{i.getValue()} L</span> },
    { accessorKey: 'minCgpa', header: 'Min CGPA', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { accessorKey: 'driveDate', header: 'Drive Date', cell: (i) => formatDate(i.getValue()) },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
  ]

  const appCols: ColumnDef<PlacementApplication, any>[] = [
    { accessorKey: 'studentName', header: 'Student', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { accessorKey: 'cgpa', header: 'CGPA', cell: (i) => <span className="font-numeric">{Number(i.getValue()).toFixed(2)}</span> },
    { accessorKey: 'stage', header: 'Selection Stage' },
    { accessorKey: 'offeredCtcLakhs', header: 'Offer CTC', cell: (i) => (i.getValue() ? `₹${i.getValue()} L` : '—') },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
  ]

  const intCols: ColumnDef<Internship, any>[] = [
    { accessorKey: 'studentName', header: 'Student', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { accessorKey: 'company', header: 'Company' },
    { accessorKey: 'role', header: 'Role' },
    { accessorKey: 'stipendMonthly', header: 'Stipend/mo', cell: (i) => `₹${i.getValue()}` },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'drives' ? 'Placement Drives & Recruiters' : mode === 'internships' ? 'Internships & Career Training' : 'Placement & Career Dashboard'}
        subtitle="Unique placed student tracking, recruiter drives, offers (INR LPA), and internships"
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard title="Placement Rate" value={`${rate}%`} subtitle={`${uniquePlaced} unique students`} icon={TrendingUp} tone="emerald" />
        <KpiCard title="Active Recruiters" value={recruiters.length} icon={Building2} tone="navy" />
        <KpiCard title="Highest CTC" value={`₹${maxCtc.toFixed(1)} L`} subtitle={`Avg ₹${avgCtc.toFixed(1)} L`} icon={Award} tone="gold" />
        <KpiCard title="Internships" value={internships.length} icon={Briefcase} tone="indigo" />
      </div>
      {mode === 'drives' ? (
        <DataTable data={drives} columns={driveCols} searchPlaceholder="Search recruiter, role..." exportFilename="poeage-placement-drives" />
      ) : mode === 'internships' ? (
        <DataTable data={internships} columns={intCols} searchPlaceholder="Search internships..." exportFilename="poeage-internships" />
      ) : (
        <DataTable data={apps} columns={appCols} searchPlaceholder="Search applications, offers..." exportFilename="poeage-placement-offers" />
      )}
    </div>
  )
}
