import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { formatDate } from '@/config/regional';
import { useAppStore } from '@/stores/useAppStore';
import { uid } from '@/utils/cn';
import { confirmAdmission, nextRefNumber } from '@/services/erpServices';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import type { AdmissionApplication } from '@/types/erp';

export function ApplicationsPage() {
  const { demoRole } = useAppStore();
  const apps = useLiveQuery(() => db.admissionApplications.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.orderBy('displayOrder').toArray(), []) ?? [];
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  const campuses = useLiveQuery(() => db.campuses.toArray(), []) ?? [];

  const [openAdd, setOpenAdd] = useState(false);
  const [confirmApp, setConfirmApp] = useState<AdmissionApplication | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [form, setForm] = useState({
    studentName: '',
    dateOfBirth: '2018-04-12',
    guardianName: '',
    phone: '',
    requestedGradeId: 'grade-g01',
    campusId: 'campus-main',
    address: 'Fairlands, Salem',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentName.trim() || !form.guardianName.trim()) {
      toast.error('Student name and guardian name are required.');
      return;
    }
    const appNo = await nextRefNumber('APP');
    const now = new Date().toISOString();
    await db.admissionApplications.add({
      id: uid(),
      applicationNo: appNo,
      applicationDate: now.slice(0, 10),
      studentName: form.studentName.trim(),
      dateOfBirth: form.dateOfBirth,
      campusId: form.campusId,
      academicYearId: 'ay-2026-27',
      requestedGradeId: form.requestedGradeId,
      guardianName: form.guardianName.trim(),
      relationship: 'Parent',
      phone: form.phone || '90003-99999',
      address: form.address,
      transportRequired: false,
      hostelRequired: false,
      documentsStatus: 'Pending',
      status: 'Submitted',
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Application ${appNo} submitted.`);
    setOpenAdd(false);
    setForm({ studentName: '', dateOfBirth: '2018-04-12', guardianName: '', phone: '', requestedGradeId: 'grade-g01', campusId: 'campus-main', address: 'Fairlands, Salem' });
  };

  const handleConfirm = async () => {
    if (!confirmApp || !selectedSectionId) return;
    try {
      const { student } = await confirmAdmission(confirmApp, selectedSectionId, demoRole);
      toast.success(`Admitted! Created Student ${student.admissionNo} & initial fee demand.`);
      setConfirmApp(null);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Admission Applications"
        description="Manage applications, verify documents, and execute transactional admission confirmation."
        actions={<Button size="sm" onClick={() => setOpenAdd(true)}><Plus className="h-3.5 w-3.5" /> New Application</Button>}
      />

      <DataTable
        title="Admission Applications"
        exportFilename="admission-applications"
        rows={apps}
        searchKeys={(r) => `${r.applicationNo} ${r.studentName} ${r.guardianName} ${r.status}`}
        columns={[
          { key: 'no', header: 'App No', sortable: true, exportValue: (r) => r.applicationNo, render: (r) => <span className="font-mono text-xs font-semibold">{r.applicationNo}</span> },
          { key: 'name', header: 'Applicant', sortable: true, exportValue: (r) => r.studentName, render: (r) => <span className="font-medium">{r.studentName}</span> },
          { key: 'grade', header: 'Requested Class', exportValue: (r) => grades.find((g) => g.id === r.requestedGradeId)?.name ?? '—', render: (r) => grades.find((g) => g.id === r.requestedGradeId)?.name ?? '—' },
          { key: 'guardian', header: 'Guardian', exportValue: (r) => r.guardianName, render: (r) => r.guardianName },
          { key: 'date', header: 'Date', exportValue: (r) => r.applicationDate, render: (r) => <span className="text-xs">{formatDate(r.applicationDate)}</span> },
          { key: 'docs', header: 'Documents', exportValue: (r) => r.documentsStatus, render: (r) => <StatusBadge status={r.documentsStatus} /> },
          { key: 'status', header: 'Status', exportValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            render: (r) =>
              r.status !== 'Admitted' && r.status !== 'Rejected' ? (
                <Button
                  size="sm"
                  variant="success"
                  onClick={() => {
                    const sec = sections.find((s) => s.gradeId === r.requestedGradeId) ?? sections[0];
                    setSelectedSectionId(sec?.id ?? '');
                    setConfirmApp(r);
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Admission
                </Button>
              ) : (
                <span className="text-xs text-[#64748B]">{r.status}</span>
              ),
          },
        ]}
      />

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="New Admission Application">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Student Full Name" required><Input value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} /></Field>
            <Field label="Date of Birth"><Input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} /></Field>
            <Field label="Guardian Name" required><Input value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} /></Field>
            <Field label="Phone (Demo)"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="Requested Grade">
              <Select value={form.requestedGradeId} onChange={(e) => setForm({ ...form, requestedGradeId: e.target.value })}>
                {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </Select>
            </Field>
            <Field label="Campus">
              <Select value={form.campusId} onChange={(e) => setForm({ ...form, campusId: e.target.value })}>
                {campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Address"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Submit Application</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(confirmApp)}
        onClose={() => setConfirmApp(null)}
        title="Confirm Admission"
        description="Transactionally creates Guardian, Student Master, Academic Enrollment, and Initial Fee Demand."
      >
        {confirmApp && (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F172A] text-xs space-y-1">
              <div><strong>Applicant:</strong> {confirmApp.studentName} ({confirmApp.applicationNo})</div>
              <div><strong>Guardian:</strong> {confirmApp.guardianName} · {confirmApp.phone}</div>
            </div>
            <Field label="Assign Section" required>
              <Select value={selectedSectionId} onChange={(e) => setSelectedSectionId(e.target.value)}>
                {sections
                  .filter((s) => s.gradeId === confirmApp.requestedGradeId)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {grades.find((g) => g.id === s.gradeId)?.name} – Section {s.name} (Cap {s.capacity})
                    </option>
                  ))}
              </Select>
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmApp(null)}>Cancel</Button>
              <Button variant="success" onClick={handleConfirm}>Confirm & Enroll Student</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function AdmissionTestsPage() {
  const apps = useLiveQuery(() => db.admissionApplications.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Admission Tests & Assessments" description="Record entrance test scores and evaluation outcomes." />
      <DataTable
        title="Admission Tests"
        rows={apps}
        searchKeys={(r) => `${r.applicationNo} ${r.studentName}`}
        columns={[
          { key: 'no', header: 'App No', render: (r) => <span className="font-mono text-xs">{r.applicationNo}</span> },
          { key: 'name', header: 'Applicant', render: (r) => r.studentName },
          { key: 'grade', header: 'Class', render: (r) => grades.find((g) => g.id === r.requestedGradeId)?.name ?? '—' },
          { key: 'score', header: 'Score', render: (r) => (r.testScore != null ? `${r.testScore} / ${r.testMaxMarks ?? 50}` : 'Not Entered') },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Quick Evaluate',
            render: (r) =>
              r.status !== 'Admitted' ? (
                <Button size="sm" variant="outline" onClick={() => db.admissionApplications.update(r.id, { testScore: 42, testMaxMarks: 50, status: 'Selected' }).then(() => toast.success('Score recorded & applicant selected.'))}>
                  Mark Selected (42/50)
                </Button>
              ) : null,
          },
        ]}
      />
    </div>
  );
}

export function SeatCapacityPage() {
  const grades = useLiveQuery(() => db.grades.orderBy('displayOrder').toArray(), []) ?? [];
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.studentEnrollments.toArray(), []) ?? [];

  const rows = sections.map((sec) => {
    const grade = grades.find((g) => g.id === sec.gradeId);
    const enrolled = enrollments.filter((e) => e.sectionId === sec.id && e.status === 'Active').length;
    const available = Math.max(0, sec.capacity - enrolled);
    const pct = Math.round((enrolled / sec.capacity) * 100);
    return { ...sec, gradeName: grade?.name ?? '—', enrolled, available, pct };
  });

  return (
    <div className="space-y-5">
      <PageHeader title="Admission Seat & Capacity Management" description="Available Seats = Configured Capacity − Active Confirmed Enrollments." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rows.slice(0, 12).map((r) => (
          <Card key={r.id} className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold">{r.gradeName} – {r.name}</span>
              <span className="text-xs font-semibold text-[#4338CA] dark:text-indigo-300">{r.available} seats free</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-2">
              <div className="h-full bg-[#4338CA]" style={{ width: `${Math.min(100, r.pct)}%` }} />
            </div>
            <div className="text-xs text-[#64748B] flex justify-between">
              <span>Enrolled: {r.enrolled}</span>
              <span>Capacity: {r.capacity}</span>
            </div>
          </Card>
        ))}
      </div>
      <DataTable
        title="Section Capacity Matrix"
        exportFilename="seat-capacity"
        rows={rows}
        searchKeys={(r) => `${r.gradeName} ${r.code}`}
        columns={[
          { key: 'code', header: 'Section Code', exportValue: (r) => r.code, render: (r) => <span className="font-mono text-xs">{r.code}</span> },
          { key: 'grade', header: 'Class', exportValue: (r) => r.gradeName, render: (r) => `${r.gradeName} – ${r.name}` },
          { key: 'cap', header: 'Capacity', align: 'right', exportValue: (r) => r.capacity, render: (r) => r.capacity },
          { key: 'enr', header: 'Enrolled', align: 'right', exportValue: (r) => r.enrolled, render: (r) => r.enrolled },
          { key: 'avail', header: 'Available', align: 'right', exportValue: (r) => r.available, render: (r) => <strong className="text-[#059669]">{r.available}</strong> },
          { key: 'occ', header: 'Occupancy', align: 'right', exportValue: (r) => `${r.pct}%`, render: (r) => `${r.pct}%` },
        ]}
      />
    </div>
  );
}
