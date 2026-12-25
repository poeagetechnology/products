import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { UserCheck, RotateCcw, Users, CheckCircle2, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader, KpiCard } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Guest } from '@/types/erp';

export function GuestsPage({ mode = 'guests' }: { mode?: 'guests' | 'registration' | 'seating' }) {
  const guests = useLiveQuery(() => db.guests.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];

  const checkIn = async (g: Guest) => {
    if (g.checkedIn) {
      toast.info(`${g.name} is already checked in.`);
      return;
    }
    await db.guests.update(g.id, { checkedIn: true, checkedInAt: new Date().toISOString() });
    toast.success(`Checked in ${g.name} (${g.invitationRef})`);
  };

  const undoCheckIn = async (g: Guest) => {
    await db.guests.update(g.id, { checkedIn: false, checkedInAt: undefined, checkInUndoReason: 'Desk correction' });
    toast.success(`Undid check-in for ${g.name}`);
  };

  const totalCheckedIn = guests.filter((g) => g.checkedIn).length;
  const vipCount = guests.filter((g) => g.category === 'VIP').length;
  const pct = guests.length > 0 ? Math.round((totalCheckedIn / guests.length) * 100) : 0;

  const columns = useMemo<ColumnDef<Guest, any>[]>(
    () => [
      { accessorKey: 'invitationRef', header: 'Pass Ref', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.invitationRef}</span> },
      { accessorKey: 'name', header: 'Guest Name', cell: ({ row }) => <div><div className="font-medium text-foreground">{row.original.name}</div><div className="text-[11px] text-muted-foreground">{row.original.organization}</div></div> },
      { accessorKey: 'eventId', header: 'Event', cell: ({ row }) => <span className="max-w-[160px] truncate block">{events.find((e) => e.id === row.original.eventId)?.name || '—'}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'rsvpStatus', header: 'RSVP', cell: ({ row }) => <StatusBadge status={row.original.rsvpStatus} showIcon={false} /> },
      { accessorKey: 'seatingZone', header: 'Seating', cell: ({ row }) => `${row.original.seatingZone || '—'} · ${row.original.tableOrRow || ''} #${row.original.seatNumber || ''}` },
      { accessorKey: 'checkedIn', header: 'Check-In', cell: ({ row }) => <StatusBadge status={row.original.checkedIn ? 'Checked In' : 'Pending'} /> },
      {
        id: 'desk',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.checkedIn ? (
            <button type="button" onClick={() => undoCheckIn(row.original)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-secondary">
              <RotateCcw className="h-3 w-3" /> Undo
            </button>
          ) : (
            <button type="button" onClick={() => checkIn(row.original)} className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300">
              <UserCheck className="h-3 w-3" /> Check In
            </button>
          ),
      },
    ],
    [events],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={mode === 'registration' ? 'Registration & Check-In Desk' : mode === 'seating' ? 'Seating Management' : 'Guest Management'}
        description="All guest records are strictly fictional demonstration entries with duplicate check-in prevention."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Total Guests" value={guests.length} icon={Users} tone="indigo" />
        <KpiCard label="Checked In" value={totalCheckedIn} icon={CheckCircle2} tone="success" />
        <KpiCard label="Attendance Rate" value={`${pct}%`} icon={Clock} tone="violet" />
        <KpiCard label="VIP Attendees" value={vipCount} icon={UserCheck} tone="warning" />
      </div>

      <DataTable
        data={guests}
        columns={columns}
        searchPlaceholder="Search name, pass ref, organization…"
        exportTitle="Event Guest List"
        exportHeaders={['Pass Ref', 'Name', 'Organization', 'Category', 'RSVP', 'Zone', 'Seat', 'Checked In']}
        exportRow={(g) => [g.invitationRef, g.name, g.organization, g.category, g.rsvpStatus, g.seatingZone || '', `${g.tableOrRow || ''} ${g.seatNumber || ''}`, g.checkedIn ? 'Yes' : 'No']}
        filters={[
          { key: 'category', label: 'Category', options: ['General Attendee', 'VIP', 'Speaker', 'Sponsor', 'Exhibitor', 'Media', 'Organizer'].map((c) => ({ label: c, value: c })) },
          { key: 'rsvpStatus', label: 'RSVP', options: ['Accepted', 'Pending', 'Maybe', 'Declined'].map((r) => ({ label: r, value: r })) },
        ]}
      />
    </div>
  );
}
