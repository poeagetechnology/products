import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Crown, Download, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select } from '@/components/ui/primitives';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { formatDate, formatINR, formatTime, generateId, rupeesToPaise, todayISO } from '@/utils/format';
import { exportBridalQuotationPDF } from '@/utils/pdfExport';
import type { BridalBooking, BridalQuotation, BridalTrial } from '@/types/models';

export const BridalBookingsPage: React.FC = () => {
  const { selectedBranchId, activeUserName } = useAppStore();
  const bookings = useLiveQuery(() => db.bridalBookings.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [brideName, setBrideName] = useState('');
  const [weddingDate, setWeddingDate] = useState(todayISO());
  const [quote, setQuote] = useState('24999');
  const [artistId, setArtistId] = useState('emp-2');

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const data = useMemo(
    () => bookings.filter((b) => (selectedBranchId === 'all' ? true : b.branchId === selectedBranchId)),
    [bookings, selectedBranchId],
  );

  const createBooking = async () => {
    if (!brideName.trim()) return toast.error('Enter bride display name.');
    const ref = await nextRef('BRD', true);
    const now = new Date().toISOString();
    const quoted = rupeesToPaise(Number(quote || 0));
    await db.bridalBookings.add({
      id: generateId(),
      ref,
      branchId: selectedBranchId === 'all' ? 'br-erode' : selectedBranchId,
      customerId: customers[0]?.id ?? 'cus-1',
      brideDisplayName: brideName.trim(),
      weddingDate,
      primaryFunctionType: 'Wedding Muhurtham',
      venueType: 'Venue',
      venueLocation: 'Grand Hall (Demo)',
      leadArtistId: artistId,
      assistantIds: ['emp-6'],
      makeupStyle: 'Traditional HD Bridal',
      hairstylingNotes: 'Poolajadai styling',
      sareeDrapingRequired: true,
      trialRequired: true,
      travelBufferMin: 45,
      travelChargePaise: rupeesToPaise(2500),
      quotedAmountPaise: quoted,
      advanceRequiredPaise: Math.round(quoted * 0.4),
      advancePaidPaise: 0,
      notes: 'Created locally in demonstration mode.',
      status: 'Awaiting Advance',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    toast.success(`Bridal booking ${ref} created.`);
    setBrideName('');
    setOpen(false);
  };

  const columns: ColumnDef<BridalBooking>[] = [
    { key: 'ref', header: 'Booking #', exportValue: (b) => b.ref, render: (b) => <span className="font-mono text-xs font-semibold text-primary">{b.ref}</span> },
    { key: 'bride', header: 'Bride (Demo)', sortValue: (b) => b.brideDisplayName, exportValue: (b) => b.brideDisplayName, render: (b) => <div><p className="font-semibold flex items-center gap-1"><Crown className="h-3.5 w-3.5 text-primary" /> {b.brideDisplayName}</p><p className="text-[11px] text-text-muted">{b.primaryFunctionType} • {b.venueType}</p></div> },
    { key: 'date', header: 'Wedding Date', sortValue: (b) => b.weddingDate, render: (b) => formatDate(b.weddingDate) },
    { key: 'artist', header: 'Lead Artist', render: (b) => empMap.get(b.leadArtistId)?.name ?? '—' },
    { key: 'quote', header: 'Booking Value', sortValue: (b) => b.quotedAmountPaise, render: (b) => <span className="font-bold tabular-nums">{formatINR(b.quotedAmountPaise)}</span> },
    { key: 'adv', header: 'Advance Paid', render: (b) => <span className="tabular-nums text-success font-medium">{formatINR(b.advancePaidPaise)}</span> },
    { key: 'bal', header: 'Balance', render: (b) => <span className="tabular-nums text-warning font-semibold">{formatINR(Math.max(0, b.quotedAmountPaise - b.advancePaidPaise))}</span> },
    { key: 'status', header: 'Status', render: (b) => <Badge>{b.status}</Badge> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bridal Makeup Bookings"
        description="Flagship bridal studio planner with function timelines, artist assignments, advances, and travel buffers."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New Bridal Booking</Button>}
      />
      <DataTable
        data={data}
        columns={columns}
        statusOptions={['Enquiry', 'Consultation', 'Quotation Prepared', 'Awaiting Advance', 'Tentative', 'Confirmed', 'Trial Scheduled', 'Completed', 'Cancelled']}
        getStatus={(b) => b.status}
        exportFilename="poeage-bridal-bookings"
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Bridal Booking">
        <div className="space-y-4">
          <div><Label>Bride Display Name (Fictional) *</Label><Input value={brideName} onChange={(e) => setBrideName(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Wedding Date</Label><Input type="date" value={weddingDate} onChange={(e) => setWeddingDate(e.target.value)} /></div>
            <div><Label>Quoted Amount (₹)</Label><Input type="number" value={quote} onChange={(e) => setQuote(e.target.value)} /></div>
          </div>
          <div><Label>Lead Makeup Artist</Label><Select value={artistId} onChange={(e) => setArtistId(e.target.value)}>{employees.filter((e) => e.category.includes('Makeup')).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</Select></div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={createBooking}>Save Booking</Button></div>
        </div>
      </Modal>
    </div>
  );
};

export const BridalQuotationsPage: React.FC = () => {
  const quotations = useLiveQuery(() => db.bridalQuotations.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const columns: ColumnDef<BridalQuotation>[] = [
    { key: 'ref', header: 'Quote #', render: (q) => <span className="font-mono text-xs font-semibold text-primary">{q.ref}</span> },
    { key: 'title', header: 'Title', render: (q) => <div><p className="font-semibold">{q.title}</p><p className="text-[11px] text-text-muted">Event: {formatDate(q.eventDate)} • Valid: {formatDate(q.validUntil)}</p></div> },
    { key: 'total', header: 'Total Quote', render: (q) => <span className="font-bold tabular-nums">{formatINR(q.totalPaise)}</span> },
    { key: 'adv', header: 'Req. Advance', render: (q) => <span className="tabular-nums">{formatINR(q.requiredAdvancePaise)}</span> },
    { key: 'status', header: 'Status', render: (q) => <Badge>{q.status}</Badge> },
    {
      key: 'pdf',
      header: 'Document',
      render: (q) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            exportBridalQuotationPDF(q, custMap.get(q.customerId)?.name ?? 'Bride', empMap.get(q.leadArtistId)?.name ?? 'Lead Artist')
          }
        >
          <Download className="h-3.5 w-3.5" /> PDF
        </Button>
      ),
    },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Bridal Quotations" description="Generate branded PDF bridal quotations with itemized inclusions and payment milestones." />
      <DataTable data={quotations} columns={columns} statusOptions={['Draft', 'Ready', 'Shared Manually', 'Approved', 'Converted']} getStatus={(q) => q.status} />
    </div>
  );
};

export const BridalTrialsPage: React.FC = () => {
  const trials = useLiveQuery(() => db.bridalTrials.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const columns: ColumnDef<BridalTrial>[] = [
    { key: 'cust', header: 'Bride', render: (t) => <span className="font-semibold">{custMap.get(t.customerId)?.name ?? 'Bride'}</span> },
    { key: 'date', header: 'Trial Slot', render: (t) => `${formatDate(t.date)} • ${formatTime(t.startTime)}` },
    { key: 'artist', header: 'Artist', render: (t) => empMap.get(t.artistId)?.name ?? '—' },
    { key: 'style', header: 'Style Reference', render: (t) => t.styleReference },
    { key: 'charge', header: 'Charge', render: (t) => t.includedInPackage ? <Badge tone="success">Included</Badge> : formatINR(t.trialChargePaise) },
    { key: 'status', header: 'Status', render: (t) => <Badge>{t.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Bridal Trials" description="Confirmed trials appear directly in the Master Appointment Calendar." />
      <DataTable data={trials} columns={columns} statusOptions={['Requested', 'Scheduled', 'In Progress', 'Completed', 'Cancelled']} getStatus={(t) => t.status} />
    </div>
  );
};
