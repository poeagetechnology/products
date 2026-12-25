import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, LogOut, ShieldAlert } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { canCheckInChild, canCheckOutChild, calculateLateMinutes, SAFEGUARDING_HANDOVER_NOTICE } from '@/services/business.service';
import { makeId, nowTimeHHMM, todayISO } from '@/utils/format';
import type { AttendanceSession } from '@/types';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, ChildAvatar, FormField, Modal, PageHeader, StatusBadge, inputCls } from '@/components/common/UIPrimitives';

/* ================= DAILY CHECK-IN ================= */
export function CheckInPage() {
  const { activeBranchId, activeUserName } = useAppStore();
  const today = todayISO();
  const children = useLiveQuery(() => db.children.where('enrollmentStatus').equals('active').toArray(), []) ?? [];
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const todaySessions = useLiveQuery(() => db.attendanceSessions.where('date').equals(today).toArray(), [today]) ?? [];
  const [search, setSearch] = useState('');

  const list = useMemo(
    () =>
      children.filter(
        (c) =>
          (activeBranchId === 'all' || c.branchId === activeBranchId) &&
          (c.displayName.toLowerCase().includes(search.toLowerCase()) || c.childCode.toLowerCase().includes(search.toLowerCase()))
      ),
    [children, activeBranchId, search]
  );

  const handleCheckIn = async (childId: string) => {
    const check = canCheckInChild(todaySessions, childId, today);
    if (!check.allowed) {
      toast.error(check.reason ?? 'Duplicate check-in prevented.');
      return;
    }
    const ch = children.find((c) => c.id === childId);
    const cls = classrooms.find((c) => c.id === ch?.classroomId);
    if (!ch || !cls) return;

    const time = nowTimeHHMM();
    const lateMins = calculateLateMinutes(cls.expectedArrival, time, 15);
    const now = new Date().toISOString();
    const existing = todaySessions.find((s) => s.childId === childId);

    if (existing) {
      await db.attendanceSessions.update(existing.id, {
        checkInTime: time,
        checkInBy: activeUserName,
        lateArrivalMinutes: lateMins,
        status: lateMins > 0 ? 'late_arrival' : 'checked_in',
        updatedAt: now,
      });
    } else {
      await db.attendanceSessions.add({
        id: makeId('ATT'),
        childId,
        branchId: ch.branchId,
        classroomId: ch.classroomId,
        date: today,
        expectedArrival: cls.expectedArrival,
        expectedDeparture: cls.expectedDeparture,
        checkInTime: time,
        checkInBy: activeUserName,
        accompanyingPerson: 'Authorized Guardian (Demo)',
        lateArrivalMinutes: lateMins,
        latePickupMinutes: 0,
        status: lateMins > 0 ? 'late_arrival' : 'checked_in',
        createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
      });
    }

    await db.dailyCareEvents.add({
      id: makeId('DCE'),
      childId,
      classroomId: ch.classroomId,
      branchId: ch.branchId,
      date: today,
      eventTime: time,
      eventType: 'check_in',
      title: 'Arrived at Centre',
      description: `${ch.preferredName} checked in locally at ${time}.`,
      recordedBy: activeUserName,
      visibility: 'parent_visible',
      status: 'published',
      createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
    });

    toast.success(`${ch.displayName} checked in at ${time}.`);
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Daily Check-in"
        description="Record local arrival sessions. Duplicate open sessions for the same child are prevented."
        actions={
          <input
            className={`${inputCls} max-w-[240px]`}
            placeholder="Filter child name or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.slice(0, 36).map((ch) => {
          const att = todaySessions.find((s) => s.childId === ch.id);
          const isOpen = att && (att.status === 'checked_in' || att.status === 'late_arrival') && !att.checkOutTime;
          const cls = classrooms.find((c) => c.id === ch.classroomId);
          return (
            <Card key={ch.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ChildAvatar name={ch.displayName} color={ch.avatarColor} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{ch.displayName}</p>
                  <p className="text-xs text-muted-foreground truncate">{cls?.name}</p>
                  {att?.checkInTime && <p className="text-[11px] text-primary">In: {att.checkInTime}</p>}
                </div>
              </div>
              {isOpen ? (
                <StatusBadge status={att!.status} />
              ) : (
                <Button size="sm" onClick={() => handleCheckIn(ch.id)}>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Check In
                </Button>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ================= DAILY CHECK-OUT & HANDOVER REVIEW ================= */
export function CheckOutPage() {
  const { activeUserName } = useAppStore();
  const today = todayISO();
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const todaySessions = useLiveQuery(() => db.attendanceSessions.where('date').equals(today).toArray(), [today]) ?? [];
  const pickups = useLiveQuery(() => db.pickupAuthorizations.toArray(), []) ?? [];

  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);
  const [selectedAuthId, setSelectedAuthId] = useState('');
  const [handoverNotes, setHandoverNotes] = useState('');
  const [verifiedChecked, setVerifiedChecked] = useState(false);

  const openSessions = todaySessions.filter(
    (s) => (s.status === 'checked_in' || s.status === 'late_arrival') && !s.checkOutTime
  );

  const childPickups = selectedSession ? pickups.filter((p) => p.childId === selectedSession.childId) : [];
  const selectedAuth = childPickups.find((p) => p.id === selectedAuthId);
  const validation = selectedSession ? canCheckOutChild(selectedSession, selectedAuth, today) : { allowed: false };

  const confirmHandover = async () => {
    if (!selectedSession) return;
    if (!validation.allowed || !selectedAuth) {
      toast.error(validation.notice ?? SAFEGUARDING_HANDOVER_NOTICE);
      return;
    }
    if (!verifiedChecked) {
      toast.error('Please confirm staff verification per centre policy.');
      return;
    }
    const time = nowTimeHHMM();
    const now = new Date().toISOString();
    await db.attendanceSessions.update(selectedSession.id, {
      checkOutTime: time,
      checkOutBy: activeUserName,
      pickupPersonName: selectedAuth.personName,
      pickupAuthorizationId: selectedAuth.id,
      handoverVerifiedBy: activeUserName,
      handoverNotes,
      status: 'checked_out',
      updatedAt: now,
    });
    if (selectedAuth.authorizationType === 'one_time') {
      await db.pickupAuthorizations.update(selectedAuth.id, { status: 'used', usedAt: now });
    }
    await db.dailyCareEvents.add({
      id: makeId('DCE'),
      childId: selectedSession.childId,
      classroomId: selectedSession.classroomId,
      branchId: selectedSession.branchId,
      date: today,
      eventTime: time,
      eventType: 'check_out',
      title: 'Handover & Check-out Recorded',
      description: `Handover recorded with ${selectedAuth.personName} (${selectedAuth.relationship}) at ${time}.`,
      recordedBy: activeUserName,
      visibility: 'parent_visible',
      status: 'published',
      createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
    });
    toast.success(`Handover recorded at ${time}.`);
    setSelectedSession(null);
    setSelectedAuthId('');
    setHandoverNotes('');
    setVerifiedChecked(false);
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Daily Check-out & Authorized Handover Review"
        description="Handover cannot be recorded against expired, revoked, pending, or already-used one-time authorizations."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {openSessions.map((sess) => {
          const ch = children.find((c) => c.id === sess.childId);
          if (!ch) return null;
          return (
            <Card key={sess.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ChildAvatar name={ch.displayName} color={ch.avatarColor} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{ch.displayName}</p>
                  <p className="text-xs text-muted-foreground">In: {sess.checkInTime} · Due: {sess.expectedDeparture}</p>
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={() => { setSelectedSession(sess); setSelectedAuthId(''); setVerifiedChecked(false); }}>
                <LogOut className="w-3.5 h-3.5" /> Review Handover
              </Button>
            </Card>
          );
        })}
      </div>

      <Modal
        open={Boolean(selectedSession)}
        onClose={() => setSelectedSession(null)}
        title="Handover Authorization Review"
        description="Local record check does not physically prevent unauthorized pickup or prove identity."
      >
        <div className="space-y-4">
          <FormField label="Select Person Presenting for Pickup" required>
            <select className={inputCls} value={selectedAuthId} onChange={(e) => setSelectedAuthId(e.target.value)}>
              <option value="">-- Select authorized person --</option>
              {childPickups.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.personName} ({p.relationship}) — [{p.authorizationType}] — {p.status.toUpperCase()}
                </option>
              ))}
            </select>
          </FormField>

          {selectedAuthId && !validation.allowed && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-xs text-red-900 dark:text-red-200 flex gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">{SAFEGUARDING_HANDOVER_NOTICE}</p>
                <p className="mt-1">{validation.reason}</p>
              </div>
            </div>
          )}

          {validation.allowed && (
            <>
              <label className="flex items-start gap-2 text-xs font-medium cursor-pointer bg-muted/50 p-3 rounded-lg border">
                <input type="checkbox" checked={verifiedChecked} onChange={(e) => setVerifiedChecked(e.target.checked)} className="mt-0.5" />
                <span>I confirm staff physically verified the pickup person according to the centre's real safeguarding procedures.</span>
              </label>
              <FormField label="Handover Notes (optional)">
                <input className={inputCls} value={handoverNotes} onChange={(e) => setHandoverNotes(e.target.value)} placeholder="e.g., Backpack & lunchbox returned." />
              </FormField>
            </>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSelectedSession(null)}>Cancel</Button>
            <Button disabled={!validation.allowed || !verifiedChecked} onClick={confirmHandover}>
              Confirm Local Handover
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ================= ATTENDANCE REGISTER ================= */
export function AttendanceRegisterPage() {
  const [dateFilter, setDateFilter] = useState(todayISO());
  const sessions = useLiveQuery(() => db.attendanceSessions.where('date').equals(dateFilter).toArray(), [dateFilter]) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];

  const columns: ColumnDef<AttendanceSession>[] = [
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'classroomId', header: 'Classroom', cell: ({ row }) => classrooms.find((c) => c.id === row.original.classroomId)?.name ?? '—' },
    { accessorKey: 'expectedArrival', header: 'Expected' },
    { accessorKey: 'checkInTime', header: 'Recorded In', cell: ({ row }) => row.original.checkInTime ?? '—' },
    { accessorKey: 'checkOutTime', header: 'Recorded Out', cell: ({ row }) => row.original.checkOutTime ?? '—' },
    { accessorKey: 'pickupPersonName', header: 'Pickup Ref', cell: ({ row }) => row.original.pickupPersonName ?? '—' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Attendance Register"
        description="Daily child attendance records. Unclosed records are never automatically closed at midnight."
        actions={
          <input type="date" className={`${inputCls} max-w-[170px]`} value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        }
      />
      <DataTable data={sessions} columns={columns} searchPlaceholder="Search register..." exportFilename={`attendance-${dateFilter}`} />
    </div>
  );
}
