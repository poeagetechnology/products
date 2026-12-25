import { Download, FileSpreadsheet, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { exportToCSV, exportToExcel, formatINRFromPaise } from '@/utils/format'
import { generateReportTablePDF } from '@/services/document.service'
import { PageHeader } from '@/components/common/PageHeader'

const REPORT_DEFS = [
  { key: 'students', title: 'Student Enrolment Report', desc: 'Complete student directory with dept, batch, attendance, and CGPA.' },
  { key: 'admissions', title: 'Admission Pipeline Report', desc: 'Application statuses, quotas, scores, and verification summary.' },
  { key: 'attendance', title: 'Attendance Shortage Report', desc: 'Active students currently below the 75% attendance threshold.' },
  { key: 'fees', title: 'Fee Demand & Collection Report', desc: 'Student-level fee demands, paid totals, and due status.' },
  { key: 'faculty', title: 'Faculty Workload Report', desc: 'Faculty designations, qualifications, and weekly teaching hours.' },
  { key: 'library', title: 'Library Circulation Report', desc: 'Active, returned, and overdue library book issues with fines.' },
  { key: 'placements', title: 'Placement Outcomes Report', desc: 'Student applications, selection stages, and offered CTC.' },
  { key: 'research', title: 'Research & Funding Report', desc: 'Funded projects, principal investigators, and sanctioned amounts.' },
]

export function ReportsPage() {
  const fetchRows = async (key: string): Promise<Record<string, any>[]> => {
    switch (key) {
      case 'students':
        return (await db.students.toArray()).map((s) => ({ RegNo: s.registerNumber, Name: s.fullName, Batch: s.batch, Sem: s.currentSemester, Attendance: s.attendancePct, CGPA: s.cgpa, Status: s.status }))
      case 'admissions':
        return (await db.admissions.toArray()).map((a) => ({ AppNo: a.applicationNumber, Name: a.applicantName, Quota: a.quota, Score: a.percentage, Date: a.applicationDate, Status: a.status }))
      case 'attendance':
        return (await db.students.filter((s) => s.attendancePct < 75).toArray()).map((s) => ({ RegNo: s.registerNumber, Name: s.fullName, Sem: s.currentSemester, Attendance: s.attendancePct }))
      case 'fees':
        return (await db.feeDemands.limit(500).toArray()).map((d) => ({ DemandNo: d.demandNumber, Category: d.category, Gross: formatINRFromPaise(d.grossAmountPaise), Paid: formatINRFromPaise(d.paidPaise), Status: d.status }))
      case 'faculty':
        return (await db.faculty.toArray()).map((f) => ({ EmpID: f.employeeId, Name: f.fullName, Designation: f.designation, Qualification: f.qualification, Hours: f.weeklyHours }))
      case 'library':
        return (await db.bookIssues.toArray()).map((i) => ({ AccNo: i.accessionNumber, Book: i.bookTitle, Member: i.memberName, DueDate: i.dueDate, Status: i.status }))
      case 'placements':
        return (await db.placementApplications.toArray()).map((p) => ({ Student: p.studentName, CGPA: p.cgpa, Stage: p.stage, CTC: p.offeredCtcLakhs || '-', Status: p.status }))
      default:
        return (await db.researchProjects.toArray()).map((r) => ({ Code: r.projectCode, Title: r.title, PI: r.piName, Agency: r.fundingAgency, Amount: r.sanctionedAmountRupees, Status: r.status }))
    }
  }

  const handleExport = async (key: string, title: string, format: 'csv' | 'xlsx' | 'pdf') => {
    const rows = await fetchRows(key)
    if (rows.length === 0) return toast.info('No records available to export.')
    if (format === 'csv') exportToCSV(`poeage-${key}-report`, rows)
    else if (format === 'xlsx') exportToExcel(`poeage-${key}-report`, rows)
    else {
      const headers = Object.keys(rows[0])
      const body = rows.slice(0, 100).map((r) => headers.map((h) => String(r[h] ?? '')))
      generateReportTablePDF(title, headers, body, `poeage-${key}-report`)
    }
    toast.success(`Exported ${title} as ${format.toUpperCase()}.`)
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Institutional Report Centre" subtitle="Generate downloadable CSV, Excel, and PDF reports directly from live IndexedDB data" />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {REPORT_DEFS.map((r) => (
          <div key={r.key} className="erp-card p-4 flex flex-col justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold">{r.title}</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{r.desc}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => handleExport(r.key, r.title, 'csv')} className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--elevated)] cursor-pointer"><Download className="h-3 w-3" /> CSV</button>
              <button type="button" onClick={() => handleExport(r.key, r.title, 'xlsx')} className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--elevated)] cursor-pointer"><FileSpreadsheet className="h-3 w-3" /> Excel</button>
              <button type="button" onClick={() => handleExport(r.key, r.title, 'pdf')} className="inline-flex items-center gap-1 rounded-lg bg-[#193B60] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#1e4a79] cursor-pointer"><Printer className="h-3 w-3" /> PDF</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
