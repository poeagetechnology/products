import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, Calendar, ClipboardCheck, Plus, Send, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { formatDate, formatINR } from '@/config/regional';
import { uid } from '@/utils/cn';
import { calculateAttendancePercentage } from '@/services/erpServices';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, DemoBanner, Field, Input, KpiCard, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';

export function AnnouncementsPage() {
  const announcements = useLiveQuery(() => db.announcements.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] = useState<'All' | 'Staff' | 'Students' | 'Parents'>('All');

  const publish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const now = new Date().toISOString();
    await db.announcements.add({
      id: uid(),
      title: title.trim(),
      content: content.trim(),
      category: 'General',
      audience,
      publishDate: now.slice(0, 10),
      priority: 'Normal',
      status: 'Published',
      createdAt: now,
      updatedAt: now,
    });
    toast.success('Announcement published to workspace feeds.');
    setOpen(false);
    setTitle('');
    setContent('');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Announcements & Circulars" description="Published notices appear in relevant teacher, parent, and student portals." actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> New Announcement</Button>} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {announcements.map((a) => (
          <Card key={a.id} className="p-4 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-semibold text-[#4338CA]">{a.category} · {a.audience}</span>
              <StatusBadge status={a.priority} />
            </div>
            <h3 className="text-sm font-bold">{a.title}</h3>
            <p className="text-xs text-[#64748B]">{a.content}</p>
            <div className="text-[11px] text-[#94A3B8]">Published {formatDate(a.publishDate)}</div>
          </Card>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Publish Announcement">
        <form onSubmit={publish} className="space-y-3">
          <Field label="Title" required><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Audience"><Select value={audience} onChange={(e) => setAudience(e.target.value as typeof audience)}>{['All', 'Staff', 'Students', 'Parents'].map((a) => <option key={a}>{a}</option>)}</Select></Field>
          <Field label="Content" required><Textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Publish</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function MessageTemplatesPage() {
  const templates = useLiveQuery(() => db.communicationTemplates.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Communication Templates" description="Reusable English and Tamil templates for simulated reminders and notices." />
      <DemoBanner message="Simulation only — no external SMS, WhatsApp, or email message is sent." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((t) => (
          <Card key={t.id} className="p-4 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-[#4338CA]">{t.channel}</span>
              <StatusBadge status={t.language} />
            </div>
            <h3 className="text-sm font-bold">{t.name}</h3>
            <p className="text-xs text-[#64748B] bg-[#F8FAFC] dark:bg-[#0F172A] p-2.5 rounded-lg">{t.body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function SimulatedMessagesPage() {
  const logs = useLiveQuery(() => db.communicationLogs.toArray(), []) ?? [];
  const templates = useLiveQuery(() => db.communicationTemplates.toArray(), []) ?? [];
  const [recipient, setRecipient] = useState('Class 10-A Parents (8)');
  const [tplId, setTplId] = useState('');

  const simulateSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const tpl = templates.find((t) => t.id === tplId) ?? templates[0];
    if (!tpl) return;
    const now = new Date().toISOString();
    await db.communicationLogs.add({
      id: uid(),
      recipientRef: recipient,
      templateName: tpl.name,
      channel: tpl.channel,
      renderedMessage: tpl.body.replace('{{student_name}}', 'Demo Student').replace('{{fee_amount}}', '₹12,000').replace('{{due_date}}', '30 Nov 2026').replace('{{exam_name}}', 'Term II Half-Yearly').replace('{{class}}', 'Class 10-A').replace('{{event_date}}', '18 Jan 2027'),
      sentBy: 'Demo User',
      status: 'Simulated',
      createdAt: now,
      updatedAt: now,
    });
    toast.success('Simulated message logged locally (no external message sent).');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Simulated Message Centre" description="Preview and log communication drafts without external delivery services." />
      <DemoBanner message="Simulation only — no external message has been sent." />
      <Card className="p-4">
        <form onSubmit={simulateSend} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <Field label="Recipient Group"><Input value={recipient} onChange={(e) => setRecipient(e.target.value)} /></Field>
          <Field label="Template">
            <Select value={tplId || templates[0]?.id || ''} onChange={(e) => setTplId(e.target.value)}>
              {templates.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.language})</option>)}
            </Select>
          </Field>
          <Button type="submit"><Send className="h-4 w-4" /> Log Simulated Message</Button>
        </form>
      </Card>
      <DataTable title="Simulated Log" rows={logs} columns={[
        { key: 'rec', header: 'Recipient', render: (r) => r.recipientRef },
        { key: 'ch', header: 'Channel', render: (r) => r.channel },
        { key: 'msg', header: 'Message Preview', render: (r) => <span className="text-xs">{r.renderedMessage}</span> },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function ParentMeetingsPage() {
  const ptms = useLiveQuery(() => db.parentMeetings.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Parent-Teacher Meetings & Appointments" description="Scheduled PTM sessions and slot utilization." />
      <DataTable title="PTM Schedule" rows={ptms} columns={[
        { key: 'title', header: 'Meeting Title', render: (r) => <span className="font-semibold">{r.title}</span> },
        { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
        { key: 'cls', header: 'Applicable Classes', render: (r) => r.applicableClasses },
        { key: 'loc', header: 'Location', render: (r) => r.location },
        { key: 'slots', header: 'Slots Booked', align: 'center', render: (r) => `${r.slotsBooked} / ${r.totalSlots}` },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function TeacherWorkspacePage() {
  const navigate = useNavigate();
  const homeworks = useLiveQuery(() => db.homeworks.toArray(), []) ?? [];
  const lessonPlans = useLiveQuery(() => db.lessonPlans.toArray(), []) ?? [];
  const announcements = useLiveQuery(() => db.announcements.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader
        title="Teacher Workspace"
        description="Quick access to assigned classes, daily attendance, marks entry, homework, and lesson plans."
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => navigate('/attendance/daily')}><ClipboardCheck className="h-3.5 w-3.5" /> Take Attendance</Button>
            <Button size="sm" onClick={() => navigate('/examinations/marks')}>Enter Marks</Button>
          </>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Published Homework" value={homeworks.filter((h) => h.status === 'Published').length} icon={<BookOpen className="h-5 w-5" />} tone="indigo" onClick={() => navigate('/academics/homework')} />
        <KpiCard label="Lesson Plans" value={lessonPlans.length} icon={<Calendar className="h-5 w-5" />} tone="emerald" onClick={() => navigate('/academics/lesson-plans')} />
        <KpiCard label="School Notices" value={announcements.length} icon={<Calendar className="h-5 w-5" />} tone="amber" onClick={() => navigate('/communication/announcements')} />
      </div>
      <DataTable title="Recent Homework Feed" rows={homeworks.slice(0, 8)} columns={[
        { key: 'title', header: 'Title', render: (r) => r.title },
        { key: 'due', header: 'Due Date', render: (r) => formatDate(r.dueDate) },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function ParentWorkspacePage() {
  const students = useLiveQuery(() => db.students.limit(10).toArray(), []) ?? [];
  const [childId, setChildId] = useState('stu-0001');
  const child = students.find((s) => s.id === childId) ?? students[0];
  const attendance = useLiveQuery(() => (child ? db.studentAttendance.where('studentId').equals(child.id).toArray() : []), [child]) ?? [];
  const demands = useLiveQuery(() => (child ? db.feeDemands.where('studentId').equals(child.id).toArray() : []), [child]) ?? [];
  const results = useLiveQuery(() => (child ? db.resultRecords.where('studentId').equals(child.id).toArray() : []), [child]) ?? [];
  const announcements = useLiveQuery(() => db.announcements.toArray(), []) ?? [];

  const attCalc = calculateAttendancePercentage(attendance);
  const duePaise = demands.reduce((s, d) => s + d.balancePaise, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Parent / Guardian Workspace"
        description="Demonstration portal showing only the selected child's records."
        actions={
          <Select value={child?.id ?? ''} onChange={(e) => setChildId(e.target.value)} className="w-64">
            {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.admissionNo})</option>)}
          </Select>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Child Attendance" value={`${attCalc.percentage}%`} icon={<ClipboardCheck className="h-5 w-5" />} tone="emerald" />
        <KpiCard label="Outstanding Fees" value={formatINR(duePaise)} icon={<Wallet className="h-5 w-5" />} tone={duePaise > 0 ? 'amber' : 'emerald'} />
        <KpiCard label="Published Results" value={results.length ? `${results[0].percentage}% (${results[0].grade})` : 'Pending'} icon={<BookOpen className="h-5 w-5" />} tone="indigo" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-3">Fee Statement</h3>
          <div className="space-y-2 text-xs">
            {demands.map((d) => (
              <div key={d.id} className="p-2.5 rounded-lg border flex justify-between items-center">
                <span><strong>{d.installmentName}</strong> · Due {formatDate(d.dueDate)}</span>
                <div className="flex items-center gap-2"><span className="font-mono font-bold">{formatINR(d.balancePaise)}</span><StatusBadge status={d.status} /></div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-3">School Announcements</h3>
          <div className="space-y-2 text-xs">
            {announcements.slice(0, 4).map((a) => (
              <div key={a.id} className="p-2.5 rounded-lg border">
                <div className="font-bold">{a.title}</div>
                <div className="text-[#64748B] mt-0.5">{a.content}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function StudentWorkspacePage() {
  const homeworks = useLiveQuery(() => db.homeworks.where('status').equals('Published').limit(8).toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.studyMaterials.toArray(), []) ?? [];
  const exams = useLiveQuery(() => db.examGroups.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Student Workspace" description="Clean, accessible personal learning hub for timetable, homework, study materials, and exams." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard label="Active Homework" value={homeworks.length} icon={<BookOpen className="h-5 w-5" />} tone="indigo" />
        <KpiCard label="Study Materials" value={materials.length} icon={<BookOpen className="h-5 w-5" />} tone="emerald" />
        <KpiCard label="Upcoming Exams" value={exams.filter((e) => e.status === 'Scheduled').length} icon={<Calendar className="h-5 w-5" />} tone="amber" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-3">Homework Due</h3>
          <div className="space-y-2 text-xs">
            {homeworks.map((h) => (
              <div key={h.id} className="p-2.5 rounded-lg border flex justify-between items-center">
                <span className="font-medium">{h.title}</span>
                <span className="text-[#64748B]">Due {formatDate(h.dueDate)}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <h3 className="text-sm font-bold mb-3">Study Materials</h3>
          <div className="space-y-2 text-xs">
            {materials.map((m) => (
              <div key={m.id} className="p-2.5 rounded-lg border">
                <div className="font-bold">{m.title}</div>
                <div className="text-[#64748B]">{m.materialType} · {m.description}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
