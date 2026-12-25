import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { decideLeaveRequest, submitLeaveRequest } from '@/domain/services/hrService';
import type { LeaveRequest } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { todayIsoDate } from '@/utils/format';

export const LeavePage: React.FC = () => {
  const { selectedBranchId, actor, can } = useAppContext();
  const [newOpen, setNewOpen] = useState(false);

  const [employeeId, setEmployeeId] = useState('');
  const [leaveType, setLeaveType] = useState<LeaveRequest['leaveType']>('Casual Leave');
  const [startDate, setStartDate] = useState(todayIsoDate());
  const [endDate, setEndDate] = useState(todayIsoDate());
  const [reason, setReason] = useState('Personal leave (Demo)');

  const data = useLiveQuery(async () => {
    const [leaves, employees] = await Promise.all([
      db.leaveRequests.toArray(),
      db.employees.toArray(),
    ]);
    return { leaves, employees };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const empMap = new Map(data.employees.map((e) => [e.id, e]));
  const rows = data.leaves
    .filter((l) => selectedBranchId === 'all' || l.branchId === selectedBranchId)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId) return;
    try {
      await submitLeaveRequest(
        { employeeId, leaveType, startDate, endDate, isHalfDay: false, reason },
        actor
      );
      toast.success('Leave request submitted.');
      setNewOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit leave');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Leave Management"
        description="Staff & doctor leave requests. Approved doctor leave automatically blocks new appointment bookings on affected dates."
        actions={
          can('leave', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> Apply Demo Leave
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Employee</th>
                <th className="py-2 text-left">Leave Type</th>
                <th className="py-2 text-left">Dates</th>
                <th className="py-2 text-right">Days</th>
                <th className="py-2 text-left">Reason</th>
                <th className="py-2 text-left">Status</th>
                <th className="py-2 text-left">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {rows.map((l) => (
                <tr key={l.id}>
                  <td className="py-2 font-medium">{empMap.get(l.employeeId)?.name ?? l.employeeId}</td>
                  <td className="py-2">{l.leaveType}</td>
                  <td className="py-2">{l.startDate} to {l.endDate}</td>
                  <td className="py-2 text-right">{l.daysCount}</td>
                  <td className="py-2 text-muted-foreground">{l.reason}</td>
                  <td className="py-2"><StatusBadge status={l.status} /></td>
                  <td className="py-2 flex gap-1">
                    {l.status === 'Pending' && can('leave', 'approve') && (
                      <>
                        <Button
                          size="sm"
                          variant="success"
                          onClick={async () => {
                            await decideLeaveRequest(l.id, 'Approved', actor);
                            toast.success('Leave approved.');
                          }}
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            await decideLeaveRequest(l.id, 'Rejected', actor);
                            toast.success('Leave rejected.');
                          }}
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Submit Leave Request</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <Label required>Employee</Label>
              <Select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} required>
                <option value="">Select employee...</option>
                {data.employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.staffCategory})</option>)}
              </Select>
            </div>
            <div>
              <Label>Leave Type</Label>
              <Select value={leaveType} onChange={(e) => setLeaveType(e.target.value as LeaveRequest['leaveType'])}>
                {['Casual Leave', 'Earned Leave', 'Sick Leave — Demo', 'Unpaid Leave'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label required>Start Date</Label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required /></div>
              <div><Label required>End Date</Label><Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required /></div>
            </div>
            <div><Label required>Reason</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} required /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Submit</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
