import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { recordAttendance } from '@/domain/services/hrService';
import type { AttendanceStatus } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { todayIsoDate } from '@/utils/format';

export const AttendancePage: React.FC = () => {
  const { selectedBranchId, actor, can } = useAppContext();
  const [dateFilter, setDateFilter] = useState(todayIsoDate());
  const [newOpen, setNewOpen] = useState(false);

  const [employeeId, setEmployeeId] = useState('');
  const [attDate, setAttDate] = useState(todayIsoDate());
  const [shiftId, setShiftId] = useState('sh-morning');
  const [checkIn, setCheckIn] = useState('09:00');
  const [checkOut, setCheckOut] = useState('17:30');
  const [status, setStatus] = useState<AttendanceStatus>('Present');

  const data = useLiveQuery(async () => {
    const [attendance, employees, shifts] = await Promise.all([
      db.attendance.where('attendanceDate').equals(dateFilter).toArray(),
      db.employees.toArray(),
      db.shifts.toArray(),
    ]);
    return { attendance, employees, shifts };
  }, [dateFilter]);

  if (!data) return <LoadingSkeleton rows={5} />;

  const empMap = new Map(data.employees.map((e) => [e.id, e]));
  const shiftMap = new Map(data.shifts.map((s) => [s.id, s.name]));
  const rows = data.attendance.filter(
    (a) => selectedBranchId === 'all' || a.branchId === selectedBranchId
  );

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId) return;
    try {
      await recordAttendance(
        {
          employeeId,
          attendanceDate: attDate,
          shiftId,
          checkInTime: checkIn,
          checkOutTime: checkOut,
          status,
        },
        actor
      );
      toast.success('Attendance recorded.');
      setNewOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Attendance failed');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Staff Attendance (Demo)"
        description="Daily attendance tracking, overnight shift hour calculation, and duplicate prevention. No biometric hardware."
        actions={
          <div className="flex gap-2">
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-40 text-xs"
            />
            {can('attendance', 'create') && (
              <Button size="sm" onClick={() => setNewOpen(true)}>
                <Plus className="h-4 w-4" /> Record Attendance
              </Button>
            )}
          </div>
        }
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Employee</th>
                <th className="py-2 text-left">Date</th>
                <th className="py-2 text-left">Shift</th>
                <th className="py-2 text-left">Check-in</th>
                <th className="py-2 text-left">Check-out</th>
                <th className="py-2 text-right">Worked Hours</th>
                <th className="py-2 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="py-2 font-medium">{empMap.get(a.employeeId)?.name ?? a.employeeId}</td>
                  <td className="py-2">{a.attendanceDate}</td>
                  <td className="py-2">{shiftMap.get(a.shiftId) ?? a.shiftId}</td>
                  <td className="py-2">{a.checkInTime || '—'}</td>
                  <td className="py-2">{a.checkOutTime || '—'}</td>
                  <td className="py-2 text-right">{(a.workedMinutes / 60).toFixed(1)} hrs</td>
                  <td className="py-2"><StatusBadge status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Record Daily Attendance</DialogTitle></DialogHeader>
          <form onSubmit={handleRecord} className="space-y-3">
            <div>
              <Label required>Employee</Label>
              <Select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} required>
                <option value="">Select employee...</option>
                {data.employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.referenceNumber})</option>)}
              </Select>
            </div>
            <div><Label required>Date</Label><Input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} required /></div>
            <div>
              <Label>Shift</Label>
              <Select value={shiftId} onChange={(e) => setShiftId(e.target.value)}>
                {data.shifts.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.isOvernight ? 'Overnight' : 'Day'})</option>)}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Check-in</Label><Input type="time" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} /></div>
              <div><Label>Check-out</Label><Input type="time" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} /></div>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as AttendanceStatus)}>
                {['Present', 'Absent', 'Half Day', 'Approved Leave', 'Weekly Off', 'Holiday'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Save Attendance</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
