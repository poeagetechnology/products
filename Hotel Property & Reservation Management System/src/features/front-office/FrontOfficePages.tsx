import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { DoorOpen, DoorClosed, Plus, FileDown, CheckCircle2 } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceCounter';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { checkInWorkflow, checkOutWorkflow, logActivity } from '@/domain/services/pmsService';
import { updateDocStatus } from '@/features/reservations/reservationHelpers';
import { PageHeader, EmptyState } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, SelectNative, Textarea } from '@/components/ui/primitives';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatDate, formatINR } from '@/utils/format';
import { exportDocumentPDF } from '@/utils/exports';
import { generateId } from '@/utils/id';
import type { Guest, GuestRequest, GuestRequestCategory, PaymentMethod, Reservation, Stay } from '@/types/models';
import { toast } from 'sonner';

export function ArrivalsPage() {
  const navigate = useNavigate();
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.reservations.toArray() : await db.reservations.where('propertyId').equals(propertyId).toArray();
    return all.filter((r) => r.checkInDate <= businessDate && ['confirmed', 'room_assigned', 'tentative'].includes(r.status));
  }, [propertyId, businessDate, isAllProperties]) ?? [];
  const rooms = useLiveQuery(() => db.rooms.toArray(), []) ?? [];
  const roomTypes = useLiveQuery(() => db.roomTypes.toArray(), []) ?? [];

  const cols: SimpleColumn<Reservation>[] = [
    { key: 'referenceNumber', header: 'Ref No.', className: 'font-mono text-[12px]' },
    { key: 'guestName', header: 'Guest' },
    { key: 'roomTypeId', header: 'Room Type', render: (r) => roomTypes.find((t) => t.id === r.roomTypeId)?.name ?? '—' },
    { key: 'assignedRoomId', header: 'Room', render: (r) => rooms.find((x) => x.id === r.assignedRoomId)?.roomNumber ?? 'Unassigned' },
    { key: 'expectedArrivalTime', header: 'ETA' },
    { key: 'checkInDate', header: 'Arrival Date', render: (r) => formatDate(r.checkInDate) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1">
          <Button size="sm" className="h-7 px-2 text-[11.5px]" onClick={() => navigate(`/check-in?resId=${r.id}`)}>
            Check-in
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-[11.5px] text-destructive"
            onClick={async () => {
              await updateDocStatus(r.id, 'no_show', 'Marked No Show from Arrivals desk');
              toast.info(`${r.referenceNumber} marked as No Show`);
            }}
          >
            No Show
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Front Office Arrivals" description={`Expected arrivals as of business date ${formatDate(businessDate)}.`} />
      <DataTable data={rows} columns={cols} exportTitle="Arrivals List" exportFilename="poeage-arrivals" />
    </div>
  );
}

