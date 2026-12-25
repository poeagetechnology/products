import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { PlusCircle, Eye } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { exportRowsToCsv, exportRowsToExcel } from '@/database/backup/backupService';
import type { Booking } from '@/types/models';
import { formatDateTime, formatINR } from '@/utils/format';
import { DataTable } from '@/components/shared/DataTable';
import { Button, PageHeader } from '@/components/shared/UIPrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';

export type BookingFilterPreset = 'all' | 'upcoming' | 'pending_assignment' | 'active' | 'completed' | 'cancelled';

const PRESET_META: Record<BookingFilterPreset, { title: string; subtitle: string }> = {
  all: { title: 'All Bookings', subtitle: 'Complete register of fictional taxi reservations across all service types.' },
  upcoming: { title: 'Upcoming Bookings', subtitle: 'Confirmed and scheduled future trips.' },
  pending_assignment: { title: 'Pending Assignments', subtitle: 'Bookings awaiting driver and vehicle dispatch.' },
  active: { title: 'Active Trips', subtitle: 'Trips currently marked as started or in progress (Demo).' },
  completed: { title: 'Completed Trips', subtitle: 'Trips completed and closed in the demonstration database.' },
  cancelled: { title: 'Cancelled Bookings', subtitle: 'Cancelled reservations preserved with history.' },
};

export function BookingsListPage({ preset = 'all' }: { preset?: BookingFilterPreset }) {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const navigate = useNavigate();

  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];

  const filtered = useMemo(() => {
    const byBranch = branchId === 'all' ? bookings : bookings.filter((b) => b.branchId === branchId);
    const list = byBranch.filter((b) => {
      switch (preset) {
        case 'upcoming':
          return b.status === 'Confirmed' || b.status === 'Assigned';
        case 'pending_assignment':
          return b.status === 'Pending Assignment';
        case 'active':
          return b.status === 'Trip Started';
        case 'completed':
          return b.status === 'Trip Completed' || b.status === 'Closed' || b.status === 'Billing Pending';
        case 'cancelled':
          return b.status === 'Cancelled' || b.status === 'No Show';
        default:
          return true;
      }
    });
    return list.sort((a, b) => b.pickupDateTime.localeCompare(a.pickupDateTime));
  }, [bookings, branchId, preset]);

  const columns = useMemo<ColumnDef<Booking>[]>(
    () => [
      {
        accessorKey: 'referenceNumber',
        header: 'Booking Ref',
        cell: ({ row }) => (
          <Link to={`/bookings/${row.original.id}`} className="font-semibold text-primary hover:underline tabular-nums whitespace-nowrap">
            {row.original.referenceNumber}
          </Link>
        ),
      },
      { accessorKey: 'customerName', header: 'Customer' },
      { accessorKey: 'serviceTypeName', header: 'Service' },
      {
        id: 'route',
        header: 'Route',
        cell: ({ row }) => (
          <span className="whitespace-nowrap">{row.original.pickupCity} → {row.original.dropCity}</span>
        ),
      },
      {
        accessorKey: 'pickupDateTime',
        header: 'Pickup',
        cell: ({ row }) => (
          <span className="tabular-nums whitespace-nowrap text-muted-foreground">
            {formatDateTime(row.original.pickupDateTime, 'dd MMM yy, hh:mm a')}
          </span>
        ),
      },
      { accessorKey: 'vehicleCategoryName', header: 'Category' },
      {
        accessorKey: 'assignedDriverName',
        header: 'Driver',
        cell: ({ row }) => row.original.assignedDriverName ?? <span className="text-[#C63D4C] text-[12px]">Unassigned</span>,
      },
      {
        accessorKey: 'estimatedFarePaise',
        header: 'Est. Fare',
        cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.estimatedFarePaise)}</span>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/bookings/${row.original.id}`); }}>
            <Eye className="h-3.5 w-3.5" />
          </Button>
        ),
      },
    ],
    [navigate]
  );

  const exportRows = () =>
    filtered.map((b) => ({
      Reference: b.referenceNumber,
      Customer: b.customerName,
      Service: b.serviceTypeName,
      Pickup: b.pickupCity,
      Drop: b.dropCity,
      PickupDate: formatDateTime(b.pickupDateTime),
      Category: b.vehicleCategoryName,
      Driver: b.assignedDriverName ?? 'Unassigned',
      Vehicle: b.assignedVehicleIdentifier ?? '—',
      EstimatedFareINR: b.estimatedFarePaise / 100,
      Status: b.status,
    }));

  const meta = PRESET_META[preset];

  return (
    <div className="space-y-4">
      <PageHeader
        title={meta.title}
        subtitle={meta.subtitle}
        actions={
          <Link to="/bookings/new">
            <Button size="sm">
              <PlusCircle className="h-4 w-4" />
              New Booking
            </Button>
          </Link>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search booking ref, customer, city, driver..."
        onExportCsv={() => exportRowsToCsv(exportRows(), `poeage-bookings-${preset}.csv`)}
        onExportExcel={() => exportRowsToExcel(exportRows(), 'Bookings', `poeage-bookings-${preset}.xlsx`)}
        onRowClick={(row) => navigate(`/bookings/${row.id}`)}
      />
    </div>
  );
}
