import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRight, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { formatDate } from '@/config/regional';
import { uid } from '@/utils/cn';
import { nextRefNumber } from '@/services/erpServices';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import type { AdmissionEnquiry } from '@/types/erp';

export function EnquiriesPage() {
  const enquiries = useLiveQuery(() => db.admissionEnquiries.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.orderBy('displayOrder').toArray(), []) ?? [];
  const campuses = useLiveQuery(() => db.campuses.toArray(), []) ?? [];
  const [view, setView] = useState<'table' | 'pipeline'>('table');
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({
    studentName: '',
    guardianName: '',
    phone: '',
    requestedGradeId: 'grade-g01',
    campusId: 'campus-main',
    source: 'Walk-in' as AdmissionEnquiry['source'],
    notes: '',
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentName.trim() || !form.guardianName.trim() || !form.phone.trim()) {
      toast.error('Please fill all required fields.');
      return;
    }
    const enqNo = await nextRefNumber('ENQ');
    const now = new Date().toISOString();
    await db.admissionEnquiries.add({
      id: uid(),
      enquiryNo: enqNo,
      enquiryDate: now.slice(0, 10),
      studentName: form.studentName.trim(),
      dateOfBirth: '2019-05-10',
      guardianName: form.guardianName.trim(),
      phone: form.phone.trim(),
      campusId: form.campusId,
      academicYearId: 'ay-2026-27',
      requestedGradeId: form.requestedGradeId,
      source: form.source,
      officerName: 'Mrs. Deepika Anand',
      nextFollowUpDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      notes: form.notes,
      status: 'New',
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Enquiry ${enqNo} registered.`);
    setOpenAdd(false);
    setForm({ studentName: '', guardianName: '', phone: '', requestedGradeId: 'grade-g01', campusId: 'campus-main', source: 'Walk-in', notes: '' });
  };

  const convertToApp = async (enq: AdmissionEnquiry) => {
    if (enq.status === 'Converted') {
      toast.info('Enquiry is already converted.');
      return;
    }
    const appNo = await nextRefNumber('APP');
    const now = new Date().toISOString();
    await db.admissionApplications.add({
      id: uid(),
      applicationNo: appNo,
      enquiryId: enq.id,
      applicationDate: now.slice(0, 10),
      studentName: enq.studentName,
      dateOfBirth: enq.dateOfBirth,
      campusId: enq.campusId,
      academicYearId: enq.academicYearId,
      requestedGradeId: enq.requestedGradeId,
      guardianName: enq.guardianName,
      relationship: 'Parent',
      phone: enq.phone,
      email: enq.email,
      address: 'Salem, Tamil Nadu',
      transportRequired: false,
      hostelRequired: false,
      documentsStatus: 'Pending',
      status: 'Submitted',
      createdAt: now,
      updatedAt: now,
    });
    await db.admissionEnquiries.update(enq.id, { status: 'Converted', updatedAt: now });
    toast.success(`Converted to Application ${appNo}.`);
  };

  const pipelineCols: AdmissionEnquiry['status'][] = ['New', 'Contacted', 'Follow-up Scheduled', 'Campus Visit Scheduled', 'Interested', 'Converted'];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Admission Enquiries"
        description="Track prospective students from initial enquiry through application conversion."
        actions={
          <>
            <Button variant={view === 'table' ? 'primary' : 'outline'} size="sm" onClick={() => setView('table')}>Table</Button>
            <Button variant={view === 'pipeline' ? 'primary' : 'outline'} size="sm" onClick={() => setView('pipeline')}>Pipeline</Button>
            <Button size="sm" onClick={() => setOpenAdd(true)}><Plus className="h-3.5 w-3.5" /> New Enquiry</Button>
          </>
        }
      />

      {view === 'table' ? (
        <DataTable
          title="Admission Enquiries"
          exportFilename="admission-enquiries"
          rows={enquiries}
          searchKeys={(r) => `${r.enquiryNo} ${r.studentName} ${r.guardianName} ${r.phone} ${r.source}`}
          columns={[
            { key: 'no', header: 'Enquiry No', sortable: true, exportValue: (r) => r.enquiryNo, render: (r) => <span className="font-mono text-xs font-semibold">{r.enquiryNo}</span> },
            { key: 'student', header: 'Prospective Student', sortable: true, exportValue: (r) => r.studentName, render: (r) => <span className="font-medium">{r.studentName}</span> },
            { key: 'guardian', header: 'Guardian', exportValue: (r) => r.guardianName, render: (r) => r.guardianName },
            { key: 'grade', header: 'Requested Class', exportValue: (r) => grades.find((g) => g.id === r.requestedGradeId)?.name ?? '—', render: (r) => grades.find((g) => g.id === r.requestedGradeId)?.name ?? '—' },
            { key: 'source', header: 'Source', exportValue: (r) => r.source, render: (r) => <span className="text-xs">{r.source}</span> },
            { key: 'followup', header: 'Next Follow-up', exportValue: (r) => r.nextFollowUpDate ?? '', render: (r) => <span className="text-xs">{formatDate(r.nextFollowUpDate)}</span> },
            { key: 'status', header: 'Status', exportValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'actions',
              header: 'Actions',
              render: (r) =>
                r.status !== 'Converted' ? (
                  <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); convertToApp(r); }}>
                    Convert <ArrowRight className="h-3 w-3" />
                  </Button>
                ) : (
                  <span className="text-xs text-[#64748B]">Converted</span>
                ),
            },
          ]}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {pipelineCols.map((col) => {
            const items = enquiries.filter((e) => e.status === col);
            return (
              <Card key={col} className="p-3 bg-[#F8FAFC] dark:bg-[#0F172A]/60">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold text-[#172033] dark:text-[#F1F5F9]">{col}</span>
                  <span className="text-[11px] font-semibold px-1.5 rounded bg-white dark:bg-[#1E293B]">{items.length}</span>
                </div>
                <div className="space-y-2">
                  {items.map((e) => (
                    <div key={e.id} className="p-2.5 rounded-lg bg-white dark:bg-[#162033] border border-[#E2E8F0] dark:border-[#334155] text-xs space-y-1">
                      <div className="font-semibold">{e.studentName}</div>
                      <div className="text-[11px] text-[#64748B]">{e.enquiryNo} · {e.source}</div>
                      {col !== 'Converted' && (
                        <button type="button" onClick={() => convertToApp(e)} className="text-[11px] font-semibold text-[#4338CA] dark:text-indigo-300 hover:underline">
                          Convert to Application →
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Register Admission Enquiry">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Student Name" required>
              <Input value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} placeholder="Fictional student name" />
            </Field>
            <Field label="Guardian Name" required>
              <Input value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} placeholder="Parent / guardian name" />
            </Field>
            <Field label="Contact Phone (Demo)" required>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="90000-XXXXX" />
            </Field>
            <Field label="Requested Class">
              <Select value={form.requestedGradeId} onChange={(e) => setForm({ ...form, requestedGradeId: e.target.value })}>
                {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </Select>
            </Field>
            <Field label="Preferred Campus">
              <Select value={form.campusId} onChange={(e) => setForm({ ...form, campusId: e.target.value })}>
                {campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Enquiry Source">
              <Select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as AdmissionEnquiry['source'] })}>
                {['Walk-in', 'Phone Enquiry', 'Website', 'Referral', 'School Event', 'Social Media', 'Other'].map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Notes">
            <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional enquiry remarks" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Save Enquiry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function FollowUpsPage() {
  const followUps = useLiveQuery(() => db.admissionFollowUps.toArray(), []) ?? [];
  const enquiries = useLiveQuery(() => db.admissionEnquiries.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Admission Follow-ups" description="Scheduled, completed, and overdue follow-up interactions." />
      <DataTable
        title="Follow-ups"
        rows={followUps}
        searchKeys={(r) => `${r.officerName} ${r.summary} ${r.status}`}
        columns={[
          { key: 'enq', header: 'Enquiry', render: (r) => enquiries.find((e) => e.id === r.enquiryId)?.studentName ?? r.enquiryId },
          { key: 'date', header: 'Date', render: (r) => formatDate(r.followUpDate) },
          { key: 'method', header: 'Method', render: (r) => r.method },
          { key: 'summary', header: 'Discussion Summary', render: (r) => <span className="text-xs">{r.summary}</span> },
          { key: 'outcome', header: 'Outcome', render: (r) => <span className="text-xs">{r.outcome}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Actions',
            render: (r) =>
              r.status !== 'Completed' ? (
                <Button size="sm" variant="outline" onClick={() => db.admissionFollowUps.update(r.id, { status: 'Completed' }).then(() => toast.success('Marked completed.'))}>
                  Complete
                </Button>
              ) : null,
          },
        ]}
      />
    </div>
  );
}

export function VisitorsPage() {
  const visitors = useLiveQuery(() => db.visitors.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', purpose: 'Admission Enquiry', personToMeet: 'Admission Officer', phone: '' });

  const addVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const now = new Date().toISOString();
    await db.visitors.add({
      id: uid(),
      visitorRef: `VIS-2026-${String(visitors.length + 1).padStart(3, '0')}`,
      campusId: 'campus-main',
      name: form.name,
      purpose: form.purpose,
      personToMeet: form.personToMeet,
      phone: form.phone,
      passNumber: `VP-${101 + visitors.length}`,
      checkInTime: now,
      status: 'Checked In',
      createdAt: now,
      updatedAt: now,
    });
    toast.success('Visitor checked in.');
    setOpen(false);
    setForm({ name: '', purpose: 'Admission Enquiry', personToMeet: 'Admission Officer', phone: '' });
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Visitor Management" description="Front office visitor register and demonstration passes." actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> Check-In Visitor</Button>} />
      <DataTable
        title="Visitor Register"
        rows={visitors}
        searchKeys={(r) => `${r.name} ${r.visitorRef} ${r.purpose} ${r.personToMeet}`}
        columns={[
          { key: 'ref', header: 'Ref', render: (r) => <span className="font-mono text-xs">{r.visitorRef}</span> },
          { key: 'pass', header: 'Pass #', render: (r) => <span className="font-mono text-xs">{r.passNumber}</span> },
          { key: 'name', header: 'Visitor Name', render: (r) => <span className="font-medium">{r.name}</span> },
          { key: 'purpose', header: 'Purpose', render: (r) => r.purpose },
          { key: 'meet', header: 'Person to Meet', render: (r) => r.personToMeet },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'action',
            header: 'Action',
            render: (r) =>
              r.status === 'Checked In' ? (
                <Button size="sm" variant="outline" onClick={() => db.visitors.update(r.id, { status: 'Checked Out', checkOutTime: new Date().toISOString() }).then(() => toast.success('Visitor checked out.'))}>
                  Check Out
                </Button>
              ) : null,
          },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Check-In Visitor">
        <form onSubmit={addVisitor} className="space-y-3">
          <Field label="Visitor Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Purpose"><Input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} /></Field>
          <Field label="Person to Meet"><Input value={form.personToMeet} onChange={(e) => setForm({ ...form, personToMeet: e.target.value })} /></Field>
          <Field label="Phone (Optional Demo)"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Issue Pass & Check In</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function GatePassesPage() {
  const passes = useLiveQuery(() => db.gatePasses.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Student Gate Passes" description="Early departure requests and authorized demonstration pickup tracking." />
      <DataTable
        title="Gate Passes"
        rows={passes}
        searchKeys={(r) => `${r.passNo} ${r.reason} ${r.pickupContact}`}
        columns={[
          { key: 'no', header: 'Pass No', render: (r) => <span className="font-mono text-xs">{r.passNo}</span> },
          { key: 'stu', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
          { key: 'time', header: 'Date & Time', render: (r) => `${formatDate(r.date)} · ${r.requestedTime}` },
          { key: 'reason', header: 'Reason', render: (r) => r.reason },
          { key: 'pickup', header: 'Pickup Contact', render: (r) => r.pickupContact },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            render: (r) =>
              r.status === 'Requested' ? (
                <Button size="sm" variant="success" onClick={() => db.gatePasses.update(r.id, { status: 'Approved', approvedBy: 'Vice Principal' }).then(() => toast.success('Gate pass approved.'))}>
                  Approve
                </Button>
              ) : null,
          },
        ]}
      />
    </div>
  );
}

export function SupportRequestsPage() {
  const tickets = useLiveQuery(() => db.supportTickets.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Complaints & Requests" description="Track parent, staff, and student helpdesk tickets through resolution." />
      <DataTable
        title="Support Tickets"
        rows={tickets}
        searchKeys={(r) => `${r.ticketNo} ${r.subject} ${r.category} ${r.submittedBy}`}
        columns={[
          { key: 'no', header: 'Ticket #', render: (r) => <span className="font-mono text-xs">{r.ticketNo}</span> },
          { key: 'subject', header: 'Subject', render: (r) => <span className="font-medium">{r.subject}</span> },
          { key: 'cat', header: 'Category', render: (r) => r.category },
          { key: 'by', header: 'Submitted By', render: (r) => r.submittedBy },
          { key: 'prio', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            render: (r) =>
              r.status !== 'Resolved' ? (
                <Button size="sm" variant="outline" onClick={() => db.supportTickets.update(r.id, { status: 'Resolved' }).then(() => toast.success('Ticket resolved.'))}>
                  Resolve
                </Button>
              ) : null,
          },
        ]}
      />
    </div>
  );
}
