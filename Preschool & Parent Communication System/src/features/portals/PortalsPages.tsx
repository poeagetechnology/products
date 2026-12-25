import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import {
  Baby,
  CheckCircle2,
  Clock,
  Utensils,
  Moon,
  Sparkles,
  MessageSquare,
  IndianRupee,
  Download,
  Send,
  Calendar,
  LogOut,
  Users,
  FileText,
  Megaphone,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { formatDate, formatINRFromPaise, makeId, nowTimeHHMM, todayISO } from '@/utils/format';
import { generateDailyReportPDF, generateFeeReceiptPDF } from '@/services/pdf.service';
import { Button, Card, ChildAvatar, EmptyState, PageHeader, StatCard, StatusBadge, inputCls } from '@/components/common/UIPrimitives';

/* ================= PARENT PORTAL (Mobile-first warm timeline) ================= */
export function ParentPortalPage() {
  const { activeParentChildId, setActiveParentChildId } = useAppStore();
  const today = todayISO();

  // For demo: GD-001 has linked children CH-001 and CH-002
  const childGuardians = useLiveQuery(() => db.childGuardians.where('guardianId').equals('GD-001').toArray(), []) ?? [];
  const allChildren = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const linkedChildren = useMemo(() => {
    const ids = new Set(childGuardians.map((cg) => cg.childId));
    const list = allChildren.filter((c) => ids.has(c.id));
    return list.length > 0 ? list : allChildren.slice(0, 1);
  }, [childGuardians, allChildren]);

  const activeChild = linkedChildren.find((c) => c.id === activeParentChildId) ?? linkedChildren[0];
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const todayAtt = useLiveQuery(
    () => (activeChild ? db.attendanceSessions.where('[childId+date]').equals([activeChild.id, today]).first() : undefined),
    [activeChild?.id, today]
  );
  const careEvents = useLiveQuery(
    () =>
      activeChild
        ? db.dailyCareEvents
            .where('childId')
            .equals(activeChild.id)
            .filter((e) => e.date === today && e.visibility === 'parent_visible')
            .toArray()
        : [],
    [activeChild?.id, today]
  ) ?? [];
  const dailyReport = useLiveQuery(
    () => (activeChild ? db.dailyReports.where('[childId+date]').equals([activeChild.id, today]).first() : undefined),
    [activeChild?.id, today]
  );
  const announcements = useLiveQuery(() => db.announcements.where('status').equals('published').toArray(), []) ?? [];
  const feeDemands = useLiveQuery(
    () => (activeChild ? db.feeDemands.where('childId').equals(activeChild.id).toArray() : []),
    [activeChild?.id]
  ) ?? [];
  const payments = useLiveQuery(
    () => (activeChild ? db.payments.where('childId').equals(activeChild.id).toArray() : []),
    [activeChild?.id]
  ) ?? [];
  const portfolio = useLiveQuery(
    () =>
      activeChild
        ? db.portfolioItems
            .where('childId')
            .equals(activeChild.id)
            .filter((p) => p.status === 'published' && p.consentVerified)
            .toArray()
        : [],
    [activeChild?.id]
  ) ?? [];

  const [reqType, setReqType] = useState<'Leave request' | 'Late arrival notice' | 'Early pickup notice' | 'Parent meeting request'>('Leave request');
  const [reqDesc, setReqDesc] = useState('');

  if (!activeChild) return <EmptyState title="No linked child record found" />;
  const cls = classrooms.find((c) => c.id === activeChild.classroomId);

  const submitRequest = async () => {
    if (!reqDesc.trim()) {
      toast.error('Please enter brief details for your request.');
      return;
    }
    const now = new Date().toISOString();
    await db.parentRequests.add({
      id: makeId('REQ'),
      requestCode: `PRQ-${Date.now().toString().slice(-4)}`,
      guardianId: 'GD-001',
      childId: activeChild.id,
      branchId: activeChild.branchId,
      requestType: reqType,
      description: reqDesc.trim(),
      requestedDate: today,
      assignedStaffId: 'STF-007',
      status: 'submitted',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Demo Parent',
      updatedBy: 'Demo Parent',
    });
    setReqDesc('');
    toast.success('Parent request saved locally for administrator review.');
  };

  const outstanding = feeDemands.reduce(
    (s, d) => s + Math.max(0, d.grossAmountPaise - d.discountPaise - d.waiverPaise - d.paidAmountPaise),
    0
  );

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-fade-in">
      {/* Warm Parent Header */}
      <div className="rounded-2xl bg-gradient-to-r from-[#277D76] to-[#28544B] text-white p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <ChildAvatar name={activeChild.displayName} color="#E8C76C" size="lg" />
            <div>
              <p className="text-xs uppercase tracking-wider text-white/75 font-semibold">Parent Portal · Linked Child</p>
              <h1 className="text-xl font-bold font-heading">{activeChild.displayName}</h1>
              <p className="text-xs text-white/85">
                {cls?.name ?? 'Assigned Classroom'} · {activeChild.careSchedule} · {activeChild.childCode}
              </p>
            </div>
          </div>

          {linkedChildren.length > 1 && (
            <div className="flex items-center gap-2">
              {linkedChildren.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => setActiveParentChildId(ch.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    ch.id === activeChild.id ? 'bg-white text-[#28544B]' : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {ch.preferredName}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#E8C76C]" />
            Today: <strong className="capitalize">{(todayAtt?.status ?? 'not_arrived').replace(/_/g, ' ')}</strong>
            {todayAtt?.checkInTime && ` (${todayAtt.checkInTime})`}
          </span>
          <span className="flex items-center gap-1.5">
            <IndianRupee className="w-4 h-4 text-[#F2B78D]" />
            Balance: <strong>{formatINRFromPaise(outstanding)}</strong>
          </span>
          {dailyReport && (
            <button
              onClick={() => generateDailyReportPDF(activeChild, dailyReport, cls?.name ?? 'Classroom')}
              className="ml-auto inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 px-3 py-1 rounded-full font-medium"
            >
              <Download className="w-3.5 h-3.5" /> Download Daily Report
            </button>
          )}
        </div>
      </div>

      {/* Daily Timeline */}
      <Card className="p-5">
        <h2 className="text-base font-bold font-heading mb-1">Today's Little Moments</h2>
        <p className="text-xs text-muted-foreground mb-4">
          Chronological parent-visible updates for {formatDate(today)} (local demo data).
        </p>
        {careEvents.length === 0 ? (
          <EmptyState
            title="No daily care observations recorded for this child today."
            description="Teacher updates will appear here once published."
          />
        ) : (
          <div className="space-y-3 border-l-2 border-primary/25 ml-2 pl-4">
            {careEvents
              .sort((a, b) => a.eventTime.localeCompare(b.eventTime))
              .map((ev) => (
                <div key={ev.id} className="relative bg-muted/35 rounded-xl p-3">
                  <span className="absolute -left-[22px] top-4 w-3 h-3 rounded-full bg-primary ring-4 ring-card" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{ev.title}</span>
                    <span className="text-xs font-medium text-muted-foreground">{ev.eventTime}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{ev.description}</p>
                </div>
              ))}
          </div>
        )}
      </Card>

      {/* Daily Report + Portfolio */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5">
          <h2 className="text-sm font-bold font-heading mb-3">Daily Report Summary</h2>
          {dailyReport ? (
            <div className="space-y-2 text-xs">
              <p><strong>Attendance:</strong> {dailyReport.attendanceSummary}</p>
              <p><strong>Meals:</strong> {dailyReport.mealsSummary}</p>
              <p><strong>Nap:</strong> {dailyReport.napSummary}</p>
              <p><strong>Learning:</strong> {dailyReport.learningSummary}</p>
              <p><strong>Teacher Note:</strong> {dailyReport.teacherSummary}</p>
              <div className="pt-2">
                <StatusBadge status={dailyReport.status} />
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No daily report generated yet for today.</p>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-bold font-heading mb-3">Approved Learning Portfolio</h2>
          {portfolio.length === 0 ? (
            <p className="text-xs text-muted-foreground">No published portfolio items with verified consent.</p>
          ) : (
            <div className="space-y-2.5">
              {portfolio.slice(0, 4).map((p) => (
                <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-lg border bg-background">
                  <div className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center text-white" style={{ backgroundColor: p.artifactColor }}>
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{p.title}</p>
                    <p className="text-[11px] text-muted-foreground">{p.learningArea} · {formatDate(p.date)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Announcements & Fee Receipts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5">
          <h2 className="text-sm font-bold font-heading mb-3 flex items-center gap-1.5">
            <Megaphone className="w-4 h-4 text-primary" /> Announcements
          </h2>
          <div className="space-y-2.5">
            {announcements.slice(0, 3).map((a) => (
              <div key={a.id} className="p-3 rounded-lg bg-muted/40 border">
                <p className="text-xs font-semibold">{a.title}</p>
                <p className="text-[11px] text-muted-foreground mt-1">{a.description}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-bold font-heading mb-3">Recent Fee Receipts</h2>
          {payments.length === 0 ? (
            <p className="text-xs text-muted-foreground">No payments recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {payments.slice(0, 4).map((p) => (
                <div key={p.id} className="flex items-center justify-between p-2.5 rounded-lg border bg-background text-xs">
                  <div>
                    <p className="font-semibold">{p.receiptNumber}</p>
                    <p className="text-[11px] text-muted-foreground">{formatDate(p.paymentDate)} · {formatINRFromPaise(p.amountPaise)}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generateFeeReceiptPDF(activeChild, p, feeDemands.find((d) => d.id === p.feeDemandId))}
                  >
                    <Download className="w-3.5 h-3.5" /> PDF
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Submit Parent Request */}
      <Card className="p-5">
        <h2 className="text-sm font-bold font-heading mb-3">Submit Parent Request</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select value={reqType} onChange={(e) => setReqType(e.target.value as any)} className={inputCls}>
            <option>Leave request</option>
            <option>Late arrival notice</option>
            <option>Early pickup notice</option>
            <option>Parent meeting request</option>
          </select>
          <input
            value={reqDesc}
            onChange={(e) => setReqDesc(e.target.value)}
            placeholder="Brief note for the teacher/admin..."
            className={`${inputCls} sm:col-span-2`}
          />
        </div>
        <div className="mt-3 flex justify-end">
          <Button size="sm" onClick={submitRequest}>
            <Send className="w-3.5 h-3.5" /> Submit Request (Local Demo)
          </Button>
        </div>
      </Card>
    </div>
  );
}

/* ================= TEACHER WORKSPACE (Tablet-optimized quick logging) ================= */
export function TeacherPortalPage() {
  const { activeTeacherClassroomId, setActiveTeacherClassroomId, activeUserName } = useAppStore();
  const today = todayISO();
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const children = useLiveQuery(
    () => db.children.where('classroomId').equals(activeTeacherClassroomId).toArray(),
    [activeTeacherClassroomId]
  ) ?? [];
  const attendance = useLiveQuery(
    () => db.attendanceSessions.where('date').equals(today).toArray(),
    [today]
  ) ?? [];

  const logQuickCare = async (childId: string, childName: string, type: 'snack' | 'water' | 'nap' | 'mood') => {
    const now = new Date().toISOString();
    const time = nowTimeHHMM();
    const titles = {
      snack: 'Morning Snack',
      water: 'Water Observation',
      nap: 'Quiet Rest Logged',
      mood: 'Cheerful & Engaged',
    };
    const descs = {
      snack: `${childName} ate most of served snack.`,
      water: `${childName} drank some water after play.`,
      nap: `${childName} started resting at ${time}.`,
      mood: `${childName} appeared engaged during classroom play.`,
    };
    await db.dailyCareEvents.add({
      id: makeId('DCE'),
      childId,
      classroomId: activeTeacherClassroomId,
      branchId: children.find((c) => c.id === childId)?.branchId ?? 'BR-SALEM',
      date: today,
      eventTime: time,
      eventType: type,
      title: titles[type],
      description: descs[type],
      recordedBy: activeUserName,
      visibility: 'parent_visible',
      status: 'published',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    toast.success(`Logged ${titles[type]} for ${childName}`);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Teacher & Caregiver Workspace"
        description="Touch-friendly classroom roster for quick individual daily care logging."
        actions={
          <select
            value={activeTeacherClassroomId}
            onChange={(e) => setActiveTeacherClassroomId(e.target.value)}
            className={`${inputCls} max-w-[220px]`}
          >
            {classrooms.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {children.map((ch) => {
          const att = attendance.find((a) => a.childId === ch.id);
          return (
            <Card key={ch.id} className="p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <ChildAvatar name={ch.displayName} color={ch.avatarColor} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm truncate">{ch.displayName}</p>
                  <p className="text-xs text-muted-foreground">{ch.childCode} · {ch.careSchedule}</p>
                </div>
                <StatusBadge status={att?.status ?? 'not_arrived'} />
              </div>
              {ch.hasAllergyAlert && (
                <p className="text-[11px] px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200 font-medium">
                  Allergy note on file — review before meals
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Button size="sm" variant="outline" onClick={() => logQuickCare(ch.id, ch.preferredName, 'snack')}>
                  <Utensils className="w-3.5 h-3.5" /> Log Snack
                </Button>
                <Button size="sm" variant="outline" onClick={() => logQuickCare(ch.id, ch.preferredName, 'water')}>
                  <Clock className="w-3.5 h-3.5" /> Water
                </Button>
                <Button size="sm" variant="outline" onClick={() => logQuickCare(ch.id, ch.preferredName, 'nap')}>
                  <Moon className="w-3.5 h-3.5" /> Rest/Nap
                </Button>
                <Button size="sm" variant="outline" onClick={() => logQuickCare(ch.id, ch.preferredName, 'mood')}>
                  <Sparkles className="w-3.5 h-3.5" /> Mood
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ================= RECEPTION DESK ================= */
export function ReceptionPortalPage() {
  const navigate = useNavigate();
  const today = todayISO();
  const attendance = useLiveQuery(() => db.attendanceSessions.where('date').equals(today).toArray(), [today]) ?? [];
  const visitors = useLiveQuery(() => db.visitors.where('date').equals(today).toArray(), [today]) ?? [];
  const visits = useLiveQuery(() => db.centreVisits.toArray(), []) ?? [];
  const enquiries = useLiveQuery(() => db.enquiries.where('status').equals('new').toArray(), []) ?? [];

  const onSite = attendance.filter((a) => a.status === 'checked_in' || a.status === 'late_arrival').length;
  const checkedOut = attendance.filter((a) => a.status === 'checked_out').length;
  const onSiteVisitors = visitors.filter((v) => v.status === 'on_site').length;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Reception Desk Workspace"
        description="Front-desk arrivals, check-in, pickup reviews, centre visits, and visitor register."
        actions={
          <>
            <Button size="sm" onClick={() => navigate('/attendance/check-in')}>
              <CheckCircle2 className="w-3.5 h-3.5" /> Check In
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate('/attendance/check-out')}>
              <LogOut className="w-3.5 h-3.5" /> Check Out / Handover
            </Button>
            <Button size="sm" variant="secondary" onClick={() => navigate('/visitors')}>
              Visitor Register
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Recorded On Site" value={onSite} icon={<Baby className="w-5 h-5" />} accentColor="teal" />
        <StatCard label="Checked Out Today" value={checkedOut} icon={<LogOut className="w-5 h-5" />} accentColor="info" />
        <StatCard label="New Enquiries" value={enquiries.length} icon={<MessageSquare className="w-5 h-5" />} accentColor="sunshine" onClick={() => navigate('/admissions/enquiries')} />
        <StatCard label="Visitors On Site" value={onSiteVisitors} icon={<Users className="w-5 h-5" />} accentColor="lavender" onClick={() => navigate('/visitors')} />
      </div>

      <Card className="p-4">
        <h2 className="text-sm font-bold font-heading mb-3">Scheduled Centre Visits</h2>
        <div className="divide-y">
          {visits.slice(0, 8).map((v) => (
            <div key={v.id} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold">{v.parentName}</p>
                <p className="text-muted-foreground">{formatDate(v.visitDate)} at {v.startTime} · {v.purpose}</p>
              </div>
              <StatusBadge status={v.status} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ================= CENTRE DIRECTOR OVERVIEW ================= */
export function DirectorPortalPage() {
  const navigate = useNavigate();
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const approvals = useLiveQuery(() => db.approvals.where('status').equals('pending').toArray(), []) ?? [];
  const incidents = useLiveQuery(() => db.incidentReports.toArray(), []) ?? [];

  const totalCapacity = classrooms.reduce((s, c) => s + c.capacity, 0);
  const enrolled = children.filter((c) => c.enrollmentStatus === 'active').length;
  const staffPresent = staff.filter((s) => s.attendanceToday === 'present').length;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Centre Director Portal"
        description="Executive oversight of enrollment capacity, staffing coverage, approvals, and quality reviews."
        actions={
          <Button size="sm" onClick={() => navigate('/approvals')}>
            <FileText className="w-3.5 h-3.5" /> Open Approval Queue ({approvals.length})
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Seat Utilization" value={`${Math.round((enrolled / Math.max(1, totalCapacity)) * 100)}%`} sublabel={`${enrolled} / ${totalCapacity} seats`} icon={<Baby className="w-5 h-5" />} accentColor="teal" />
        <StatCard label="Staff On Duty" value={`${staffPresent} / ${staff.length}`} sublabel="Recorded today" icon={<Users className="w-5 h-5" />} accentColor="success" />
        <StatCard label="Pending Approvals" value={approvals.length} icon={<Calendar className="w-5 h-5" />} accentColor="warning" onClick={() => navigate('/approvals')} />
        <StatCard label="Incident Records" value={incidents.length} sublabel="Review queue" icon={<FileText className="w-5 h-5" />} accentColor="danger" onClick={() => navigate('/incidents')} />
      </div>

      <Card className="p-4">
        <h2 className="text-sm font-bold font-heading mb-3">Pending Approvals Queue</h2>
        <div className="divide-y">
          {approvals.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4">All approvals are up to date.</p>
          ) : (
            approvals.map((a) => (
              <div key={a.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                <div>
                  <p className="font-semibold">{a.title}</p>
                  <p className="text-muted-foreground">{a.module} · Requested by {a.requestedBy}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
