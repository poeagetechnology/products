import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Download, Sparkles } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { generateProgressReportPDF } from '@/services/pdf.service';
import { formatDate, makeId, todayISO } from '@/utils/format';
import type { LearningActivity, DevelopmentObservation, ParentMeeting } from '@/types';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, FormField, Modal, PageHeader, StatusBadge, inputCls } from '@/components/common/UIPrimitives';

export function CurriculumPage() {
  const themes = useLiveQuery(() => db.learningThemes.toArray(), []) ?? [];
  const programs = useLiveQuery(() => db.programs.toArray(), []) ?? [];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Early Learning Curriculum & Themes" description="Play-based learning framework organized by theme and developmental area." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {themes.map((t) => (
          <Card key={t.id} className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-bold font-heading text-sm">{t.title}</p>
                <p className="text-xs text-primary font-medium">{t.learningArea}</p>
              </div>
              <StatusBadge status={t.status} />
            </div>
            <p className="text-xs text-muted-foreground">{t.description}</p>
            <p className="text-[11px] text-muted-foreground pt-1 border-t">
              Program: {programs.find((p) => p.id === t.programId)?.name ?? 'All'} · {t.durationWeeks} weeks
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ActivitiesPage() {
  const activities = useLiveQuery(() => db.learningActivities.toArray(), []) ?? [];
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const columns: ColumnDef<LearningActivity>[] = [
    { accessorKey: 'activityCode', header: 'Code' },
    { accessorKey: 'title', header: 'Activity' },
    { accessorKey: 'learningArea', header: 'Learning Area' },
    { accessorKey: 'classroomId', header: 'Classroom', cell: ({ row }) => classrooms.find((c) => c.id === row.original.classroomId)?.name ?? '—' },
    { accessorKey: 'plannedDate', header: 'Date', cell: ({ row }) => formatDate(row.original.plannedDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Classroom Activity Plans" description="Daily and weekly play-based learning activities." />
      <DataTable data={activities} columns={columns} searchPlaceholder="Search activities..." exportFilename="activity-plans" />
    </div>
  );
}

export function ObservationsPage() {
  const { activeUserName } = useAppStore();
  const observations = useLiveQuery(() => db.developmentObservations.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    childId: 'CH-001',
    learningArea: 'Early numeracy',
    activityContext: 'Colour sorting tray',
    factualObservation: '',
    category: 'Observed Independently' as DevelopmentObservation['category'],
  });

  const handleSave = async () => {
    if (!form.factualObservation.trim()) { toast.error('Factual observation text is required.'); return; }
    const ch = children.find((c) => c.id === form.childId);
    if (!ch) return;
    const now = new Date().toISOString();
    await db.developmentObservations.add({
      id: makeId('OBS'),
      childId: ch.id,
      classroomId: ch.classroomId,
      date: todayISO(),
      learningArea: form.learningArea,
      activityContext: form.activityContext,
      factualObservation: form.factualObservation.trim(),
      educatorSupport: 'Positive open-ended prompt',
      category: form.category,
      recordedBy: activeUserName,
      visibility: 'parent_visible',
      createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
    });
    toast.success('Development observation saved.');
    setOpen(false);
    setForm({ ...form, factualObservation: '' });
  };

  const columns: ColumnDef<DevelopmentObservation>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'learningArea', header: 'Learning Area' },
    { accessorKey: 'factualObservation', header: 'Factual Observation', cell: ({ row }) => <span className="text-xs line-clamp-2 max-w-[260px]">{row.original.factualObservation}</span> },
    { accessorKey: 'category', header: 'Label', cell: ({ row }) => <StatusBadge status="active" label={row.original.category} /> },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Child Development Observations"
        description="Factual, non-clinical educator observations. No competitive grades or diagnoses."
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Add Observation</Button>}
      />
      <DataTable data={observations} columns={columns} searchPlaceholder="Search observations..." exportFilename="development-observations" />
      <Modal open={open} onClose={() => setOpen(false)} title="Record Factual Observation">
        <div className="space-y-3">
          <FormField label="Child">
            <select className={inputCls} value={form.childId} onChange={(e) => setForm({ ...form, childId: e.target.value })}>
              {children.slice(0, 60).map((c) => <option key={c.id} value={c.id}>{c.displayName}</option>)}
            </select>
          </FormField>
          <FormField label="Learning Area">
            <select className={inputCls} value={form.learningArea} onChange={(e) => setForm({ ...form, learningArea: e.target.value })}>
              <option>Language and communication</option>
              <option>Early literacy</option>
              <option>Early numeracy</option>
              <option>Creative expression</option>
              <option>Social participation</option>
              <option>Fine motor activities</option>
            </select>
          </FormField>
          <FormField label="Factual Observation" required>
            <textarea rows={3} className={inputCls} value={form.factualObservation} onChange={(e) => setForm({ ...form, factualObservation: e.target.value })} placeholder="Describe what was observed without diagnostic labels..." />
          </FormField>
          <FormField label="Observational Label">
            <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as any })}>
              <option>Not Yet Observed</option>
              <option>Observed with Support</option>
              <option>Observed Independently</option>
              <option>Observed Consistently in Recorded Contexts</option>
            </select>
          </FormField>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave}>Save Observation</Button>
        </div>
      </Modal>
    </div>
  );
}

