import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { formatDate } from '@/config/regional';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';

export function AcademicYearsPage() {
  const years = useLiveQuery(() => db.academicYears.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.studentEnrollments.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Academic Years" description="Manage historical, active, and planned academic years." />
      <DataTable title="Academic Years" rows={years} columns={[
        { key: 'name', header: 'Academic Year', render: (r) => <span className="font-bold">{r.name} {r.isCurrent && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 text-[#4338CA]">Current</span>}</span> },
        { key: 'start', header: 'Start Date', render: (r) => formatDate(r.startDate) },
        { key: 'end', header: 'End Date', render: (r) => formatDate(r.endDate) },
        { key: 'stu', header: 'Enrollments', align: 'right', render: (r) => enrollments.filter((e) => e.academicYearId === r.id).length },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function TermsPage() {
  const terms = useLiveQuery(() => db.academicTerms.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Terms & Semesters" description="Configurable academic terms connected to exams and report cards." />
      <DataTable title="Terms" rows={terms} columns={[
        { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'name', header: 'Term Name', render: (r) => <span className="font-semibold">{r.name}</span> },
        { key: 'dates', header: 'Period', render: (r) => `${formatDate(r.startDate)} – ${formatDate(r.endDate)}` },
        { key: 'days', header: 'Working Days', align: 'center', render: (r) => r.workingDays },
        { key: 'exam', header: 'Exam Window', render: (r) => <span className="text-xs">{r.examWindow ?? '—'}</span> },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function GradesPage() {
  const grades = useLiveQuery(() => db.grades.orderBy('displayOrder').toArray(), []) ?? [];
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.studentEnrollments.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Classes & Grades" description="Configurable K-12 structure supporting Kindergarten through Higher Secondary." />
      <DataTable title="Grades" exportFilename="classes-grades" rows={grades} columns={[
        { key: 'code', header: 'Code', exportValue: (r) => r.code, render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'name', header: 'Grade', exportValue: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span> },
        { key: 'level', header: 'Level', exportValue: (r) => r.level, render: (r) => r.level },
        { key: 'sec', header: 'Sections', align: 'center', exportValue: (r) => sections.filter((s) => s.gradeId === r.id).length, render: (r) => sections.filter((s) => s.gradeId === r.id).length },
        { key: 'stu', header: 'Students', align: 'right', exportValue: (r) => enrollments.filter((e) => e.gradeId === r.id && e.status === 'Active').length, render: (r) => enrollments.filter((e) => e.gradeId === r.id && e.status === 'Active').length },
        { key: 'cap', header: 'Default Cap', align: 'right', exportValue: (r) => r.defaultCapacity, render: (r) => r.defaultCapacity },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function SectionsPage() {
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.studentEnrollments.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Sections" description="Class sections, class teachers, assigned rooms, and occupancy." />
      <DataTable title="Sections" exportFilename="sections" rows={sections} searchKeys={(r) => r.code} columns={[
        { key: 'code', header: 'Section Code', exportValue: (r) => r.code, render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'grade', header: 'Class', exportValue: (r) => grades.find((g) => g.id === r.gradeId)?.name ?? '—', render: (r) => `${grades.find((g) => g.id === r.gradeId)?.name ?? '—'} – ${r.name}` },
        { key: 'teacher', header: 'Class Teacher', exportValue: (r) => employees.find((e) => e.id === r.classTeacherId)?.fullName ?? '—', render: (r) => employees.find((e) => e.id === r.classTeacherId)?.fullName ?? '—' },
        { key: 'stu', header: 'Students / Cap', align: 'right', exportValue: (r) => `${enrollments.filter((e) => e.sectionId === r.id).length}/${r.capacity}`, render: (r) => `${enrollments.filter((e) => e.sectionId === r.id).length} / ${r.capacity}` },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function SubjectsPage() {
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Subjects" description="Core languages, sciences, mathematics, humanities, and electives." />
      <DataTable title="Subjects" exportFilename="subjects" rows={subjects} searchKeys={(r) => `${r.code} ${r.name} ${r.category}`} columns={[
        { key: 'code', header: 'Code', exportValue: (r) => r.code, render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
        { key: 'name', header: 'Subject', exportValue: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
        { key: 'cat', header: 'Category', exportValue: (r) => r.category, render: (r) => r.category },
        { key: 'per', header: 'Weekly Periods', align: 'center', exportValue: (r) => r.weeklyPeriods, render: (r) => r.weeklyPeriods },
        { key: 'prac', header: 'Practical', align: 'center', render: (r) => (r.hasPractical ? 'Yes' : 'No') },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function TeacherAssignmentsPage() {
  const assignments = useLiveQuery(() => db.teacherAssignments.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Teacher Subject Assignments" description="Subject allocations connected to timetable and workload calculations." />
      <DataTable title="Assignments" rows={assignments} columns={[
        { key: 'teacher', header: 'Teacher', render: (r) => employees.find((e) => e.id === r.teacherId)?.fullName ?? r.teacherId },
        { key: 'sec', header: 'Section', render: (r) => sections.find((s) => s.id === r.sectionId)?.code ?? r.sectionId },
        { key: 'sub', header: 'Subject', render: (r) => subjects.find((s) => s.id === r.subjectId)?.name ?? r.subjectId },
        { key: 'per', header: 'Weekly Periods', align: 'center', render: (r) => r.weeklyPeriods },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function ClassroomsPage() {
  const rooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Classrooms & Facilities" description="Classrooms, science laboratories, computer labs, library, and exam halls." />
      <DataTable title="Classrooms" exportFilename="classrooms" rows={rooms} searchKeys={(r) => `${r.code} ${r.name} ${r.type} ${r.building}`} columns={[
        { key: 'code', header: 'Code', exportValue: (r) => r.code, render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'name', header: 'Resource Name', exportValue: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
        { key: 'type', header: 'Type', exportValue: (r) => r.type, render: (r) => r.type },
        { key: 'bldg', header: 'Building / Floor', exportValue: (r) => `${r.building} (${r.floor})`, render: (r) => `${r.building} · ${r.floor}` },
        { key: 'cap', header: 'Capacity', align: 'right', exportValue: (r) => r.capacity, render: (r) => r.capacity },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function TimetablePage() {
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const [selectedSection, setSelectedSection] = useState('sec-g10-a');
  const entries = useLiveQuery(() => db.timetableEntries.where('sectionId').equals(selectedSection).toArray(), [selectedSection]) ?? [];

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;
  const periods = [1, 2, 3, 4, 5, 6];

  return (
    <div className="space-y-5">
      <PageHeader
        title="School Timetable"
        description="Conflict-free published weekly schedule by class and section."
        actions={
          <Select value={selectedSection} onChange={(e) => setSelectedSection(e.target.value)} className="w-56">
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {grades.find((g) => g.id === s.gradeId)?.name ?? s.code} – Section {s.name}
              </option>
            ))}
          </Select>
        }
      />

      <Card className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-[#F8FAFC] dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#334155]">
              <th className="p-3 text-xs font-bold text-[#64748B] w-28">Day</th>
              {periods.map((p) => (
                <th key={p} className="p-3 text-xs font-bold text-[#64748B] text-center min-w-[140px]">Period {p}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
            {days.map((day) => (
              <tr key={day}>
                <td className="p-3 text-xs font-bold text-[#172033] dark:text-[#F1F5F9] bg-[#F8FAFC]/60 dark:bg-[#0F172A]/40">{day}</td>
                {periods.map((p) => {
                  const slot = entries.find((e) => e.dayOfWeek === day && e.periodNumber === p);
                  const sub = subjects.find((s) => s.id === slot?.subjectId);
                  const teacher = employees.find((e) => e.id === slot?.teacherId);
                  return (
                    <td key={p} className="p-2 border-l border-[#E2E8F0] dark:border-[#334155]">
                      {slot ? (
                        <div className="p-2.5 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60">
                          <div className="text-xs font-bold text-[#4338CA] dark:text-indigo-300">{sub?.name ?? slot.subjectId}</div>
                          <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1] truncate mt-0.5">{teacher?.fullName ?? '—'}</div>
                          <div className="text-[10px] text-[#64748B] font-mono mt-0.5">{slot.startTime}–{slot.endTime}</div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#94A3B8]">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function SubstitutionsPage() {
  const subs = useLiveQuery(() => db.substitutions.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const teachers = employees.filter((e) => e.employeeType === 'Teaching');

  return (
    <div className="space-y-5">
      <PageHeader title="Teacher Substitution Management" description="Automatically tracked periods requiring substitutes for approved teacher leaves." />
      <DataTable title="Substitutions" rows={subs} columns={[
        { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
        { key: 'sec', header: 'Section', render: (r) => sections.find((s) => s.id === r.sectionId)?.code ?? r.sectionId },
        { key: 'per', header: 'Period', align: 'center', render: (r) => `P${r.periodNumber}` },
        { key: 'sub', header: 'Subject', render: (r) => subjects.find((s) => s.id === r.subjectId)?.name ?? r.subjectId },
        { key: 'abs', header: 'Absent Teacher', render: (r) => employees.find((e) => e.id === r.absentTeacherId)?.fullName ?? r.absentTeacherId },
        { key: 'rep', header: 'Substitute', render: (r) => (r.substituteTeacherId ? employees.find((e) => e.id === r.substituteTeacherId)?.fullName ?? 'Assigned' : <span className="text-[#DC2626] text-xs font-semibold">Unassigned</span>) },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        {
          key: 'act',
          header: 'Action',
          render: (r) =>
            r.status === 'Required' ? (
              <Button size="sm" variant="success" onClick={() => db.substitutions.update(r.id, { substituteTeacherId: teachers[5]?.id, status: 'Confirmed' }).then(() => toast.success('Substitute assigned and confirmed.'))}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Assign Available
              </Button>
            ) : null,
        },
      ]} />
    </div>
  );
}

export function CurriculumPage() {
  const chapters = useLiveQuery(() => db.curriculumChapters.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Curriculum & Syllabus Progress" description="Track chapter-wise planned versus completed teaching periods." />
      <DataTable title="Syllabus Chapters" rows={chapters} searchKeys={(r) => r.title} columns={[
        { key: 'grade', header: 'Class', render: (r) => grades.find((g) => g.id === r.gradeId)?.name ?? '—' },
        { key: 'sub', header: 'Subject', render: (r) => subjects.find((s) => s.id === r.subjectId)?.name ?? '—' },
        { key: 'title', header: 'Chapter', render: (r) => <span className="font-medium">{r.title}</span> },
        { key: 'prog', header: 'Progress', render: (r) => {
          const pct = Math.round((r.completedPeriods / r.plannedPeriods) * 100);
          return <div className="flex items-center gap-2"><div className="w-20 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden"><div className="h-full bg-[#059669]" style={{ width: `${pct}%` }} /></div><span className="text-xs font-mono">{pct}%</span></div>;
        }},
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function LessonPlansPage() {
  const plans = useLiveQuery(() => db.lessonPlans.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Lesson Plans" description="Teacher lesson planning, methodology, and approval workflow." />
      <DataTable title="Lesson Plans" rows={plans} columns={[
        { key: 'title', header: 'Lesson Title', render: (r) => <span className="font-medium">{r.title}</span> },
        { key: 'sub', header: 'Subject', render: (r) => subjects.find((s) => s.id === r.subjectId)?.name ?? '—' },
        { key: 'teacher', header: 'Teacher', render: (r) => employees.find((e) => e.id === r.teacherId)?.fullName ?? '—' },
        { key: 'meth', header: 'Methodology', render: (r) => <span className="text-xs">{r.methodology}</span> },
        { key: 'date', header: 'Planned Date', render: (r) => formatDate(r.plannedDate) },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function HomeworkPage() {
  const homeworks = useLiveQuery(() => db.homeworks.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Homework Management" description="Class homework feed connected to teacher, parent, and student portals." />
      <DataTable title="Homework" rows={homeworks} columns={[
        { key: 'title', header: 'Title', render: (r) => <span className="font-medium">{r.title}</span> },
        { key: 'sec', header: 'Section', render: (r) => sections.find((s) => s.id === r.sectionId)?.code ?? '—' },
        { key: 'sub', header: 'Subject', render: (r) => subjects.find((s) => s.id === r.subjectId)?.name ?? '—' },
        { key: 'due', header: 'Due Date', render: (r) => formatDate(r.dueDate) },
        { key: 'min', header: 'Est. Time', render: (r) => `${r.estimatedMinutes} min` },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function StudyMaterialsPage() {
  const mats = useLiveQuery(() => db.studyMaterials.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Study Materials" description="Notes, worksheets, revision guides, and sample question banks." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {mats.map((m) => (
          <Card key={m.id} className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-[#4338CA] dark:bg-indigo-950/60 dark:text-indigo-300">{m.materialType}</span>
              <StatusBadge status={m.status} />
            </div>
            <h3 className="text-sm font-bold">{m.title}</h3>
            <p className="text-xs text-[#64748B]">{m.description}</p>
            <div className="text-[11px] text-[#94A3B8] pt-1">
              {grades.find((g) => g.id === m.gradeId)?.name ?? ''} · {subjects.find((s) => s.id === m.subjectId)?.name ?? ''} · {formatDate(m.publishedDate)}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
