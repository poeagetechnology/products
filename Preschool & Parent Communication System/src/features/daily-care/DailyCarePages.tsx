import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Download, CheckCircle2 } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { aggregateDailyReportFromRecords, calculateNapDurationMins } from '@/services/business.service';
import { generateDailyReportPDF } from '@/services/pdf.service';
import { makeId, nowTimeHHMM, todayISO } from '@/utils/format';
import type { DailyCareEvent, MealRecord, NapRecord, HygieneRecord, DailyReport } from '@/types';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, FormField, Modal, PageHeader, StatusBadge, inputCls } from '@/components/common/UIPrimitives';

/* ================= DAILY CARE TIMELINE ================= */
export function DailyCareTimelinePage() {
  const { activeUserName } = useAppStore();
  const today = todayISO();
  const events = useLiveQuery(() => db.dailyCareEvents.where('date').equals(today).toArray(), [today]) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ childId: 'CH-001', eventType: 'learning' as DailyCareEvent['eventType'], title: '', description: '' });

  const handleSave = async () => {
    if (!form.title.trim()) { toast.error('Title is required.'); return; }
    const ch = children.find((c) => c.id === form.childId);
    if (!ch) return;
    const now = new Date().toISOString();
    await db.dailyCareEvents.add({
      id: makeId('DCE'),
      childId: ch.id,
      classroomId: ch.classroomId,
      branchId: ch.branchId,
      date: today,
      eventTime: nowTimeHHMM(),
      eventType: form.eventType,
      title: form.title.trim(),
      description: form.description.trim() || form.title.trim(),
      recordedBy: activeUserName,
      visibility: form.eventType === 'toileting' ? 'staff_only' : 'parent_visible',
      status: 'published',
      createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
    });
    toast.success('Care event recorded.');
    setOpen(false);
    setForm({ ...form, title: '', description: '' });
  };

  const columns: ColumnDef<DailyCareEvent>[] = [
    { accessorKey: 'eventTime', header: 'Time' },
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'eventType', header: 'Type', cell: ({ row }) => <StatusBadge status="active" label={row.original.eventType.replace('_', ' ')} /> },
    { accessorKey: 'title', header: 'Title' },
    { accessorKey: 'description', header: 'Observation' },
    { accessorKey: 'visibility', header: 'Visibility', cell: ({ row }) => <span className="text-xs capitalize">{row.original.visibility.replace('_', ' ')}</span> },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Daily Care Activity Timeline"
        description="Chronological care events recorded for children today. Private toileting details are restricted from group feeds."
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Log Care Event</Button>}
      />
      <DataTable data={events} columns={columns} searchPlaceholder="Search care events..." exportFilename={`care-timeline-${today}`} />
      <Modal open={open} onClose={() => setOpen(false)} title="Record Daily Care Event">
        <div className="space-y-3">
          <FormField label="Child">
            <select className={inputCls} value={form.childId} onChange={(e) => setForm({ ...form, childId: e.target.value })}>
              {children.slice(0, 60).map((c) => <option key={c.id} value={c.id}>{c.displayName} ({c.childCode})</option>)}
            </select>
          </FormField>
          <FormField label="Event Type">
            <select className={inputCls} value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value as any })}>
              <option value="learning">Learning activity</option>
              <option value="outdoor_play">Outdoor play</option>
              <option value="water">Water observation</option>
              <option value="mood">Mood observation</option>
              <option value="parent_note">Parent note</option>
            </select>
          </FormField>
          <FormField label="Title" required>
            <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Block Building Corner" />
          </FormField>
          <FormField label="Factual Description">
            <textarea rows={2} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </FormField>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave}>Save Event</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ================= MEALS & SNACKS ================= */
