import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Radio, Play, CheckCircle2, Clock, AlertTriangle, Users, Truck, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { PageHeader, SectionCard } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal, FormField, inputCls, textareaCls, btnPrimary, btnSecondary } from '@/components/ui/Modal';
import { uuid } from '@/utils/format';
import type { EventIncident, RunOfShowSegment } from '@/types/erp';

export function LiveEventPage() {
  const { activeUserName } = useAppStore();
  const [nowStr, setNowStr] = useState(new Date().toLocaleTimeString('en-IN', { hour12: false }));
  const [selectedEventId, setSelectedEventId] = useState('evt-01');
  const [incOpen, setIncOpen] = useState(false);
  const [incForm, setIncForm] = useState({ title: '', category: 'Equipment', severity: 'Medium' as EventIncident['severity'], location: 'Main Stage', description: '' });

  useEffect(() => {
    const t = setInterval(() => setNowStr(new Date().toLocaleTimeString('en-IN', { hour12: false })), 1000);
    return () => clearInterval(t);
  }, []);

  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const evt = events.find((e) => e.id === selectedEventId) ?? events.find((e) => e.status === 'Live') ?? events[0];
  const segments = useLiveQuery(() => (evt ? db.eventSegments.where('eventId').equals(evt.id).sortBy('sequence') : []), [evt?.id]) ?? [];
  const guests = useLiveQuery(() => (evt ? db.guests.where('eventId').equals(evt.id).toArray() : []), [evt?.id]) ?? [];
  const crew = useLiveQuery(() => (evt ? db.crewAssignments.where('eventId').equals(evt.id).toArray() : []), [evt?.id]) ?? [];
  const vendorBookings = useLiveQuery(() => (evt ? db.vendorBookings.where('eventId').equals(evt.id).toArray() : []), [evt?.id]) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray(), []) ?? [];
  const incidents = useLiveQuery(() => (evt ? db.eventIncidents.where('eventId').equals(evt.id).toArray() : []), [evt?.id]) ?? [];

  const currentSeg = segments.find((s) => s.status === 'In Progress') ?? segments.find((s) => s.status === 'Standby');
  const nextSeg = segments.find((s) => s.sequence === (currentSeg ? currentSeg.sequence + 1 : 1));

  const setSegStatus = async (seg: RunOfShowSegment, status: RunOfShowSegment['status']) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    await db.eventSegments.update(seg.id, {
      status,
      ...(status === 'In Progress' ? { actualStart: nowTime } : {}),
      ...(status === 'Completed' ? { actualEnd: nowTime } : {}),
      updatedAt: new Date().toISOString(),
    });
    toast.success(`${seg.title} → ${status}`);
  };

  const logIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evt || !incForm.title.trim()) return;
    const refNumber = await nextRef('INC', false);
    const now = new Date().toISOString();
    await db.eventIncidents.add({
      id: uuid(),
      refNumber,
      eventId: evt.id,
      title: incForm.title,
      category: incForm.category,
      severity: incForm.severity,
      location: incForm.location,
      reportedAt: now,
      description: incForm.description || 'Logged via Live Event Control Centre.',
      status: 'Reported',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    toast.success(`Incident ${refNumber} logged`);
    setIncOpen(false);
    setIncForm({ title: '', category: 'Equipment', severity: 'Medium', location: 'Main Stage', description: '' });
  };

  const resolveIncident = async (id: string) => {
    await db.eventIncidents.update(id, { status: 'Resolved', resolvedAt: new Date().toISOString(), resolutionNotes: 'Resolved by on-ground coordinator.' });
    toast.success('Incident resolved');
  };

  const checkedInCount = guests.filter((g) => g.checkedIn).length;
  const attendancePct = guests.length > 0 ? Math.round((checkedInCount / guests.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Live Event Control Centre"
        description="Real-time local event-day command centre. Demonstration timestamps only — not an emergency safety system."
        badge={<StatusBadge status="Live" />}
        actions={
          <>
            <select value={evt?.id || ''} onChange={(e) => setSelectedEventId(e.target.value)} className="h-9 rounded-btn border border-border bg-card px-3 text-xs">
              {events.slice(0, 10).map((e) => <option key={e.id} value={e.id}>{e.refNumber} — {e.name}</option>)}
            </select>
            <button type="button" onClick={() => setIncOpen(true)} className={btnPrimary}>
              <Plus className="h-4 w-4" /> Log Incident
            </button>
          </>
        }
      />

      {/* Three-panel desktop layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Panel: Clock & Current Cue */}
        <div className="space-y-4 lg:col-span-3">
          <SectionCard>
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <Radio className="h-4 w-4 animate-pulse" /> LIVE SHOW CLOCK (IST)
            </div>
            <div className="mt-2 font-mono text-3xl font-bold tracking-wider text-foreground tabular-nums">{nowStr}</div>
            <div className="mt-3 pt-3 border-t border-border text-xs">
              <div className="font-semibold text-foreground">{evt?.name}</div>
              <div className="text-muted-foreground mt-0.5">{evt?.city} · {evt?.expectedGuests} guests</div>
            </div>
          </SectionCard>

          <SectionCard title="Now On Stage">
            {currentSeg ? (
              <div className="space-y-2 text-xs">
                <StatusBadge status={currentSeg.status} />
                <div className="font-heading text-base font-bold text-foreground">{currentSeg.title}</div>
                <div className="text-muted-foreground">{currentSeg.stage} · {currentSeg.scheduledStart}–{currentSeg.scheduledEnd}</div>
                <div className="rounded bg-secondary/70 p-2 text-[11px]">{currentSeg.audioCue}</div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No active segment right now.</p>
            )}
          </SectionCard>

          <SectionCard title="Up Next">
            {nextSeg ? (
              <div className="space-y-1 text-xs">
                <div className="font-semibold text-foreground">{nextSeg.title}</div>
                <div className="text-muted-foreground">{nextSeg.scheduledStart} · {nextSeg.stage}</div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">End of scheduled run sheet.</p>
            )}
          </SectionCard>
        </div>

        {/* Centre Panel: Run of Show Timeline */}
        <div className="lg:col-span-5">
          <SectionCard title="Run of Show Timeline" subtitle="Instant live cue controls">
            <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-1">
              {segments.map((s) => (
                <div
                  key={s.id}
                  className={`flex flex-col gap-2 rounded-lg border p-3 text-xs ${
                    s.status === 'In Progress' ? 'border-primary bg-indigo-50/50 dark:bg-indigo-950/30' : 'border-border bg-card'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] text-muted-foreground mr-2">#{s.sequence} {s.scheduledStart}–{s.scheduledEnd}</span>
                      <span className="font-semibold text-foreground">{s.title}</span>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{s.stage}</div>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => setSegStatus(s, 'In Progress')} className="inline-flex items-center gap-1 rounded border border-indigo-300 bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-800 hover:bg-indigo-100">
                      <Play className="h-2.5 w-2.5" /> Start
                    </button>
                    <button type="button" onClick={() => setSegStatus(s, 'Completed')} className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800 hover:bg-emerald-100">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Complete
                    </button>
                    <button type="button" onClick={() => setSegStatus(s, 'Delayed')} className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800 hover:bg-amber-100">
                      <Clock className="h-2.5 w-2.5" /> Delay
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        {/* Right Panel: Metrics, Vendors & Incidents */}
        <div className="space-y-4 lg:col-span-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-card border border-border bg-card p-3 shadow-card">
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><Users className="h-3.5 w-3.5" /> Guest Check-In</div>
              <div className="mt-1 text-xl font-bold tabular-nums">{checkedInCount} / {guests.length}</div>
              <div className="text-[10px] text-muted-foreground">{attendancePct}% arrived</div>
            </div>
            <div className="rounded-card border border-border bg-card p-3 shadow-card">
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><Truck className="h-3.5 w-3.5" /> Crew On Duty</div>
              <div className="mt-1 text-xl font-bold tabular-nums">{crew.length}</div>
              <div className="text-[10px] text-muted-foreground">Assigned shift staff</div>
            </div>
          </div>

          <SectionCard title="Operational Incident Log">
            {incidents.length === 0 ? (
              <p className="text-xs text-muted-foreground">No incidents reported for this event.</p>
            ) : (
              <div className="space-y-2">
                {incidents.map((inc) => (
                  <div key={inc.id} className="rounded-lg border border-border p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5 text-status-warning" /> {inc.title}</span>
                      <StatusBadge status={inc.status} />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">{inc.location} · {inc.severity} · {inc.description}</p>
                    {inc.status !== 'Resolved' && inc.status !== 'Closed' && (
                      <button type="button" onClick={() => resolveIncident(inc.id)} className="mt-2 rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800 hover:bg-emerald-100">
                        Mark Resolved
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Vendor Arrival Status">
            {vendorBookings.length === 0 ? (
              <p className="text-xs text-muted-foreground">No linked vendor bookings.</p>
            ) : (
              <div className="divide-y divide-border text-xs">
                {vendorBookings.map((vb) => (
                  <div key={vb.id} className="flex items-center justify-between py-2">
                    <span className="truncate font-medium max-w-[170px]">{vendors.find((v) => v.id === vb.vendorId)?.name || vb.serviceTitle}</span>
                    <StatusBadge status={vb.arrivedAt ? 'Checked In' : vb.status} showIcon={false} />
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </div>

      <Modal
        open={incOpen}
        onClose={() => setIncOpen(false)}
        title="Log Operational Incident"
        footer={
          <>
            <button type="button" onClick={() => setIncOpen(false)} className={btnSecondary}>Cancel</button>
            <button type="submit" form="inc-form" className={btnPrimary}>Submit Incident</button>
          </>
        }
      >
        <form id="inc-form" onSubmit={logIncident} className="space-y-3">
          <FormField label="Incident Title" required>
            <input className={inputCls} value={incForm.title} onChange={(e) => setIncForm({ ...incForm, title: e.target.value })} required />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Severity">
              <select className={inputCls} value={incForm.severity} onChange={(e) => setIncForm({ ...incForm, severity: e.target.value as EventIncident['severity'] })}>
                {['Low', 'Medium', 'High', 'Critical'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
            <FormField label="Location">
              <input className={inputCls} value={incForm.location} onChange={(e) => setIncForm({ ...incForm, location: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Description">
            <textarea rows={3} className={textareaCls} value={incForm.description} onChange={(e) => setIncForm({ ...incForm, description: e.target.value })} />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}
