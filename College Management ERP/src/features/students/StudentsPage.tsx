import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { Plus, Printer, ArrowLeft, GraduationCap, Users, Award, CreditCard } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { toast } from 'sonner'
import { db, logActivity } from '@/database/db'
import { useAppStore } from '@/store/useAppStore'
import { ROLE_MAP } from '@/config/roles'
import type { Student } from '@/types/erp'
import { PageHeader } from '@/components/common/PageHeader'
import { KpiCard } from '@/components/common/KpiCard'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { BrandLogo } from '@/components/common/BrandLogo'
import { BRAND } from '@/config/brand'
import { generateGradeSheetPDF } from '@/services/document.service'
import { formatDate, formatINRFromPaise, generateId, getInitials } from '@/utils/format'

export function StudentsPage({ mode = 'list' }: { mode?: 'list' | 'new' | 'id-cards' | 'promotion' | 'alumni' }) {
  const navigate = useNavigate()
  const activeRole = useAppStore((s) => s.activeRole)
  const [deptFilter, setDeptFilter] = useState('all')
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([])

  const students = useLiveQuery(() => db.students.toArray(), []) || []
  const departments = useLiveQuery(() => db.departments.toArray(), []) || []
  const programs = useLiveQuery(() => db.programs.toArray(), []) || []

  const deptMap = useMemo(() => Object.fromEntries(departments.map((d) => [d.id, d])), [departments])
  const progMap = useMemo(() => Object.fromEntries(programs.map((p) => [p.id, p])), [programs])

  const [form, setForm] = useState({
    fullName: '',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    phone: '',
    email: '',
    departmentId: 'dept-cse',
    programId: 'prog-be-cse',
    batch: '2026-2030',
    currentSemester: 1,
    guardianName: '',
    guardianPhone: '',
    quota: 'Government' as 'Government' | 'Management' | 'Sports' | 'Lateral',
  })

  const filtered = useMemo(() => {
    let list = students
    if (mode === 'alumni') list = students.filter((s) => s.status === 'Graduated' || s.status === 'Alumni')
    if (deptFilter !== 'all') list = list.filter((s) => s.departmentId === deptFilter)
    return list
  }, [students, deptFilter, mode])

  const handleBulkPromote = async (fromSem: number) => {
    const eligible = students.filter((s) => s.status === 'Active' && s.currentSemester === fromSem && s.activeArrears <= 3)
    if (eligible.length === 0) {
      toast.info(`No eligible students found in Semester ${fromSem}.`)
      return
    }
    await db.transaction('rw', [db.students, db.activityLogs], async () => {
      for (const s of eligible) {
        const isGrad = s.currentSemester >= 8
        await db.students.update(s.id, {
          currentSemester: isGrad ? 8 : s.currentSemester + 1,
          status: isGrad ? 'Graduated' : 'Active',
          updatedAt: new Date().toISOString(),
        })
      }
      await logActivity({
        user: ROLE_MAP[activeRole].demoUserName,
        role: ROLE_MAP[activeRole].name,
        module: 'Students',
        action: 'Bulk Promotion',
        relatedRecord: `Semester ${fromSem}`,
        description: `Promoted ${eligible.length} eligible students from Semester ${fromSem}.`,
      })
    })
    toast.success(`Promoted ${eligible.length} eligible students from Semester ${fromSem}!`)
  }

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.fullName.trim()) return toast.error('Student name is required.')
    const seq = students.length + 1
    const dept = deptMap[form.departmentId]
    const now = new Date().toISOString()
    const id = generateId('stu')
    const reg = `26${(dept?.code || 'GEN').slice(0, 3)}${String(seq).padStart(3, '0')}`
    await db.students.add({
      id,
      createdAt: now,
      updatedAt: now,
      createdBy: ROLE_MAP[activeRole].demoUserName,
      updatedBy: ROLE_MAP[activeRole].demoUserName,
      admissionNumber: `POEAGE-2026-${String(seq).padStart(4, '0')}`,
      registerNumber: reg,
      firstName: form.fullName.split(' ')[0],
      lastName: form.fullName.split(' ').slice(1).join(' ') || '',
      fullName: form.fullName,
      gender: form.gender,
      dob: '2006-06-15',
      email: form.email || `${reg.toLowerCase()}@poeage-its.demo.edu.in`,
      phone: form.phone || '+91 9876543210',
      address: 'Salem',
      city: 'Salem',
      state: 'Tamil Nadu',
      pincode: '636001',
      guardianName: form.guardianName || 'Guardian',
      guardianRelation: 'Father',
      guardianPhone: form.guardianPhone || '+91 9876543211',
      campusId: dept?.campusId || 'camp-main',
      departmentId: form.departmentId,
      programId: form.programId,
      regulationId: 'reg-2023',
      batch: form.batch,
      currentSemester: form.currentSemester,
      sectionId: 'sec-01',
      admissionQuota: form.quota,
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
    toast.success(`Student ${form.fullName} (${reg}) added successfully!`)
    navigate(`/students/${id}`)
  }

  const columns: ColumnDef<Student, any>[] = [
    {
      accessorKey: 'fullName',
      header: 'Student',
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
            style={{ backgroundColor: row.original.photoColor }}
          >
            {getInitials(row.original.fullName)}
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{row.original.fullName}</p>
            <p className="font-numeric text-[10px] text-[var(--text-secondary)]">{row.original.admissionNumber}</p>
          </div>
        </div>
      ),
    },
    { accessorKey: 'registerNumber', header: 'Reg No', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { id: 'dept', header: 'Dept', cell: ({ row }) => deptMap[row.original.departmentId]?.shortName || '-' },
    { accessorKey: 'batch', header: 'Batch', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { accessorKey: 'currentSemester', header: 'Sem', cell: (i) => <span className="font-numeric">Sem {i.getValue()}</span> },
    {
      accessorKey: 'attendancePct',
      header: 'Attendance',
      cell: (i) => {
        const v = Number(i.getValue())
        return <span className={`font-numeric font-semibold ${v < 75 ? 'text-rose-600' : 'text-emerald-600'}`}>{v.toFixed(1)}%</span>
      },
    },
    { accessorKey: 'cgpa', header: 'CGPA', cell: (i) => <span className="font-numeric font-semibold">{Number(i.getValue()).toFixed(2)}</span> },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
  ]

  if (mode === 'new') {
    return (
      <div className="space-y-4">
        <PageHeader title="Register New Student" subtitle="Direct student profile enrollment into the academic database" />
        <form onSubmit={handleAddStudent} className="erp-card p-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Full Name *</label>
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Department</label>
            <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs">
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Program</label>
            <select value={form.programId} onChange={(e) => setForm({ ...form, programId: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs">
              {programs.map((p) => <option key={p.id} value={p.id}>{p.degreeType} {p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Mobile</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Email</label>
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Semester</label>
            <select value={form.currentSemester} onChange={(e) => setForm({ ...form, currentSemester: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2 border-t border-[var(--border)] pt-4">
            <button type="button" onClick={() => navigate('/students')} className="rounded-lg border border-[var(--border)] px-4 py-2 text-xs font-medium cursor-pointer">Cancel</button>
            <button type="submit" className="rounded-lg bg-[#193B60] px-4 py-2 text-xs font-medium text-white cursor-pointer">Save Student</button>
          </div>
        </form>
      </div>
    )
  }

  if (mode === 'id-cards') {
    const previewStudents = selectedCardIds.length
      ? students.filter((s) => selectedCardIds.includes(s.id))
      : students.slice(0, 6)
    return (
      <div className="space-y-4">
        <PageHeader
          title="Student ID Card Management"
          subtitle="Printable institution-branded ID cards with non-sensitive QR reference"
          actions={
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#193B60] px-3 py-1.5 text-xs font-medium text-white cursor-pointer">
              <Printer className="h-3.5 w-3.5" /> Print Cards
            </button>
          }
        />
        <div className="no-print erp-card p-3 flex flex-wrap gap-2 items-center text-xs">
          <span className="font-medium text-[var(--text-secondary)]">Select student to preview:</span>
          <select
            onChange={(e) => {
              const id = e.target.value
              if (id && !selectedCardIds.includes(id)) setSelectedCardIds([id, ...selectedCardIds])
            }}
            className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs"
            defaultValue=""
          >
            <option value="">+ Add student card...</option>
            {students.slice(0, 60).map((s) => (
              <option key={s.id} value={s.id}>{s.registerNumber} — {s.fullName}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {previewStudents.map((s) => (
            <div key={s.id} className="erp-card overflow-hidden border-2 border-[#193B60]/20">
              <div className="bg-[#193B60] px-4 py-2.5 text-white flex items-center gap-2.5">
                <BrandLogo size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">{BRAND.defaultInstitution.name}</p>
                  <p className="text-[10px] text-sky-200">STUDENT IDENTITY CARD • DEMO</p>
                </div>
              </div>
              <div className="p-4 flex items-center gap-4">
                <div className="flex flex-col items-center gap-2">
                  <div className="flex h-16 w-16 items-center justify-center rounded-lg text-lg font-bold text-white" style={{ backgroundColor: s.photoColor }}>
                    {getInitials(s.fullName)}
                  </div>
                  <QRCodeSVG value={`POEAGE-REF:${s.admissionNumber}`} size={52} />
                </div>
                <div className="text-xs space-y-1 min-w-0">
                  <p className="text-sm font-bold text-[var(--text-primary)] truncate">{s.fullName}</p>
                  <p className="font-numeric text-[11px] font-semibold text-indigo-600">{s.registerNumber}</p>
                  <p className="text-[var(--text-secondary)]">{deptMap[s.departmentId]?.shortName} • {progMap[s.programId]?.code}</p>
                  <p className="text-[var(--text-secondary)]">Batch: {s.batch} • Sem {s.currentSemester}</p>
                  <p className="text-[var(--text-secondary)]">Blood Group: {s.bloodGroup || 'N/A'}</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">Valid Thru: May 2028</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (mode === 'promotion') {
    const semCounts = [1, 2, 3, 4, 5, 6, 7, 8].map((sem) => ({
      sem,
      total: students.filter((s) => s.status === 'Active' && s.currentSemester === sem).length,
      eligible: students.filter((s) => s.status === 'Active' && s.currentSemester === sem && s.activeArrears <= 3).length,
    }))
    return (
      <div className="space-y-4">
        <PageHeader title="Student Promotion & Graduation" subtitle="Review eligibility (≤3 active arrears) and promote students to next semester" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {semCounts.map((sc) => (
            <div key={sc.sem} className="erp-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">Semester {sc.sem}</span>
                <span className="font-numeric text-xs text-[var(--text-secondary)]">{sc.total} students</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Eligible for promotion: <strong className="text-emerald-600">{sc.eligible}</strong>
              </p>
              <button
                type="button"
                disabled={sc.eligible === 0}
                onClick={() => handleBulkPromote(sc.sem)}
                className="w-full rounded-lg bg-[#193B60] py-1.5 text-xs font-medium text-white disabled:opacity-40 hover:bg-[#1e4a79] cursor-pointer"
              >
                {sc.sem === 8 ? 'Process Graduation' : `Promote to Sem ${sc.sem + 1}`}
              </button>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'alumni' ? 'Alumni Directory' : 'Student Directory'}
        subtitle={mode === 'alumni' ? 'Graduated students preserved with historical records' : 'Comprehensive student records across departments & batches'}
        actions={
          <Link to="/students/new" className="inline-flex items-center gap-1.5 rounded-lg bg-[#193B60] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1e4a79]">
            <Plus className="h-3.5 w-3.5" /> Add Student
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard title="Total Records" value={filtered.length} icon={Users} tone="navy" />
        <KpiCard title="Active Students" value={filtered.filter((s) => s.status === 'Active').length} icon={GraduationCap} tone="emerald" />
        <KpiCard title="Avg CGPA" value={(filtered.reduce((a, b) => a + b.cgpa, 0) / Math.max(1, filtered.length)).toFixed(2)} icon={Award} tone="indigo" />
        <KpiCard title="Attendance <75%" value={filtered.filter((s) => s.attendancePct < 75).length} icon={CreditCard} tone="rose" />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search student name, reg no, admission no..."
        exportFilename="poeage-students"
        onRowClick={(s) => navigate(`/students/${s.id}`)}
        toolbarExtra={
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs">
            <option value="all">All Departments</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.shortName}</option>)}
          </select>
        }
      />
    </div>
  )
}

export function StudentProfilePage() {
  const { id } = useParams()
  const [tab, setTab] = useState<'overview' | 'marks' | 'fees' | 'library'>('overview')

  const student = useLiveQuery(() => (id ? db.students.get(id) : undefined), [id])
  const dept = useLiveQuery(() => (student ? db.departments.get(student.departmentId) : undefined), [student])
  const marks = useLiveQuery(() => (id ? db.examMarks.where('studentId').equals(id).toArray() : []), [id]) || []
  const demands = useLiveQuery(() => (id ? db.feeDemands.where('studentId').equals(id).toArray() : []), [id]) || []
  const issues = useLiveQuery(() => (id ? db.bookIssues.where('memberId').equals(id).toArray() : []), [id]) || []
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) || []
  const subMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects])

  if (!student) {
    return (
      <div className="erp-card p-8 text-center">
        <p className="text-sm font-semibold">Student record not found.</p>
        <Link to="/students" className="mt-2 inline-block text-xs text-indigo-600 hover:underline">Back to Student Directory</Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link to="/students" className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Directory
        </Link>
        <button
          type="button"
          onClick={() => generateGradeSheetPDF(student, marks, subMap, dept?.name || 'Department')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#193B60] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
        >
          <Printer className="h-3.5 w-3.5" /> Download Grade Sheet PDF
        </button>
      </div>

      <div className="erp-card p-5 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-xl font-bold text-white" style={{ backgroundColor: student.photoColor }}>
          {getInitials(student.fullName)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold">{student.fullName}</h1>
            <StatusBadge status={student.status} />
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5 font-numeric">
            {student.registerNumber} • {student.admissionNumber} • {dept?.name} • Batch {student.batch} • Semester {student.currentSemester}
          </p>
        </div>
        <div className="flex gap-4 text-center">
          <div>
            <p className="font-numeric text-lg font-bold text-indigo-600">{student.cgpa.toFixed(2)}</p>
            <p className="text-[10px] text-[var(--text-secondary)]">CGPA</p>
          </div>
          <div>
            <p className={`font-numeric text-lg font-bold ${student.attendancePct < 75 ? 'text-rose-600' : 'text-emerald-600'}`}>{student.attendancePct.toFixed(1)}%</p>
            <p className="text-[10px] text-[var(--text-secondary)]">Attendance</p>
          </div>
          <div>
            <p className="font-numeric text-lg font-bold text-amber-600">{student.activeArrears}</p>
            <p className="text-[10px] text-[var(--text-secondary)]">Arrears</p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 border-b border-[var(--border)]">
        {(['overview', 'marks', 'fees', 'library'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3 py-2 text-xs font-semibold capitalize border-b-2 cursor-pointer ${tab === t ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-[var(--text-secondary)]'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="erp-card p-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          <div><span className="text-[var(--text-secondary)]">Email</span><p className="font-medium mt-0.5">{student.email}</p></div>
          <div><span className="text-[var(--text-secondary)]">Phone</span><p className="font-medium font-numeric mt-0.5">{student.phone}</p></div>
          <div><span className="text-[var(--text-secondary)]">Date of Birth</span><p className="font-medium mt-0.5">{formatDate(student.dob)}</p></div>
          <div><span className="text-[var(--text-secondary)]">Guardian</span><p className="font-medium mt-0.5">{student.guardianName} ({student.guardianRelation})</p></div>
          <div><span className="text-[var(--text-secondary)]">Guardian Phone</span><p className="font-medium font-numeric mt-0.5">{student.guardianPhone}</p></div>
          <div><span className="text-[var(--text-secondary)]">Quota</span><p className="font-medium mt-0.5">{student.admissionQuota}</p></div>
          <div><span className="text-[var(--text-secondary)]">Address</span><p className="font-medium mt-0.5">{student.address}, {student.city} - {student.pincode}</p></div>
          <div><span className="text-[var(--text-secondary)]">Hostel</span><p className="font-medium mt-0.5">{student.hostelAllocated ? 'Allocated' : 'Day Scholar'}</p></div>
          <div><span className="text-[var(--text-secondary)]">Transport</span><p className="font-medium mt-0.5">{student.transportAllocated ? 'College Bus' : 'Own Transport'}</p></div>
        </div>
      )}

      {tab === 'marks' && (
        <div className="erp-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--elevated)] text-[11px] uppercase text-[var(--text-secondary)]">
              <tr><th className="px-4 py-2">Subject</th><th className="px-4 py-2">Internal</th><th className="px-4 py-2">External</th><th className="px-4 py-2">Total</th><th className="px-4 py-2">Grade</th><th className="px-4 py-2">Result</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {marks.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2 font-medium">{subMap[m.subjectId]?.name || m.subjectId}</td>
                  <td className="px-4 py-2 font-numeric">{m.internalMarks}</td>
                  <td className="px-4 py-2 font-numeric">{m.externalMarks}</td>
                  <td className="px-4 py-2 font-numeric font-bold">{m.totalMarks}</td>
                  <td className="px-4 py-2 font-numeric font-semibold">{m.grade}</td>
                  <td className="px-4 py-2"><StatusBadge status={m.resultStatus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'fees' && (
        <div className="erp-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--elevated)] text-[11px] uppercase text-[var(--text-secondary)]">
              <tr><th className="px-4 py-2">Demand No</th><th className="px-4 py-2">Category</th><th className="px-4 py-2">Gross</th><th className="px-4 py-2">Paid</th><th className="px-4 py-2">Due Date</th><th className="px-4 py-2">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {demands.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-2 font-numeric">{d.demandNumber}</td>
                  <td className="px-4 py-2">{d.category}</td>
                  <td className="px-4 py-2 font-numeric">{formatINRFromPaise(d.grossAmountPaise)}</td>
                  <td className="px-4 py-2 font-numeric text-emerald-600">{formatINRFromPaise(d.paidPaise)}</td>
                  <td className="px-4 py-2">{formatDate(d.dueDate)}</td>
                  <td className="px-4 py-2"><StatusBadge status={d.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'library' && (
        <div className="erp-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--elevated)] text-[11px] uppercase text-[var(--text-secondary)]">
              <tr><th className="px-4 py-2">Book</th><th className="px-4 py-2">Accession</th><th className="px-4 py-2">Issued</th><th className="px-4 py-2">Due</th><th className="px-4 py-2">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {issues.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-[var(--text-secondary)]">No library transactions.</td></tr>
              ) : issues.map((iss) => (
                <tr key={iss.id}>
                  <td className="px-4 py-2 font-medium">{iss.bookTitle}</td>
                  <td className="px-4 py-2 font-numeric">{iss.accessionNumber}</td>
                  <td className="px-4 py-2">{formatDate(iss.issueDate)}</td>
                  <td className="px-4 py-2">{formatDate(iss.dueDate)}</td>
                  <td className="px-4 py-2"><StatusBadge status={iss.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
