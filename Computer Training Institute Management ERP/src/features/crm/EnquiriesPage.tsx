import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { formatDate, generateId, nowISO, todayISO } from '@/utils/format';
import type { Enquiry } from '@/types/models';

export function EnquiriesPage() {
  const { activeBranchId } = useAppStore();
  const navigate = useNavigate();
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const [open, setOpen] = useState(false);
  const [stageFilter, setStageFilter] = useState('ALL');
  const [form, setForm] = useState({
    studentName: '',
    mobile: '',
    email: '',
    qualification: 'B.Sc CS',
    interestedCourseId: 'CRS-012',
    branchId: 'BR-SLM',
    leadSource: 'Walk-in',
    preferredTiming: 'Morning' as Enquiry['preferredTiming'],
    priority: 'High' as Enquiry['priority'],
    followUpDate: todayISO(),
    notes: '',
  });

  const filtered = useMemo(
    () =>
      enquiries.filter(
        (e) =>
          (activeBranchId === 'ALL' || e.branchId === activeBranchId) &&
          (stageFilter === 'ALL' || e.status === stageFilter)
      ),
    [enquiries, activeBranchId, stageFilter]
  );

  const courseName = (id: string) => courses.find((c) => c.id === id)?.name ?? id;
  const branchName = (id: string) => branches.find((b) => b.id === id)?.city ?? id;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentName.trim() || !form.mobile.trim()) {
      toast.error('Student name and mobile number are required.');
      return;
    }
    const dup = enquiries.some((x) => x.mobile === form.mobile.trim());
    if (dup) {
      toast.warning('Warning: An enquiry with this mobile number already exists.');
    }
    const id = generateId('ENQ');
    const enqNo = `ENQ-26-${String(enquiries.length + 1).padStart(4, '0')}`;
    const record: Enquiry = {
      id,
      enquiryNo: enqNo,
      date: todayISO(),
      studentName: form.studentName.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim() || 'pending@demo.example',
      qualification: form.qualification,
      occupation: 'Student',
      previousKnowledge: 'Basic',
      interestedCourseId: form.interestedCourseId,
      careerObjective: 'Skill Development',
      preferredMode: 'Practical Lab',
      preferredTiming: form.preferredTiming,
      branchId: form.branchId,
      leadSource: form.leadSource,
      assignedCounsellorId: employees[0]?.id ?? 'EMP-001',
      followUpDate: form.followUpDate,
      priority: form.priority,
      status: 'New Enquiry',
      notes: form.notes,
      createdAt: nowISO(),
      updatedAt: nowISO(),
      createdBy: 'Demo Admin',
      updatedBy: 'Demo Admin',
    };
    await db.enquiries.put(record);
    toast.success(`Enquiry ${enqNo} created.`);
    setOpen(false);
    setForm({ ...form, studentName: '', mobile: '', email: '', notes: '' });
  };

  const columns: ColumnDef<Enquiry>[] = [
    { key: 'enquiryNo', header: 'Enquiry ID', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.enquiryNo}</span> },
    { key: 'studentName', header: 'Student', render: (r) => <div><p className="font-medium">{r.studentName}</p><p className="text-[11px] text-[var(--text-secondary)]">{r.mobile}</p></div> },
    { key: 'interestedCourseId', header: 'Course', render: (r) => <span className="text-xs">{courseName(r.interestedCourseId)}</span>, sortValue: (r) => courseName(r.interestedCourseId) },
    { key: 'qualification', header: 'Qualification' },
    { key: 'branchId', header: 'Branch', render: (r) => branchName(r.branchId) },
    { key: 'leadSource', header: 'Source' },
    { key: 'followUpDate', header: 'Next Follow-up', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.followUpDate)}</span> },
    { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.status !== 'Admission Confirmed' ? (
          <button
            onClick={(ev) => {
              ev.stopPropagation();
              navigate(`/students/new?enquiryId=${r.id}`);
            }}
            className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-50 dark:text-sky-300 dark:hover:bg-blue-950/50"
          >
            <UserPlus className="h-3 w-3" />
            Admit
          </button>
        ) : (
          <span className="text-[11px] text-emerald-600 font-medium">Converted</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Enquiry Management"
        subtitle="Capture leads, monitor duplicates, schedule follow-ups, and convert to admissions."
        actions={
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" />
            New Enquiry
          </button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search enquiry ID, student name, mobile..."
        searchKeys={(r) => `${r.enquiryNo} ${r.studentName} ${r.mobile} ${courseName(r.interestedCourseId)}`}
        exportFilename="poeage-enquiries"
        toolbarExtra={
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="rounded-lg border bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs focus:outline-none"
          >
            <option value="ALL">All Stages</option>
            {['New Enquiry', 'Contacted', 'Counselling Scheduled', 'Demo Scheduled', 'Interested', 'Fee Discussion', 'Admission Confirmed', 'Lost Lead'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        }
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Register New Enquiry" subtitle="Creates a tracked CRM lead in IndexedDB">
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Student Name *</label>
            <input required value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Mobile *</label>
            <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Qualification</label>
            <input value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Interested Course</label>
            <select value={form.interestedCourseId} onChange={(e) => setForm({ ...form, interestedCourseId: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
              {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Preferred Branch</label>
            <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Lead Source</label>
            <select value={form.leadSource} onChange={(e) => setForm({ ...form, leadSource: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
              {['Walk-in', 'Website', 'Phone', 'Instagram campaign', 'Facebook campaign', 'Google campaign', 'Student referral', 'College outreach', 'Workshop'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Next Follow-up Date</label>
            <input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 text-xs font-medium">Cancel</button>
            <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800">Save Enquiry</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
