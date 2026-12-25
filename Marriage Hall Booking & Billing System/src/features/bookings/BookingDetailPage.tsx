import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, CheckCircle2, FileText, HandCoins, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { logActivity, nextRef } from '@/database/helpers';
import { Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatDate, formatINR, newId, toPaise, todayISO } from '@/utils/format';
import { exportDocumentPDF, formatINRForPDF } from '@/utils/export';
import { calcDepositBalance, calcReadinessScore } from '@/domain/calculations';
import type { PaymentMethod } from '@/types/models';

export const BookingDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'overview' | 'finance' | 'operations' | 'rooms'>('overview');
  const [payOpen, setPayOpen] = useState(false);
  const [payAmountRs, setPayAmountRs] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI Recorded');

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const booking = await db.bookings.get(id);
    if (!booking) return null;
    const [hall, customer, milestones, payments, invoices, deposits, checklists, roomRes, rooms, decorations, catering, services] =
      await Promise.all([
        db.halls.get(booking.hallId),
        db.customers.get(booking.customerId),
        db.bookingPaymentMilestones.where('bookingId').equals(id).toArray(),
        db.customerPayments.where('bookingId').equals(id).toArray(),
        db.invoices.where('bookingId').equals(id).toArray(),
        db.securityDeposits.where('bookingId').equals(id).toArray(),
        db.functionChecklists.where('bookingId').equals(id).toArray(),
        db.roomReservations.where('bookingId').equals(id).toArray(),
        db.guestRooms.toArray(),
        db.decorationAssignments.where('bookingId').equals(id).toArray(),
        db.cateringArrangements.where('bookingId').equals(id).toArray(),
        db.bookingServices.where('bookingId').equals(id).toArray(),
      ]);
    return { booking, hall, customer, milestones, payments, invoices, deposits, checklists, roomRes, rooms, decorations, catering, services };
  }, [id]);

  if (!data) {
    return (
      <Card className="p-10 text-center">
        <p className="text-sm text-muted">Loading booking workspace or booking not found.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate('/bookings')}>
          <ArrowLeft className="w-4 h-4" /> Back to Bookings
        </Button>
      </Card>
    );
  }

  const { booking, hall, customer, milestones, payments, invoices, deposits, checklists, roomRes, rooms, decorations, catering, services } = data;

  const handleRecordPayment = async () => {
    const amtPaise = toPaise(payAmountRs);
    if (amtPaise <= 0) return toast.error('Enter a positive payment amount.');
    if (amtPaise > booking.balancePaise && booking.balancePaise > 0) {
      return toast.error(`Amount exceeds booking balance (${formatINR(booking.balancePaise)}).`);
    }
    const now = new Date().toISOString();
    const pRef = await nextRef('PMT');
    await db.transaction('rw', [db.customerPayments, db.bookings, db.invoices], async () => {
      await db.customerPayments.put({
        id: newId(),
        refNo: pRef,
        branchId: booking.branchId,
        customerId: booking.customerId,
        customerName: booking.customerName,
        bookingId: booking.id,
        paymentType: 'Invoice Payment',
        paymentDate: todayISO(),
        amountPaise: amtPaise,
        allocatedPaise: amtPaise,
        method: payMethod,
        txRef: `DEMO-${pRef}`,
        receivedBy: 'Demo Administrator',
        purpose: `Payment for ${booking.refNo}`,
        status: 'Fully Allocated',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo User',
        updatedBy: 'Demo User',
      });
      const newPaid = booking.paidAmountPaise + amtPaise;
      const newBal = Math.max(0, booking.totalPaise - newPaid);
      await db.bookings.update(booking.id, {
        paidAmountPaise: newPaid,
        balancePaise: newBal,
        paymentStatus: newBal === 0 ? 'Paid' : 'Partially Paid',
        updatedAt: now,
      });
      const openInv = invoices.find((i) => i.balancePaise > 0 && i.status !== 'Void');
      if (openInv) {
        const invPaid = openInv.paidPaise + amtPaise;
        const invBal = Math.max(0, openInv.totalPaise - invPaid);
        await db.invoices.update(openInv.id, {
          paidPaise: invPaid,
          balancePaise: invBal,
          status: invBal === 0 ? 'Paid' : 'Partially Paid',
          updatedAt: now,
        });
      }
    });
    await logActivity({
      module: 'Payments',
      action: 'RECORD_PAYMENT',
      recordRef: pRef,
      summary: `Recorded ${formatINR(amtPaise)} (${payMethod}) against ${booking.refNo}.`,
      branchId: booking.branchId,
    });
    setPayOpen(false);
    setPayAmountRs(0);
    toast.success(`Payment ${pRef} recorded locally!`);
  };

  const handleToggleChecklist = async (cid: string, currentStatus: string) => {
    const next = currentStatus === 'Completed' ? 'Pending' : 'Completed';
    await db.functionChecklists.update(cid, { status: next, updatedAt: new Date().toISOString() });
    const updated = await db.functionChecklists.where('bookingId').equals(booking.id).toArray();
    await db.bookings.update(booking.id, { readinessScore: calcReadinessScore(updated) });
    toast.success(`Task marked ${next}`);
  };

  const handleDownloadConfirmation = async () => {
    await exportDocumentPDF({
      title: 'Booking Confirmation',
      docRef: booking.refNo,
      status: booking.status,
      metaPairs: [
        { label: 'Customer', value: booking.customerName },
        { label: 'Marriage Hall', value: hall?.name ?? '—' },
        { label: 'Function', value: booking.functionName },
        { label: 'Function Date', value: formatDate(booking.functionDate) },
        { label: 'Session', value: booking.session },
        { label: 'Expected Guests', value: String(booking.expectedGuests) },
      ],
      columns: ['Description', 'Details', 'Amount'],
      rows: [
        [booking.packageName ?? 'Hall Rental', booking.session, formatINRForPDF(booking.packageAmountPaise || booking.rentalAmountPaise)],
        ['Additional Event Services', 'Approved extras', formatINRForPDF(booking.servicesAmountPaise)],
        ['Discount', 'Applied concession', `- ${formatINRForPDF(booking.discountPaise)}`],
        [`Illustrative Tax (${booking.taxPercent}%)`, 'Demo configuration', formatINRForPDF(booking.taxAmountPaise)],
      ],
      totals: [
        { label: 'Total Booking Value', value: formatINRForPDF(booking.totalPaise), bold: true },
        { label: 'Recorded Payments', value: formatINRForPDF(booking.paidAmountPaise) },
        { label: 'Outstanding Balance', value: formatINRForPDF(booking.balancePaise), bold: true },
      ],
      terms: [
        'This is an illustrative demonstration booking confirmation document.',
        'Refundable security deposit is tracked separately from earned booking revenue.',
      ],
      fileName: `${booking.refNo}-Confirmation.pdf`,
    });
    toast.success('Booking Confirmation PDF downloaded');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-muted">
        <button type="button" onClick={() => navigate('/bookings')} className="hover:text-primary inline-flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Bookings
        </button>
        <span>/</span>
        <span className="font-mono text-foreground">{booking.refNo}</span>
      </div>

      <PageHeader
        title={booking.functionName}
        description={`${booking.customerName} • ${hall?.name ?? ''} • ${formatDate(booking.functionDate)} (${booking.session})`}
        badge={
          <div className="flex gap-1.5">
            <StatusBadge status={booking.status} />
            <StatusBadge status={booking.paymentStatus} />
          </div>
        }
        actions={
          <>
            <Button variant="outline" onClick={handleDownloadConfirmation}>
              <FileText className="w-4 h-4" /> Confirmation PDF
            </Button>
            <Button variant="outline" onClick={() => window.print()} className="no-print">
              <Printer className="w-4 h-4" /> Print
            </Button>
            {booking.balancePaise > 0 && booking.status !== 'Cancelled' && (
              <Button onClick={() => { setPayAmountRs(Math.round(booking.balancePaise / 100)); setPayOpen(true); }}>
                <HandCoins className="w-4 h-4" /> Record Payment
              </Button>
            )}
          </>
        }
      />

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border overflow-x-auto">
        {(['overview', 'finance', 'operations', 'rooms'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium capitalize border-b-2 transition-colors whitespace-nowrap ${
              tab === t ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-foreground'
            }`}
          >
            {t === 'rooms' ? `Guest Rooms (${roomRes.length})` : t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="p-5 lg:col-span-2 space-y-4">
            <h3 className="text-sm font-bold">Reservation Summary</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div><span className="text-xs text-muted block">Booking Ref</span><span className="font-mono font-semibold">{booking.refNo}</span></div>
              <div><span className="text-xs text-muted block">Function Type</span><span className="font-medium">{booking.functionType}</span></div>
              <div><span className="text-xs text-muted block">Expected Guests</span><span className="font-medium">{booking.expectedGuests}</span></div>
              <div><span className="text-xs text-muted block">Package</span><span className="font-medium">{booking.packageName ?? 'Standard Tariff'}</span></div>
              <div><span className="text-xs text-muted block">Assigned Manager</span><span className="font-medium">{booking.assignedManager}</span></div>
              <div><span className="text-xs text-muted block">Readiness Score</span><span className="font-bold text-gold">{booking.readinessScore}%</span></div>
              <div><span className="text-xs text-muted block">Customer City</span><span>{customer?.city ?? '—'}</span></div>
              <div><span className="text-xs text-muted block">Contact (Masked)</span><span className="font-mono text-xs">{customer?.phone ?? '—'}</span></div>
              <div><span className="text-xs text-muted block">Total Value</span><span className="font-bold text-primary tabular-nums">{formatINR(booking.totalPaise)}</span></div>
            </div>
            {booking.notes && (
              <div className="p-3 rounded bg-surface-secondary text-xs text-foreground-secondary">{booking.notes}</div>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-bold">Financial Snapshot</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted">Total Value</span><span className="font-semibold tabular-nums">{formatINR(booking.totalPaise)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Recorded Paid</span><span className="text-success font-semibold tabular-nums">{formatINR(booking.paidAmountPaise)}</span></div>
              <div className="flex justify-between pt-2 border-t border-border"><span className="font-semibold">Outstanding</span><span className="text-danger font-bold tabular-nums">{formatINR(booking.balancePaise)}</span></div>
              <div className="flex justify-between pt-2 border-t border-border text-xs">
                <span className="text-muted">Security Deposit Held</span>
                <span className="font-semibold text-gold tabular-nums">
                  {formatINR(deposits.reduce((s, d) => s + calcDepositBalance(d), 0))}
                </span>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'finance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5">
            <h3 className="text-sm font-bold mb-3">Payment Milestones</h3>
            {milestones.length === 0 ? (
              <p className="text-xs text-muted">No milestones generated.</p>
            ) : (
              <div className="space-y-2">
                {milestones.map((m) => (
                  <div key={m.id} className="p-3 rounded border border-border flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold">{m.name} ({m.percent}%)</div>
                      <div className="text-muted">Due {formatDate(m.dueDate)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold tabular-nums">{formatINR(m.amountPaise)}</div>
                      <StatusBadge status={m.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-bold mb-3">Recorded Payments ({payments.length})</h3>
            {payments.length === 0 ? (
              <p className="text-xs text-muted">No payments recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {payments.map((p) => (
                  <div key={p.id} className="p-3 rounded border border-border flex items-center justify-between text-xs">
                    <div>
                      <div className="font-mono font-semibold text-primary">{p.refNo}</div>
                      <div className="text-muted">{p.method} • {formatDate(p.paymentDate)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-success tabular-nums">{formatINR(p.amountPaise)}</div>
                      <StatusBadge status={p.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'operations' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5">
            <h3 className="text-sm font-bold mb-3">Readiness Checklist ({booking.readinessScore}%)</h3>
            <div className="space-y-2">
              {checklists.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleToggleChecklist(c.id, c.status)}
                  className="w-full p-3 rounded border border-border flex items-center justify-between text-left hover:bg-surface-secondary/50"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className={`w-4 h-4 ${c.status === 'Completed' ? 'text-success' : 'text-muted'}`} />
                    <div>
                      <div className="text-xs font-semibold">{c.title}</div>
                      <div className="text-[11px] text-muted">{c.category} • {c.assignedTo}</div>
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </button>
              ))}
            </div>
          </Card>
          <Card className="p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold mb-2">Decoration ({decorations.length})</h3>
              {decorations.map((d) => (
                <div key={d.id} className="text-xs p-2.5 rounded bg-surface-secondary/60 flex justify-between items-center mb-1.5">
                  <span><strong>{d.designName}</strong> ({d.category})</span>
                  <StatusBadge status={d.status} />
                </div>
              ))}
            </div>
            <div>
              <h3 className="text-sm font-bold mb-2">Catering ({catering.length})</h3>
              {catering.map((c) => (
                <div key={c.id} className="text-xs p-2.5 rounded bg-surface-secondary/60 flex justify-between items-center mb-1.5">
                  <span><strong>{c.mealType}</strong> — {c.confirmedPlates} plates</span>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
            <div>
              <h3 className="text-sm font-bold mb-2">Additional Services ({services.length})</h3>
              {services.map((s) => (
                <div key={s.id} className="text-xs p-2.5 rounded bg-surface-secondary/60 flex justify-between items-center mb-1.5">
                  <span>{s.serviceName} × {s.quantity}</span>
                  <span className="font-semibold tabular-nums">{formatINR(s.totalPaise)}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'rooms' && (
        <Card className="p-5">
          <h3 className="text-sm font-bold mb-3">Allocated Guest Rooms</h3>
          {roomRes.length === 0 ? (
            <p className="text-xs text-muted">No guest rooms allocated to this booking.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {roomRes.map((r) => {
                const room = rooms.find((x) => x.id === r.roomId);
                return (
                  <div key={r.id} className="p-3 rounded-[8px] border border-border text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold">{room?.name ?? 'Guest Room'}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <div className="text-muted">{r.guestGroupName} • {r.occupants} guests</div>
                    <div className="font-semibold">{r.includedInPackage ? 'Included in Package' : formatINR(r.ratePaise)}</div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Record Local Customer Payment" subtitle="Demonstration record only — no real payment is processed.">
        <div className="space-y-4">
          <div>
            <Label>Payment Amount (₹) — Balance: {formatINR(booking.balancePaise)}</Label>
            <Input type="number" min={1} value={payAmountRs} onChange={(e) => setPayAmountRs(Number(e.target.value) || 0)} />
          </div>
          <div>
            <Label>Payment Method</Label>
            <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}>
              <option>UPI Recorded</option>
              <option>Bank Transfer Recorded</option>
              <option>Cash Recorded</option>
              <option>Cheque Recorded</option>
              <option>Card Payment Recorded</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setPayOpen(false)}>Cancel</Button>
            <Button onClick={handleRecordPayment}>Record Payment</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