export function CheckInPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const [selectedResId, setSelectedResId] = useState(searchParams.get('resId') ?? '');
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  const data = useLiveQuery(async () => {
    const scope = <T extends { propertyId: string }>(a: T[]) => isAllProperties ? a : a.filter((x) => x.propertyId === propertyId);
    const [reservations, rooms, stays, roomTypes] = await Promise.all([
      db.reservations.toArray(),
      db.rooms.toArray(),
      db.stays.toArray(),
      db.roomTypes.toArray(),
    ]);
    const occupiedRoomIds = new Set(stays.filter((s) => s.status === 'active').map((s) => s.roomId));
    return {
      eligible: scope(reservations).filter((r) => ['confirmed', 'room_assigned', 'tentative'].includes(r.status)),
      availableRooms: scope(rooms).filter((r) => r.status === 'active' && r.maintenanceStatus === 'operational' && !occupiedRoomIds.has(r.id)),
      roomTypes,
    };
  }, [propertyId, isAllProperties]);

  const activeRes = data?.eligible.find((r) => r.id === selectedResId) ?? data?.eligible[0];
  const effectiveRoomId = selectedRoomId || activeRes?.assignedRoomId || data?.availableRooms[0]?.id || '';

  const handleCheckIn = async () => {
    if (!activeRes || !effectiveRoomId) {
      toast.error('Select both a reservation and an available room.');
      return;
    }
    setProcessing(true);
    try {
      const result = await checkInWorkflow({ reservationId: activeRes.id, roomId: effectiveRoomId, notes });
      toast.success(`Checked in! Stay ${result.stayRef} created & Folio opened.`);
      navigate('/in-house');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Check-in failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Guest Check-in Workspace" description="Validate room readiness, create active stay, allocate room, and open guest folio." />
      {!activeRes ? (
        <EmptyState icon={DoorOpen} title="No reservations ready for check-in" description="Create a reservation first or view active in-house guests." actionLabel="New Reservation" onAction={() => navigate('/reservations/new')} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Check-in Form</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Select Reservation</Label>
                <SelectNative value={activeRes.id} onChange={(e) => { setSelectedResId(e.target.value); setSelectedRoomId(''); }}>
                  {data?.eligible.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.referenceNumber} — {r.guestName} ({formatDate(r.checkInDate)} → {formatDate(r.checkOutDate)})
                    </option>
                  ))}
                </SelectNative>
              </div>
              <div className="space-y-1.5">
                <Label>Allocate Operational Room</Label>
                <SelectNative value={effectiveRoomId} onChange={(e) => setSelectedRoomId(e.target.value)}>
                  {data?.availableRooms.map((rm) => (
                    <option key={rm.id} value={rm.id}>
                      Room {rm.roomNumber} (Floor {rm.floorNumber}) — {rm.housekeepingStatus.replace(/_/g, ' ')}
                    </option>
                  ))}
                </SelectNative>
              </div>
              <div className="space-y-1.5">
                <Label>Registration Notes (Demo Only — Do not enter real IDs)</Label>
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional arrival remarks, preferences, welcome drink noted…" />
              </div>
              <Button onClick={handleCheckIn} disabled={processing}>
                <CheckCircle2 className="h-4 w-4" />
                {processing ? 'Processing Check-in…' : 'Complete Check-in & Open Folio'}
              </Button>
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader><CardTitle>Reservation Summary</CardTitle></CardHeader>
            <CardContent className="space-y-2.5 text-[13px]">
              <div className="flex justify-between"><span className="text-muted-foreground">Guest</span><span className="font-semibold">{activeRes.guestName}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Reference</span><span className="font-mono text-[12px]">{activeRes.referenceNumber}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Business Date</span><span className="tabular-nums">{formatDate(businessDate)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Room Type</span><span>{data?.roomTypes.find((t) => t.id === activeRes.roomTypeId)?.name}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Nights</span><span className="tabular-nums">{activeRes.nights}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Deposit</span><span className="tabular-nums">{formatINR(activeRes.depositAmount)}</span></div>
              <div className="flex justify-between pt-2 border-t border-border font-semibold"><span>Est. Total</span><span className="tabular-nums">{formatINR(activeRes.totalAmount)}</span></div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export function InHouseGuestsPage() {
  const navigate = useNavigate();
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => {
    const [stays, folios] = await Promise.all([
      isAllProperties ? db.stays.toArray() : db.stays.where('propertyId').equals(propertyId).toArray(),
      db.folios.toArray(),
    ]);
    return stays
      .filter((s) => s.status === 'active')
      .map((s) => ({ ...s, folioBalance: folios.find((f) => f.id === s.folioId)?.balance ?? 0 }));
  }, [propertyId, isAllProperties]) ?? [];

  const cols: SimpleColumn<Stay & { folioBalance: number }>[] = [
    { key: 'referenceNumber', header: 'Stay Ref', className: 'font-mono text-[12px]' },
    { key: 'roomNumber', header: 'Room', className: 'font-semibold tabular-nums' },
    { key: 'guestName', header: 'Guest Name' },
    { key: 'checkInDate', header: 'Checked In', render: (s) => formatDate(s.checkInDate) },
    { key: 'expectedCheckOutDate', header: 'Due Out', render: (s) => formatDate(s.expectedCheckOutDate) },
    { key: 'nights', header: 'Nts', align: 'right' },
    { key: 'folioBalance', header: 'Folio Balance', align: 'right', render: (s) => formatINR(s.folioBalance) },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (s) => (
        <div className="flex gap-1">
          <Button variant="outline" size="sm" className="h-7 px-2 text-[11.5px]" onClick={() => navigate('/folios')}>Folio</Button>
          <Button size="sm" className="h-7 px-2 text-[11.5px]" onClick={() => navigate(`/check-out?stayId=${s.id}`)}>Check-out</Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="In-house Guests" description="Active guest stays, room allocations, and live folio balances." />
      <DataTable data={rows} columns={cols} exportTitle="In-house Guest Register" exportFilename="poeage-in-house" />
    </div>
  );
}

export function DeparturesPage() {
  const navigate = useNavigate();
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => {
    const [stays, folios] = await Promise.all([
      isAllProperties ? db.stays.toArray() : db.stays.where('propertyId').equals(propertyId).toArray(),
      db.folios.toArray(),
    ]);
    return stays
      .filter((s) => s.status === 'active' && s.expectedCheckOutDate <= businessDate)
      .map((s) => ({ ...s, folioBalance: folios.find((f) => f.id === s.folioId)?.balance ?? 0 }));
  }, [propertyId, businessDate, isAllProperties]) ?? [];

  const cols: SimpleColumn<Stay & { folioBalance: number }>[] = [
    { key: 'referenceNumber', header: 'Stay Ref', className: 'font-mono text-[12px]' },
    { key: 'roomNumber', header: 'Room', className: 'font-semibold tabular-nums' },
    { key: 'guestName', header: 'Guest' },
    { key: 'expectedCheckOutDate', header: 'Expected Out', render: (s) => formatDate(s.expectedCheckOutDate) },
    { key: 'folioBalance', header: 'Balance Due', align: 'right', render: (s) => formatINR(s.folioBalance) },
    {
      key: 'actions',
      header: 'Action',
      render: (s) => (
        <Button size="sm" className="h-7 px-2.5 text-[11.5px]" onClick={() => navigate(`/check-out?stayId=${s.id}`)}>
          Proceed to Check-out
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Today's Departures" description={`Scheduled check-outs on or before ${formatDate(businessDate)}.`} />
      <DataTable data={rows} columns={cols} exportTitle="Departures List" exportFilename="poeage-departures" />
    </div>
  );
}

export function CheckOutPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { propertyId, propertyName, isAllProperties } = usePropertyScope();
  const [selectedStayId, setSelectedStayId] = useState(searchParams.get('stayId') ?? '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI — Simulated');
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [processing, setProcessing] = useState(false);

  const data = useLiveQuery(async () => {
    const scope = <T extends { propertyId: string }>(a: T[]) => isAllProperties ? a : a.filter((x) => x.propertyId === propertyId);
    const [stays, folios, charges] = await Promise.all([
      db.stays.toArray(),
      db.folios.toArray(),
      db.folioCharges.toArray(),
    ]);
    return { activeStays: scope(stays).filter((s) => s.status === 'active'), folios, charges };
  }, [propertyId, isAllProperties]);

  const stay = data?.activeStays.find((s) => s.id === selectedStayId) ?? data?.activeStays[0];
  const folio = stay ? data?.folios.find((f) => f.id === stay.folioId) : undefined;
  const charges = folio ? data?.charges.filter((c) => c.folioId === folio.id) ?? [] : [];

  const handleCheckOut = async () => {
    if (!stay || !folio) return;
    setProcessing(true);
    try {
      const payAmt = paymentAmount !== '' ? Number(paymentAmount) : folio.balance;
      const res = await checkOutWorkflow({
        stayId: stay.id,
        paymentAmount: Math.max(0, payAmt),
        paymentMethod,
      });
      toast.success(`Checked out! Invoice ${res.invoiceRef} generated & turnover task queued.`);
      navigate('/invoices');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Check-out failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Guest Check-out Workspace" description="Review final folio ledger, settle balance, generate invoice, and trigger room turnover." />
      {!stay || !folio ? (
        <EmptyState icon={DoorClosed} title="No active stays to check out" description="Check in a guest first to open a stay." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Folio Review &amp; Settlement</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Select Active Stay</Label>
                <SelectNative value={stay.id} onChange={(e) => { setSelectedStayId(e.target.value); setPaymentAmount(''); }}>
                  {data?.activeStays.map((s) => (
                    <option key={s.id} value={s.id}>Room {s.roomNumber} — {s.guestName} ({s.referenceNumber})</option>
                  ))}
                </SelectNative>
              </div>
              <div className="rounded-lg border border-border overflow-hidden">
                <table className="w-full text-[12.5px]">
                  <thead className="bg-surface-secondary border-b border-border">
                    <tr>
                      <th className="px-3 py-2 text-left">Description</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {charges.map((c) => (
                      <tr key={c.id}>
                        <td className="px-3 py-2">{c.description}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{c.isCredit ? '-' : ''}{formatINR(c.totalAmount, true)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Settlement Payment Amount (INR)</Label>
                  <Input
                    type="number"
                    min={0}
                    placeholder={String(folio.balance)}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Payment Method (Demo)</Label>
                  <SelectNative value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
                    <option>UPI — Simulated</option>
                    <option>Card — Simulated</option>
                    <option>Cash — Demo</option>
                    <option>Bank Transfer — Simulated</option>
                    <option>Corporate Credit</option>
                  </SelectNative>
                </div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button onClick={handleCheckOut} disabled={processing}>
                  {processing ? 'Finalizing…' : 'Finalize Invoice & Check-out'}
                </Button>
                <Button
                  variant="outline"
                  onClick={async () => {
                    await exportDocumentPDF({
                      filename: `Folio-${folio.referenceNumber}`,
                      docTitle: 'Guest Folio Statement',
                      referenceNumber: folio.referenceNumber,
                      propertyName,
                      partyLabel: 'Guest',
                      partyName: stay.guestName,
                      date: stay.expectedCheckOutDate,
                      meta: [{ label: 'Room', value: stay.roomNumber }, { label: 'Stay Ref', value: stay.referenceNumber }],
                      lines: charges.map((c) => ({ description: c.description, qty: c.quantity, unitPrice: c.unitAmount, tax: c.taxAmount, total: c.totalAmount })),
                      summary: [
                        { label: 'Total Charges', value: formatINR(folio.totalCharges, true) },
                        { label: 'Total Paid', value: formatINR(folio.totalPayments, true) },
                        { label: 'Balance Due', value: formatINR(folio.balance, true), bold: true },
                      ],
                    });
                    toast.success('Folio statement PDF downloaded');
                  }}
                >
                  <FileDown className="h-4 w-4" /> Preview Folio PDF
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader><CardTitle>Balance Summary</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-[13px]">
              <div className="flex justify-between"><span className="text-muted-foreground">Total Charges</span><span className="tabular-nums">{formatINR(folio.totalCharges, true)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Credits / Discounts</span><span className="tabular-nums">-{formatINR(folio.totalCredits, true)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Payments &amp; Deposits</span><span className="tabular-nums">-{formatINR(folio.totalPayments + folio.appliedDeposits, true)}</span></div>
              <div className="flex justify-between pt-2 border-t border-border text-[16px] font-semibold">
                <span>Outstanding</span>
                <span className={`tabular-nums ${folio.balance > 0 ? 'text-warning' : 'text-success'}`}>{formatINR(folio.balance, true)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export function GuestDirectoryPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', city: 'Erode', state: 'Tamil Nadu', phone: '+91 9XXXX-00000', email: '', category: 'Leisure' as Guest['category'] });
  const guests = useLiveQuery(() => db.guests.orderBy('fullName').toArray(), []) ?? [];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('GST');
    const now = new Date().toISOString();
    await db.guests.add({
      id: generateId(),
      referenceNumber: ref,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      fullName: `${form.firstName.trim()} ${form.lastName.trim()}`,
      city: form.city,
      state: form.state,
      country: 'India',
      preferredLanguage: 'Tamil',
      phone: form.phone,
      email: form.email || `${form.firstName.toLowerCase()}@example.com`,
      category: form.category,
      vip: false,
      totalStays: 0,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Guest ${ref} registered`);
    setOpen(false);
    setForm({ firstName: '', lastName: '', city: 'Erode', state: 'Tamil Nadu', phone: '+91 9XXXX-00000', email: '', category: 'Leisure' });
  };

  const cols: SimpleColumn<Guest>[] = [
    { key: 'referenceNumber', header: 'Guest ID', className: 'font-mono text-[12px]' },
    { key: 'fullName', header: 'Guest Name', render: (g) => <span className="font-medium">{g.fullName} {g.vip && <span className="text-champagne text-[10px] font-bold">★ VIP</span>}</span> },
    { key: 'city', header: 'City' },
    { key: 'phone', header: 'Contact (Demo)', className: 'tabular-nums' },
    { key: 'category', header: 'Category' },
    { key: 'totalStays', header: 'Stays', align: 'right' },
    { key: 'status', header: 'Status', render: (g) => <StatusBadge status={g.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Guest Directory"
        description="Fictional guest profiles, stay history, preferences, and corporate linkages."
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> Register Guest</Button>}
      />
      <DataTable data={guests} columns={cols} searchPlaceholder="Search name, ID, city…" exportTitle="Guest Directory" exportFilename="poeage-guests" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Register Fictional Guest</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>First Name</Label><Input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
              <div className="space-y-1"><Label>Last Name</Label><Input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
              <div className="space-y-1">
                <Label>Category</Label>
                <SelectNative value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Guest['category'] })}>
                  {['Leisure', 'Business', 'Corporate', 'Family', 'Group', 'Repeat Guest', 'Long-stay Guest'].map((c) => <option key={c}>{c}</option>)}
                </SelectNative>
              </div>
            </div>
            <div className="space-y-1"><Label>Masked Phone (Demo)</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="space-y-1"><Label>Demo Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="guest@example.com" /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Save Guest</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function GuestRequestsPage() {
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const [open, setOpen] = useState(false);
  const [roomNumber, setRoomNumber] = useState('101');
  const [guestName, setGuestName] = useState('Demo Guest');
  const [category, setCategory] = useState<GuestRequestCategory>('Extra Towels');
  const [description, setDescription] = useState('');

  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.guestRequests.toArray() : await db.guestRequests.where('propertyId').equals(propertyId).toArray();
    return all.reverse();
  }, [propertyId, isAllProperties]) ?? [];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('REQ', Number(businessDate.slice(0, 4)));
    const now = new Date().toISOString();
    await db.guestRequests.add({
      id: generateId(),
      referenceNumber: ref,
      propertyId: isAllProperties ? 'prop-poeage-erode' : propertyId,
      guestName,
      roomNumber,
      category,
      description: description || `${category} requested for Room ${roomNumber}`,
      department: category.includes('Maintenance') ? 'Maintenance' : 'Housekeeping',
      requestedAt: now,
      dueTime: '16:00',
      chargeAmount: category === 'Extra Bed' ? 1200 : 0,
      folioPosted: false,
      status: 'open',
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Request ${ref} logged`);
    setOpen(false);
    setDescription('');
  };

  const cols: SimpleColumn<GuestRequest>[] = [
    { key: 'referenceNumber', header: 'Ref No.', className: 'font-mono text-[12px]' },
    { key: 'roomNumber', header: 'Room', className: 'font-semibold tabular-nums' },
    { key: 'guestName', header: 'Guest' },
    { key: 'category', header: 'Category' },
    { key: 'department', header: 'Department' },
    { key: 'dueTime', header: 'Due' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (r) => r.status !== 'completed' ? (
        <Button size="sm" variant="outline" className="h-7 px-2 text-[11.5px]" onClick={async () => {
          await db.guestRequests.update(r.id, { status: 'completed', updatedAt: new Date().toISOString() });
          toast.success(`${r.referenceNumber} marked completed`);
        }}>Complete</Button>
      ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Guest Requests & Concierge" description="Track in-stay requests, housekeeping runs, and simulated transport arrangements." actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> New Request</Button>} />
      <DataTable data={rows} columns={cols} exportTitle="Guest Requests" exportFilename="poeage-guest-requests" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Create Guest Request</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Room</Label><Input value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} required /></div>
              <div className="space-y-1"><Label>Guest Name</Label><Input value={guestName} onChange={(e) => setGuestName(e.target.value)} required /></div>
            </div>
            <div className="space-y-1">
              <Label>Category</Label>
              <SelectNative value={category} onChange={(e) => setCategory(e.target.value as GuestRequestCategory)}>
                {['Extra Towels', 'Additional Pillow', 'Extra Bed', 'Room Cleaning', 'Luggage Assistance', 'Wake-up Request', 'Maintenance Request', 'Taxi Arrangement — Demo', 'Airport Transfer — Demo', 'General Assistance'].map((c) => <option key={c}>{c}</option>)}
              </SelectNative>
            </div>
            <div className="space-y-1"><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Log Request</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
