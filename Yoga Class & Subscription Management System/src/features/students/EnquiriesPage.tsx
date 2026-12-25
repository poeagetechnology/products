import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { Plus, UserCheck } from 'lucide-react'
import { db, nextRef, logActivity } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { formatDate, maskPhone, todayISO, uid } from '@/utils/format'
import { PageHeader, Button, Modal, Label, Input, Select, Textarea, StatusBadge } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/tables/DataTable'
import type { Enquiry } from '@/types/models'

export default function EnquiriesPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId)
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? []
  const raw = useLiveQuery(() => db.enquiries.orderBy('createdAt').reverse().toArray(), []) ?? []
  const data = activeBranchId === 'all' ? raw : raw.filter((r) => r.branchId === activeBranchId)

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({
    studentName: '',
    phone: '',
    email: '',
    city: 'Erode',
    branchId: activeBranchId === 'all' ? 'brn-erode' : activeBranchId,
    interestedProgram: 'Beginner Yoga',
    preferredBatch: 'Morning 6:30 AM',
    experienceLevel: 'Beginner' as Enquiry['experienceLevel'],
    timePreference: 'Morning' as Enquiry['timePreference'],
    subscriptionInterest: 'Monthly Yoga Membership',
    source: 'Walk-In' as Enquiry['source'],
    assignedExecutive: 'Priya Kumar',
    nextFollowUp: todayISO(),
    notes: '',
  })

  const handleSave = async () => {
    if (!form.studentName.trim()) {
      toast.error('Please enter prospective student name.')
      return
    }
    const ref = await nextRef('enquiry', 'ENQ')
    const now = new Date().toISOString()
    await db.enquiries.put({
      id: uid(),
      ref,
      branchId: form.branchId,
      studentName: form.studentName.trim(),
      phone: form.phone.trim() || maskPhone(Date.now()),
      email: form.email.trim() || 'prospect@example.com',
      city: form.city,
      interestedProgram: form.interestedProgram,
      preferredBatch: form.preferredBatch,
      experienceLevel: form.experienceLevel,
      timePreference: form.timePreference,
      subscriptionInterest: form.subscriptionInterest,
      privateSessionInterest: false,
      trialRequired: true,
      trialStatus: 'Not Scheduled',
      source: form.source,
      assignedExecutive: form.assignedExecutive,
      nextFollowUp: form.nextFollowUp,
      notes: form.notes,
      status: 'New',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Demo User',
      updatedBy: 'Demo User',
    })
    await logActivity({
      userName: 'Demo User',
      module: 'Enquiries',
      recordRef: ref,
      action: 'Created',
      summary: `Registered enquiry for ${form.studentName.trim()}`,
      branchId: form.branchId,
    })
    toast.success(`Enquiry ${ref} registered`)
    setModalOpen(false)
    setForm((f) => ({ ...f, studentName: '', phone: '', email: '', notes: '' }))
  }

  const convertToStudent = async (enq: Enquiry) => {
    if (enq.status === 'Converted' || enq.convertedStudentId) {
      toast.info('This enquiry is already converted to a student.')
      return
    }
    const stuRef = await nextRef('student', 'STU')
    const stuId = uid()
    const now = new Date().toISOString()
    await db.transaction('rw', db.students, db.enquiries, async () => {
      await db.students.put({
        id: stuId,
        ref: stuRef,
        branchId: enq.branchId,
        name: enq.studentName,
        phone: enq.phone,
        email: enq.email,
        city: enq.city,
        preferredLanguage: 'English',
        category: 'New Student',
        experienceLevel: enq.experienceLevel,
        preferredClassCategory: enq.interestedProgram,
        preferredTime: enq.timePreference,
        referralSource: enq.source,
        notes: `Converted from ${enq.ref}. ${enq.notes}`.trim(),
        status: 'Active',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo User',
        updatedBy: 'Demo User',
      })
      await db.enquiries.update(enq.id, {
        status: 'Converted',
        convertedStudentId: stuId,
        updatedAt: now,
      })
    })
    toast.success(`Converted ${enq.studentName} to student ${stuRef}`)
  }

  const columns: Column<Enquiry>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'studentName', header: 'Prospective Student', accessor: (r) => r.studentName, render: (r) => <span className="font-medium">{r.studentName}</span> },
    { key: 'phone', header: 'Contact', accessor: (r) => r.phone, mono: true },
    { key: 'program', header: 'Program', accessor: (r) => r.interestedProgram },
    { key: 'batch', header: 'Preferred Batch', accessor: (r) => r.preferredBatch },
    { key: 'source', header: 'Source', accessor: (r) => r.source },
    { key: 'followUp', header: 'Next Follow-Up', accessor: (r) => r.nextFollowUp, render: (r) => formatDate(r.nextFollowUp) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      accessor: () => '',
      render: (r) =>
        r.status !== 'Converted' ? (
          <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); void convertToStudent(r) }}>
            <UserCheck className="h-3.5 w-3.5" /> Convert
          </Button>
        ) : (
          <span className="text-xs text-[var(--success)] font-medium">Converted</span>
        ),
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Student Enquiries"
        description="Track prospective yoga students from initial enquiry through trial class and enrollment conversion."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Register Enquiry
          </Button>
        }
      />

      <DataTable
        title="Student Enquiries"
        data={data}
        columns={columns}
        exportFilename="poeage-yoga-enquiries"
        filterOptions={[
          { label: 'Status', key: 'status', options: ['New', 'Contacted', 'Trial Scheduled', 'Trial Completed', 'Subscription Discussion', 'Converted', 'Lost'], getValue: (r) => r.status },
          { label: 'Source', key: 'source', options: ['Walk-In', 'Telephone', 'Website Reference', 'Social Media', 'Student Referral', 'Corporate Program'], getValue: (r) => r.source },
        ]}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register New Student Enquiry"
        subtitle="All records are fictional local demonstration entries."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save Enquiry</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Student Name *</Label>
            <Input value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} placeholder="e.g., Divya Sundaram" />
          </div>
          <div>
            <Label>Masked Contact Number</Label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98XXX X4321" />
          </div>
          <div>
            <Label>Example Email</Label>
            <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
          </div>
          <div>
            <Label>Preferred Branch</Label>
            <Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Interested Program</Label>
            <Select value={form.interestedProgram} onChange={(e) => setForm({ ...form, interestedProgram: e.target.value })}>
              {['Beginner Yoga', 'Hatha Yoga', 'Gentle Yoga', 'Restorative Yoga', 'Guided Meditation', 'Private Yoga', 'Family Yoga'].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Enquiry Source</Label>
            <Select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as Enquiry['source'] })}>
              {['Walk-In', 'Telephone', 'Website Reference', 'Social Media', 'Student Referral', 'Corporate Program', 'Workshop Visit', 'Other'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Next Follow-Up Date</Label>
            <Input type="date" value={form.nextFollowUp} onChange={(e) => setForm({ ...form, nextFollowUp: e.target.value })} />
          </div>
          <div>
            <Label>Assigned Executive</Label>
            <Input value={form.assignedExecutive} onChange={(e) => setForm({ ...form, assignedExecutive: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <Label>Notes</Label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="General practice interests and preferred timings..." />
          </div>
        </div>
      </Modal>
    </div>
  )
}