export function PortfoliosPage() {
  const items = useLiveQuery(() => db.portfolioItems.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Learning Portfolios" description="Consent-checked original artifacts and teacher descriptions." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((p) => {
          const ch = children.find((c) => c.id === p.childId);
          return (
            <Card key={p.id} className="overflow-hidden">
              <div className="h-24 flex items-center justify-center text-white" style={{ backgroundColor: p.artifactColor }}>
                <Sparkles className="w-8 h-8 opacity-90" />
              </div>
              <div className="p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-sm">{p.title}</p>
                  <StatusBadge status={p.status} />
                </div>
                <p className="text-xs text-primary font-medium">{ch?.displayName ?? p.childId} · {p.artifactType}</p>
                <p className="text-xs text-muted-foreground">{p.teacherDescription}</p>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Consent: {p.consentVerified ? 'Verified (Demo)' : 'Pending Review — Hidden from parent'}
                </p>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function ProgressReportsPage() {
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const observations = useLiveQuery(() => db.developmentObservations.toArray(), []) ?? [];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Qualitative Progress Reports" description="Export observation-based PDF reports for individual children. No grades or rankings." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {children.slice(0, 18).map((ch) => {
          const obs = observations.filter((o) => o.childId === ch.id);
          const cls = classrooms.find((c) => c.id === ch.classroomId);
          return (
            <Card key={ch.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">{ch.displayName}</p>
                <p className="text-xs text-muted-foreground">{cls?.name} · {obs.length} observations</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => generateProgressReportPDF(ch, cls?.name ?? 'Classroom', obs)}>
                <Download className="w-3.5 h-3.5" /> PDF
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function ParentMeetingsPage() {
  const meetings = useLiveQuery(() => db.parentMeetings.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const guardians = useLiveQuery(() => db.guardians.toArray(), []) ?? [];
  const columns: ColumnDef<ParentMeeting>[] = [
    { accessorKey: 'meetingDate', header: 'Date', cell: ({ row }) => formatDate(row.original.meetingDate) },
    { accessorKey: 'startTime', header: 'Time' },
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? '—' },
    { accessorKey: 'guardianId', header: 'Guardian', cell: ({ row }) => guardians.find((g) => g.id === row.original.guardianId)?.name ?? '—' },
    { accessorKey: 'purpose', header: 'Purpose' },
    { accessorKey: 'mode', header: 'Mode' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Parent-Teacher Meetings" description="Schedule and track orientation, portfolio review, and progress meetings." />
      <DataTable data={meetings} columns={columns} searchPlaceholder="Search meetings..." exportFilename="parent-meetings" />
    </div>
  );
}
