import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { detectAppointmentConflicts } from '@/domain/scheduling/conflicts';
import type { Appointment } from '@/types/entities';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/common/Modal';
import { Input, Label, SelectNative } from '@/components/ui/input';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, generateId, todayISO } from '@/utils/format';

export function InstallationCalendarPage() {
  const appointments = useLiveQuery(() => db.appointments.orderBy('date').toArray(), []) ?? [];
  const teams = useLiveQuery(() => db.installationTeams.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];

  const teamMap = new Map(teams.map((t) => [t.id, t.name]));
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    customerId: 'cus-1',
    teamId: 'tm-1',
    type: 'Installation Work' as Appointment['type'],
    date: todayISO(),
    startTime: '10:00',
    endTime: '13:00',
  });

  const liveConflict = detectAppointmentConflicts(
    { id: 'new', date: form.date, startTime: form.startTime, endTime: form.endTime, teamId: form.teamId, employeeIds: [] },
    appointments
  );

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (liveConflict.hasConflict) {
      toast.error('Resolve scheduling conflict before saving.');
      return;
    }
    const now = new Date().toISOString();
    await db.appointments.add({
      id: generateId(),
      customerId: form.customerId,
      teamId: form.teamId,
      employeeIds: [],
      type: form.type,
      title: form.title.trim() || `${form.type} Appointment`,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      priority: 'Medium',
      status: 'Scheduled',
      createdAt: now,
      updatedAt: now,
    });
    toast.success('Appointment scheduled.');
    setModalOpen(false);
    setForm({ ...form, title: '' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Installation Calendar"
        description="Schedule field visits, surveys, material deliveries, installations, and maintenance with automatic overlap detection."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Installation Calendar' }]}
        actions={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Schedule Appointment</Button>}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {appointments.map((a) => (
          <Card key={a.id} className="hover:border-primary/40 transition-colors">
            <CardContent className="p-4 space-y-2 text-sm">
              <div className="flex justify-between items-start gap-2">
                <span className="text-[11px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded">{a.type}</span>
                <StatusBadge status={a.status} />
              </div>
              <div className="font-semibold text-foreground">{a.title}</div>
              <div className="text-xs text-muted-foreground">{cusMap.get(a.customerId) || 'Customer'}</div>
              <div className="text-xs pt-2 border-t flex justify-between">
                <span className="font-mono-tech">{formatDate(a.date)} • {a.startTime}–{a.endTime}</span>
                <span className="text-muted-foreground">{a.teamId ? teamMap.get(a.teamId) : 'Unassigned'}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Appointment" size="md">
        <form onSubmit={handleSchedule} className="space-y-3">
          <div><Label>Title *</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Site Survey Visit" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Customer</Label><SelectNative value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectNative></div>
            <div><Label>Team</Label><SelectNative value={form.teamId} onChange={(e) => setForm({ ...form, teamId: e.target.value })}>{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</SelectNative></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label>Date</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            <div><Label>Start</Label><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
            <div><Label>End</Label><Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
          </div>
          {liveConflict.hasConflict && (
            <div className="p-2.5 rounded-md bg-[#DC2626]/10 border border-[#DC2626]/30 text-xs text-[#DC2626] space-y-1">
              <div className="font-semibold flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" /> Scheduling Conflict Detected</div>
              {liveConflict.reasons.map((r, i) => <div key={i}>• {r}</div>)}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={liveConflict.hasConflict}>Save Appointment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
