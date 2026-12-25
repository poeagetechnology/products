import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Printer, Save } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { formatDate, getInitials } from '@/config/regional';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Input, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { BRAND } from '@/config/brand';

export function ExamTypesPage() {
  const types = useLiveQuery(() => db.examTypes.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Examination Types" description="Configurable periodic, term, annual, and practical assessment types." />
      <DataTable title="Exam Types" rows={types} columns={[
        { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
        { key: 'name', header: 'Name', render: (r) => <span className="font-medium">{r.name}</span> },
        { key: 'cat', header: 'Category', render: (r) => r.category },
        { key: 'max', header: 'Default Max', align: 'center', render: (r) => r.defaultMaxMarks },
        { key: 'pass', header: 'Pass Mark', align: 'center', render: (r) => r.defaultPassMarks },
        { key: 'wt', header: 'Weightage', align: 'center', render: (r) => `${r.defaultWeightage}%` },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function ExamGroupsPage() {
  const groups = useLiveQuery(() => db.examGroups.toArray(), []) ?? [];
  const terms = useLiveQuery(() => db.academicTerms.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Examination Groups" description="Active, scheduled, and published examination series." />
      <DataTable title="Examination Groups" rows={groups} columns={[
        { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'name', header: 'Examination Name', render: (r) => <span className="font-semibold">{r.name}</span> },
        { key: 'term', header: 'Term', render: (r) => terms.find((t) => t.id === r.termId)?.name ?? r.termId },
        { key: 'window', header: 'Dates', render: (r) => `${formatDate(r.startDate)} – ${formatDate(r.endDate)}` },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function ExamSchedulePage() {
  const schedules = useLiveQuery(() => db.examSchedules.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const groups = useLiveQuery(() => db.examGroups.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Examination Schedule" description="Dates, timings, rooms, and invigilators across scheduled exams." />
      <DataTable title="Exam Schedule" exportFilename="exam-schedule" rows={schedules} columns={[
        { key: 'grp', header: 'Exam Group', exportValue: (r) => groups.find((g) => g.id === r.examGroupId)?.name ?? '', render: (r) => <span className="text-xs">{groups.find((g) => g.id === r.examGroupId)?.name ?? ''}</span> },
        { key: 'grade', header: 'Class', exportValue: (r) => grades.find((g) => g.id === r.gradeId)?.name ?? '', render: (r) => grades.find((g) => g.id === r.gradeId)?.name ?? '' },
        { key: 'sub', header: 'Subject', exportValue: (r) => subjects.find((s) => s.id === r.subjectId)?.name ?? '', render: (r) => <span className="font-medium">{subjects.find((s) => s.id === r.subjectId)?.name ?? ''}</span> },
        { key: 'date', header: 'Date', sortable: true, exportValue: (r) => r.examDate, render: (r) => formatDate(r.examDate) },
        { key: 'time', header: 'Time', exportValue: (r) => `${r.startTime}-${r.endTime}`, render: (r) => <span className="font-mono text-xs">{r.startTime}–{r.endTime}</span> },
        { key: 'max', header: 'Max Marks', align: 'center', render: (r) => r.maxMarks },
        { key: 'status', header: 'Status', exportValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function MarksEntryPage() {
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const [sectionId, setSectionId] = useState('sec-g10-a');
  const [subjectId, setSubjectId] = useState('sub-mat');
  const [edited, setEdited] = useState<Record<string, number>>({});

  const marks = useLiveQuery(
    () => db.marksRecords.where('sectionId').equals(sectionId).and((m) => m.subjectId === subjectId).toArray(),
    [sectionId, subjectId]
  ) ?? [];

  const handleSave = async () => {
    const entries = Object.entries(edited);
    if (entries.length === 0) {
      toast.info('No changes to save.');
      return;
    }
    for (const [id, val] of entries) {
      if (val < 0 || val > 100) {
        toast.error('Marks must be between 0 and 100.');
        return;
      }
      await db.marksRecords.update(id, { obtainedMarks: val, assessmentStatus: 'Entered', updatedAt: new Date().toISOString() });
    }
    setEdited({});
    toast.success(`Saved ${entries.length} marks records.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Marks Entry"
        description="Spreadsheet-style validated marks entry (Term I Quarterly — Classes 8 to 12)."
        actions={<Button size="sm" onClick={handleSave}><Save className="h-3.5 w-3.5" /> Save Changes</Button>}
      />
      <Card className="p-4 flex gap-3 flex-wrap">
        <Select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="w-48">
          {sections.filter((s) => ['grade-g08', 'grade-g09', 'grade-g10', 'grade-g11', 'grade-g12'].includes(s.gradeId)).map((s) => (
            <option key={s.id} value={s.id}>{grades.find((g) => g.id === s.gradeId)?.name ?? ''} – {s.name}</option>
          ))}
        </Select>
        <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-48">
          {['sub-eng', 'sub-tam', 'sub-mat', 'sub-sci', 'sub-soc'].map((id) => (
            <option key={id} value={id}>{subjects.find((s) => s.id === id)?.name ?? id}</option>
          ))}
        </Select>
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#334155]">
              <th className="p-3 text-xs font-semibold text-[#64748B]">Student</th>
              <th className="p-3 text-xs font-semibold text-[#64748B] text-center">Max Marks</th>
              <th className="p-3 text-xs font-semibold text-[#64748B] text-center">Obtained</th>
              <th className="p-3 text-xs font-semibold text-[#64748B]">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
            {marks.map((m) => {
              const stu = students.find((s) => s.id === m.studentId);
              const val = edited[m.id] ?? m.obtainedMarks ?? 0;
              return (
                <tr key={m.id} className="text-sm">
                  <td className="p-3 font-medium">{stu?.fullName ?? m.studentId}</td>
                  <td className="p-3 text-center font-mono text-xs">{m.maxMarks}</td>
                  <td className="p-3 text-center">
                    <Input
                      type="number"
                      min={0}
                      max={m.maxMarks}
                      value={val}
                      onChange={(e) => setEdited((p) => ({ ...p, [m.id]: Number(e.target.value) }))}
                      className="w-24 h-8 mx-auto text-center font-mono"
                    />
                  </td>
                  <td className="p-3"><StatusBadge status={m.assessmentStatus} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function GradingConfigPage() {
  const schemes = useLiveQuery(() => db.gradingSchemes.toArray(), []) ?? [];
  const scheme = schemes[0];
  return (
    <div className="space-y-5">
      <PageHeader title="Grading Configuration" description="Configurable percentage boundaries, grades, and grade points (fictional school scale)." />
      {scheme && (
        <Card className="p-5">
          <h3 className="text-sm font-bold mb-1">{scheme.name}</h3>
          <p className="text-xs text-[#64748B] mb-4">{scheme.description}</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-[#0F172A] border-b">
                  <th className="p-2.5 text-xs font-semibold">Grade</th>
                  <th className="p-2.5 text-xs font-semibold">Range (%)</th>
                  <th className="p-2.5 text-xs font-semibold">Grade Point</th>
                  <th className="p-2.5 text-xs font-semibold">Description</th>
                  <th className="p-2.5 text-xs font-semibold">Classification</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {scheme.bands.map((b) => (
                  <tr key={b.grade}>
                    <td className="p-2.5 font-bold text-[#4338CA] dark:text-indigo-300">{b.grade}</td>
                    <td className="p-2.5 font-mono text-xs">{b.minPercent}% – {b.maxPercent}%</td>
                    <td className="p-2.5">{b.gradePoint}</td>
                    <td className="p-2.5">{b.description}</td>
                    <td className="p-2.5"><StatusBadge status={b.isPass ? 'Pass' : 'Needs Review'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

export function ResultsPage() {
  const results = useLiveQuery(() => db.resultRecords.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Result Processing & Publication" description="Published Term I results calculated from validated subject marks." />
      <DataTable title="Examination Results" exportFilename="term1-results" rows={results} searchKeys={(r) => students.find((s) => s.id === r.studentId)?.fullName ?? ''} columns={[
        { key: 'stu', header: 'Student', exportValue: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? '', render: (r) => <span className="font-medium">{students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId}</span> },
        { key: 'sec', header: 'Section', exportValue: (r) => sections.find((s) => s.id === r.sectionId)?.code ?? '', render: (r) => sections.find((s) => s.id === r.sectionId)?.code ?? '' },
        { key: 'tot', header: 'Total Marks', align: 'right', sortable: true, exportValue: (r) => r.totalObtained, render: (r) => <span className="font-mono text-xs">{r.totalObtained} / {r.totalMax}</span> },
        { key: 'pct', header: 'Percentage', align: 'right', sortable: true, exportValue: (r) => r.percentage, render: (r) => <strong>{r.percentage}%</strong> },
        { key: 'grd', header: 'Grade', align: 'center', exportValue: (r) => r.grade, render: (r) => <span className="font-bold text-[#4338CA] dark:text-indigo-300">{r.grade}</span> },
        { key: 'pass', header: 'Outcome', exportValue: (r) => r.passStatus, render: (r) => <StatusBadge status={r.passStatus} /> },
      ]} />
    </div>
  );
}

export function ReportCardsPage() {
  const school = useLiveQuery(() => db.schoolProfiles.toCollection().first(), []);
  const results = useLiveQuery(() => db.resultRecords.limit(6).toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const marks = useLiveQuery(() => db.marksRecords.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const [selectedId, setSelectedId] = useState('');
  const active = results.find((r) => r.id === selectedId) ?? results[0];
  const stu = students.find((s) => s.id === active?.studentId);
  const stuMarks = marks.filter((m) => m.studentId === active?.studentId);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Report Cards"
        description="Printable versioned report cards with school branding and demonstration watermark."
        actions={
          <>
            <Select value={active?.id ?? ''} onChange={(e) => setSelectedId(e.target.value)} className="w-60 no-print">
              {results.map((r) => (
                <option key={r.id} value={r.id}>{students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId}</option>
              ))}
            </Select>
            <Button size="sm" onClick={() => window.print()} className="no-print"><Printer className="h-3.5 w-3.5" /> Print Report Card</Button>
          </>
        }
      />
      {active && stu && (
        <Card className="p-6 max-w-3xl mx-auto border-2 border-[#172554]/20">
          <div className="flex items-center justify-between border-b pb-4 mb-4">
            <div>
              <h2 className="text-lg font-bold text-[#172554] dark:text-indigo-200">{school?.schoolName ?? 'Cauvery Valley Academy'}</h2>
              <p className="text-xs text-[#64748B]">Term I Quarterly Progress Report · AY 2026-27 (Demonstration Copy)</p>
            </div>
            <img src={BRAND.logoLocal} alt="Logo" className="h-10 w-10 object-contain rounded bg-white p-0.5" />
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs mb-4 bg-[#F8FAFC] dark:bg-[#0F172A] p-3 rounded-lg">
            <div><strong>Student:</strong> {stu.fullName}</div>
            <div><strong>Admission No:</strong> <span className="font-mono">{stu.admissionNo}</span></div>
            <div><strong>Overall Score:</strong> {active.totalObtained} / {active.totalMax} ({active.percentage}%)</div>
            <div><strong>Final Grade:</strong> <span className="font-bold text-[#4338CA]">{active.grade} ({active.passStatus})</span></div>
          </div>
          <table className="w-full text-left border-collapse text-xs mb-4">
            <thead>
              <tr className="bg-[#172554] text-white">
                <th className="p-2.5">Subject</th>
                <th className="p-2.5 text-center">Max Marks</th>
                <th className="p-2.5 text-center">Obtained</th>
                <th className="p-2.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {stuMarks.map((m) => (
                <tr key={m.id}>
                  <td className="p-2.5 font-medium">{subjects.find((s) => s.id === m.subjectId)?.name ?? m.subjectId}</td>
                  <td className="p-2.5 text-center font-mono">{m.maxMarks}</td>
                  <td className="p-2.5 text-center font-mono font-bold">{m.obtainedMarks ?? '—'}</td>
                  <td className="p-2.5 text-center"><StatusBadge status={(m.obtainedMarks ?? 0) >= m.passMarks ? 'Pass' : 'Needs Review'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs italic text-[#475569] dark:text-[#CBD5E1]"><strong>Teacher Remarks:</strong> {active.teacherRemarks}</p>
        </Card>
      )}
    </div>
  );
}

export function HallTicketsPage() {
  const school = useLiveQuery(() => db.schoolProfiles.toCollection().first(), []);
  const students = useLiveQuery(() => db.students.limit(6).toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Hall Tickets" description="Printable examination hall tickets for Term II Half-Yearly Exams (Jan 2027)." actions={<Button size="sm" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print Hall Tickets</Button>} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {students.map((s) => (
          <Card key={s.id} className="p-4 border border-[#CBD5E1]">
            <div className="flex items-center justify-between border-b pb-2 mb-3">
              <div>
                <div className="text-xs font-bold text-[#172554] dark:text-indigo-300">{school?.schoolName ?? 'Cauvery Valley Academy'}</div>
                <div className="text-[11px] text-[#64748B]">Term II Exam Hall Ticket · DEMO</div>
              </div>
              <div className="h-9 w-9 rounded-full bg-[#4338CA] text-white text-xs font-bold flex items-center justify-center">{getInitials(s.fullName)}</div>
            </div>
            <div className="text-xs space-y-1">
              <div><strong>Candidate:</strong> {s.fullName}</div>
              <div><strong>Admission No:</strong> <span className="font-mono">{s.admissionNo}</span></div>
              <div><strong>Exam Hall:</strong> Examination Hall 1 · Jan 18 – Jan 29, 2027</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function PerformanceAnalyticsPage() {
  const marks = useLiveQuery(() => db.marksRecords.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const data = ['sub-eng', 'sub-tam', 'sub-mat', 'sub-sci', 'sub-soc'].map((subId) => {
    const subMarks = marks.filter((m) => m.subjectId === subId && m.obtainedMarks !== null);
    const avg = subMarks.length ? Number((subMarks.reduce((s, m) => s + (m.obtainedMarks ?? 0), 0) / subMarks.length).toFixed(1)) : 0;
    return { subject: subjects.find((s) => s.id === subId)?.name ?? subId, Average: avg };
  });

  return (
    <div className="space-y-5">
      <PageHeader title="Performance Analytics" description="Subject-wise average performance derived from published Term I marks." />
      <Card className="p-5">
        <h3 className="text-sm font-bold mb-3">Subject-wise Average Marks (out of 100)</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.4} />
              <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="Average" fill="#4338CA" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
