import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Baby,
  CheckCircle2,
  Clock,
  LogOut,
  UserX,
  School,
  Users,
  FileText,
  MessageSquare,
  Calendar,
  IndianRupee,
  AlertCircle,
  Plus,
  Utensils,
  Moon,
  Megaphone,
  ShieldAlert,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { format, subDays } from 'date-fns';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { hasPermission } from '@/config/roles';
import { formatINRFromPaise, todayISO } from '@/utils/format';
import { Button, Card, PageHeader, StatCard, StatusBadge, ChildAvatar } from '@/components/common/UIPrimitives';

const CHART_COLORS = ['#277D76', '#8875C7', '#F2B78D', '#E8C76C', '#28544B', '#3B82A6'];

export function DashboardPage() {
  const navigate = useNavigate();
  const { activeBranchId, activeRole } = useAppStore();
  const today = todayISO();
  const [classroomFilter, setClassroomFilter] = useState('all');

  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.attendanceSessions.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const dailyReports = useLiveQuery(() => db.dailyReports.toArray(), []) ?? [];
  const messages = useLiveQuery(() => db.messages.toArray(), []) ?? [];
  const meetings = useLiveQuery(() => db.parentMeetings.toArray(), []) ?? [];
  const feeDemands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const daycare = useLiveQuery(() => db.daycareEnrollments.toArray(), []) ?? [];
  const requests = useLiveQuery(() => db.parentRequests.toArray(), []) ?? [];
  const incidents = useLiveQuery(() => db.incidentReports.toArray(), []) ?? [];

  const scopedChildren = useMemo(
    () =>
      children.filter(
        (c) =>
          (activeBranchId === 'all' || c.branchId === activeBranchId) &&
          (classroomFilter === 'all' || c.classroomId === classroomFilter)
      ),
    [children, activeBranchId, classroomFilter]
  );

  const scopedClassrooms = useMemo(
    () => classrooms.filter((c) => activeBranchId === 'all' || c.branchId === activeBranchId),
    [classrooms, activeBranchId]
  );

  const childIdsSet = useMemo(() => new Set(scopedChildren.map((c) => c.id)), [scopedChildren]);

  const todayAtt = useMemo(
    () => attendance.filter((a) => a.date === today && childIdsSet.has(a.childId)),
    [attendance, today, childIdsSet]
  );

  const stats = useMemo(() => {
    const enrolled = scopedChildren.filter((c) => c.enrollmentStatus === 'active').length;
    const checkedIn = todayAtt.filter((a) => a.status === 'checked_in' || a.status === 'late_arrival').length;
    const checkedOut = todayAtt.filter((a) => a.status === 'checked_out').length;
    const absent = todayAtt.filter((a) => a.status === 'absent').length;
    const staffOnDuty = staff.filter(
      (s) => (activeBranchId === 'all' || s.branchId === activeBranchId) && s.attendanceToday === 'present'
    ).length;
    const reportsPending = dailyReports.filter(
      (r) => r.date === today && childIdsSet.has(r.childId) && r.status !== 'published'
    ).length;
    const reportsPublished = dailyReports.filter(
      (r) => r.date === today && childIdsSet.has(r.childId) && r.status === 'published'
    ).length;
    const unreadMessages = messages.filter((m) => !m.read).length;
    const upcomingMeetings = meetings.filter((m) => m.status === 'scheduled' || m.status === 'requested').length;
    const monthlyCollected = payments
      .filter((p) => (activeBranchId === 'all' || p.branchId === activeBranchId) && p.status === 'completed')
      .reduce((acc, p) => acc + p.amountPaise, 0);
    const outstanding = feeDemands
      .filter((d) => activeBranchId === 'all' || d.branchId === activeBranchId)
      .reduce((acc, d) => acc + Math.max(0, d.grossAmountPaise - d.discountPaise - d.waiverPaise - d.paidAmountPaise), 0);
    const activeDaycare = daycare.filter(
      (d) => (activeBranchId === 'all' || d.branchId === activeBranchId) && d.status === 'active'
    ).length;
    return {
      enrolled,
      checkedIn,
      checkedOut,
      absent,
      staffOnDuty,
      reportsPending,
      reportsPublished,
      unreadMessages,
      upcomingMeetings,
      monthlyCollected,
      outstanding,
      activeDaycare,
    };
  }, [scopedChildren, todayAtt, staff, activeBranchId, dailyReports, today, childIdsSet, messages, meetings, payments, feeDemands, daycare]);

  // Chart 1: 7-day Attendance Trend
  const attendanceTrend = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = format(subDays(new Date(), 6 - i), 'yyyy-MM-dd');
      const dayRows = attendance.filter((a) => a.date === d && childIdsSet.has(a.childId));
      const present = dayRows.filter((a) => a.status === 'checked_in' || a.status === 'late_arrival' || a.status === 'checked_out').length;
      const absent = dayRows.filter((a) => a.status === 'absent').length;
      return { day: format(subDays(new Date(), 6 - i), 'dd MMM'), present, absent };
    });
  }, [attendance, childIdsSet]);

  // Chart 2: Classroom Occupancy
  const occupancyData = useMemo(
    () =>
      scopedClassrooms.slice(0, 8).map((cls) => ({
        name: cls.name.split(' ')[0],
        enrolled: children.filter((c) => c.classroomId === cls.id && c.enrollmentStatus === 'active').length,
        capacity: cls.capacity,
      })),
    [scopedClassrooms, children]
  );

  // Chart 3: Daily Report Status Pie
  const reportPie = useMemo(
    () => [
      { name: 'Published', value: stats.reportsPublished },
      { name: 'Pending/Draft', value: stats.reportsPending },
    ],
    [stats.reportsPublished, stats.reportsPending]
  );

  const awaitingPickup = todayAtt
    .filter((a) => a.status === 'checked_in' || a.status === 'late_arrival')
    .slice(0, 6);

  const pendingReqs = requests.filter((r) => r.status === 'submitted' || r.status === 'under_review').slice(0, 5);
  const canViewWellness = hasPermission(activeRole, 'view_wellness');
  const allergyAlerts = scopedChildren.filter((c) => c.hasAllergyAlert && c.enrollmentStatus === 'active').slice(0, 5);
  const openIncidents = incidents.filter((i) => i.status === 'reported' || i.status === 'under_review').length;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Preschool Operations Dashboard"
        description="Dynamic live counts derived from local IndexedDB records. No real-time physical child location is tracked."
        badge={<StatusBadge status="active" label="DEMO SESSION" />}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={classroomFilter}
              onChange={(e) => setClassroomFilter(e.target.value)}
              className="rounded-lg border border-input bg-card px-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring/40"
              aria-label="Filter by classroom"
            >
              <option value="all">All Classrooms</option>
              {scopedClassrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Button size="sm" onClick={() => navigate('/attendance/check-in')}>
              <CheckCircle2 className="w-3.5 h-3.5" /> Check In Child
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate('/attendance/check-out')}>
              <LogOut className="w-3.5 h-3.5" /> Check Out
            </Button>
            <Button size="sm" variant="secondary" onClick={() => navigate('/children/new')}>
              <Plus className="w-3.5 h-3.5" /> Admit Child
            </Button>
          </div>
        }
      />

      {/* Quick Actions Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
        {[
          { label: 'Record Meal', icon: <Utensils className="w-4 h-4" />, to: '/daily-care/meals' },
          { label: 'Record Nap', icon: <Moon className="w-4 h-4" />, to: '/daily-care/naps' },
          { label: 'Daily Reports', icon: <FileText className="w-4 h-4" />, to: '/daily-reports' },
          { label: 'Collect Fee', icon: <IndianRupee className="w-4 h-4" />, to: '/finance/collections' },
          { label: 'Send Update', icon: <MessageSquare className="w-4 h-4" />, to: '/communications/messages' },
          { label: 'Announcement', icon: <Megaphone className="w-4 h-4" />, to: '/communications/announcements' },
        ].map((qa) => (
          <button
            key={qa.label}
            onClick={() => navigate(qa.to)}
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-card border hover:border-primary/50 hover:bg-primary/5 text-xs font-semibold text-foreground transition-all shadow-sm"
          >
            <span className="text-primary">{qa.icon}</span>
            {qa.label}
          </button>
        ))}
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Enrolled Children"
          value={stats.enrolled}
          sublabel={`${scopedClassrooms.length} active classrooms`}
          icon={<Baby className="w-5 h-5" />}
          accentColor="teal"
          onClick={() => navigate('/children')}
        />
        <StatCard
          label="Recorded On Site Today"
          value={stats.checkedIn}
          sublabel={`${stats.checkedOut} checked out · ${stats.absent} absent`}
          icon={<CheckCircle2 className="w-5 h-5" />}
          accentColor="success"
          onClick={() => navigate('/attendance/register')}
        />
        <StatCard
          label="Pending Daily Reports"
          value={stats.reportsPending}
          sublabel={`${stats.reportsPublished} published today`}
          icon={<FileText className="w-5 h-5" />}
          accentColor="lavender"
          onClick={() => navigate('/daily-reports')}
        />
        <StatCard
          label="Staff Recorded On Duty"
          value={stats.staffOnDuty}
          sublabel={`${stats.activeDaycare} active daycare enrollments`}
          icon={<Users className="w-5 h-5" />}
          accentColor="apricot"
          onClick={() => navigate('/staff/shifts')}
        />
        <StatCard
          label="Fees Collected (Demo)"
          value={formatINRFromPaise(stats.monthlyCollected)}
          sublabel="Recorded local receipts"
          icon={<IndianRupee className="w-5 h-5" />}
          accentColor="success"
          onClick={() => navigate('/finance')}
        />
        <StatCard
          label="Outstanding Fees"
          value={formatINRFromPaise(stats.outstanding)}
          sublabel="Pending net demands"
          icon={<Clock className="w-5 h-5" />}
          accentColor="warning"
          onClick={() => navigate('/finance/collections')}
        />
        <StatCard
          label="Unread Local Messages"
          value={stats.unreadMessages}
          sublabel={`${stats.upcomingMeetings} upcoming parent meetings`}
          icon={<MessageSquare className="w-5 h-5" />}
          accentColor="info"
          onClick={() => navigate('/communications/messages')}
        />
        <StatCard
          label="Open Incident Reviews"
          value={openIncidents}
          sublabel="Authorized staff review queue"
          icon={<AlertCircle className="w-5 h-5" />}
          accentColor={openIncidents > 0 ? 'danger' : 'teal'}
          onClick={() => navigate('/incidents')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-2">
          <h2 className="text-sm font-bold font-heading mb-1">Daily Attendance Trend (Last 7 Days)</h2>
          <p className="text-xs text-muted-foreground mb-4">Present vs absent recorded attendance sessions</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={attendanceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="present" stroke="#277D76" strokeWidth={2.5} name="Present" />
                <Line type="monotone" dataKey="absent" stroke="#DC2626" strokeWidth={2} name="Absent" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="text-sm font-bold font-heading mb-1">Daily Report Completion</h2>
          <p className="text-xs text-muted-foreground mb-4">Published vs pending/draft reports today</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={reportPie} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={80} paddingAngle={4}>
                  {reportPie.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-center gap-4 text-xs mt-1">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#277D76]" /> Published ({stats.reportsPublished})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8875C7]" /> Pending ({stats.reportsPending})
            </span>
          </div>
        </Card>
      </div>

      {/* Classroom Occupancy + Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-2">
          <h2 className="text-sm font-bold font-heading mb-1">Classroom Occupancy vs Capacity</h2>
          <p className="text-xs text-muted-foreground mb-4">Active child enrollments compared to configured seats</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={occupancyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="enrolled" fill="#277D76" radius={[4, 4, 0, 0]} name="Enrolled" />
                <Bar dataKey="capacity" fill="#DDE8E0" radius={[4, 4, 0, 0]} name="Capacity" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold font-heading">Children Awaiting Pickup</h2>
            <button onClick={() => navigate('/attendance/check-out')} className="text-xs text-primary hover:underline">
              Handover
            </button>
          </div>
          <div className="space-y-2.5 flex-1">
            {awaitingPickup.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">No children currently recorded on site.</p>
            ) : (
              awaitingPickup.map((att) => {
                const ch = children.find((c) => c.id === att.childId);
                if (!ch) return null;
                return (
                  <button
                    key={att.id}
                    onClick={() => navigate(`/children/${ch.id}`)}
                    className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-muted text-left transition-colors"
                  >
                    <ChildAvatar name={ch.displayName} color={ch.avatarColor} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate">{ch.displayName}</p>
                      <p className="text-[11px] text-muted-foreground">In: {att.checkInTime} · Due: {att.expectedDeparture}</p>
                    </div>
                    <StatusBadge status={att.status} />
                  </button>
                );
              })
            )}
          </div>
        </Card>
      </div>

      {/* Bottom Operational Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold font-heading">Pending Parent Requests</h2>
            <button onClick={() => navigate('/parent-requests')} className="text-xs text-primary hover:underline">
              View All
            </button>
          </div>
          <div className="divide-y">
            {pendingReqs.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">No pending parent requests.</p>
            ) : (
              pendingReqs.map((r) => {
                const ch = children.find((c) => c.id === r.childId);
                return (
                  <div key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">{r.requestType}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {ch?.displayName ?? r.childId} · Requested {r.requestedDate}
                      </p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold font-heading flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              Allergy Alerts (Authorized Roles Only)
            </h2>
            {canViewWellness && (
              <button onClick={() => navigate('/wellness')} className="text-xs text-primary hover:underline">
                Wellness
              </button>
            )}
          </div>
          {!canViewWellness ? (
            <p className="text-xs text-muted-foreground py-6 text-center">
              Restricted to authorized wellness and teaching demonstration roles.
            </p>
          ) : (
            <div className="divide-y">
              {allergyAlerts.map((ch) => (
                <div key={ch.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ChildAvatar name={ch.displayName} color={ch.avatarColor} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{ch.displayName}</p>
                      <p className="text-[11px] text-amber-700 dark:text-amber-400 truncate">
                        {ch.allergySummaryRestricted ?? 'Dietary reference on file'}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status="pending_review" label="Alert" />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