export function MealsPage() {
  const { activeUserName } = useAppStore();
  const today = todayISO();
  const meals = useLiveQuery(() => db.mealRecords.where('date').equals(today).toArray(), [today]) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    childId: 'CH-001',
    mealType: 'Lunch' as MealRecord['mealType'],
    foodServed: 'Sambar rice & steamed carrots',
    intakeObservation: 'Ate most' as MealRecord['intakeObservation'],
    notes: '',
  });

  const handleSave = async () => {
    const ch = children.find((c) => c.id === form.childId);
    if (!ch) return;
    const now = new Date().toISOString();
    const time = nowTimeHHMM();
    await db.mealRecords.add({
      id: makeId('ML'),
      childId: ch.id,
      classroomId: ch.classroomId,
      date: today,
      mealTime: time,
      mealType: form.mealType,
      foodServed: form.foodServed,
      intakeObservation: form.intakeObservation,
      recordedBy: activeUserName,
      notes: form.notes,
      allergyWarningShown: ch.hasAllergyAlert,
      createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
    });
    await db.dailyCareEvents.add({
      id: makeId('DCE'),
      childId: ch.id,
      classroomId: ch.classroomId,
      branchId: ch.branchId,
      date: today,
      eventTime: time,
      eventType: 'meal',
      title: form.mealType,
      description: `${form.foodServed} — ${form.intakeObservation}.`,
      recordedBy: activeUserName,
      visibility: 'parent_visible',
      status: 'published',
      createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
    });
    toast.success(`Meal observation recorded for ${ch.preferredName}.`);
    setOpen(false);
  };

  const columns: ColumnDef<MealRecord>[] = [
    { accessorKey: 'mealTime', header: 'Time' },
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'mealType', header: 'Meal Type' },
    { accessorKey: 'foodServed', header: 'Food Served' },
    { accessorKey: 'intakeObservation', header: 'Observation', cell: ({ row }) => <StatusBadge status="active" label={row.original.intakeObservation} /> },
    { accessorKey: 'allergyWarningShown', header: 'Dietary Ref', cell: ({ row }) => row.original.allergyWarningShown ? <StatusBadge status="pending_review" label="Reviewed" /> : '—' },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Meal & Snack Observations"
        description="Neutral intake observations only. No calorie counting or coercive feeding guidance."
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Log Meal</Button>}
      />
      <DataTable data={meals} columns={columns} searchPlaceholder="Search meal logs..." exportFilename={`meals-${today}`} />
      <Modal open={open} onClose={() => setOpen(false)} title="Record Meal Observation">
        <div className="space-y-3">
          <FormField label="Child">
            <select className={inputCls} value={form.childId} onChange={(e) => setForm({ ...form, childId: e.target.value })}>
              {children.slice(0, 60).map((c) => <option key={c.id} value={c.id}>{c.displayName}{c.hasAllergyAlert ? ' (Dietary Alert)' : ''}</option>)}
            </select>
          </FormField>
          <FormField label="Meal Type">
            <select className={inputCls} value={form.mealType} onChange={(e) => setForm({ ...form, mealType: e.target.value as any })}>
              <option>Breakfast</option>
              <option>Morning snack</option>
              <option>Lunch</option>
              <option>Afternoon snack</option>
              <option>Evening snack</option>
              <option>Parent-provided</option>
            </select>
          </FormField>
          <FormField label="Food Served">
            <input className={inputCls} value={form.foodServed} onChange={(e) => setForm({ ...form, foodServed: e.target.value })} />
          </FormField>
          <FormField label="Neutral Intake Observation">
            <select className={inputCls} value={form.intakeObservation} onChange={(e) => setForm({ ...form, intakeObservation: e.target.value as any })}>
              <option>Ate some</option>
              <option>Ate most</option>
              <option>Ate all served</option>
              <option>Declined</option>
              <option>Not observed</option>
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

/* ================= NAP RECORDS ================= */
export function NapsPage() {
  const { activeUserName } = useAppStore();
  const today = todayISO();
  const naps = useLiveQuery(() => db.napRecords.where('date').equals(today).toArray(), [today]) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ childId: 'CH-001', restStart: '13:30', restEnd: '14:45', notes: '' });

  const handleSave = async () => {
    const calc = calculateNapDurationMins(form.restStart, form.restEnd);
    if (!calc.valid) {
      toast.error(calc.error ?? 'Invalid nap time range.');
      return;
    }
    const ch = children.find((c) => c.id === form.childId);
    if (!ch) return;
    const now = new Date().toISOString();
    await db.napRecords.add({
      id: makeId('NP'),
      childId: ch.id,
      classroomId: ch.classroomId,
      date: today,
      restStart: form.restStart,
      restEnd: form.restEnd,
      durationMins: calc.mins,
      restStatus: 'completed',
      caregiverId: activeUserName,
      notes: form.notes,
      createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
    });
    toast.success(`Nap recorded (${calc.mins} mins).`);
    setOpen(false);
  };

  const columns: ColumnDef<NapRecord>[] = [
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'restStart', header: 'Start' },
    { accessorKey: 'restEnd', header: 'End', cell: ({ row }) => row.original.restEnd ?? 'Resting' },
    { accessorKey: 'durationMins', header: 'Duration (mins)' },
    { accessorKey: 'restStatus', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.restStatus} /> },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Nap & Rest Records"
        description="Chronological rest duration logging. Not a substitute for live sleep safety supervision."
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Log Nap</Button>}
      />
      <DataTable data={naps} columns={columns} searchPlaceholder="Search nap records..." exportFilename={`naps-${today}`} />
      <Modal open={open} onClose={() => setOpen(false)} title="Record Nap Period">
        <div className="space-y-3">
          <FormField label="Child">
            <select className={inputCls} value={form.childId} onChange={(e) => setForm({ ...form, childId: e.target.value })}>
              {children.slice(0, 60).map((c) => <option key={c.id} value={c.id}>{c.displayName}</option>)}
            </select>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Rest Start"><input type="time" className={inputCls} value={form.restStart} onChange={(e) => setForm({ ...form, restStart: e.target.value })} /></FormField>
            <FormField label="Rest End"><input type="time" className={inputCls} value={form.restEnd} onChange={(e) => setForm({ ...form, restEnd: e.target.value })} /></FormField>
          </div>
          <FormField label="Notes"><input className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></FormField>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave}>Save Nap</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ================= HYGIENE & MOOD ================= */
