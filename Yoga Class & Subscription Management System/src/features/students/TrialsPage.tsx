import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { Plus, CheckCircle2 } from 'lucide-react'
import { db, nextRef } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { formatDate, formatINR, formatTime12h, maskPhone, todayISO, uid } from '@/utils/format'
import { PageHeader, Button, Modal, Label, Input, Select, StatusBadge } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/tables/DataTable'
import type { TrialRegistration } from '@/types/models'

export default function TrialsPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId)
  const raw = useLiveQuery(() => db.trialRegistrations.toArray(), []) ?? []
  const occs = useLiveQuery(() => db.classOccurrences.toArray(), []) ?? []
  const data = activeBranchId === 'all' ? raw : raw.filter((r) => r.branchId === activeBranchId)

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    studentName: '',
    phone: '',
    trialType: 'Group Yoga Trial' as TrialRegistration['trialType'],
    classOccurrenceId: '',
    feeRupees: '0',
    notes: '',
  })

  const openOccs = occs.filter((c) => c.status !== 'Cancelled' && c.reservedCount < c.capacity).slice(0, 30)

  const handleCreate = async () => {
    const occ = openOccs.find((o) => o.id === form.classOccurrenceId) ?? openOccs[0]
    if (!form.studentName.trim() || !occ) {
      toast.error('Please enter student name and select an available class.')
      return
    }
    const ref = await nextRef('trial', 'TRL')
    const now = new Date().toISOString()
    await db.transaction('rw', db.trialRegistrations, db.classOccurrences, async () => {
      await db.trialRegistrations.put({
        id: uid(),
        ref,
        branchId: occ.branchId,
        studentName: form.studentName.trim(),
        phone: form.phone.trim() || maskPhone(Date.now()),
        classOccurrenceId: occ.id,
        className: occ.className,
        trialType: form.trialType,
        scheduledDate: occ.date,
        startTime: occ.startTime,
        instructorId: occ.instructorId,
        feePaise: Math.round(Number(form.feeRupees || 0) * 100),
        notes: form.notes,
        status: 'Scheduled',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo User',
        updatedBy: 'Demo User',
      })
      await db.classOccurrences.update(occ.id, {
        reservedCount: Math.min(occ.capacity, occ.reservedCount + 1),
      })
    })
    toast.success(`Trial class ${ref} scheduled (seat reserved)`)
    setOpen(false)
    setForm({ studentName: '', phone: '', trialType: 'Group Yoga Trial', classOccurrenceId: '', feeRupees: '0', notes: '' })
  }

  const markAttended = async (row: TrialRegistration) => {
    await db.trialRegistrations.update(row.id, { status: 'Attended', updatedAt: new Date().toISOString() })
    toast.success(`${row.studentName} marked Attended`)
  }

  const columns: Column<TrialRegistration>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'studentName', header: 'Student', accessor: (r) => r.studentName, render: (r) => <span className="font-medium">{r.studentName}</span> },
    { key: 'trialType', header: 'Trial Type', accessor: (r) => r.trialType },
    { key: 'className', header: 'Class', accessor: (r) => r.className },
    { key: 'date', header: 'Scheduled', accessor: (r) => r.scheduledDate, render: (r) => `${formatDate(r.scheduledDate)} ${formatTime12h(r.startTime)}` },
    { key: 'fee', header: 'Fee', accessor: (r) => r.feePaise, render: (r) => r.feePaise === 0 ? 'Complimentary' : formatINR(r.feePaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      accessor: () => '',
      render: (r) =>
        r.status === 'Scheduled' || r.status === 'Reserved' ? (
          <Button size="sm" variant="outline" onClick={() => markAttended(r)}>
            <CheckCircle2 className="h-3.5 w-3.5" /> Mark Attended
          </Button>
        ) : null,
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trial Class Management"
        description={`Schedule introductory trials respecting class seat capacity (${todayISO()}).`}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Schedule Trial
          </Button>
        }
      />

      <DataTable
        title="Trial Registrations"
        data={data}
        columns={columns}
        exportFilename="poeage-yoga-trials"
        filterOptions={[
          { label: 'Status', key: 'status', options: ['Scheduled', 'Reserved', 'Checked In', 'Attended', 'Follow-Up Required', 'Converted', 'Cancelled', 'No-Show'], getValue: (r) => r.status },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Schedule Trial Class"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Schedule Trial</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <Label>Prospective Student Name *</Label>
            <Input value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} />
          </div>
          <div>
            <Label>Trial Type</Label>
            <Select value={form.trialType} onChange={(e) => setForm({ ...form, trialType: e.target.value as TrialRegistration['trialType'] })}>
              {['Group Yoga Trial', 'Beginner Orientation', 'Meditation Introduction', 'Private Introductory Session', 'Studio Visit'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Select Available Class Occurrence</Label>
            <Select value={form.classOccurrenceId} onChange={(e) => setForm({ ...form, classOccurrenceId: e.target.value })}>
              {openOccs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.className} — {formatDate(o.date)} {formatTime12h(o.startTime)} ({o.capacity - o.reservedCount} open)
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Trial Fee (₹, illustrative)</Label>
            <Input type="number" min="0" value={form.feeRupees} onChange={(e) => setForm({ ...form, feeRupees: e.target.value })} />
          </div>
        </div>
      </Modal>
    </div>
  )
}
