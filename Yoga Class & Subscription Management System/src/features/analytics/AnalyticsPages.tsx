import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { Download, FileSpreadsheet, FileText } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { db } from '@/database/db'
import { downloadCSV, formatINR } from '@/utils/format'
import { exportTableToExcel, exportTableToPDF } from '@/utils/exports'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, StatCard, Button } from '@/components/ui/primitives'

export function StudentAnalyticsPage() {
  const students = useLiveQuery(() => db.students.toArray(), []) ?? []
  const data = useMemo(() => {
    const map = new Map<string, number>()
    students.forEach((s) => map.set(s.category, (map.get(s.category) ?? 0) + 1))
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }))
  }, [students])

  return (
    <div className="space-y-5">
      <PageHeader title="Student Analytics" description="Student-level engagement and category distribution (non-medical business metrics)." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Students" value={students.length} />
        <StatCard label="Active Students" value={students.filter((s) => s.status === 'Active').length} accent="eucalyptus" />
        <StatCard label="Morning Preference" value={students.filter((s) => s.preferredTime === 'Morning').length} accent="sandstone" />
      </div>
      <Card>
        <CardHeader><CardTitle>Students by Category</CardTitle></CardHeader>
        <CardContent className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
              <Bar dataKey="count" fill="#557764" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}

export function SubscriptionAnalyticsPage() {
  const subs = useLiveQuery(() => db.subscriptions.toArray(), []) ?? []
  const byStatus = useMemo(() => {
    const map = new Map<string, number>()
    subs.forEach((s) => map.set(s.status, (map.get(s.status) ?? 0) + 1))
    return Array.from(map.entries()).map(([status, count]) => ({ status, count }))
  }, [subs])

  return (
    <div className="space-y-5">
      <PageHeader title="Subscription Analytics" description="Active, frozen, expired, and scheduled subscription distribution." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Terms" value={subs.length} />
        <StatCard label="Active" value={subs.filter((s) => s.status === 'Active').length} accent="eucalyptus" />
        <StatCard label="Frozen" value={subs.filter((s) => s.status === 'Frozen').length} accent="info" />
        <StatCard label="Expired" value={subs.filter((s) => s.status === 'Expired').length} accent="terracotta" />
      </div>
      <Card>
        <CardHeader><CardTitle>Subscriptions by Lifecycle Status</CardTitle></CardHeader>
        <CardContent className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byStatus}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="status" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
              <Bar dataKey="count" fill="#77988A" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}

