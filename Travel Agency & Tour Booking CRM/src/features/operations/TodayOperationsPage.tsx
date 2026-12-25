import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  PageHeader,
  StatCard,
  StatusBadge,
} from '@/components/ui/primitives';
import { formatDate, formatINR, toISODate } from '@/utils/format';
import { CalendarCheck, CheckCircle2, Clock, Compass, FileText, Hotel, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

export const TodayOperationsPage: React.FC = () => {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [search, setSearch] = useState('');
  const today = toISODate();

  const data = useLiveQuery(async () => {
    const [followUps, enquiries, quotations, departures, hotelArrs, docs, tasks] = await Promise.all([
      db.followUps.toArray(),
      db.enquiries.toArray(),
      db.quotations.toArray(),
      db.departures.toArray(),
      db.hotelArrangements.toArray(),
      db.documentStatuses.toArray(),
      db.tasks.toArray(),
    ]);
    return { followUps, enquiries, quotations, departures, hotelArrs, docs, tasks };
  }, []);

  const view = useMemo(() => {
    if (!data) return null;
    const fBranch = <T extends { branchId: string }>(arr: T[]) =>
      branchId === 'all' ? arr : arr.filter((i) => i.branchId === branchId);
    const q = search.trim().toLowerCase();
    const hit = (s?: string) => !q || (s || '').toLowerCase().includes(q);

    return {
      dueFollowUps: fBranch(data.followUps).filter((f) => ['Due', 'Overdue'].includes(f.status) && hit(f.customerName)),
      openEnquiries: fBranch(data.enquiries).filter((e) => ['Open', 'Requirements Pending'].includes(e.status) && hit(e.customerName)),
      pendingQuotes: fBranch(data.quotations).filter((q2) => q2.status === 'Approval Required' && hit(q2.customerName)),
      upcomingDeps: fBranch(data.departures).filter((d) => d.departureDate >= today && d.status !== 'Cancelled' && hit(d.packageName)).slice(0, 6),
      pendingHotels: fBranch(data.hotelArrs).filter((h) => h.status === 'Awaiting Confirmation' && hit(h.hotelName)).slice(0, 8),
      pendingDocs: fBranch(data.docs).filter((d) => d.status === 'Pending' && hit(d.travelerName)).slice(0, 8),
      openTasks: fBranch(data.tasks).filter((t) => ['Pending', 'In Progress'].includes(t.status) && hit(t.title)).slice(0, 8),
    };
  }, [data, branchId, search, today]);

  if (!view) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Today's Operations"
        subtitle="Daily work management centre for travel consultants, reservations, and tour coordinators."
        actions={
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter daily queues..."
            className="w-56"
          />
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Follow-ups Due / Overdue" value={view.dueFollowUps.length} icon={<CalendarCheck className="h-5 w-5" />} tone="danger" onClick={() => navigate('/follow-ups')} />
        <StatCard label="Open Enquiries" value={view.openEnquiries.length} icon={<FileText className="h-5 w-5" />} tone="info" onClick={() => navigate('/enquiries')} />
        <StatCard label="Pending Hotel Confirmations" value={view.pendingHotels.length} icon={<Hotel className="h-5 w-5" />} tone="warning" onClick={() => navigate('/operations/hotels')} />
        <StatCard label="Pending Document Trackers" value={view.pendingDocs.length} icon={<ShieldCheck className="h-5 w-5" />} tone="primary" onClick={() => navigate('/operations/documents')} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-danger" /> Follow-up Action Queue
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/follow-ups')}>Open All</Button>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {view.dueFollowUps.slice(0, 7).map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-foreground">{f.customerName} · {f.relatedRef}</div>
                  <div className="text-muted-foreground">{f.category} · Due {formatDate(f.followUpDate)} {f.followUpTime}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={f.status} />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await db.followUps.update(f.id, { status: 'Completed', updatedAt: new Date().toISOString() });
                      toast.success(`Follow-up ${f.referenceNumber} marked completed`);
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-primary" /> Open Operational Tasks
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/tasks')}>My Tasks</Button>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {view.openTasks.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-foreground truncate">{t.title}</div>
                  <div className="text-muted-foreground">Due {formatDate(t.dueDate)} · {t.relatedRef || t.category}</div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await db.tasks.update(t.id, { status: 'Completed', updatedAt: new Date().toISOString() });
                    toast.success('Task completed');
                  }}
                >
                  Done
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Group Departures</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {view.upcomingDeps.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div>
                  <div className="font-semibold">{d.referenceNumber} — {d.packageName}</div>
                  <div className="text-muted-foreground">{formatDate(d.departureDate)} · {d.confirmedTravelers}/{d.totalCapacity} seats · {formatINR(d.sellingPrice)}</div>
                </div>
                <StatusBadge status={d.status} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Hotel &amp; Document Deadlines</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {view.pendingHotels.slice(0, 4).map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div>
                  <div className="font-semibold">{h.hotelName}</div>
                  <div className="text-muted-foreground">{h.bookingRef} · Check-in {formatDate(h.checkInDate)}</div>
                </div>
                <StatusBadge status={h.status} />
              </div>
            ))}
            {view.pendingDocs.slice(0, 4).map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div>
                  <div className="font-semibold">{d.category} — {d.travelerName}</div>
                  <div className="text-muted-foreground">{d.bookingRef} · Required by {formatDate(d.requiredByDate)}</div>
                </div>
                <StatusBadge status={d.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
