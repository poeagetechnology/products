import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { cancelBookingWorkflow } from '@/domain/workflows/travelWorkflows';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Tabs, Textarea } from '@/components/ui/primitives';
import { formatDate, formatINR } from '@/utils/format';
import type { CancellationRecord, Refund } from '@/types/models';
import { toast } from 'sonner';

export const CancellationsRefundsPage: React.FC = () => {
  const [tab, setTab] = useState<'cancellations' | 'refunds'>('cancellations');
  const [open, setOpen] = useState(false);

  const cancellations = useLiveQuery(() => db.cancellations.toArray(), []) || [];
  const refunds = useLiveQuery(() => db.refunds.toArray(), []) || [];
  const bookings = useLiveQuery(() => db.bookings.filter((b) => b.status !== 'Cancelled' && b.status !== 'Completed').toArray(), []) || [];

  const [form, setForm] = useState({
    bookingId: '',
    reason: 'Personal schedule change (demo)',
    supplierCharges: 1500,
    adminFee: 1000,
    notes: '',
  });

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = form.bookingId || bookings[0]?.id;
    if (!targetId) return toast.error('No eligible booking selected.');
    try {
      const { cancellation, refund } = await cancelBookingWorkflow({
        bookingId: targetId,
        reason: form.reason,
        supplierCharges: form.supplierCharges,
        adminFee: form.adminFee,
        notes: form.notes,
      });
      toast.success(
        `Cancellation ${cancellation.referenceNumber} processed${refund ? ` with refund request ${refund.referenceNumber}` : ''}.`,
      );
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cancellation failed.');
    }
  };

  const canCols: ColumnDef<CancellationRecord>[] = [
    { accessorKey: 'referenceNumber', header: 'Cancel Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'bookingRef', header: 'Booking Ref', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'cancellationDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'amountPaid', header: 'Paid', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'supplierCharges', header: 'Supplier Fee', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'proposedRefund', header: 'Eligible Refund', cell: ({ getValue }) => <span className="tabular-nums font-semibold text-warning">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  const rfdCols: ColumnDef<Refund>[] = [
    { accessorKey: 'referenceNumber', header: 'Refund Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'bookingRef', header: 'Booking Ref', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-semibold text-danger">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'refundDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === 'Requested' ? (
          <Button
            size="sm"
            variant="outline"
            onClick={async (e) => {
              e.stopPropagation();
              await db.refunds.update(row.original.id, { status: 'Recorded — Demo', updatedAt: new Date().toISOString() });
              toast.success(`Refund ${row.original.referenceNumber} recorded (Demo).`);
            }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Record Demo Refund
          </Button>
        ) : (
          <span className="text-xs text-subtle-foreground">Processed</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cancellations & Refunds"
        subtitle="Process demo booking cancellations, release fixed departure capacity, and track eligible refunds."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Cancel Booking</Button>}
      />

      <Tabs
        activeTab={tab}
        onChange={(t) => setTab(t as typeof tab)}
        tabs={[
          { id: 'cancellations', label: 'Cancellation Records', count: cancellations.length },
          { id: 'refunds', label: 'Refund Records', count: refunds.length },
        ]}
      />

      {tab === 'cancellations' ? (
        <DataTable data={cancellations} columns={canCols} searchPlaceholder="Search cancellations..." />
      ) : (
        <DataTable data={refunds} columns={rfdCols} searchPlaceholder="Search refunds..." />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Process Demo Booking Cancellation">
        <form onSubmit={handleCancel} className="space-y-3">
          <div>
            <Label>Booking to Cancel *</Label>
            <Select value={form.bookingId || bookings[0]?.id || ''} onChange={(e) => setForm({ ...form, bookingId: e.target.value })}>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>{b.referenceNumber} — {b.customerName} (Paid: {formatINR(b.amountPaid)})</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Supplier Charges (INR)</Label><Input type="number" min={0} value={form.supplierCharges} onChange={(e) => setForm({ ...form, supplierCharges: Number(e.target.value) })} /></div>
            <div><Label>Admin Fee (INR)</Label><Input type="number" min={0} value={form.adminFee} onChange={(e) => setForm({ ...form, adminFee: Number(e.target.value) })} /></div>
          </div>
          <div><Label>Cancellation Reason</Label><Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
          <div><Label>Notes</Label><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
            <Button type="submit" variant="danger">Confirm Cancellation</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
