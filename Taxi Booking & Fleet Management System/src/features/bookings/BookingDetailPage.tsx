import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ArrowLeft, Download, Play, CheckCircle2, FileCheck2, XCircle, Radio } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import {
  advanceTripProgress,
  cancelBookingAndRelease,
  generateDriverSettlementForTrip,
  generateInvoiceForTrip,
} from '@/domain/services/workflowService';
import { exportDocumentToPdf } from '@/database/backup/backupService';
import { formatDateTime, formatINR } from '@/utils/format';
import { Button, Card, PageHeader } from '@/components/shared/UIPrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const actor = useAppStore((s) => s.activeUserName);
  const [busy, setBusy] = useState(false);

  const bundle = useLiveQuery(async () => {
    if (!id) return null;
    const booking = await db.bookings.get(id);
    if (!booking) return null;
    const [trip, invoice, payments] = await Promise.all([
      booking.tripId ? db.trips.get(booking.tripId) : undefined,
      db.invoices.where('bookingId').equals(booking.id).first(),
      db.payments.where('bookingId').equals(booking.id).toArray(),
    ]);
    return { booking, trip, invoice, payments };
  }, [id]);

  if (!bundle) {
    return (
      <div className="p-8 text-center">
        <p className="text-[14px] text-muted-foreground">Booking not found.</p>
        <Button variant="outline" className="mt-3" onClick={() => navigate('/bookings')}>Back to Bookings</Button>
      </div>
    );
  }

  const { booking, trip, invoice, payments } = bundle;

  const handleStartTrip = async () => {
    if (!trip) return;
    setBusy(true);
    try {
      await advanceTripProgress({
        tripId: trip.id,
        nextStatus: 'Trip Started',
        actor,
        startOdometerKm: trip.startOdometerKm ?? 42000,
      });
      toast.success('Trip marked as Started (Demo).');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteTrip = async () => {
    if (!trip) return;
    setBusy(true);
    try {
      const startOdo = trip.startOdometerKm ?? 42000;
      await advanceTripProgress({
        tripId: trip.id,
        nextStatus: 'Trip Completed',
        actor,
        startOdometerKm: startOdo,
        endOdometerKm: startOdo + Math.max(20, Math.round(booking.estimatedKm)),
      });
      toast.success('Trip Completed & resources released.');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleInvoice = async () => {
    if (!trip) return;
    setBusy(true);
    try {
      const inv = await generateInvoiceForTrip(trip.id, actor);
      toast.success(`Invoice ${inv.referenceNumber} generated.`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDriverSettlement = async () => {
    if (!trip) return;
    setBusy(true);
    try {
      await generateDriverSettlementForTrip(trip.id, actor);
      toast.success('Driver settlement draft created.');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm(`Cancel booking ${booking.referenceNumber} and release assigned resources?`)) return;
    setBusy(true);
    try {
      await cancelBookingAndRelease(booking.id, 'Cancelled from booking details (Demo)', actor);
      toast.success('Booking cancelled and resources released.');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePdf = () => {
    exportDocumentToPdf({
      title: 'Booking Confirmation — Demo',
      reference: booking.referenceNumber,
      meta: [
        ['Customer', booking.customerName],
        ['Contact', booking.customerContact],
        ['Service', booking.serviceTypeName],
        ['Status', booking.status],
        ['Pickup', `${booking.pickupCity} — ${formatDateTime(booking.pickupDateTime)}`],
        ['Drop', booking.dropCity],
        ['Vehicle Category', booking.vehicleCategoryName],
        ['Assigned Driver', booking.assignedDriverName ?? 'Pending Assignment'],
      ],
      columns: ['Item', 'Detail', 'Amount (INR)'],
      rows: [
        ['Base Fare', `${booking.tariffSnapshot.billableKm} billable km`, (booking.tariffSnapshot.baseFarePaise / 100).toFixed(2)],
        ['Driver Allowance', `${booking.rentalDays} day(s)`, (booking.tariffSnapshot.driverAllowancePaise / 100).toFixed(2)],
        ['Tolls / Permit Est.', booking.tariffSnapshot.sourceLabel, ((booking.tariffSnapshot.tollEstimatePaise + booking.tariffSnapshot.permitEstimatePaise) / 100).toFixed(2)],
        ['Configured Tax', `${booking.tariffSnapshot.taxRatePercent}%`, (booking.tariffSnapshot.taxPaise / 100).toFixed(2)],
      ],
      totals: [['Estimated Total', formatINR(booking.estimatedFarePaise, true)]],
      filename: `${booking.referenceNumber}-confirmation.pdf`,
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={booking.referenceNumber}
        subtitle={`${booking.customerName} · ${booking.pickupCity} → ${booking.dropCity}`}
        badge={<StatusBadge status={booking.status} />}
        actions={
          <>
            <Link to="/bookings"><Button variant="outline" size="sm"><ArrowLeft className="h-3.5 w-3.5" /> Back</Button></Link>
            <Button variant="outline" size="sm" onClick={handlePdf}><Download className="h-3.5 w-3.5" /> PDF</Button>
            {(booking.status === 'Pending Assignment' || booking.status === 'Confirmed') && (
              <Link to="/dispatch"><Button size="sm"><Radio className="h-3.5 w-3.5" /> Assign in Dispatch</Button></Link>
            )}
            {trip && booking.status === 'Assigned' && (
              <Button size="sm" onClick={handleStartTrip} disabled={busy}><Play className="h-3.5 w-3.5" /> Start Trip</Button>
            )}
            {trip && booking.status === 'Trip Started' && (
              <Button size="sm" onClick={handleCompleteTrip} disabled={busy}><CheckCircle2 className="h-3.5 w-3.5" /> Complete Trip</Button>
            )}
            {trip && !invoice && (booking.status === 'Trip Completed' || booking.status === 'Billing Pending') && (
              <Button size="sm" onClick={handleInvoice} disabled={busy}><FileCheck2 className="h-3.5 w-3.5" /> Generate Invoice</Button>
            )}
            {trip && !trip.vendorId && (booking.status === 'Trip Completed' || booking.status === 'Closed') && (
              <Button variant="secondary" size="sm" onClick={handleDriverSettlement} disabled={busy}>Driver Settlement</Button>
            )}
            {booking.status !== 'Cancelled' && booking.status !== 'Closed' && (
              <Button variant="danger" size="sm" onClick={handleCancel} disabled={busy}><XCircle className="h-3.5 w-3.5" /> Cancel</Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-5 space-y-4">
          <h2 className="font-heading text-[16px] font-bold border-b border-border pb-2">Trip &amp; Assignment Details</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-[13px]">
            <div><p className="text-[11px] text-muted-foreground uppercase">Service Type</p><p className="font-medium">{booking.serviceTypeName}</p></div>
            <div><p className="text-[11px] text-muted-foreground uppercase">Pickup Date &amp; Time</p><p className="font-medium tabular-nums">{formatDateTime(booking.pickupDateTime)}</p></div>
            <div><p className="text-[11px] text-muted-foreground uppercase">Passengers</p><p className="font-medium">{booking.passengers} pax ({booking.vehicleCategoryName})</p></div>
            <div><p className="text-[11px] text-muted-foreground uppercase">Pickup</p><p className="font-medium">{booking.pickupCity}</p><p className="text-[11.5px] text-muted-foreground">{booking.pickupAddress}</p></div>
            <div><p className="text-[11px] text-muted-foreground uppercase">Drop</p><p className="font-medium">{booking.dropCity}</p><p className="text-[11.5px] text-muted-foreground">{booking.dropAddress}</p></div>
            <div><p className="text-[11px] text-muted-foreground uppercase">Distance</p><p className="font-medium tabular-nums">{booking.estimatedKm} km</p></div>
            <div><p className="text-[11px] text-muted-foreground uppercase">Assigned Driver</p><p className="font-medium">{booking.assignedDriverName ?? 'Unassigned'}</p></div>
            <div><p className="text-[11px] text-muted-foreground uppercase">Assigned Vehicle</p><p className="font-medium tabular-nums">{booking.assignedVehicleIdentifier ?? 'Unassigned'}</p></div>
            <div><p className="text-[11px] text-muted-foreground uppercase">Vendor Partner</p><p className="font-medium">{booking.assignedVendorName ?? 'Company Fleet'}</p></div>
          </div>

          {trip && (
            <div className="border-t border-border pt-3">
              <h3 className="font-heading text-[14px] font-bold mb-2">Trip Execution ({trip.referenceNumber})</h3>
              <div className="flex flex-wrap gap-2">
                {trip.statusHistory.map((h, i) => (
                  <div key={i} className="rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-[11.5px]">
                    <span className="font-semibold">{h.status}</span>
                    <span className="block text-[10.5px] text-muted-foreground tabular-nums">{formatDateTime(h.timestamp, 'dd MMM, hh:mm a')} · {h.actor}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-border pt-3">
            <h3 className="font-heading text-[14px] font-bold mb-2">Booking History</h3>
            <ul className="space-y-1.5 text-[12.5px]">
              {booking.history.map((h) => (
                <li key={h.id} className="flex items-start justify-between gap-2 text-muted-foreground">
                  <span><strong className="text-foreground">{h.action}:</strong> {h.note}</span>
                  <span className="tabular-nums shrink-0 text-[11px]">{formatDateTime(h.timestamp, 'dd MMM, hh:mm a')}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="font-heading text-[16px] font-bold border-b border-border pb-2">Fare Snapshot</h2>
          <div className="space-y-1.5 text-[13px]">
            <div className="flex justify-between"><span>Base Fare</span><span className="tabular-nums">{formatINR(booking.tariffSnapshot.baseFarePaise)}</span></div>
            <div className="flex justify-between"><span>Driver Allowance</span><span className="tabular-nums">{formatINR(booking.tariffSnapshot.driverAllowancePaise)}</span></div>
            <div className="flex justify-between"><span>Tolls / Parking / Permit</span><span className="tabular-nums">{formatINR(booking.tariffSnapshot.tollEstimatePaise + booking.tariffSnapshot.parkingEstimatePaise + booking.tariffSnapshot.permitEstimatePaise)}</span></div>
            <div className="flex justify-between"><span>Tax ({booking.tariffSnapshot.taxRatePercent}%)</span><span className="tabular-nums">{formatINR(booking.tariffSnapshot.taxPaise)}</span></div>
            <div className="flex justify-between border-t border-border pt-2 font-bold text-[15px]">
              <span>Estimated Total</span>
              <span className="tabular-nums text-primary">{formatINR(booking.estimatedFarePaise)}</span>
            </div>
          </div>

          {invoice && (
            <div className="border-t border-border pt-3 space-y-1.5 text-[12.5px]">
              <h3 className="font-semibold">Linked Invoice: {invoice.referenceNumber}</h3>
              <div className="flex justify-between"><span>Status</span><StatusBadge status={invoice.status} /></div>
              <div className="flex justify-between"><span>Paid</span><span className="tabular-nums">{formatINR(invoice.paidPaise)}</span></div>
              <div className="flex justify-between font-semibold"><span>Outstanding</span><span className="tabular-nums text-[#C63D4C]">{formatINR(invoice.outstandingPaise)}</span></div>
            </div>
          )}

          {payments.length > 0 && (
            <div className="border-t border-border pt-3 space-y-1 text-[12px]">
              <h3 className="font-semibold">Recorded Payments ({payments.length})</h3>
              {payments.map((p) => (
                <div key={p.id} className="flex justify-between text-muted-foreground">
                  <span>{p.referenceNumber} ({p.method})</span>
                  <span className="tabular-nums text-foreground font-medium">{formatINR(p.amountPaise)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