export function HygienePage() {
  const hygiene = useLiveQuery(() => db.hygieneRecords.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const columns: ColumnDef<HygieneRecord>[] = [
    { accessorKey: 'date', header: 'Date' },
    { accessorKey: 'time', header: 'Time' },
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'careType', header: 'Care Type' },
    { accessorKey: 'visibility', header: 'Visibility', cell: ({ row }) => <StatusBadge status={row.original.visibility === 'staff_only' ? 'pending' : 'active'} label={row.original.visibility.replace('_', ' ')} /> },
    { accessorKey: 'notes', header: 'Notes' },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Hygiene & Toileting Records"
        description="Respectful, neutral care logs. Private toileting details never appear in group feeds or public dashboards."
      />
      <DataTable data={hygiene} columns={columns} searchPlaceholder="Search hygiene records..." />
    </div>
  );
}

/* ================= DAILY REPORTS ================= */
export function DailyReportsPage() {
  const { activeUserName } = useAppStore();
  const today = todayISO();
  const reports = useLiveQuery(() => db.dailyReports.where('date').equals(today).toArray(), [today]) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];

  const generateDraftForChild = async () => {
    const ch = children.find((c) => !reports.some((r) => r.childId === c.id) && c.enrollmentStatus === 'active');
    if (!ch) { toast.info('All active children already have daily reports for today.'); return; }
    const sess = await db.attendanceSessions.where('[childId+date]').equals([ch.id, today]).first();
    const mls = await db.mealRecords.where('childId').equals(ch.id).filter((m) => m.date === today).toArray();
    const nps = await db.napRecords.where('childId').equals(ch.id).filter((n) => n.date === today).toArray();
    const evs = await db.dailyCareEvents.where('childId').equals(ch.id).filter((e) => e.date === today).toArray();
    const agg = aggregateDailyReportFromRecords(sess, mls, nps, evs);
    const now = new Date().toISOString();
    await db.dailyReports.add({
      id: makeId('DR'),
      childId: ch.id,
      classroomId: ch.classroomId,
      branchId: ch.branchId,
      date: today,
      ...agg,
      teacherSummary: 'Draft generated strictly from recorded local observations.',
      status: 'draft',
      createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
    });
    toast.success(`Generated draft report for ${ch.displayName}.`);
  };

  const columns: ColumnDef<DailyReport>[] = [
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'classroomId', header: 'Classroom', cell: ({ row }) => classrooms.find((c) => c.id === row.original.classroomId)?.name ?? '—' },
    { accessorKey: 'mealsSummary', header: 'Meals', cell: ({ row }) => <span className="text-xs line-clamp-1 max-w-[180px]">{row.original.mealsSummary}</span> },
    { accessorKey: 'napSummary', header: 'Nap', cell: ({ row }) => <span className="text-xs">{row.original.napSummary}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const ch = children.find((c) => c.id === row.original.childId);
        const cls = classrooms.find((c) => c.id === row.original.classroomId);
        return (
          <div className="flex items-center gap-1.5">
            {row.original.status !== 'published' && (
              <Button size="sm" variant="outline" onClick={async () => { await db.dailyReports.update(row.original.id, { status: 'published', publishedBy: activeUserName }); toast.success('Report published to linked parent view.'); }}>
                <CheckCircle2 className="w-3.5 h-3.5" /> Publish
              </Button>
            )}
            {ch && (
              <Button size="sm" variant="ghost" onClick={() => generateDailyReportPDF(ch, row.original, cls?.name ?? 'Classroom')}>
                <Download className="w-3.5 h-3.5" /> PDF
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Daily Child Reports"
        description="Aggregated strictly from actual recorded events — displays 'Not recorded' where absent."
        actions={<Button size="sm" onClick={generateDraftForChild}><Plus className="w-4 h-4" /> Generate Missing Draft</Button>}
      />
      <DataTable data={reports} columns={columns} searchPlaceholder="Search daily reports..." exportFilename={`daily-reports-${today}`} />
    </div>
  );
}
