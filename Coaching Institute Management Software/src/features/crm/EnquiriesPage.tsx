import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, UserCheck, PhoneCall, Archive } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, Field, inputCls, selectCls, textareaCls } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { logActivity } from '@/services/activity.service';
import { formatDate } from '@/utils/format';
import { makeCode, makeId } from '@/utils/id';
import type { Enquiry, LeadSource } from '@/types/entities';

const LEAD_SOURCES: LeadSource[] = [
  'Walk-in', 'Website enquiry', 'Phone enquiry', 'Facebook campaign', 'Instagram campaign',
  'Google campaign', 'Student referral', 'Parent referral', 'Educational event', 'Seminar', 'School outreach', 'Other',
];

export function EnquiriesPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  const [form, setForm] = useState({
    studentName: '',
    phone: '',
    email: '',
    guardianName: '',
    guardianPhone: '',
    courseId: '',
    branchId: 'br-salem',
    leadSource: 'Walk-in' as LeadSource,
    assignedCounsellor: 'Priya Venkatesh',
    priority: 'Medium' as Enquiry['priority'],
    nextFollowUpDate: BRAND.demoReferenceDate as string,
    notes: '',
  });

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const enquiries = useLiveQuery(() => db.enquiries.reverse().toArray(), []) ?? [];

  const filtered = useMemo(() => {
    return enquiries.filter((e) => {
      if (branchId !== 'all' && e.branchId !== branchId) return false;
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      return true;
    });
  }, [enquiries, branchId, statusFilter]);

  const handleSave = async () => {
    if (!form.studentName.trim() || !form.phone.trim() || !form.courseId) {
      toast.error('Student name, phone number, and interested course are required.');
      return;
    }
    const duplicate = enquiries.find((e) => e.phone === form.phone.trim() && e.status === 'Open');
    if (duplicate) {
      toast.warning(`Duplicate phone detected (${duplicate.enquiryNo}). Shared guardian exception allowed; saved anyway.`);
    }
    const course = courses.find((c) => c.id === form.courseId);
    const now = new Date().toISOString();
    const record: Enquiry = {
      id: makeId('enq'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      enquiryNo: makeCode('ENQ', enquiries.length + 1),
      enquiryDate: BRAND.demoReferenceDate,
      studentName: form.studentName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      guardianName: form.guardianName.trim(),
      guardianPhone: form.guardianPhone.trim(),
      educationLevel: 'HSC / Degree',
      previousQualification: '',
      currentInstitution: '',
      courseId: form.courseId,
      targetExam: course?.targetExam ?? '',
      preferredTiming: 'Morning',
      preferredMode: course?.learningMode ?? 'Offline',
      branchId: form.branchId,
      leadSource: form.leadSource,
      assignedCounsellor: form.assignedCounsellor,
      priority: form.priority,
      nextFollowUpDate: form.nextFollowUpDate,
      lastContactDate: BRAND.demoReferenceDate,
      stage: 'New Enquiry',
      probability: 25,
      notes: form.notes.trim(),
      status: 'Open',
    };
    await db.enquiries.put(record);
    await logActivity({
      module: 'Enquiries',
      action: 'Created Enquiry',
      relatedRecord: record.enquiryNo,
      description: `New enquiry recorded for ${record.studentName}.`,
      branchId: record.branchId,
    });
    toast.success(`Enquiry ${record.enquiryNo} created.`);
    setModalOpen(false);
    setForm({ ...form, studentName: '', phone: '', email: '', guardianName: '', guardianPhone: '', notes: '' });
  };

  const columns = useMemo<ColumnDef<Enquiry, any>[]>(
    () => [
      { accessorKey: 'enquiryNo', header: 'Enquiry ID', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'studentName', header: 'Student', cell: ({ row }) => <div><div className="font-semibold">{row.original.studentName}</div><div className="text-[11px] text-[var(--text-secondary)]">{row.original.phone}</div></div> },
      { accessorKey: 'courseId', header: 'Course', cell: ({ getValue }) => courses.find((c) => c.id === getValue())?.name ?? '—' },
      { accessorKey: 'branchId', header: 'Branch', cell: ({ getValue }) => branches.find((b) => b.id === getValue())?.city ?? '—' },
      { accessorKey: 'leadSource', header: 'Source' },
      { accessorKey: 'assignedCounsellor', header: 'Counsellor' },
      { accessorKey: 'nextFollowUpDate', header: 'Next Follow-up', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'stage', header: 'Stage', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            {row.original.status === 'Open' && (
              <Button
                variant="outline"
                size="sm"
                title="Convert to Admission"
                onClick={() => navigate(`/students/new?enquiryId=${row.original.id}`)}
              >
                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                Admit
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              title="Schedule Follow-up"
              onClick={async () => {
                const now = new Date().toISOString();
                await db.followUps.put({
                  id: makeId('fu'),
                  createdAt: now,
                  updatedAt: now,
                  createdBy: 'demo-admin',
                  updatedBy: 'demo-admin',
                  enquiryId: row.original.id,
                  studentName: row.original.studentName,
                  branchId: row.original.branchId,
                  assignedCounsellor: row.original.assignedCounsellor,
                  followUpDate: BRAND.demoReferenceDate,
                  followUpTime: '11:00',
                  method: 'Phone',
                  priority: row.original.priority,
                  discussionNotes: 'Quick follow-up scheduled from enquiry list.',
                  outcome: '',
                  status: 'Scheduled',
                });
                toast.success(`Follow-up added for ${row.original.studentName}.`);
              }}
            >
              <PhoneCall className="h-3.5 w-3.5" />
            </Button>
            {row.original.status !== 'Archived' && (
              <Button
                variant="ghost"
                size="icon"
                title="Archive Enquiry"
                onClick={async () => {
                  await db.enquiries.update(row.original.id, { status: 'Archived', archivedAt: new Date().toISOString() });
                  toast.success('Enquiry archived.');
                }}
              >
                <Archive className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [branches, courses, navigate]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Enquiry Management"
        description="Capture, track, follow up, and convert prospective coaching students into confirmed admissions."
        actions={
          <Button
            onClick={() => {
              if (!form.courseId && courses[0]) setForm((f) => ({ ...f, courseId: courses[0].id }));
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Enquiry
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search enquiry ID, student, phone, counsellor…"
        exportTitle="Enquiries Report"
        exportFilename="poeage-enquiries"
        filterSlot={
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 rounded-lg border border-[var(--border-color)] bg-[var(--bg)] px-2 text-xs">
            <option value="all">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Converted">Converted</option>
            <option value="Lost">Lost</option>
            <option value="Archived">Archived</option>
          </select>
        }
      />

      <Modal open={modalOpen} onOpenChange={setModalOpen} title="Add New Enquiry" description="Record a prospective student lead into the Admission CRM." size="lg">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Student Name" required>
            <input className={inputCls} value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} placeholder="Full name" />
          </Field>
          <Field label="Mobile Number" required>
            <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98400 00000" />
          </Field>
          <Field label="Email">
            <input className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="student@example.demo" />
          </Field>
          <Field label="Guardian Name">
            <input className={inputCls} value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} />
          </Field>
          <Field label="Interested Course" required>
            <select className={selectCls} value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
              <option value="">Select course…</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Preferred Branch">
            <select className={selectCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </Field>
          <Field label="Lead Source">
            <select className={selectCls} value={form.leadSource} onChange={(e) => setForm({ ...form, leadSource: e.target.value as LeadSource })}>
              {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Assigned Counsellor">
            <select className={selectCls} value={form.assignedCounsellor} onChange={(e) => setForm({ ...form, assignedCounsellor: e.target.value })}>
              {['Priya Venkatesh', 'Deepa Balasubramanian', 'Aravindhan S', 'Saranya Moorthy'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Priority">
            <select className={selectCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Enquiry['priority'] })}>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </Field>
          <Field label="Next Follow-up Date">
            <input type="date" className={inputCls} value={form.nextFollowUpDate} onChange={(e) => setForm({ ...form, nextFollowUpDate: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Notes">
              <textarea rows={2} className={textareaCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={handleSave}>Save Enquiry</Button>
        </div>
      </Modal>
    </div>
  );
}
