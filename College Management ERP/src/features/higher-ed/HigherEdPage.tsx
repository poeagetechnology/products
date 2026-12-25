import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { ColumnDef } from '@tanstack/react-table'
import { Printer, CheckCircle2, XCircle, FlaskConical, ShieldCheck, Bell, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { generateCertificatePDF } from '@/services/document.service'
import { PageHeader } from '@/components/common/PageHeader'
import { KpiCard } from '@/components/common/KpiCard'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDate, formatINR, generateId } from '@/utils/format'
import type { ResearchProject, Publication, CertificateRequest, Grievance, QualityInitiative, Survey, Announcement, ApprovalRequest } from '@/types/erp'

export function HigherEdPage({
  section,
}: {
  section: 'research' | 'certificates' | 'grievances' | 'quality' | 'outcomes' | 'surveys' | 'communication' | 'approvals'
}) {
  const projects = useLiveQuery(() => db.researchProjects.toArray(), []) || []
  const pubs = useLiveQuery(() => db.publications.toArray(), []) || []
  const certs = useLiveQuery(() => db.certificateRequests.toArray(), []) || []
  const grievances = useLiveQuery(() => db.grievances.toArray(), []) || []
  const initiatives = useLiveQuery(() => db.qualityInitiatives.toArray(), []) || []
  const surveys = useLiveQuery(() => db.surveys.toArray(), []) || []
  const announcements = useLiveQuery(() => db.announcements.orderBy('publishedDate').reverse().toArray(), []) || []
  const approvals = useLiveQuery(() => db.approvalRequests.toArray(), []) || []
  const students = useLiveQuery(() => db.students.toArray(), []) || []
  const departments = useLiveQuery(() => db.departments.toArray(), []) || []

  const stuMap = useMemo(() => Object.fromEntries(students.map((s) => [s.id, s])), [students])
  const deptMap = useMemo(() => Object.fromEntries(departments.map((d) => [d.id, d])), [departments])

  const [annTitle, setAnnTitle] = useState('')
  const [annBody, setAnnBody] = useState('')

  if (section === 'research') {
    const pCols: ColumnDef<ResearchProject, any>[] = [
      { accessorKey: 'projectCode', header: 'Code', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      { accessorKey: 'title', header: 'Project Title', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'piName', header: 'Principal Investigator' },
      { accessorKey: 'fundingAgency', header: 'Agency' },
      { accessorKey: 'sanctionedAmountRupees', header: 'Sanctioned', cell: (i) => formatINR(i.getValue()) },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    const pubCols: ColumnDef<Publication, any>[] = [
      { accessorKey: 'title', header: 'Publication Title', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'pubType', header: 'Type' },
      { accessorKey: 'venueName', header: 'Journal / Venue' },
      { accessorKey: 'indexedCategory', header: 'Indexing (User-Entered)' },
      { accessorKey: 'publicationDate', header: 'Date', cell: (i) => formatDate(i.getValue()) },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Research, Grants & Publications" subtitle="Funded projects, milestones, and user-entered academic publication records" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KpiCard title="Research Projects" value={projects.length} icon={FlaskConical} tone="navy" />
          <KpiCard title="Publications" value={pubs.length} icon={FlaskConical} tone="indigo" />
          <KpiCard title="Total Grant Funding" value={formatINR(projects.reduce((s, p) => s + p.sanctionedAmountRupees, 0))} icon={FlaskConical} tone="emerald" />
        </div>
        <DataTable data={projects} columns={pCols} searchPlaceholder="Search projects..." exportFilename="poeage-research-projects" />
        <DataTable data={pubs} columns={pubCols} searchPlaceholder="Search publications..." exportFilename="poeage-publications" />
      </div>
    )
  }

  if (section === 'certificates') {
    const cols: ColumnDef<CertificateRequest, any>[] = [
      { accessorKey: 'requestNumber', header: 'Ref No', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      { accessorKey: 'studentName', header: 'Student', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'certificateType', header: 'Certificate Type' },
      { accessorKey: 'purpose', header: 'Purpose' },
      { accessorKey: 'requestDate', header: 'Requested', cell: (i) => formatDate(i.getValue()) },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
      {
        id: 'pdf',
        header: 'PDF',
        enableSorting: false,
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => generateCertificatePDF(row.original, stuMap[row.original.studentId], deptMap[row.original.departmentId]?.name || '')}
            className="inline-flex items-center gap-1 rounded bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
          >
            <Printer className="h-3 w-3" /> Demo PDF
          </button>
        ),
      },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Student Certificates & Requests" subtitle="Bonafide, conduct, and course completion certificates (marked as DEMO documents)" />
        <DataTable data={certs} columns={cols} searchPlaceholder="Search certificate requests..." exportFilename="poeage-certificates" />
      </div>
    )
  }

  if (section === 'grievances') {
    const cols: ColumnDef<Grievance, any>[] = [
      { accessorKey: 'grievanceCode', header: 'Ticket', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'subject', header: 'Subject', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'priority', header: 'Priority', cell: (i) => <StatusBadge status={i.getValue()} /> },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Student Grievances & Support Cell" subtitle="Fictional non-sensitive sample tickets with resolution tracking" />
        <DataTable data={grievances} columns={cols} searchPlaceholder="Search grievances..." exportFilename="poeage-grievances" />
      </div>
    )
  }

  if (section === 'quality' || section === 'outcomes') {
    const cols: ColumnDef<QualityInitiative, any>[] = [
      { accessorKey: 'initiativeCode', header: 'Code', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      { accessorKey: 'title', header: 'Initiative', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'framework', header: 'Framework' },
      { accessorKey: 'progressPct', header: 'Progress', cell: (i) => <span className="font-numeric font-bold">{i.getValue()}%</span> },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader
          title={section === 'outcomes' ? 'CO-PO Outcome Attainment Tracking' : 'IQAC & Accreditation Preparation'}
          subtitle="Internal evidence organization and configurable framework tracking (no official regulatory certification claims)"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KpiCard title="Total Initiatives" value={initiatives.length} icon={ShieldCheck} tone="navy" />
          <KpiCard title="Completed" value={initiatives.filter((i) => i.status === 'Completed').length} icon={CheckCircle2} tone="emerald" />
          <KpiCard title="Avg Progress" value={`${Math.round(initiatives.reduce((s, i) => s + i.progressPct, 0) / Math.max(1, initiatives.length))}%`} icon={ShieldCheck} tone="indigo" />
        </div>
        <DataTable data={initiatives} columns={cols} searchPlaceholder="Search quality initiatives..." exportFilename="poeage-iqac" />
      </div>
    )
  }

  if (section === 'surveys') {
    const cols: ColumnDef<Survey, any>[] = [
      { accessorKey: 'title', header: 'Survey Title', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'feedbackType', header: 'Type' },
      { id: 'resp', header: 'Responses', cell: ({ row }) => <span className="font-numeric">{row.original.responseCount} / {row.original.targetCount}</span> },
      { accessorKey: 'avgRating', header: 'Avg Rating', cell: (i) => <span className="font-numeric font-bold text-indigo-600">{i.getValue()} / 5.0</span> },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Feedback & Surveys" subtitle="Anonymous aggregated course, faculty, and institutional feedback analytics" />
        <DataTable data={surveys} columns={cols} searchPlaceholder="Search surveys..." exportFilename="poeage-surveys" />
      </div>
    )
  }

  if (section === 'communication') {
    const handlePost = async (e: React.FormEvent) => {
      e.preventDefault()
      if (!annTitle.trim()) return
      const now = new Date().toISOString()
      await db.announcements.add({
        id: generateId('ann'),
        createdAt: now, updatedAt: now, createdBy: 'admin', updatedBy: 'admin',
        title: annTitle,
        content: annBody || 'Institutional update posted via Poeage Campus360.',
        category: 'General',
        audience: 'All Users',
        authorName: 'Administration',
        publishedDate: now.slice(0, 10),
        isPinned: false,
        simulatedChannel: 'In-App',
        status: 'Published',
      })
      setAnnTitle(''); setAnnBody('')
      toast.success('Announcement published (Simulated local broadcast).')
    }
    return (
      <div className="space-y-4">
        <PageHeader title="Announcements & Communication" subtitle="Digital notice board & simulated message history (no external SMS/Email delivery)" />
        <form onSubmit={handlePost} className="erp-card p-4 space-y-2.5">
          <input value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Announcement title..." className="w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs font-medium" />
          <textarea value={annBody} onChange={(e) => setAnnBody(e.target.value)} rows={2} placeholder="Message content..." className="w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs" />
          <div className="flex justify-end">
            <button type="submit" className="inline-flex items-center gap-1 rounded-lg bg-[#193B60] px-4 py-1.5 text-xs font-medium text-white cursor-pointer"><Plus className="h-3.5 w-3.5" /> Publish Notice</button>
          </div>
        </form>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {announcements.slice(0, 20).map((a) => (
            <div key={a.id} className="erp-card p-4 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-bold flex items-center gap-1.5"><Bell className="h-3.5 w-3.5 text-indigo-600" /> {a.title}</p>
                <span className="text-[10px] text-[var(--text-secondary)] shrink-0">{formatDate(a.publishedDate)}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">{a.content}</p>
              <div className="flex items-center gap-2 pt-1 text-[10px] text-[var(--text-secondary)]">
                <StatusBadge status={a.status} />
                <span>{a.audience}</span> • <span>{a.simulatedChannel}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // Central Approvals Inbox
  const aprCols: ColumnDef<ApprovalRequest, any>[] = [
    { accessorKey: 'requestCode', header: 'ID', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { accessorKey: 'module', header: 'Module' },
    { accessorKey: 'title', header: 'Request', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { accessorKey: 'requestedBy', header: 'Requested By' },
    { accessorKey: 'requestDate', header: 'Date', cell: (i) => formatDate(i.getValue()) },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    {
      id: 'act',
      header: 'Decision',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === 'Pending' ? (
          <div className="flex gap-1">
            <button
              type="button"
              onClick={async () => {
                await db.approvalRequests.update(row.original.id, { status: 'Approved', decisionDate: new Date().toISOString().slice(0, 10) })
                toast.success(`${row.original.requestCode} approved!`)
              }}
              className="rounded p-1 text-emerald-600 hover:bg-emerald-50 cursor-pointer"
              title="Approve"
            >
              <CheckCircle2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={async () => {
                await db.approvalRequests.update(row.original.id, { status: 'Rejected', decisionDate: new Date().toISOString().slice(0, 10) })
                toast.info(`${row.original.requestCode} rejected.`)
              }}
              className="rounded p-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
              title="Reject"
            >
              <XCircle className="h-4 w-4" />
            </button>
          </div>
        ) : null,
    },
  ]

  return (
    <div className="space-y-4">
      <PageHeader title="Central Approval Inbox" subtitle="Review and act on pending approvals across admissions, finance, HR, and academics" />
      <DataTable data={approvals} columns={aprCols} searchPlaceholder="Search approvals..." exportFilename="poeage-approvals" />
    </div>
  )
}
