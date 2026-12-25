import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { Plus, CheckCircle2, XCircle, FileCheck } from 'lucide-react'
import { toast } from 'sonner'
import { db, logActivity } from '@/database/db'
import { useAppStore } from '@/store/useAppStore'
import { ROLE_MAP } from '@/config/roles'
import type { AdmissionApplication } from '@/types/erp'
import { PageHeader } from '@/components/common/PageHeader'
import { KpiCard } from '@/components/common/KpiCard'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDate, generateId } from '@/utils/format'

export function AdmissionsPage({ mode = 'list' }: { mode?: 'list' | 'new' | 'merit' }) {
  const navigate = useNavigate()
  const activeRole = useAppStore((s) => s.activeRole)
  const [statusFilter, setStatusFilter] = useState('all')

  const admissions = useLiveQuery(() => db.admissions.toArray(), []) || []
  const departments = useLiveQuery(() => db.departments.toArray(), []) || []
  const programs = useLiveQuery(() => db.programs.toArray(), []) || []

  const deptMap = useMemo(() => Object.fromEntries(departments.map((d) => [d.id, d])), [departments])
  const progMap = useMemo(() => Object.fromEntries(programs.map((p) => [p.id, p])), [programs])

  // New Application Form State
  const [form, setForm] = useState({
    applicantName: '',
    email: '',
    phone: '',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    dob: '2008-05-15',
    guardianName: '',
    guardianPhone: '',
    departmentId: 'dept-cse',
    programId: 'prog-be-cse',
    quota: 'Government' as 'Government' | 'Management' | 'Sports' | 'Lateral',
    marksObtained: 540,
    maxMarks: 600,
    previousInstitution: 'Govt. Model Higher Secondary School',
    hostelRequired: false,
    transportRequired: false,
  })

  const handleConfirmAdmission = async (app: AdmissionApplication) => {
    try {
      const now = new Date().toISOString()
      const stuCount = await db.students.count()
      const seq = stuCount + 1
      const dept = deptMap[app.departmentId]
      const newStudentId = generateId('stu')
      const admNo = `POEAGE-2026-${String(seq).padStart(4, '0')}`
      const regNo = `26${(dept?.code || 'GEN').slice(0, 3)}${String(seq).padStart(3, '0')}`

      const section = await db.sections.where('departmentId').equals(app.departmentId).first()

      await db.transaction('rw', [db.students, db.admissions, db.feeDemands, db.activityLogs], async () => {
        await db.students.add({
          id: newStudentId,
          createdAt: now,
          updatedAt: now,
          createdBy: ROLE_MAP[activeRole].demoUserName,
          updatedBy: ROLE_MAP[activeRole].demoUserName,
          admissionNumber: admNo,
          registerNumber: regNo,
          firstName: app.applicantName.split(' ')[0] || app.applicantName,
          lastName: app.applicantName.split(' ').slice(1).join(' ') || '',
          fullName: app.applicantName,
          gender: app.gender,
          dob: app.dob,
          email: app.email,
          phone: app.phone,
          address: app.address,
          city: app.district,
          state: app.state,
          pincode: app.pincode,
          guardianName: app.guardianName,
          guardianRelation: app.guardianRelation,
          guardianPhone: app.guardianPhone,
          campusId: app.campusId,
          departmentId: app.departmentId,
          programId: app.programId,
          regulationId: 'reg-2023',
          batch: '2026-2030',
          currentSemester: 1,
          sectionId: section?.id || 'sec-01',
          admissionQuota: app.quota,
          admissionDate: now.slice(0, 10),
          attendancePct: 100,
          cgpa: 0,
          sgpa: 0,
          activeArrears: 0,
          hostelAllocated: false,
          transportAllocated: false,
          photoColor: '#193B60',
          status: 'Active',
        })

        await db.admissions.update(app.id, {
          status: 'Admission Confirmed',
          docsVerified: true,
          convertedStudentId: newStudentId,
          updatedAt: now,
        })

        // Generate initial tuition fee demand automatically
        await db.feeDemands.add({
          id: generateId('fd'),
          createdAt: now,
          updatedAt: now,
          createdBy: 'system-auto',
          updatedBy: 'system-auto',
          demandNumber: `DEM-2026-${String(Date.now()).slice(-4)}`,
          studentId: newStudentId,
          departmentId: app.departmentId,
          programId: app.programId,
          academicYearId: 'ay-2026-27',
          semester: 1,
          category: 'Tuition Fee',
          grossAmountPaise: (app.quota === 'Government' ? 35000 : 58000) * 100,
          waiverPaise: 0,
          scholarshipPaise: 0,
          paidPaise: 0,
          dueDate: '2027-01-15',
          status: 'Unpaid',
        })

        await logActivity({
          user: ROLE_MAP[activeRole].demoUserName,
          role: ROLE_MAP[activeRole].name,
          module: 'Admissions',
          action: 'Confirm Admission',
          relatedRecord: `${app.applicationNumber} → ${admNo}`,
          description: `Confirmed admission for ${app.applicantName}, created student profile ${regNo} and generated initial fee demand.`,
        })
      })

      toast.success(`Admission confirmed! Created student ${regNo} & generated tuition fee demand.`)
    } catch {
      toast.error('Failed to confirm admission.')
    }
  }

  const handleReject = async (app: AdmissionApplication) => {
    await db.admissions.update(app.id, { status: 'Rejected', rejectionReason: 'Did not meet seat cutoff criteria', updatedAt: new Date().toISOString() })
    toast.info(`Application ${app.applicationNumber} marked as Rejected.`)
  }

  const handleVerify = async (app: AdmissionApplication) => {
    await db.admissions.update(app.id, { status: 'Verified', docsVerified: true, updatedAt: new Date().toISOString() })
    toast.success(`Documents verified for ${app.applicantName}.`)
  }

  const handleCreateApplication = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.applicantName.trim() || !form.phone.trim()) {
      toast.error('Applicant name and mobile number are required.')
      return
    }
    const pct = Number(((form.marksObtained / Math.max(1, form.maxMarks)) * 100).toFixed(2))
    const appNo = `APP-2026-${String(admissions.length + 1).padStart(4, '0')}`
    const now = new Date().toISOString()
    await db.admissions.add({
      id: generateId('adm'),
      createdAt: now,
      updatedAt: now,
      createdBy: ROLE_MAP[activeRole].demoUserName,
      updatedBy: ROLE_MAP[activeRole].demoUserName,
      applicationNumber: appNo,
      applicationDate: now.slice(0, 10),
      academicYearId: 'ay-2026-27',
      campusId: deptMap[form.departmentId]?.campusId || 'camp-main',
      applicantName: form.applicantName,
      dob: form.dob,
      gender: form.gender,
      email: form.email || `${form.applicantName.toLowerCase().replace(/\s+/g, '.')}@demo.mail.in`,
      phone: form.phone,
      address: 'Salem District',
      district: 'Salem',
      state: 'Tamil Nadu',
      pincode: '636001',
      guardianName: form.guardianName || 'Guardian',
      guardianRelation: 'Father',
      guardianPhone: form.guardianPhone || form.phone,
      previousInstitution: form.previousInstitution,
      qualification: 'HSC (Class XII)',
      board: 'State Board',
      passingYear: 2026,
      marksObtained: Number(form.marksObtained),
      maxMarks: Number(form.maxMarks),
      percentage: pct,
      departmentId: form.departmentId,
      programId: form.programId,
      quota: form.quota,
      scholarshipPreference: false,
      hostelRequired: form.hostelRequired,
      transportRequired: form.transportRequired,
      docsVerified: false,
      verificationChecklist: [
        { name: '10th Mark Sheet', verified: true },
        { name: '12th Mark Sheet', verified: true },
        { name: 'Transfer Certificate', verified: false },
      ],
      status: 'Submitted',
    })
    toast.success(`Admission application ${appNo} submitted!`)
    navigate('/admissions/applications')
  }

  const filtered = useMemo(() => {
    let list = admissions
    if (mode === 'merit') {
      list = [...admissions].sort((a, b) => b.percentage - a.percentage)
    } else if (statusFilter !== 'all') {
      list = admissions.filter((a) => a.status === statusFilter)
    }
    return list
  }, [admissions, statusFilter, mode])

  const columns: ColumnDef<AdmissionApplication, any>[] = [
    { accessorKey: 'applicationNumber', header: 'App ID', cell: (i) => <span className="font-numeric font-medium">{i.getValue()}</span> },
    { accessorKey: 'applicantName', header: 'Applicant', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { id: 'dept', header: 'Dept', cell: ({ row }) => deptMap[row.original.departmentId]?.shortName || '-' },
    { id: 'prog', header: 'Program', cell: ({ row }) => progMap[row.original.programId]?.code || '-' },
    { accessorKey: 'percentage', header: 'Score %', cell: (i) => <span className="font-numeric font-semibold">{i.getValue()}%</span> },
    { accessorKey: 'quota', header: 'Quota' },
    { accessorKey: 'applicationDate', header: 'Date', cell: (i) => formatDate(i.getValue()) },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => {
        const app = row.original
        if (app.status === 'Admission Confirmed') {
          return (
            <Link to={`/students/${app.convertedStudentId || ''}`} className="text-[11px] font-medium text-emerald-600 hover:underline">
              Enrolled
            </Link>
          )
        }
        return (
          <div className="flex items-center gap-1">
            {!app.docsVerified && app.status !== 'Rejected' && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleVerify(app) }}
                title="Verify Documents"
                className="rounded p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
              >
                <FileCheck className="h-3.5 w-3.5" />
              </button>
            )}
            {app.status !== 'Rejected' && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleConfirmAdmission(app) }}
                title="Confirm Admission & Enroll Student"
                className="rounded p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </button>
            )}
            {app.status !== 'Rejected' && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleReject(app) }}
                title="Reject Application"
                className="rounded p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                <XCircle className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )
      },
    },
  ]

  if (mode === 'new') {
    return (
      <div className="space-y-4">
        <PageHeader title="New Admission Application" subtitle="Register a new student admission enquiry & application" />
        <form onSubmit={handleCreateApplication} className="erp-card p-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Applicant Full Name *</label>
            <input required value={form.applicantName} onChange={(e) => setForm({ ...form, applicantName: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs" placeholder="e.g. Arun Kumar S" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Mobile Number *</label>
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs" placeholder="+91 9876543210" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs" placeholder="student@demo.mail.in" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Gender</label>
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as any })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs">
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Department</label>
            <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs">
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Preferred Program</label>
            <select value={form.programId} onChange={(e) => setForm({ ...form, programId: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs">
              {programs.map((p) => <option key={p.id} value={p.id}>{p.degreeType} {p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Admission Quota</label>
            <select value={form.quota} onChange={(e) => setForm({ ...form, quota: e.target.value as any })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs">
              <option>Government</option><option>Management</option><option>Sports</option><option>Lateral</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Marks Obtained</label>
            <input type="number" min={0} max={form.maxMarks} value={form.marksObtained} onChange={(e) => setForm({ ...form, marksObtained: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs font-numeric" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Maximum Marks</label>
            <input type="number" min={100} value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs font-numeric" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Guardian Name</label>
            <input value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Guardian Phone</label>
            <input value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs" />
          </div>
          <div className="flex items-end gap-4 pb-1">
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={form.hostelRequired} onChange={(e) => setForm({ ...form, hostelRequired: e.target.checked })} /> Hostel Required</label>
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={form.transportRequired} onChange={(e) => setForm({ ...form, transportRequired: e.target.checked })} /> Transport</label>
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-between border-t border-[var(--border)] pt-4">
            <span className="text-xs text-[var(--text-secondary)]">Calculated Percentage: <strong className="font-numeric text-[var(--text-primary)]">{((form.marksObtained / Math.max(1, form.maxMarks)) * 100).toFixed(2)}%</strong></span>
            <div className="flex gap-2">
              <button type="button" onClick={() => navigate('/admissions/applications')} className="rounded-lg border border-[var(--border)] px-4 py-2 text-xs font-medium cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#193B60] px-4 py-2 text-xs font-medium text-white hover:bg-[#1e4a79] cursor-pointer">Submit Application</button>
            </div>
          </div>
        </form>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'merit' ? 'Merit List & Counselling Ranking' : 'Admission Management'}
        subtitle="Manage enquiries, document verification, seat allocation, and one-click enrollment"
        actions={
          <Link to="/admissions/applications/new" className="inline-flex items-center gap-1.5 rounded-lg bg-[#193B60] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1e4a79]">
            <Plus className="h-3.5 w-3.5" /> New Application
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard title="Total Applications" value={admissions.length} icon={FileCheck} tone="navy" />
        <KpiCard title="Verified" value={admissions.filter((a) => a.docsVerified).length} icon={CheckCircle2} tone="blue" />
        <KpiCard title="Confirmed & Enrolled" value={admissions.filter((a) => a.status === 'Admission Confirmed').length} icon={CheckCircle2} tone="emerald" />
        <KpiCard title="Pending Review" value={admissions.filter((a) => ['Submitted', 'Under Review', 'Documents Pending'].includes(a.status)).length} icon={XCircle} tone="amber" />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search by applicant, ID, quota..."
        exportFilename="poeage-admissions"
        toolbarExtra={
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs">
            <option value="all">All Statuses</option>
            {['Enquiry', 'Submitted', 'Under Review', 'Documents Pending', 'Verified', 'Shortlisted', 'Seat Offered', 'Admission Confirmed', 'Rejected', 'Waitlisted'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        }
      />
    </div>
  )
}
