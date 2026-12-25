import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { formatDate, formatINR } from '@/utils/format'
import { PageHeader, StatusBadge, Button } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/tables/DataTable'
import type { StudentGroup, StudentFollowUp, Referral } from '@/types/models'

export function StudentGroupsPage() {
  const data = useLiveQuery(() => db.studentGroups.toArray(), []) ?? []
  const columns: Column<StudentGroup>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Group Name', accessor: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'type', header: 'Type', accessor: (r) => r.groupType },
    { key: 'members', header: 'Members', accessor: (r) => r.studentIds.length },
    { key: 'coord', header: 'Coordinator', accessor: (r) => r.coordinatorName },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Student Groups" description="Organize batch cohorts, corporate teams, family households, and community circles." />
      <DataTable title="Student Groups" data={data} columns={columns} exportFilename="poeage-yoga-groups" />
    </div>
  )
}

export function FollowUpsPage() {
  const data = useLiveQuery(() => db.studentFollowUps.toArray(), []) ?? []
  const markDone = async (f: StudentFollowUp) => {
    await db.studentFollowUps.update(f.id, { status: 'Completed', updatedAt: new Date().toISOString() })
    toast.success(`Follow-up ${f.ref} completed`)
  }
  const columns: Column<StudentFollowUp>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'student', header: 'Student', accessor: (r) => r.studentName },
    { key: 'category', header: 'Category', accessor: (r) => r.category },
    { key: 'date', header: 'Scheduled', accessor: (r) => r.scheduledDate, render: (r) => formatDate(r.scheduledDate) },
    { key: 'assigned', header: 'Assigned To', accessor: (r) => r.assignedTo },
    { key: 'outcome', header: 'Outcome', accessor: (r) => r.outcome },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      sortable: false,
      accessor: () => '',
      render: (r) => r.status !== 'Completed' ? <Button size="sm" variant="outline" onClick={() => markDone(r)}>Complete</Button> : null,
    },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Student Follow-Ups & Engagement" description="Neutral business reminders for trials, renewals, unused credits, and student feedback." />
      <DataTable title="Follow-Ups" data={data} columns={columns} exportFilename="poeage-yoga-followups" />
    </div>
  )
}

export function ReferralsPage() {
  const data = useLiveQuery(() => db.referrals.toArray(), []) ?? []
  const columns: Column<Referral>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'referring', header: 'Referring Student', accessor: (r) => r.referringStudentName },
    { key: 'referred', header: 'Referred Student', accessor: (r) => r.referredStudentName },
    { key: 'date', header: 'Date', accessor: (r) => r.referralDate, render: (r) => formatDate(r.referralDate) },
    { key: 'benefit', header: 'Benefit Type', accessor: (r) => r.benefitType },
    { key: 'value', header: 'Value', accessor: (r) => r.benefitValuePaise, render: (r) => formatINR(r.benefitValuePaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Student Referrals" description="Track referral rewards and prevent duplicate reward issuance." />
      <DataTable title="Referrals" data={data} columns={columns} exportFilename="poeage-yoga-referrals" />
    </div>
  )
}
