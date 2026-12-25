import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, FileDown } from 'lucide-react';
import { db } from '@/database/db';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Button, SelectNative } from '@/components/ui/primitives';
import { formatDate, formatINR } from '@/utils/format';
import { exportDocumentPDF } from '@/utils/exports';
import { updateDocStatus } from '@/features/reservations/reservationHelpers';
import type { Reservation } from '@/types/models';
import { toast } from 'sonner';

export function ReservationsPage() {
  const navigate = useNavigate();
  const { propertyId, propertyName, isAllProperties } = usePropertyScope();
  const [statusFilter, setStatusFilter] = useState('all');

  const data = useLiveQuery(async () => {
    const [reservations, roomTypes, rooms] = await Promise.all([
      isAllProperties
        ? db.reservations.toArray()
        : db.reservations.where('propertyId').equals(propertyId).toArray(),
      db.roomTypes.toArray(),
      db.rooms.toArray(),
    ]);
    return { reservations: reservations.reverse(), roomTypes, rooms };
  }, [propertyId, isAllProperties]);

  const rows = (data?.reservations ?? []).filter(
    (r) => statusFilter === 'all' || r.status === statusFilter
  );

  const columns: SimpleColumn<Reservation>[] = [
    { key: 'referenceNumber', header: 'Ref No.', className: 'font-mono text-[12px] font-medium' },
    { key: 'guestName', header: 'Guest Name' },
    {
      key: 'roomTypeId',
      header: 'Room Type',
      render: (r) => data?.roomTypes.find((t) => t.id === r.roomTypeId)?.name ?? '—',
      exportValue: (r) => data?.roomTypes.find((t) => t.id === r.roomTypeId)?.name ?? '',
    },
    {
      key: 'assignedRoomId',
      header: 'Room',
      render: (r) => data?.rooms.find((x) => x.id === r.assignedRoomId)?.roomNumber ?? 'Unassigned',
      exportValue: (r) => data?.rooms.find((x) => x.id === r.assignedRoomId)?.roomNumber ?? 'Unassigned',
    },
    { key: 'checkInDate', header: 'Arrival', render: (r) => <span className="tabular-nums">{formatDate(r.checkInDate)}</span> },
    { key: 'checkOutDate', header: 'Departure', render: (r) => <span className="tabular-nums">{formatDate(r.checkOutDate)}</span> },
    { key: 'nights', header: 'Nts', align: 'right' },
    { key: 'bookingSource', header: 'Source', className: 'max-w-[160px] truncate' },
    {
      key: 'totalAmount',
      header: 'Total',
      align: 'right',
      render: (r) => formatINR(r.totalAmount),
      exportValue: (r) => r.totalAmount,
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      render: (r) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            title="Download Confirmation PDF"
            onClick={async (e) => {
              e.stopPropagation();
              await exportDocumentPDF({
                filename: `Confirmation-${r.referenceNumber}`,
                docTitle: 'Reservation Confirmation',
                referenceNumber: r.referenceNumber,
                propertyName,
                partyLabel: 'Guest Details',
                partyName: r.guestName,
                date: r.checkInDate,
                meta: [
                  { label: 'Arrival', value: formatDate(r.checkInDate) },
                  { label: 'Departure', value: formatDate(r.checkOutDate) },
                  { label: 'Nights', value: String(r.nights) },
                  { label: 'Status', value: r.status.toUpperCase() },
                ],
                lines: [
                  {
                    description: `${data?.roomTypes.find((t) => t.id === r.roomTypeId)?.name ?? 'Room'} (${r.nights} nights)`,
                    qty: r.roomsCount,
                    unitPrice: r.subtotalAmount / Math.max(1, r.roomsCount),
                    tax: r.taxAmount,
                    total: r.totalAmount,
                  },
                ],
                summary: [
                  { label: 'Subtotal', value: formatINR(r.subtotalAmount, true) },
                  { label: `Tax (${r.taxRate}%)`, value: formatINR(r.taxAmount, true) },
                  { label: 'Estimated Total', value: formatINR(r.totalAmount, true), bold: true },
                ],
              });
              toast.success('Reservation confirmation PDF downloaded');
            }}
          >
            <FileDown className="h-3.5 w-3.5" />
          </Button>
          {(r.status === 'confirmed' || r.status === 'room_assigned') && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2 text-[11.5px]"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/check-in?resId=${r.id}`);
              }}
            >
              Check-in
            </Button>
          )}
          {r.status === 'tentative' && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2 text-[11.5px]"
              onClick={async (e) => {
                e.stopPropagation();
                await updateDocStatus(r.id, 'confirmed');
                toast.success(`Confirmed ${r.referenceNumber}`);
              }}
            >
              Confirm
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="All Reservations"
        description="Search, filter, confirm, print, and manage all hotel reservations."
        actions={
          <Button size="sm" onClick={() => navigate('/reservations/new')}>
            <Plus className="h-3.5 w-3.5" /> New Reservation
          </Button>
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search ref, guest, source…"
        searchKeys={['referenceNumber', 'guestName', 'bookingSource', 'status']}
        exportTitle="Reservations Register"
        exportFilename="poeage-reservations"
        toolbarExtra={
          <SelectNative
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 w-40 text-[12px]"
          >
            <option value="all">All Statuses</option>
            <option value="enquiry">Enquiry</option>
            <option value="tentative">Tentative</option>
            <option value="confirmed">Confirmed</option>
            <option value="room_assigned">Room Assigned</option>
            <option value="checked_in">Checked In</option>
            <option value="checked_out">Checked Out</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No Show</option>
          </SelectNative>
        }
      />
    </div>
  );
}
