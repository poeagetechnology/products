import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import QRCode from 'qrcode';
import { ArrowLeft, Plus, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { formatDate, formatINR, getInitials } from '@/config/regional';
import { useAppStore } from '@/stores/useAppStore';
import { calculateAttendancePercentage, nextRefNumber } from '@/services/erpServices';
import { uid } from '@/utils/cn';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { BRAND } from '@/config/brand';

export function StudentsListPage() {
  const navigate = useNavigate();
  const { selectedCampusId } = useAppStore();
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.studentEnrollments.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.orderBy('displayOrder').toArray(), []) ?? [];
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  const guardians = useLiveQuery(() => db.guardians.toArray(), []) ?? [];
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];

  const [gradeFilter, setGradeFilter] = useState('all');
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({ fullName: '', dateOfBirth: '2016-05-14', guardianName: '', phone: '', gradeId: 'grade-g05' });

  const rows = useMemo(() => {
    return students
      .filter((s) => selectedCampusId === 'all' || s.campusId === selectedCampusId)
      .map((s) => {
        const enr = enrollments.find((e) => e.studentId === s.id && e.status === 'Active');
        const grade = grades.find((g) => g.id === enr?.gradeId);
        const sec = sections.find((x) => x.id === enr?.sectionId);
        const grd = guardians.find((g) => g.id === s.primaryGuardianId);
        const duePaise = demands.filter((d) => d.studentId === s.id).reduce((sum, d) => sum + d.balancePaise, 0);
        return { ...s, gradeId: enr?.gradeId ?? '', gradeName: grade?.name ?? '—', sectionName: sec?.name ?? '—', rollNo: enr?.rollNo ?? 0, guardianName: grd?.fullName ?? '—', guardianPhone: grd?.phone ?? s.emergencyContact, duePaise };
      })
      .filter((r) => gradeFilter === 'all' || r.gradeId === gradeFilter);
  }, [students, enrollments, grades, sections, guardians, demands, selectedCampusId, gradeFilter]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.guardianName.trim()) {
      toast.error('Please enter student and guardian names.');
      return;
    }
    const sec = sections.find((s) => s.gradeId === form.gradeId);
    if (!sec) return;
    const admNo = await nextRefNumber('ADM');
    const now = new Date().toISOString();
    const grdId = uid();
    const stuId = uid();
    const count = enrollments.filter((x) => x.sectionId === sec.id && x.status === 'Active').length;
    await db.transaction('rw', [db.guardians, db.students, db.studentEnrollments], async () => {
      await db.guardians.add({ id: grdId, guardianCode: `GRD-${Date.now().toString().slice(-4)}`, fullName: form.guardianName, relationship: 'Guardian', phone: form.phone || '90001-99999', address: 'Salem', preferredLanguage: 'English', authorizedPickup: true, status: 'Active', createdAt: now, updatedAt: now });
      await db.students.add({ id: stuId, admissionNo: admNo, fullName: form.fullName, dateOfBirth: form.dateOfBirth, admissionDate: now.slice(0, 10), campusId: sec.campusId, primaryGuardianId: grdId, emergencyContact: form.phone || '90001-99999', address: 'Salem', city: 'Salem', district: 'Salem', state: 'Tamil Nadu', postalCode: '636016', medium: 'English', status: 'Active', createdAt: now, updatedAt: now });
      await db.studentEnrollments.add({ id: uid(), studentId: stuId, academicYearId: sec.academicYearId, campusId: sec.campusId, gradeId: sec.gradeId, sectionId: sec.id, rollNo: count + 1, enrollmentDate: now.slice(0, 10), status: 'Active', createdAt: now, updatedAt: now });
    });
    toast.success(`Student ${admNo} enrolled.`);
    setOpenAdd(false);
    setForm({ fullName: '', dateOfBirth: '2016-05-14', guardianName: '', phone: '', gradeId: 'grade-g05' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Student Directory"
        description="Complete student master with live enrollment, guardian links, and fee balances."
        actions={<Button size="sm" onClick={() => setOpenAdd(true)}><Plus className="h-3.5 w-3.5" /> Add Student</Button>}
      />
      <DataTable
        title="All Students"
        exportFilename="students-directory"
        rows={rows}
        searchKeys={(r) => `${r.admissionNo} ${r.fullName} ${r.guardianName} ${r.gradeName}`}
        filterElement={
          <Select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)} className="h-9 w-40 text-xs">
            <option value="all">All Classes</option>
            {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
        }
        onRowClick={(r) => navigate(`/students/${r.id}`)}
        columns={[
          { key: 'adm', header: 'Admission No', sortable: true, exportValue: (r) => r.admissionNo, render: (r) => <span className="font-mono text-xs font-semibold text-[#4338CA] dark:text-indigo-300">{r.admissionNo}</span> },
          {
            key: 'name',
            header: 'Student',
            sortable: true,
            exportValue: (r) => r.fullName,
            render: (r) => (
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-indigo-100 dark:bg-indigo-950 text-[#4338CA] dark:text-indigo-300 text-xs font-bold flex items-center justify-center shrink-0">
                  {getInitials(r.fullName)}
                </div>
                <span className="font-medium">{r.fullName}</span>
              </div>
            ),
          },
          { key: 'class', header: 'Class / Sec', sortable: true, exportValue: (r) => `${r.gradeName} - ${r.sectionName}`, render: (r) => `${r.gradeName} – ${r.sectionName}` },
          { key: 'roll', header: 'Roll #', align: 'center', sortable: true, exportValue: (r) => r.rollNo, render: (r) => r.rollNo },
          { key: 'grd', header: 'Guardian', exportValue: (r) => r.guardianName, render: (r) => <div className="text-xs"><div className="font-medium">{r.guardianName}</div><div className="text-[#64748B]">{r.guardianPhone}</div></div> },
          { key: 'fee', header: 'Fee Balance', align: 'right', sortable: true, exportValue: (r) => r.duePaise / 100, render: (r) => <span className={`font-mono text-xs font-semibold ${r.duePaise > 0 ? 'text-[#D97706]' : 'text-[#059669]'}`}>{formatINR(r.duePaise)}</span> },
          { key: 'status', header: 'Status', exportValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Add New Student (Demo)">
        <form onSubmit={handleAddStudent} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Student Full Name" required><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
            <Field label="Date of Birth"><Input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} /></Field>
            <Field label="Primary Guardian Name" required><Input value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} /></Field>
            <Field label="Contact Phone (Demo)"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="Class">
              <Select value={form.gradeId} onChange={(e) => setForm({ ...form, gradeId: e.target.value })}>
                {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </Select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Enroll Student</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function StudentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'overview' | 'attendance' | 'results' | 'fees' | 'library'>('overview');

  const student = useLiveQuery(() => (id ? db.students.get(id) : undefined), [id]);
  const enrollment = useLiveQuery(() => (id ? db.studentEnrollments.where('studentId').equals(id).first() : undefined), [id]);
  const guardian = useLiveQuery(() => (student ? db.guardians.get(student.primaryGuardianId) : undefined), [student]);
  const grade = useLiveQuery(() => (enrollment ? db.grades.get(enrollment.gradeId) : undefined), [enrollment]);
  const section = useLiveQuery(() => (enrollment ? db.sections.get(enrollment.sectionId) : undefined), [enrollment]);
  const attendance = useLiveQuery(() => (id ? db.studentAttendance.where('studentId').equals(id).toArray() : []), [id]) ?? [];
  const results = useLiveQuery(() => (id ? db.resultRecords.where('studentId').equals(id).toArray() : []), [id]) ?? [];
  const demands = useLiveQuery(() => (id ? db.feeDemands.where('studentId').equals(id).toArray() : []), [id]) ?? [];
  const payments = useLiveQuery(() => (id ? db.payments.where('studentId').equals(id).toArray() : []), [id]) ?? [];
  const loans = useLiveQuery(() => (id ? db.libraryLoans.where('memberId').equals(id).toArray() : []), [id]) ?? [];
  const books = useLiveQuery(() => db.bookTitles.toArray(), []) ?? [];

  if (!student) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-[#64748B]">Student record not found.</p>
        <Button className="mt-3" variant="outline" onClick={() => navigate('/students')}>Back to Students</Button>
      </Card>
    );
  }

  const attCalc = calculateAttendancePercentage(attendance);
  const totalDue = demands.reduce((s, d) => s + d.balancePaise, 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => navigate('/students')}><ArrowLeft className="h-3.5 w-3.5" /> Back</Button>
        <span className="text-xs text-[#64748B]">Student 360-Degree Profile</span>
      </div>

      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-[#4338CA] text-white text-xl font-bold flex items-center justify-center shrink-0">
            {getInitials(student.fullName)}
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-bold text-[#172033] dark:text-[#F1F5F9]">{student.fullName}</h1>
              <StatusBadge status={student.status} />
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              <span className="font-mono font-semibold">{student.admissionNo}</span> · {grade?.name ?? '—'} – Section {section?.name ?? '—'} · Roll #{enrollment?.rollNo ?? '—'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0F172A]">
            <div className="text-[11px] text-[#64748B]">Attendance</div>
            <div className="text-base font-bold text-[#059669]">{attCalc.percentage}%</div>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0F172A]">
            <div className="text-[11px] text-[#64748B]">Fee Balance</div>
            <div className="text-base font-bold text-[#D97706]">{formatINR(totalDue)}</div>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0F172A]">
            <div className="text-[11px] text-[#64748B]">Active Loans</div>
            <div className="text-base font-bold">{loans.filter((l) => l.status !== 'Returned').length}</div>
          </div>
        </div>
      </Card>

      <div className="flex gap-2 border-b border-[#E2E8F0] dark:border-[#334155] pb-2 flex-wrap">
        {(['overview', 'attendance', 'results', 'fees', 'library'] as const).map((t) => (
          <Button key={t} size="sm" variant={tab === t ? 'primary' : 'ghost'} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </Button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-4 space-y-2 text-xs">
            <h3 className="text-sm font-bold mb-2">Personal Information</h3>
            <div className="flex justify-between"><span className="text-[#64748B]">Date of Birth</span><span>{formatDate(student.dateOfBirth)}</span></div>
            <div className="flex justify-between"><span className="text-[#64748B]">Admission Date</span><span>{formatDate(student.admissionDate)}</span></div>
            <div className="flex justify-between"><span className="text-[#64748B]">Blood Group</span><span>{student.bloodGroup ?? '—'}</span></div>
            <div className="flex justify-between"><span className="text-[#64748B]">Address</span><span>{student.address}, {student.city}</span></div>
          </Card>
          <Card className="p-4 space-y-2 text-xs">
            <h3 className="text-sm font-bold mb-2">Parent / Guardian</h3>
            <div className="flex justify-between"><span className="text-[#64748B]">Name</span><span className="font-medium">{guardian?.fullName ?? '—'}</span></div>
            <div className="flex justify-between"><span className="text-[#64748B]">Relationship</span><span>{guardian?.relationship ?? '—'}</span></div>
            <div className="flex justify-between"><span className="text-[#64748B]">Phone (Demo)</span><span>{guardian?.phone ?? student.emergencyContact}</span></div>
            <div className="flex justify-between"><span className="text-[#64748B]">Email</span><span>{guardian?.email ?? '—'}</span></div>
          </Card>
        </div>
      )}

      {tab === 'attendance' && (
        <DataTable title="Attendance History" rows={attendance} columns={[
          { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          { key: 'arr', header: 'Arrival', render: (r) => r.arrivalTime ?? '—' },
        ]} />
      )}

      {tab === 'results' && (
        <DataTable title="Examination Results" rows={results} emptyMessage="No published results yet for this student." columns={[
          { key: 'exam', header: 'Exam', render: (r) => r.examGroupId },
          { key: 'marks', header: 'Marks', render: (r) => `${r.totalObtained} / ${r.totalMax}` },
          { key: 'pct', header: 'Percentage', render: (r) => `${r.percentage}%` },
          { key: 'grade', header: 'Grade', render: (r) => <strong>{r.grade}</strong> },
          { key: 'status', header: 'Result', render: (r) => <StatusBadge status={r.passStatus} /> },
        ]} />
      )}

      {tab === 'fees' && (
        <div className="space-y-4">
          <DataTable title="Fee Demands" rows={demands} columns={[
            { key: 'no', header: 'Demand #', render: (r) => <span className="font-mono text-xs">{r.demandNo}</span> },
            { key: 'inst', header: 'Installment', render: (r) => r.installmentName },
            { key: 'net', header: 'Net Amount', align: 'right', render: (r) => formatINR(r.netPaise) },
            { key: 'paid', header: 'Paid', align: 'right', render: (r) => formatINR(r.paidPaise) },
            { key: 'bal', header: 'Balance', align: 'right', render: (r) => <strong>{formatINR(r.balancePaise)}</strong> },
            { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]} />
          <DataTable title="Payment Receipts" rows={payments} columns={[
            { key: 'rec', header: 'Receipt #', render: (r) => <span className="font-mono text-xs">{r.receiptNo}</span> },
            { key: 'date', header: 'Date', render: (r) => formatDate(r.paymentDate) },
            { key: 'method', header: 'Method', render: (r) => r.method },
            { key: 'amt', header: 'Amount', align: 'right', render: (r) => formatINR(r.amountPaise) },
          ]} />
        </div>
      )}

      {tab === 'library' && (
        <DataTable title="Library Loans" rows={loans} emptyMessage="No library loans recorded." columns={[
          { key: 'bk', header: 'Book Title', render: (r) => books.find((b) => b.id === r.bookTitleId)?.title ?? r.bookTitleId },
          { key: 'iss', header: 'Issued', render: (r) => formatDate(r.issueDate) },
          { key: 'due', header: 'Due Date', render: (r) => formatDate(r.dueDate) },
          { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]} />
      )}
    </div>
  );
}

export function GuardiansPage() {
  const guardians = useLiveQuery(() => db.guardians.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Parent & Guardian Directory" description="Shared guardian records supporting sibling relationships." />
      <DataTable
        title="Guardians"
        exportFilename="guardians"
        rows={guardians}
        searchKeys={(r) => `${r.guardianCode} ${r.fullName} ${r.phone}`}
        columns={[
          { key: 'code', header: 'Guardian ID', exportValue: (r) => r.guardianCode, render: (r) => <span className="font-mono text-xs">{r.guardianCode}</span> },
          { key: 'name', header: 'Name', exportValue: (r) => r.fullName, render: (r) => <span className="font-medium">{r.fullName}</span> },
          { key: 'rel', header: 'Relationship', exportValue: (r) => r.relationship, render: (r) => r.relationship },
          { key: 'kids', header: 'Linked Students', render: (r) => students.filter((s) => s.primaryGuardianId === r.id).map((s) => s.fullName).join(', ') || '—' },
          { key: 'phone', header: 'Phone', exportValue: (r) => r.phone, render: (r) => r.phone },
          { key: 'status', header: 'Status', exportValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
}

export function StudentIdCardsPage() {
  const school = useLiveQuery(() => db.schoolProfiles.toCollection().first(), []);
  const students = useLiveQuery(() => db.students.limit(12).toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.studentEnrollments.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    Promise.all(
      students.map(async (s) => {
        const url = await QRCode.toDataURL(`POEAGE-DEMO:${s.admissionNo}`, { width: 88, margin: 1 });
        return [s.id, url] as const;
      })
    ).then((pairs) => {
      if (active) setQrMap(Object.fromEntries(pairs));
    });
    return () => { active = false; };
  }, [students]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Student ID Card Generator"
        description="Printable demonstration ID cards with non-sensitive QR reference codes."
        actions={<Button size="sm" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print Sheet</Button>}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {students.map((s) => {
          const enr = enrollments.find((e) => e.studentId === s.id);
          const grade = grades.find((g) => g.id === enr?.gradeId);
          const sec = sections.find((x) => x.id === enr?.sectionId);
          return (
            <div key={s.id} className="rounded-xl border border-[#CBD5E1] bg-white overflow-hidden shadow-sm text-[#172033]">
              <div className="bg-[#172554] text-white px-4 py-2.5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold">{school?.schoolName ?? 'Cauvery Valley Academy'}</div>
                  <div className="text-[10px] opacity-80">Student Identity Card · AY 2026-27 (Demo)</div>
                </div>
                <img src={BRAND.logoLocal} alt="Logo" className="h-7 w-7 rounded bg-white p-0.5 object-contain" />
              </div>
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-12 w-12 rounded-xl bg-[#4338CA] text-white font-bold flex items-center justify-center shrink-0">
                    {getInitials(s.fullName)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{s.fullName}</div>
                    <div className="text-[11px] font-mono text-[#4338CA]">{s.admissionNo}</div>
                    <div className="text-[11px] text-[#64748B]">{grade?.name ?? '—'} – {sec?.name ?? '—'} · Roll {enr?.rollNo ?? '—'}</div>
                  </div>
                </div>
                {qrMap[s.id] && <img src={qrMap[s.id]} alt="QR" className="h-16 w-16 border rounded shrink-0" />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function EnrollmentsPage() {
  const enrollments = useLiveQuery(() => db.studentEnrollments.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Student Enrollments" description="Yearly academic enrollments separated from permanent student identity." />
      <DataTable title="Enrollments" exportFilename="enrollments" rows={enrollments} columns={[
        { key: 'stu', header: 'Student', exportValue: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId, render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'class', header: 'Class / Section', exportValue: (r) => `${grades.find((g) => g.id === r.gradeId)?.name ?? ''} - ${sections.find((s) => s.id === r.sectionId)?.name ?? ''}`, render: (r) => `${grades.find((g) => g.id === r.gradeId)?.name ?? ''} – ${sections.find((s) => s.id === r.sectionId)?.name ?? ''}` },
        { key: 'roll', header: 'Roll #', align: 'center', exportValue: (r) => r.rollNo, render: (r) => r.rollNo },
        { key: 'date', header: 'Enrolled Date', exportValue: (r) => r.enrollmentDate, render: (r) => formatDate(r.enrollmentDate) },
        { key: 'status', header: 'Status', exportValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function TransfersPage() {
  const transfers = useLiveQuery(() => db.studentTransfers.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Transfers & Withdrawals" description="Review pending obligations and preserve historical academic records." />
      <DataTable title="Transfers" rows={transfers} columns={[
        { key: 'stu', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'type', header: 'Type', render: (r) => r.transferType },
        { key: 'date', header: 'Effective Date', render: (r) => formatDate(r.effectiveDate) },
        { key: 'dest', header: 'Destination School', render: (r) => r.destinationSchool ?? '—' },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function PromotionsPage() {
  const grades = useLiveQuery(() => db.grades.orderBy('displayOrder').toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.studentEnrollments.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader
        title="Promotion & Academic Year Rollover"
        description="Preview destination grade mappings before rolling enrollments into 2027-28 without overwriting history."
      />
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {grades.slice(0, 14).map((g) => {
            const next = grades.find((x) => x.id === g.nextGradeId);
            const cnt = enrollments.filter((e) => e.gradeId === g.id && e.status === 'Active').length;
            return (
              <div key={g.id} className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold">{g.name} → {next?.name ?? 'Alumni'}</div>
                  <div className="text-[#64748B]">{cnt} eligible active students</div>
                </div>
                <StatusBadge status="Ready" />
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={() => toast.success('Rollover preview validated! Zero historical records overwritten.')}>
            Validate Rollover Readiness
          </Button>
        </div>
      </Card>
    </div>
  );
}

export function AlumniPage() {
  const alumni = useLiveQuery(() => db.alumni.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Alumni Directory" description="Graduated former students linked to historical records." />
      <DataTable title="Alumni" exportFilename="alumni" rows={alumni} searchKeys={(r) => `${r.fullName} ${r.alumniCode} ${r.graduationYear}`} columns={[
        { key: 'code', header: 'Alumni ID', exportValue: (r) => r.alumniCode, render: (r) => <span className="font-mono text-xs">{r.alumniCode}</span> },
        { key: 'name', header: 'Name', exportValue: (r) => r.fullName, render: (r) => <span className="font-medium">{r.fullName}</span> },
        { key: 'year', header: 'Batch', exportValue: (r) => r.graduationYear, render: (r) => r.graduationYear },
        { key: 'cls', header: 'Final Class', exportValue: (r) => r.finalClass, render: (r) => r.finalClass },
        { key: 'edu', header: 'Higher Education / Achievements', render: (r) => <span className="text-xs">{r.higherEducation ?? r.achievements ?? '—'}</span> },
      ]} />
    </div>
  );
}

export function CertificatesPage() {
  const certs = useLiveQuery(() => db.certificates.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [stuId, setStuId] = useState('');
  const [type, setType] = useState<'Bonafide Certificate' | 'Study Certificate' | 'Transfer Certificate' | 'Conduct Certificate'>('Bonafide Certificate');
  const [purpose, setPurpose] = useState('Official school verification (Demo)');

  const issueCert = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetStu = stuId || students[0]?.id;
    if (!targetStu) return;
    const ref = await nextRefNumber('CERT');
    const now = new Date().toISOString();
    await db.certificates.add({
      id: uid(),
      certificateNo: ref,
      type,
      studentId: targetStu,
      academicYearId: 'ay-2026-27',
      issueDate: now.slice(0, 10),
      purpose,
      signatoryLabel: 'Principal',
      status: 'Issued',
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Issued ${type} (${ref}).`);
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Student Certificates" description="Generate Bonafide, Study, Transfer, and Conduct demonstration certificates." actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> Issue Certificate</Button>} />
      <DataTable title="Certificates Register" exportFilename="certificates" rows={certs} columns={[
        { key: 'no', header: 'Ref No', exportValue: (r) => r.certificateNo, render: (r) => <span className="font-mono text-xs">{r.certificateNo}</span> },
        { key: 'type', header: 'Certificate Type', exportValue: (r) => r.type, render: (r) => r.type },
        { key: 'stu', header: 'Student', exportValue: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId, render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'date', header: 'Issue Date', exportValue: (r) => r.issueDate, render: (r) => formatDate(r.issueDate) },
        { key: 'status', header: 'Status', exportValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
      ]} />
      <Modal open={open} onClose={() => setOpen(false)} title="Issue Demonstration Certificate">
        <form onSubmit={issueCert} className="space-y-3">
          <Field label="Student">
            <Select value={stuId || students[0]?.id || ''} onChange={(e) => setStuId(e.target.value)}>
              {students.slice(0, 40).map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.admissionNo})</option>)}
            </Select>
          </Field>
          <Field label="Certificate Type">
            <Select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
              {['Bonafide Certificate', 'Study Certificate', 'Transfer Certificate', 'Conduct Certificate'].map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="Purpose"><Input value={purpose} onChange={(e) => setPurpose(e.target.value)} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Generate Certificate</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
