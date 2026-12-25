import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft, Calendar, MapPin, Users, CheckCircle2, Circle, Radio,
  IndianRupee, FileDown, AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { SectionCard, KpiCard, EmptyState } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { btnPrimary, btnSecondary } from '@/components/ui/Modal';
import { calculateEventReadiness } from '@/domain/calculations/scheduling';
import { calculateEventProfitability } from '@/domain/calculations/finance';
import { generateBrandedPdf } from '@/utils/export';
import { daysUntil, formatDate, formatINR, formatPdfINR } from '@/utils/format';

const TABS = [
  'Overview', 'Tasks', 'Run of Show', 'Resources', 'Vendors', 'Crew',
  'Guests', 'Budget', 'Invoices', 'Expenses', 'Changes & Risks', 'Review',
] as const;

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { activeUserId, activeUserName } = useAppStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');

  const event = useLiveQuery(() => (id ? db.events.get(id) : undefined), [id]);
  const client = useLiveQuery(() => (event?.clientId ? db.clients.get(event.clientId) : undefined), [event?.clientId]);
  const venue = useLiveQuery(() => (event?.venueId ? db.venues.get(event.venueId) : undefined), [event?.venueId]);
  const tasks = useLiveQuery(() => (id ? db.eventTasks.where('eventId').equals(id).toArray() : []), [id]) ?? [];
  const segments = useLiveQuery(() => (id ? db.eventSegments.where('eventId').equals(id).sortBy('sequence') : []), [id]) ?? [];
  const reservations = useLiveQuery(() => (id ? db.resourceReservations.where('eventId').equals(id).toArray() : []), [id]) ?? [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) ?? [];
  const vendorBookings = useLiveQuery(() => (id ? db.vendorBookings.where('eventId').equals(id).toArray() : []), [id]) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray(), []) ?? [];
  const crew = useLiveQuery(() => (id ? db.crewAssignments.where('eventId').equals(id).toArray() : []), [id]) ?? [];
  const guests = useLiveQuery(() => (id ? db.guests.where('eventId').equals(id).toArray() : []), [id]) ?? [];
  const invoices = useLiveQuery(() => (id ? db.invoices.where('eventId').equals(id).toArray() : []), [id]) ?? [];
  const expenses = useLiveQuery(() => (id ? db.expenses.where('eventId').equals(id).toArray() : []), [id]) ?? [];
  const vendorBills = useLiveQuery(() => (id ? db.vendorBills.where('eventId').equals(id).toArray() : []), [id]) ?? [];
  const purchaseOrders = useLiveQuery(() => (id ? db.purchaseOrders.where('eventId').equals(id).toArray() : []), [id]) ?? [];
  const changes = useLiveQuery(() => (id ? db.eventChangeRequests.where('eventId').equals(id).toArray() : []), [id]) ?? [];
  const risks = useLiveQuery(() => (id ? db.eventRisks.where('eventId').equals(id).toArray() : []), [id]) ?? [];
  const review = useLiveQuery(() => (id ? db.eventReviews.where('eventId').equals(id).first() : undefined), [id]);

  if (!event) {
    return (
      <EmptyState
        title="Event not found"
        description="The requested event record could not be located in local storage."
        action={<button type="button" onClick={() => navigate('/events')} className={btnPrimary}>Back to All Events</button>}
      />
    );
  }

  const readiness = calculateEventReadiness(event);
  const countdown = daysUntil(event.startDate);
  const prof = calculateEventProfitability({
    contractValuePaise: event.contractValuePaise,
    invoices,
    vendorBills,
    expenses,
    purchaseOrders,
    vendorBookings,
  });

  const toggleReadiness = async (key: string) => {
    const next = event.readinessChecklist.map((item) =>
      item.key === key ? { ...item, completed: !item.completed, updatedAt: new Date().toISOString() } : item,
    );
    await db.events.update(event.id, { readinessChecklist: next, updatedAt: new Date().toISOString() });
    toast.success('Readiness checklist updated');
  };

  const toggleTask = async (taskId: string, done: boolean) => {
    await db.eventTasks.update(taskId, { status: done ? 'To Do' : 'Completed', progress: done ? 0 : 100, updatedAt: new Date().toISOString() });
    toast.success(done ? 'Task reopened' : 'Task marked complete');
  };

  const exportEventBrief = async () => {
    await generateBrandedPdf({
      title: 'Event Operations Brief',
      subtitle: event.name,
      refNumber: event.refNumber,
      metaPairs: [
        { label: 'Client', value: client?.companyName || '—' },
        { label: 'Category', value: event.category },
        { label: 'Dates', value: `${formatDate(event.startDate)} – ${formatDate(event.endDate)}` },
        { label: 'Venue', value: venue?.name || event.city },
        { label: 'Expected Guests', value: String(event.expectedGuests) },
        { label: 'Readiness', value: `${readiness}%` },
        { label: 'Contract Value', value: formatPdfINR(event.contractValuePaise) },
        { label: 'Status', value: event.status },
      ],
      headers: ['Checklist Requirement', 'Weight', 'Status'],
      rows: event.readinessChecklist.map((c) => [c.label, `${c.weight}%`, c.completed ? 'Completed' : 'Pending']),
      filename: `${event.refNumber.toLowerCase()}-brief.pdf`,
    });
    toast.success('Event Brief PDF downloaded');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-card border border-border bg-card p-4 sm:p-5 shadow-card">
        <button type="button" onClick={() => navigate('/events')} className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to All Events
        </button>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-primary">{event.refNumber}</span>
              <StatusBadge status={event.status} />
              <span className="rounded bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{event.category}</span>
            </div>
            <h1 className="mt-1.5 font-heading text-2xl font-bold text-foreground">{event.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {formatDate(event.startDate)} – {formatDate(event.endDate)} ({countdown > 0 ? `in ${countdown}d` : countdown === 0 ? 'Today' : `${Math.abs(countdown)}d ago`})</span>
              <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {venue?.name || event.city}</span>
              <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {event.expectedGuests.toLocaleString('en-IN')} guests</span>
              <span>Client: <strong className="text-foreground">{client?.companyName || '—'}</strong></span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button type="button" onClick={exportEventBrief} className={btnSecondary}>
              <FileDown className="h-4 w-4" /> Brief PDF
            </button>
            <button type="button" onClick={() => navigate('/live-event')} className={btnPrimary}>
              <Radio className="h-4 w-4" /> Live Control
            </button>
          </div>
        </div>

        {/* Workspace Tabs */}
        <div className="mt-5 flex gap-1 overflow-x-auto border-t border-border pt-3">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {tab === 'Overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard label="Readiness Score" value={`${readiness}%`} tone={readiness >= 85 ? 'success' : 'warning'} />
            <KpiCard label="Contract Value" value={formatINR(event.contractValuePaise)} icon={IndianRupee} tone="indigo" />
            <KpiCard label="Recognized Cost" value={formatINR(prof.recognizedDirectCostPaise)} tone="warning" />
            <KpiCard label="Forecast Profit" value={formatINR(prof.forecastGrossProfitPaise)} tone={prof.forecastGrossProfitPaise >= 0 ? 'success' : 'error'} />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <SectionCard title="Mandatory Readiness Checklist" subtitle="Click any item to toggle completion (demo workflow).">
              <div className="divide-y divide-border">
                {event.readinessChecklist.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleReadiness(item.key)}
                    className="flex w-full items-center justify-between py-2.5 text-left hover:bg-secondary/40 px-2 rounded"
                  >
                    <div className="flex items-center gap-2.5">
                      {item.completed ? (
                        <CheckCircle2 className="h-4 w-4 text-status-success shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                      )}
                      <span className={`text-xs font-medium ${item.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                        {item.label}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">{item.weight}%</span>
                  </button>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Linked Operational Summary">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Tasks</div><div className="text-lg font-bold mt-0.5">{tasks.filter((t) => t.status === 'Completed').length}/{tasks.length} Done</div></div>
                <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Run of Show</div><div className="text-lg font-bold mt-0.5">{segments.length} Segments</div></div>
                <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Equipment Bookings</div><div className="text-lg font-bold mt-0.5">{reservations.length} Lots</div></div>
                <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Vendor Bookings</div><div className="text-lg font-bold mt-0.5">{vendorBookings.length} Active</div></div>
                <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Crew Assigned</div><div className="text-lg font-bold mt-0.5">{crew.length} Pax</div></div>
                <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Guests Listed</div><div className="text-lg font-bold mt-0.5">{guests.length} ({guests.filter((g) => g.checkedIn).length} In)</div></div>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">{event.description}</p>
            </SectionCard>
          </div>
        </div>
      )}

      {tab === 'Tasks' && (
        <SectionCard title="Event Tasks & Checklists" subtitle={`${tasks.length} linked tasks`}>
          {tasks.length === 0 ? (
            <EmptyState title="No tasks yet" description="Apply an event template or add tasks in the Tasks module." />
          ) : (
            <div className="divide-y divide-border">
              {tasks.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                  <button type="button" onClick={() => toggleTask(t.id, t.status === 'Completed')} className="flex items-center gap-2.5 text-left min-w-0">
                    {t.status === 'Completed' ? <CheckCircle2 className="h-4 w-4 text-status-success shrink-0" /> : <Circle className="h-4 w-4 text-muted-foreground shrink-0" />}
                    <div className="min-w-0">
                      <p className={`text-xs font-medium ${t.status === 'Completed' ? 'line-through text-muted-foreground' : 'text-foreground'}`}>{t.title}</p>
                      <p className="text-[11px] text-muted-foreground">{t.phase} · Due {formatDate(t.dueDate)}</p>
                    </div>
                  </button>
                  <StatusBadge status={t.status} />
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'Run of Show' && (
        <SectionCard title="Run of Show Timeline">
          {segments.length === 0 ? (
            <EmptyState title="This event does not have a Run of Show yet" description="Create program cues in the Run of Show module." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-border bg-secondary/60 text-left text-muted-foreground">
                  <tr><th className="p-2">#</th><th className="p-2">Time</th><th className="p-2">Segment</th><th className="p-2">Stage</th><th className="p-2">Audio Cue</th><th className="p-2">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {segments.map((s) => (
                    <tr key={s.id}><td className="p-2 font-mono">{s.sequence}</td><td className="p-2 tabular-nums">{s.scheduledStart}–{s.scheduledEnd}</td><td className="p-2 font-medium">{s.title}</td><td className="p-2">{s.stage}</td><td className="p-2 text-muted-foreground">{s.audioCue || '—'}</td><td className="p-2"><StatusBadge status={s.status} /></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'Resources' && (
        <SectionCard title="Reserved Equipment & Resources">
          {reservations.length === 0 ? <EmptyState title="No equipment reserved" description="Allocate equipment in the Resource Planner." /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-border bg-secondary/60 text-left text-muted-foreground">
                  <tr><th className="p-2">Ref</th><th className="p-2">Equipment</th><th className="p-2">Requested</th><th className="p-2">Allocated</th><th className="p-2">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {reservations.map((r) => (
                    <tr key={r.id}>
                      <td className="p-2 font-mono">{r.refNumber}</td>
                      <td className="p-2 font-medium">{equipment.find((e) => e.id === r.equipmentId)?.name || r.equipmentId}</td>
                      <td className="p-2 tabular-nums">{r.requestedQty}</td>
                      <td className="p-2 tabular-nums">{r.allocatedQty}</td>
                      <td className="p-2"><StatusBadge status={r.hasConflict ? 'Conflict' : r.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'Vendors' && (
        <SectionCard title="Vendor Bookings">
          {vendorBookings.length === 0 ? <EmptyState title="No vendor bookings" description="Confirm vendors in the Vendor Bookings module." /> : (
            <div className="divide-y divide-border">
              {vendorBookings.map((vb) => (
                <div key={vb.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <div className="font-semibold">{vendors.find((v) => v.id === vb.vendorId)?.name || vb.vendorId}</div>
                    <div className="text-muted-foreground">{vb.serviceTitle} · {formatINR(vb.agreedAmountPaise)}</div>
                  </div>
                  <StatusBadge status={vb.status} />
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'Crew' && (
        <SectionCard title="Assigned Crew & Freelancers">
          {crew.length === 0 ? <EmptyState title="No crew members have been assigned" description="Schedule crew in Crew Scheduling." /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-border bg-secondary/60 text-left text-muted-foreground">
                  <tr><th className="p-2">Name</th><th className="p-2">Type</th><th className="p-2">Role</th><th className="p-2">Rate</th><th className="p-2">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {crew.map((c) => (
                    <tr key={c.id}><td className="p-2 font-medium">{c.personName}</td><td className="p-2">{c.personType}</td><td className="p-2">{c.roleTitle}</td><td className="p-2 tabular-nums">{formatINR(c.rateSnapshotPaise)}</td><td className="p-2"><StatusBadge status={c.status} /></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'Guests' && (
        <SectionCard title="Guest List Summary" subtitle={`${guests.length} guests · ${guests.filter((g) => g.checkedIn).length} checked in`}>
          {guests.length === 0 ? <EmptyState title="No guests listed" description="Add attendees in Guest Management." /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-border bg-secondary/60 text-left text-muted-foreground">
                  <tr><th className="p-2">Pass Ref</th><th className="p-2">Name</th><th className="p-2">Category</th><th className="p-2">RSVP</th><th className="p-2">Check-In</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {guests.slice(0, 25).map((g) => (
                    <tr key={g.id}><td className="p-2 font-mono">{g.invitationRef}</td><td className="p-2 font-medium">{g.name}</td><td className="p-2">{g.category}</td><td className="p-2"><StatusBadge status={g.rsvpStatus} showIcon={false} /></td><td className="p-2"><StatusBadge status={g.checkedIn ? 'Checked In' : 'Pending'} /></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'Budget' && (
        <SectionCard title="Financial Snapshot">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Approved Budget</div><div className="text-xl font-bold mt-1 tabular-nums">{formatINR(event.approvedBudgetPaise)}</div></div>
            <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Recognized Direct Cost</div><div className="text-xl font-bold mt-1 tabular-nums">{formatINR(prof.recognizedDirectCostPaise)}</div></div>
            <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Remaining Commitments</div><div className="text-xl font-bold mt-1 tabular-nums">{formatINR(prof.remainingCommitmentsPaise)}</div></div>
          </div>
        </SectionCard>
      )}

      {tab === 'Invoices' && (
        <SectionCard title="Client Invoices">
          {invoices.length === 0 ? <EmptyState title="No invoices issued" description="Issue milestone invoices from Sales Invoices." /> : (
            <div className="divide-y divide-border">
              {invoices.map((i) => (
                <div key={i.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div><span className="font-mono font-semibold text-primary">{i.refNumber}</span> · {i.invoiceType} · Due {formatDate(i.dueDate)}</div>
                  <div className="flex items-center gap-3"><span className="font-semibold tabular-nums">{formatINR(i.grandTotalPaise)}</span><StatusBadge status={i.status} /></div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'Expenses' && (
        <SectionCard title="Direct Event Expenses">
          {expenses.length === 0 ? <EmptyState title="No expenses recorded" description="Record operational expenses in Expenses." /> : (
            <div className="divide-y divide-border">
              {expenses.map((ex) => (
                <div key={ex.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div><div className="font-medium">{ex.description}</div><div className="text-muted-foreground">{ex.category} · {formatDate(ex.expenseDate)}</div></div>
                  <div className="flex items-center gap-3"><span className="font-semibold tabular-nums">{formatINR(ex.amountPaise)}</span><StatusBadge status={ex.approvalStatus} /></div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'Changes & Risks' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SectionCard title="Change Requests">
            {changes.length === 0 ? <p className="text-xs text-muted-foreground">No change requests recorded.</p> : changes.map((c) => (
              <div key={c.id} className="rounded-lg border border-border p-3 mb-2 text-xs">
                <div className="flex justify-between"><span className="font-mono font-semibold">{c.refNumber}</span><StatusBadge status={c.status} /></div>
                <p className="mt-1 font-medium">{c.proposedChange}</p>
                <p className="text-muted-foreground">Cost Impact: {formatINR(c.costImpactPaise)} · Revenue Impact: {formatINR(c.revenueImpactPaise)}</p>
              </div>
            ))}
          </SectionCard>
          <SectionCard title="Risk Register">
            {risks.length === 0 ? <p className="text-xs text-muted-foreground">No operational risks logged.</p> : risks.map((r) => (
              <div key={r.id} className="rounded-lg border border-border p-3 mb-2 text-xs">
                <div className="flex justify-between"><span className="font-semibold flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5 text-status-warning" /> {r.title}</span><span className="font-bold">Score {r.score}</span></div>
                <p className="mt-1 text-muted-foreground">{r.mitigationNotes}</p>
              </div>
            ))}
          </SectionCard>
        </div>
      )}

      {tab === 'Review' && (
        <SectionCard title="Post-Event Review & Lessons Learned">
          {!review ? (
            <EmptyState title="No post-event review yet" description="Complete a closure evaluation in the Post-Event Review module." />
          ) : (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded border border-border p-3"><div className="text-muted-foreground">Actual Attendees</div><div className="text-lg font-bold">{review.actualAttendees}</div></div>
                <div className="rounded border border-border p-3"><div className="text-muted-foreground">Overall Score</div><div className="text-lg font-bold">{review.overallScore} / 5</div></div>
                <div className="rounded border border-border p-3"><div className="text-muted-foreground">Schedule Score</div><div className="text-lg font-bold">{review.scheduleScore} / 5</div></div>
                <div className="rounded border border-border p-3"><div className="text-muted-foreground">Team Score</div><div className="text-lg font-bold">{review.teamScore} / 5</div></div>
              </div>
              <p><strong>Client Feedback:</strong> {review.clientFeedbackSummary}</p>
              <p><strong>Lessons Learned:</strong> {review.lessonsLearned}</p>
            </div>
          )}
        </SectionCard>
      )}
    </div>
  );
}
