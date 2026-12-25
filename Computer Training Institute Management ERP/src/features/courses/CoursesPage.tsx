import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { formatINR, generateId, nowISO, rupeesToPaise } from '@/utils/format';
import type { Course, CourseModule, CoursePackage, TechnicalSkill } from '@/types/models';

export function CoursesPage() {
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const [catFilter, setCatFilter] = useState('ALL');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', category: 'Programming', difficulty: 'Beginner' as Course['difficulty'], duration: 3, theoryHours: 30, practicalHours: 60, fee: 12000 });

  const categories = Array.from(new Set(courses.map((c) => c.category)));
  const filtered = catFilter === 'ALL' ? courses : courses.filter((c) => c.category === catFilter);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code || !form.name) return;
    await db.courses.put({
      id: generateId('CRS'),
      code: form.code.toUpperCase(),
      name: form.name,
      category: form.category,
      description: `Custom training program in ${form.name}.`,
      difficulty: form.difficulty,
      duration: form.duration,
      durationUnit: 'Months',
      theoryHours: form.theoryHours,
      practicalHours: form.practicalHours,
      projectHours: 15,
      requiredSoftware: ['VS Code'],
      minComputerSpec: '8 GB RAM, 256 GB SSD',
      prerequisites: ['Basic computer literacy'],
      objectives: [`Complete ${form.name} curriculum`],
      standardFeePaise: rupeesToPaise(form.fee),
      version: 'v1.0',
      applicableBranchIds: ['BR-SLM', 'BR-ERD', 'BR-CBE'],
      status: 'Active',
      createdAt: nowISO(),
      updatedAt: nowISO(),
      createdBy: 'Demo Admin',
      updatedBy: 'Demo Admin',
    });
    toast.success(`Course ${form.name} added.`);
    setOpen(false);
  };

  const cols: ColumnDef<Course>[] = [
    { key: 'code', header: 'Code', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.code}</span> },
    { key: 'name', header: 'Course Name', render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-[11px] text-[var(--text-secondary)]">{r.requiredSoftware.join(', ')}</p></div> },
    { key: 'category', header: 'Category' },
    { key: 'difficulty', header: 'Level', render: (r) => <StatusBadge status={r.difficulty} /> },
    { key: 'hours', header: 'T / P / Prj Hrs', render: (r) => <span className="font-mono-num text-xs">{r.theoryHours} / {r.practicalHours} / {r.projectHours}</span>, sortValue: (r) => r.practicalHours },
    { key: 'standardFeePaise', header: 'Standard Fee', render: (r) => <span className="font-mono-num font-semibold">{formatINR(r.standardFeePaise)}</span> },
    { key: 'version', header: 'Ver' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Course Catalogue"
        subtitle="30 configurable technology training programs with theory/practical hours and software requirements."
        actions={
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">
            <Plus className="h-4 w-4" /> Add Course
          </button>
        }
      />
      <DataTable
        data={filtered}
        columns={cols}
        exportFilename="poeage-courses"
        toolbarExtra={
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="rounded-lg border bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs">
            <option value="ALL">All Categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        }
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Course">
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><label className="text-xs font-medium">Course Code *</label><input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" /></div>
          <div><label className="text-xs font-medium">Course Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" /></div>
          <div><label className="text-xs font-medium">Category</label><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" /></div>
          <div><label className="text-xs font-medium">Standard Fee (₹)</label><input type="number" value={form.fee} onChange={(e) => setForm({ ...form, fee: Number(e.target.value) })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm font-mono-num" /></div>
          <div><label className="text-xs font-medium">Theory Hours</label><input type="number" value={form.theoryHours} onChange={(e) => setForm({ ...form, theoryHours: Number(e.target.value) })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm font-mono-num" /></div>
          <div><label className="text-xs font-medium">Practical Hours</label><input type="number" value={form.practicalHours} onChange={(e) => setForm({ ...form, practicalHours: Number(e.target.value) })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm font-mono-num" /></div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 text-xs">Cancel</button>
            <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white">Save Course</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function CoursePackagesPage() {
  const packages = useLiveQuery(() => db.coursePackages.toArray(), []) ?? [];
  const cols: ColumnDef<CoursePackage>[] = [
    { key: 'code', header: 'Code', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.code}</span> },
    { key: 'name', header: 'Package Name' },
    { key: 'courseIds', header: 'Courses', render: (r) => <span className="font-mono-num">{r.courseIds.length} courses</span> },
    { key: 'durationMonths', header: 'Duration', render: (r) => `${r.durationMonths} Months` },
    { key: 'practicalHours', header: 'Practical Hrs', render: (r) => <span className="font-mono-num">{r.practicalHours} hrs</span> },
    { key: 'packageFeePaise', header: 'Package Fee', render: (r) => <span className="font-mono-num font-semibold">{formatINR(r.packageFeePaise)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Course Packages & Combo Programs" subtitle="Career-oriented multi-course bundles with combined hours and pricing." />
      <DataTable data={packages} columns={cols} exportFilename="poeage-packages" />
    </div>
  );
}

export function CurriculumPage() {
  const modules = useLiveQuery(() => db.courseModules.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const cols: ColumnDef<CourseModule>[] = [
    { key: 'code', header: 'Module Code', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.code}</span> },
    { key: 'courseId', header: 'Course', render: (r) => courses.find((c) => c.id === r.courseId)?.name ?? r.courseId },
    { key: 'name', header: 'Module Name' },
    { key: 'theoryHours', header: 'Theory Hrs', render: (r) => <span className="font-mono-num">{r.theoryHours}</span> },
    { key: 'practicalHours', header: 'Practical Hrs', render: (r) => <span className="font-mono-num">{r.practicalHours}</span> },
    { key: 'learningOutcomes', header: 'Learning Outcomes', render: (r) => <span className="text-xs text-[var(--text-secondary)]">{r.learningOutcomes}</span> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Curriculum & Learning Outcomes" subtitle="Structured hierarchy: Course → Module → Topic → Theory / Practical → Assessment → Project." />
      <DataTable data={modules} columns={cols} exportFilename="poeage-curriculum" />
    </div>
  );
}

export function SkillsPage() {
  const skills = useLiveQuery(() => db.technicalSkills.toArray(), []) ?? [];
  const cols: ColumnDef<TechnicalSkill>[] = [
    { key: 'code', header: 'Skill ID', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.code}</span> },
    { key: 'name', header: 'Technical Skill' },
    { key: 'category', header: 'Category' },
    { key: 'expectedCompetency', header: 'Expected Level', render: (r) => <StatusBadge status={r.expectedCompetency} /> },
    { key: 'description', header: 'Assessment Basis', render: (r) => <span className="text-xs text-[var(--text-secondary)]">{r.description}</span> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Technical Skill Framework" subtitle="Reusable competency catalog mapped to modules, practicals, and assessments." />
      <DataTable data={skills} columns={cols} exportFilename="poeage-skills" />
    </div>
  );
}
