import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { generateId } from '@/utils';
import { logActivity } from '@/services/activity.service';
import type { Course, DifficultyLevel, LearningMode } from '@/types/models';

export const CourseFormPage: React.FC = () => {
  const navigate = useNavigate();
  const categories = useLiveQuery(() => db.courseCategories.toArray(), []) ?? [];
  const departments = useLiveQuery(() => db.departments.toArray(), []) ?? [];
  const instructors = useLiveQuery(() => db.instructors.toArray(), []) ?? [];

  const [code, setCode] = useState('CS-301');
  const [title, setTitle] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [categoryId, setCategoryId] = useState('cat_1');
  const [departmentId, setDepartmentId] = useState('dept_1');
  const [instructorId, setInstructorId] = useState('instr_1');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [learningMode, setLearningMode] = useState<LearningMode>('Blended learning');
  const [estimatedHours, setEstimatedHours] = useState(32);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Course title is required.');
      return;
    }
    const now = new Date().toISOString();
    const id = generateId('crs');
    const dept = departments.find((d) => d.id === departmentId);
    const course: Course = {
      id,
      code: code.trim().toUpperCase(),
      title: title.trim(),
      shortDescription: shortDesc.trim() || `Structured course on ${title.trim()}.`,
      description: shortDesc.trim() || `Comprehensive curriculum for ${title.trim()}.`,
      categoryId,
      institutionId: dept?.institutionId ?? 'inst_1',
      departmentId,
      thumbnailColor: '#4338CA',
      instructorId,
      difficulty,
      estimatedHours: Number(estimatedHours) || 20,
      objectives: [`Understand core concepts of ${title.trim()}`, 'Apply learning via assessments'],
      prerequisites: ['None'],
      targetAudience: 'Enrolled learners',
      learningMode,
      language: 'English',
      completionThreshold: 80,
      enrollmentType: 'Open',
      enrollmentLimit: 120,
      availabilityStart: '2026-06-01',
      availabilityEnd: '2027-05-31',
      certificateAvailable: true,
      currentVersion: 1,
      status: 'Draft',
      createdAt: now,
      updatedAt: now,
      createdBy: 'admin',
      updatedBy: 'admin',
    };

    await db.transaction('rw', [db.courses, db.courseVersions], async () => {
      await db.courses.put(course);
      await db.courseVersions.put({
        id: generateId('cv'),
        courseId: id,
        versionNumber: 1,
        summary: 'Initial draft',
        snapshotTitle: course.title,
        isPublished: false,
        status: 'Draft',
        createdAt: now,
        updatedAt: now,
        createdBy: 'admin',
        updatedBy: 'admin',
      });
    });

    await logActivity('Courses', 'Created Course', course.code, `Created draft course "${course.title}".`);
    toast.success(`Course "${course.title}" created as Draft.`);
    navigate(`/courses/${id}/builder`);
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <Link to="/courses" className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Course Catalogue
      </Link>
      <PageHeader
        title="Create New Course"
        description="Configure course metadata before building modules, lessons, and assessments."
      />
      <form onSubmit={handleSubmit} className="rounded-lg border bg-card p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-medium block mb-1">Course Code *</label>
            <input value={code} onChange={(e) => setCode(e.target.value)} className="h-9 w-full rounded-md border bg-background px-3 text-sm font-mono" required />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium block mb-1">Course Title *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Applied Deep Learning" className="h-9 w-full rounded-md border bg-background px-3 text-sm" required />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium block mb-1">Short Description</label>
          <textarea value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} rows={3} placeholder="Summarize learning goals and target outcomes..." className="w-full rounded-md border bg-background p-3 text-sm" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium block mb-1">Category</label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="h-9 w-full rounded-md border bg-background px-2.5 text-sm">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Department</label>
            <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="h-9 w-full rounded-md border bg-background px-2.5 text-sm">
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Lead Instructor</label>
            <select value={instructorId} onChange={(e) => setInstructorId(e.target.value)} className="h-9 w-full rounded-md border bg-background px-2.5 text-sm">
              {instructors.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Estimated Hours</label>
            <input type="number" min={1} max={500} value={estimatedHours} onChange={(e) => setEstimatedHours(Number(e.target.value))} className="h-9 w-full rounded-md border bg-background px-3 text-sm font-mono" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Difficulty Level</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)} className="h-9 w-full rounded-md border bg-background px-2.5 text-sm">
              {['Beginner', 'Intermediate', 'Advanced', 'All Levels'].map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Learning Mode</label>
            <select value={learningMode} onChange={(e) => setLearningMode(e.target.value as LearningMode)} className="h-9 w-full rounded-md border bg-background px-2.5 text-sm">
              {['Self-paced', 'Instructor-led', 'Blended learning', 'Scheduled cohort', 'Assessment-only'].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t">
          <Link to="/courses" className="inline-flex h-9 items-center rounded-md border px-4 text-xs font-medium">Cancel</Link>
          <button type="submit" className="inline-flex h-9 items-center rounded-md bg-primary px-5 text-xs font-medium text-primary-foreground hover:bg-primary/90">
            Create &amp; Open Course Builder
          </button>
        </div>
      </form>
    </div>
  );
};
