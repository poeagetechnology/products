import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime, formatINR } from '@/utils/format';
import type { Venue, VenueReservation } from '@/types/erp';

export function VenuesPage({ mode = 'directory' }: { mode?: 'directory' | 'reservations' }) {
  const venues = useLiveQuery(() => db.venues.toArray(), []) ?? [];
  const reservations = useLiveQuery(() => db.venueReservations.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];

  const venueCols = useMemo<ColumnDef<Venue, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Venue ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'name', header: 'Venue Name', cell: ({ row }) => <span className="font-medium text-foreground">{row.original.name}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'maxCapacity', header: 'Max Cap.', cell: ({ row }) => <span className="tabular-nums">{row.original.maxCapacity.toLocaleString('en-IN')}</span> },
      { accessorKey: 'theatreCapacity', header: 'Theatre', cell: ({ row }) => <span className="tabular-nums">{row.original.theatreCapacity}</span> },
      { accessorKey: 'indoorOutdoor', header: 'Type' },
      { accessorKey: 'baseRentalRatePaise', header: 'Base Rate', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.baseRentalRatePaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [],
  );

  const resCols = useMemo<ColumnDef<VenueReservation, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Res. ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'venueId', header: 'Venue', cell: ({ row }) => venues.find((v) => v.id === row.original.venueId)?.name || '—' },
      { accessorKey: 'spaceName', header: 'Hall / Space' },
      { accessorKey: 'eventId', header: 'Event', cell: ({ row }) => events.find((e) => e.id === row.original.eventId)?.name || '—' },
      { accessorKey: 'setupStart', header: 'Occupation Start', cell: ({ row }) => formatDateTime(row.original.setupStart) },
      { accessorKey: 'dismantleEnd', header: 'Release End', cell: ({ row }) => formatDateTime(row.original.dismantleEnd) },
      { accessorKey: 'rentalAmountPaise', header: 'Rental', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.rentalAmountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [venues, events],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={mode === 'reservations' ? 'Venue Reservations' : 'Venue Directory'}
        description={
          mode === 'reservations'
            ? 'Internal venue scheduling checking full occupation windows (setup through dismantling). Does not book external venues.'
            : 'Fictional demonstration venue catalogue. Capacities are illustrative demo data, not certified occupancy limits.'
        }
      />
      {mode === 'directory' ? (
        <DataTable
          data={venues}
          columns={venueCols}
          searchPlaceholder="Search venue name, city…"
          exportTitle="Venue Directory"
          exportHeaders={['ID', 'Venue', 'Category', 'City', 'Capacity', 'Type', 'Rate', 'Status']}
          exportRow={(v) => [v.refNumber, v.name, v.category, v.city, v.maxCapacity, v.indoorOutdoor, v.baseRentalRatePaise / 100, v.status]}
          filters={[{ key: 'indoorOutdoor', label: 'Type', options: ['Indoor', 'Outdoor', 'Hybrid'].map((x) => ({ label: x, value: x })) }]}
        />
      ) : (
        <DataTable
          data={reservations}
          columns={resCols}
          searchPlaceholder="Search reservation ID…"
          exportTitle="Venue Reservations"
          exportHeaders={['ID', 'Space', 'Setup Start', 'Release End', 'Rental', 'Status']}
          exportRow={(r) => [r.refNumber, r.spaceName, r.setupStart, r.dismantleEnd, r.rentalAmountPaise / 100, r.status]}
          filters={[{ key: 'status', label: 'Status', options: ['Tentative Hold', 'Requested', 'Confirmed Internally', 'Released', 'Completed', 'Cancelled'].map((s) => ({ label: s, value: s })) }]}
        />
      )}
    </div>
  );
}