export function ClassPerformancePage() {
  const occs = useLiveQuery(() => db.classOccurrences.toArray(), []) ?? []
  const byCat = useMemo(() => {
    const map = new Map<string, { reserved: number; capacity: number }>()
    occs.filter((o) => o.status !== 'Cancelled').forEach((o) => {
      const prev = map.get(o.category) ?? { reserved: 0, capacity: 0 }
      map.set(o.category, { reserved: prev.reserved + o.reservedCount, capacity: prev.capacity + o.capacity })
    })
    return Array.from(map.entries()).map(([category, v]) => ({
      category,
      fillRate: v.capacity > 0 ? Math.round((v.reserved / v.capacity) * 100) : 0,
    }))
  }, [occs])

  return (
    <div className="space-y-5">
      <PageHeader title="Class Performance & Occupancy" description="Capacity utilization across class categories." />
      <Card>
        <CardHeader><CardTitle>Fill Rate (%) by Class Category</CardTitle></CardHeader>
        <CardContent className="h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byCat}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="category" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
              <Bar dataKey="fillRate" name="Fill Rate %" fill="#BD8067" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}

export function InstructorPerformancePage() {
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? []
  const comp = useLiveQuery(() => db.instructorCompensation.toArray(), []) ?? []
  const occs = useLiveQuery(() => db.classOccurrences.toArray(), []) ?? []

  const chartData = useMemo(() => {
    return instructors.slice(0, 8).map((i) => ({
      name: i.name.split(' ')[0],
      classes: occs.filter((o) => o.instructorId === i.id && o.status !== 'Cancelled').length,
      compensation: Math.round(comp.filter((c) => c.instructorId === i.id).reduce((s, c) => s + c.amountPaise, 0) / 100),
    }))
  }, [instructors, occs, comp])

  return (
    <div className="space-y-5">
      <PageHeader title="Instructor Performance & Workload" description="Operational teaching load and compensation summaries (no health-outcome scoring)." />
      <Card>
        <CardHeader><CardTitle>Scheduled Classes by Instructor</CardTitle></CardHeader>
        <CardContent className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
              <Bar dataKey="classes" name="Classes" fill="#304B40" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}

export function ReportsCentrePage() {
  const exportReport = async (key: string, formatType: 'pdf' | 'excel' | 'csv') => {
    let title = ''
    let headers: string[] = []
    let rows: (string | number)[][] = []

    if (key === 'students') {
      title = 'Student Directory Report'
      headers = ['Ref', 'Name', 'City', 'Category', 'Preferred Time', 'Status']
      const items = await db.students.toArray()
      rows = items.map((r) => [r.ref, r.name, r.city, r.category, r.preferredTime, r.status])
    } else if (key === 'subscriptions') {
      title = 'Active Subscriptions Report'
      headers = ['Ref', 'Student', 'Plan', 'Activation', 'Expiry', 'Status']
      const items = await db.subscriptions.toArray()
      rows = items.map((r) => [r.ref, r.studentName, r.planSnapshot.name, r.activationDate, r.expiryDate, r.status])
    } else if (key === 'invoices') {
      title = 'Subscription Invoice Register'
      headers = ['Ref', 'Party', 'Type', 'Issue Date', 'Total', 'Paid', 'Status']
      const items = await db.invoices.toArray()
      rows = items.map((r) => [r.ref, r.partyName, r.invoiceType, r.issueDate, formatINR(r.grandTotalPaise), formatINR(r.paidPaise), r.status])
    } else if (key === 'attendance') {
      title = 'Class Attendance Report'
      headers = ['Ref', 'Student', 'Date', 'Attendance Status', 'Credit Redeemed']
      const items = await db.classAttendance.toArray()
      rows = items.map((r) => [r.ref, r.studentName, r.date, r.attendanceStatus, r.creditRedeemed ? 'Yes' : 'No'])
    } else if (key === 'instructors') {
      title = 'Instructor Directory & Compensation Report'
      headers = ['Ref', 'Instructor', 'Category', 'Employment', 'Class Fee', 'Status']
      const items = await db.instructors.toArray()
      rows = items.map((r) => [r.ref, r.name, r.category, r.employmentType, formatINR(r.classFeePaise), r.status])
    } else {
      title = 'Retail Inventory & Low Stock Report'
      headers = ['SKU', 'Product', 'Category', 'Stock Qty', 'Min Stock', 'Retail Price', 'Status']
      const items = await db.products.toArray()
      rows = items.map((r) => [r.sku, r.name, r.category, r.stockQty, r.minStock, formatINR(r.retailPricePaise), r.status])
    }

    const filename = `poeage-yoga-${key}-report`
    if (formatType === 'csv') downloadCSV(filename, headers, rows)
    else if (formatType === 'excel') await exportTableToExcel({ sheetName: key, title, filename, headers, rows })
    else exportTableToPDF({ title, filename, headers, rows: rows.slice(0, 120) })

    toast.success(`${title} exported as ${formatType.toUpperCase()}`)
  }

  const catalog = [
    { key: 'students', group: 'Student Reports', name: 'Student Directory & Engagement', desc: 'Complete fictional student roster, preferences, and categories.' },
    { key: 'subscriptions', group: 'Subscription Reports', name: 'Active, Renewals & Expired Subscriptions', desc: 'Term dates, plan snapshots, and payment statuses.' },
    { key: 'attendance', group: 'Class Reports', name: 'Class Attendance & Credit Redemption', desc: 'Daily, weekly, and monthly attendance outcome log.' },
    { key: 'instructors', group: 'Instructor Reports', name: 'Instructor Schedule & Fees', desc: 'Instructor categories, employment, and illustrative class fees.' },
    { key: 'invoices', group: 'Financial Reports', name: 'Subscription Invoice & Collections Register', desc: 'All issued demo invoices, collections, and statuses.' },
    { key: 'inventory', group: 'Inventory Reports', name: 'Retail Products & Low Stock Summary', desc: 'Current stock quantities, reorder thresholds, and pricing.' },
  ]

  return (
    <div className="space-y-5">
      <PageHeader title="Reports & Analytics Centre" description="Generate branded PDF, Excel, and CSV exports directly from persistent local browser data." />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {catalog.map((rep) => (
          <Card key={rep.key} className="flex flex-col justify-between">
            <CardHeader className="pb-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--primary)]">{rep.group}</p>
                <CardTitle className="mt-1">{rep.name}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-[var(--text-secondary)]">{rep.desc}</p>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="outline" onClick={() => exportReport(rep.key, 'pdf')}><FileText className="h-3.5 w-3.5" /> PDF</Button>
                <Button size="sm" variant="outline" onClick={() => exportReport(rep.key, 'excel')}><FileSpreadsheet className="h-3.5 w-3.5" /> Excel</Button>
                <Button size="sm" variant="outline" onClick={() => exportReport(rep.key, 'csv')}><Download className="h-3.5 w-3.5" /> CSV</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
