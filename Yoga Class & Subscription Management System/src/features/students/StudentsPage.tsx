import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { db, nextRef, logActivity } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { formatDate, formatINR, maskPhone, uid } from '@/utils/format'
import { invoiceOutstandingPaise } from '@/domain/calculations'
import { PageHeader, Button, Modal, Label, Input, Select, Textarea, StatusBadge } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/tables/DataTable'
import type { Student, StudentCategory } from '@/types/models'

export default function StudentsPage() {
  const navigate = useNavigate()
  const activeBranchId = useAppStore((s) => s.activeBranchId)

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? []
  const studentsRaw = useLiveQuery(() => db.students.toArray(), []) ?? []
  const subs = useLiveQuery(() => db.subscriptions.toArray(), []) ?? []
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? []

  const students = activeBranchId === 'all' ? studentsRaw : studentsRaw.filter((s) => s.branchId === activeBranchId)

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    city: 'Erode',
    branchId: activeBranchId === 'all' ? 'brn-erode' : activeBranchId,
    preferredLanguage: 'English' as Student['preferredLanguage'],
    category: 'New Student' as StudentCategory,
    experienceLevel: 'Beginner' as Student['experienceLevel'],
    preferredClassCategory: 'Beginner Yoga',
    preferredTime: 'Morning' as Student['preferredTime'],
    notes: '',
  })

  const handleAdd = async () => {
    if (!form.name.trim()) {
      toast.error('Student name is required.')
      return
    }
    const ref = await nextRef('student', 'STU')
    const id = uid()
    const now = new Date().toISOString()
    await db.students.put({
      id,
      ref,
      branchId: form.branchId,
      name: form.name.trim(),
      phone: form.phone.trim() || maskPhone(Date.now()),
      email: form.email.trim() || `${form.name.trim().toLowerCase().replace(/\s+/g, '.')}@example.com`,
      city: form.city,
      preferredLanguage: form.preferredLanguage,
      category: form.category,
      experienceLevel: form.experienceLevel,
      preferredClassCategory: form.preferredClassCategory,
      preferredTime: form.preferredTime,
      referralSource: 'Walk-In',
      notes: form.notes,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Demo User',
      updatedBy: 'Demo User',
    })
    await logActivity({
      userName: 'Demo User',
      module: 'Students',
      recordRef: ref,
      action: 'Created',
      summary: `Registered student ${form.name.trim()}`,
      branchId: form.branchId,
    })
    toast.success(`Student ${ref} created`)
    setOpen(false)
    setForm((f) => ({ ...f, name: '', phone: '', email: '', notes: '' }))
  }

  const getActiveSub = (stuId: string) =>
    subs.find((s) => s.studentId === stuId && s.status === 'Active') ?? subs.find((s) => s.studentId === stuId)

  const getBalance = (stuId: string) =>
    invoices.filter((inv) => inv.studentId === stuId).reduce((sum, inv) => sum + invoiceOutstandingPaise(inv), 0)

  const branchName = (id: string) => branches.find((b) => b.id === id)?.city ?? '—'

  const columns: Column<Student>[] = [
    { key: 'ref', header: 'Student ID', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Name', accessor: (r) => r.name, render: (r) => <span className="font-medium text-[var(--primary)]">{r.name}</span> },
    { key: 'phone', header: 'Contact', accessor: (r) => r.phone, mono: true },
    { key: 'branch', header: 'Branch', accessor: (r) => branchName(r.branchId) },
    { key: 'category', header: 'Category', accessor: (r) => r.category },
    { key: 'plan', header: 'Subscription', accessor: (r) => getActiveSub(r.id)?.planSnapshot.name ?? 'None' },
    { key: 'expiry', header: 'Expiry', accessor: (r) => getActiveSub(r.id)?.expiryDate ?? '', render: (r) => formatDate(getActiveSub(r.id)?.expiryDate) },
    {
      key: 'credits',
      header: 'Credits',
      accessor: (r) => {
        const sub = getActiveSub(r.id)
        return sub && sub.totalCredits > 0 ? Math.max(0, sub.totalCredits - sub.usedCredits - sub.reservedCredits) : '—'
      },
    },
    {
      key: 'balance',
      header: 'Balance',
      accessor: (r) => getBalance(r.id),
      render: (r) => {
        const bal = getBalance(r.id)
        return <span className={`tabular-nums ${bal > 0 ? 'text-[var(--error)] font-medium' : 'text-[var(--text-secondary)]'}`}>{formatINR(bal)}</span>
      },
    },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Student Directory"
        description="Manage student relationships, practice preferences, subscription validity, and balances. Click any row to open the student profile."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New Student
          </Button>
        }
      />

      <DataTable
        title="Student Directory"
        data={students}
        columns={columns}
        exportFilename="poeage-yoga-students"
        onRowClick={(r) => navigate(`/students/${r.id}`)}
        filterOptions={[
          { label: 'Status', key: 'status', options: ['Active', 'Inactive', 'Frozen'], getValue: (r) => r.status },
          { label: 'Time', key: 'time', options: ['Morning', 'Evening', 'Weekend', 'Flexible'], getValue: (r) => r.preferredTime },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Register New Fictional Student"
        subtitle="Do not enter real private health or sensitive personal information."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd}>Create Student</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Student Name *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <Label>Masked Contact</Label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98XXX X1234" />
          </div>
          <div>
            <Label>Example Email</Label>
            <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="student@example.com" />
          </div>
          <div>
            <Label>Home Branch</Label>
            <Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Category</Label>
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as StudentCategory })}>
              {['Prospect', 'Trial Student', 'New Student', 'Regular Student', 'Subscription Student', 'Private Session Student', 'Workshop Participant'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Preferred Time</Label>
            <Select value={form.preferredTime} onChange={(e) => setForm({ ...form, preferredTime: e.target.value as Student['preferredTime'] })}>
              {['Morning', 'Evening', 'Weekend', 'Flexible'].map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label>General Practice Notes (Neutral)</Label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Preferred session duration, accessibility notes..." />
          </div>
        </div>
      </Modal>
    </div>
  )
}
