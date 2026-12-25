import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import { useAppContext } from '@/hooks/useAppContext';
import type { ProcedureBooking } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { todayIsoDate } from '@/utils/format';
import { formatINR, toPaise } from '@/utils/money';

function toMins(t: string) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export const TheatrePage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const [newOpen, setNewOpen] = useState(false);

  const [patientId, setPatientId] = useState('');
  const [theatreId, setTheatreId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [bookingDate, setBookingDate] = useState(todayIsoDate());
  const [startTime, setStartTime] = useState('10:00');
  const [duration, setDuration] = useState(90);
  const [procDesc, setProcDesc] = useState('');
  const [chargeRupees, setChargeRupees] = useState(15000);

  const data = useLiveQuery(async () => {
    const [theatres, bookings, patients, doctors] = await Promise.all([
      db.operationTheatres.toArray(),
      db.procedureBookings.toArray(),
      db.patients.filter((p) => p.status === 'Active').toArray(),
      db.doctors.filter((d) => d.status === 'Active').toArray(),
    ]);
    return { theatres, bookings, patients, doctors };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p.fullName]));
  const doctorMap = new Map(data.doctors.map((d) => [d.id, d.name]));
  const theatreMap = new Map(data.theatres.map((t) => [t.id, t.name]));

  const rows = data.bookings
    .filter((b) => selectedBranchId === 'all' || b.branchId === selectedBranchId)
    .sort((a, b) => `${b.bookingDate} ${b.startTime}`.localeCompare(`${a.bookingDate} ${a.startTime}`));

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const doc = data.doctors.find((d) => d.id === doctorId);
    if (!patientId || !theatreId || !doc || !procDesc.trim()) return;

    const sMin = toMins(startTime);
    const eMin = sMin + duration;

    const conflict = data.bookings.some((b) => {
      if (b.bookingDate !== bookingDate || b.status === 'Cancelled') return false;
      const bStart = toMins(b.startTime);
      const bEnd = bStart + b.expectedDurationMinutes;
      const overlap = sMin < bEnd && eMin > bStart;
      return overlap && (b.theatreId === theatreId || b.doctorId === doctorId);
    });

    if (conflict) {
      toast.error('Theatre or assigned consultant has an overlapping booking at that time.');
      return;
    }

    const now = new Date().toISOString();
    const ref = await generateNextReference('theatre');
    const booking: ProcedureBooking = {
      id: crypto.randomUUID(),
      referenceNumber: ref,
      patientId,
      procedureDescription: procDesc.trim(),
      departmentId: doc.departmentId,
      doctorId: doc.id,
      assignedPersonnel: [],
      theatreId,
      bookingDate,
      startTime,
      expectedDurationMinutes: duration,
      chargePaise: toPaise(chargeRupees),
      billedToInvoice: false,
      branchId: effectiveBranchId,
      status: 'Scheduled',
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
      updatedBy: actor.name,
      archivedAt: null,
      revision: 1,
    };
    await db.procedureBookings.add(booking);
    toast.success(`Scheduled OT booking ${ref}`);
    setNewOpen(false);
    setProcDesc('');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Operation Theatre Scheduling (Administrative)"
        description="Theatre room directory and overlap-protected procedure scheduling. No surgical checklists or clinical safety protocols."
        actions={
          can('theatre', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> Schedule Procedure
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {data.theatres.map((ot) => (
          <Card key={ot.id}>
            <CardHeader className="py-3">
              <CardTitle className="text-sm">{ot.name}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-1">
              <p className="text-muted-foreground">{ot.code} • {ot.floor}</p>
              <p className="font-semibold tabular-nums">{formatINR(ot.hourlyChargePaise)} / hr</p>
              <StatusBadge status={ot.status} />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>Procedure Schedule ({rows.length})</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Schedule ID</th>
                <th className="py-2 text-left">Patient</th>
                <th className="py-2 text-left">Procedure Description</th>
                <th className="py-2 text-left">Theatre</th>
                <th className="py-2 text-left">Consultant</th>
                <th className="py-2 text-left">Date & Time</th>
                <th className="py-2 text-right">Charge</th>
                <th className="py-2 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {rows.map((b) => (
                <tr key={b.id}>
                  <td className="py-2 font-mono">{b.referenceNumber}</td>
                  <td className="py-2 font-medium">{patientMap.get(b.patientId) ?? b.patientId}</td>
                  <td className="py-2">{b.procedureDescription}</td>
                  <td className="py-2">{theatreMap.get(b.theatreId) ?? '—'}</td>
                  <td className="py-2">{doctorMap.get(b.doctorId) ?? '—'}</td>
                  <td className="py-2">{b.bookingDate} {b.startTime} ({b.expectedDurationMinutes}m)</td>
                  <td className="py-2 text-right">{formatINR(b.chargePaise)}</td>
                  <td className="py-2"><StatusBadge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="md">
          <DialogHeader><DialogTitle>Schedule Operation Theatre Booking</DialogTitle></DialogHeader>
          <form onSubmit={handleBook} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label required>Patient</Label>
              <Select value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
                <option value="">Select patient...</option>
                {data.patients.map((p) => <option key={p.id} value={p.id}>{p.fullName} ({p.referenceNumber})</option>)}
              </Select>
            </div>
            <div>
              <Label required>Theatre</Label>
              <Select value={theatreId} onChange={(e) => setTheatreId(e.target.value)} required>
                <option value="">Select theatre...</option>
                {data.theatres.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </div>
            <div>
              <Label required>Assigned Consultant</Label>
              <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
                <option value="">Select consultant...</option>
                {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
            <div><Label required>Date</Label><Input type="date" value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} required /></div>
            <div><Label required>Start Time</Label><Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required /></div>
            <div><Label required>Duration (mins)</Label><Input type="number" min={15} step={15} value={duration} onChange={(e) => setDuration(Number(e.target.value))} required /></div>
            <div className="sm:col-span-2"><Label required>Manually Entered Procedure Description</Label><Input value={procDesc} onChange={(e) => setProcDesc(e.target.value)} required /></div>
            <div><Label>Configured Admin Charge (INR)</Label><Input type="number" min={0} value={chargeRupees} onChange={(e) => setChargeRupees(Number(e.target.value))} /></div>
            <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Confirm Booking</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
