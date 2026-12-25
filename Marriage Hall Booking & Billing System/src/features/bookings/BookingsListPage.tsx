import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Button, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { formatDate, formatINR, todayISO } from '@/utils/format';
import type { Booking } from '@/types/models';

export const BookingsListPage: React.FC<{ mode?: 'all' | 'tentative' | 'confirmed' | 'upcoming' }> = ({
  mode = 'all',
}) => {
  const navigate = useNavigate();
  const { activeBranchId } = useAppStore();
  const today = todayISO();

  const data = useLiveQuery(async () => {
    const [bookings, halls] = await Promise.all([db.bookings.toArray(), db.halls.toArray()]);
    return { bookings, halls };
  }, []);

  const hallMap = useMemo(() => {
    const m = new Map<string, string>();
    data?.halls.forEach((h) => m.set(h.id, h.name));
    return m;
  }, [data]);

  const rows = useMemo(() => {
    if (!data) return [];
    return data.bookings
      .filter((b) => activeBranchId === 'all' || b.branchId === activeBranchId)
      .filter((b) => {
        if (mode === 'tentative') return b.status === 'Tentative Hold' || b.status === 'Awaiting Advance';
        if (mode === 'confirmed') return b.status === 'Confirmed' || b.status === 'Ready for Handover';
        if (mode === 'upcoming') return b.functionDate >= today && b.status !== 'Cancelled';
        return true;
      })
      .sort((a, b) => b.functionDate.localeCompare(a.functionDate));
  }, [data, activeBranchId, mode, today]);

  const columns: ColumnDef<Booking>[] = useMemo(
    () => [
      { accessorKey: 'refNo', header: 'Booking Ref', cell: ({ row }) => <span className="font-mono text-xs font-semibold text-primary">{row.original.refNo}</span> },
      {
        accessorKey: 'functionName',
        header: 'Function',
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-foreground">{row.original.functionName}</div>
            <div className="text-[11px] text-muted">{row.original.functionType} • {row.original.expectedGuests} guests</div>
          </div>
        ),
      },
      { accessorKey: 'customerName', header: 'Customer' },
      { id: 'hall', header: 'Hall', accessorFn: (r) => hallMap.get(r.hallId) ?? '—' },
      { accessorKey: 'functionDate', header: 'Date', cell: ({ row }) => formatDate(row.original.functionDate) },
      { accessorKey: 'totalPaise', header: 'Total Value', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.totalPaise)}</span> },
      { accessorKey: 'balancePaise', header: 'Balance', cell: ({ row }) => <span className="tabular-nums text-danger">{formatINR(row.original.balancePaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: 'paymentStatus', header: 'Payment', cell: ({ row }) => <StatusBadge status={row.original.paymentStatus} /> },
    ],
    [hallMap]
  );

  const title =
    mode === 'tentative'
      ? 'Tentative Bookings & Holds'
      : mode === 'confirmed'
        ? 'Confirmed Bookings'
        : mode === 'upcoming'
          ? 'Upcoming Functions'
          : 'All Hall Bookings';

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description="Click any booking row to open its full operational & billing workspace."
        actions={
          <Button onClick={() => navigate('/bookings/new')}>
            <Plus className="w-4 h-4" /> New Booking
          </Button>
        }
      />
      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search by ref, function, customer..."
        exportTitle={title}
        exportFileName={`poeage-bookings-${mode}`}
        exportColumns={[
          { header: 'Booking Ref', accessor: (r) => r.refNo },
          { header: 'Function', accessor: (r) => r.functionName },
          { header: 'Customer', accessor: (r) => r.customerName },
          { header: 'Hall', accessor: (r) => hallMap.get(r.hallId) ?? '' },
          { header: 'Date', accessor: (r) => formatDate(r.functionDate) },
          { header: 'Total (INR)', accessor: (r) => r.totalPaise / 100 },
          { header: 'Paid (INR)', accessor: (r) => r.paidAmountPaise / 100 },
          { header: 'Balance (INR)', accessor: (r) => r.balancePaise / 100 },
          { header: 'Status', accessor: (r) => r.status },
        ]}
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: ['Draft', 'Tentative Hold', 'Confirmed', 'Ready for Handover', 'Function in Progress', 'Checked Out', 'Completed', 'Cancelled'],
            getValue: (r) => r.status,
          },
          {
            key: 'paymentStatus',
            label: 'Payment',
            options: ['Paid', 'Partially Paid', 'Unpaid', 'Refunded'],
            getValue: (r) => r.paymentStatus,
          },
        ]}
        onRowClick={(r) => navigate(`/bookings/${r.id}`)}
        emptyMessage="No bookings found for the selected filter."
      />
    </div>
  );
};
