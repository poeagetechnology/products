import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, CalendarPlus, ArrowRightCircle } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { formatDate, makeId, todayISO } from '@/utils/format';
import type { Enquiry, CentreVisit, WaitingListEntry } from '@/types';
import { DataTable } from '@/components/tables/DataTable';
import { Button, FormField, Modal, PageHeader, StatusBadge, inputCls } from '@/components/common/UIPrimitives';

/* ================= ENQUIRIES ================= */
export function EnquiriesPage() {
  const navigate = useNavigate();
  const { activeBranchId, activeUserName } = useAppStore();
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const programs = useLiveQuery(() => db.programs.toArray(), []) ?? [];

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    parentName: '',
    contactNumber: '',
    email: '',
    childDisplayName: '',
    approxAge: '2 – 3 yrs',
    preferredProgramId: 'PRG-PG',
    preferredBranchId: 'BR-SALEM',
    source: 'Walk-in' as Enquiry['source'],
    notes: '',
  });

  const filtered = useMemo(
    () => enquiries.filter((e) => activeBranchId === 'all' || e.preferredBranchId === activeBranchId),
    [enquiries, activeBranchId]
  );

  const handleSave = async () => {
    if (!form.parentName.trim() || !form.childDisplayName.trim()) {
      toast.error('Parent name and child display name are required.');
      return;
    }
    const now = new Date().toISOString();
    const id = makeId('ENQ');
    await db.enquiries.add({
      id,
      enquiryCode: `ENQ-26-${Date.now().toString().slice(-4)}`,
      enquiryDate: todayISO(),
      parentName: form.parentName.trim(),
      contactNumber: form.contactNumber.trim() || '0000-00-DEMO',
      email: form.email.trim() || 'demo@example.com',
      childDisplayName: form.childDisplayName.trim(),
      approxAge: form.approxAge,
      preferredProgramId: form.preferredProgramId,
      preferredBranchId: form.preferredBranchId,
      preferredJoiningDate: todayISO(),
      careRequirement: 'Half-Day',
      source: form.source,
      assignedStaffId: 'STF-007',
      followUpDate: todayISO(),
      notes: form.notes,
      status: 'new',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    toast.success('Admission enquiry recorded locally.');
    setOpen(false);
    setForm({ ...form, parentName: '', childDisplayName: '', contactNumber: '', email: '', notes: '' });
  };

  const columns: ColumnDef<Enquiry>[] = [
    { accessorKey: 'enquiryCode', header: 'Code' },
    { accessorKey: 'enquiryDate', header: 'Date', cell: ({ row }) => formatDate(row.original.enquiryDate) },
    { accessorKey: 'parentName', header: 'Parent' },
    { accessorKey: 'childDisplayName', header: 'Child' },
    {
      accessorKey: 'preferredProgramId',
      header: 'Program',
      cell: ({ row }) => programs.find((p) => p.id === row.original.preferredProgramId)?.name ?? '—',
    },
    { accessorKey: 'source', header: 'Source' },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => navigate(`/children/new?enquiryId=${row.original.id}`)}
        >
          <ArrowRightCircle className="w-3.5 h-3.5" /> Admit
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Admission Enquiries"
        description="Track prospective family enquiries, follow-ups, and admission conversions."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4" /> New Enquiry
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search enquiries..."
        exportFilename="admission-enquiries"
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Create Admission Enquiry" description="Minimal fictional enquiry details only.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Parent Name" required>
            <input className={inputCls} value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} placeholder="e.g., Priya Kumar" />
          </FormField>
          <FormField label="Child Display Name" required>
            <input className={inputCls} value={form.childDisplayName} onChange={(e) => setForm({ ...form, childDisplayName: e.target.value })} placeholder="e.g., Nila" />
          </FormField>
          <FormField label="Demo Contact Number">
            <input className={inputCls} value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} placeholder="0000-00-0000" />
          </FormField>
          <FormField label="Demo Email">
            <input className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="family@demo.example" />
          </FormField>
          <FormField label="Preferred Branch">
            <select className={inputCls} value={form.preferredBranchId} onChange={(e) => setForm({ ...form, preferredBranchId: e.target.value })}>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Preferred Program">
            <select className={inputCls} value={form.preferredProgramId} onChange={(e) => setForm({ ...form, preferredProgramId: e.target.value })}>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Source">
            <select className={inputCls} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as Enquiry['source'] })}>
              <option>Walk-in</option>
              <option>Website</option>
              <option>Phone</option>
              <option>Parent referral</option>
              <option>Social media</option>
              <option>Community event</option>
              <option>Other</option>
            </select>
          </FormField>
          <FormField label="Approx Age">
            <input className={inputCls} value={form.approxAge} onChange={(e) => setForm({ ...form, approxAge: e.target.value })} />
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="Notes">
              <textarea rows={2} className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </FormField>
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave}>Save Enquiry</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ================= COUNSELLING & VISITS ================= */
export function VisitsPage() {
  const { activeUserName } = useAppStore();
  const visits = useLiveQuery(() => db.centreVisits.toArray(), []) ?? [];
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    enquiryId: '',
    parentName: '',
    branchId: 'BR-SALEM',
    visitDate: todayISO(),
    startTime: '10:30',
    purpose: 'Centre tour & orientation',
  });

  const handleSave = async () => {
    if (!form.parentName.trim()) {
      toast.error('Parent name is required.');
      return;
    }
    const overlap = visits.find(
      (v) => v.visitDate === form.visitDate && v.startTime === form.startTime && v.branchId === form.branchId && v.status === 'scheduled'
    );
    if (overlap) {
      toast.warning(`Overlapping visit already scheduled at ${form.startTime} (${overlap.parentName}).`);
    }
    const now = new Date().toISOString();
    await db.centreVisits.add({
      id: makeId('VIS'),
      enquiryId: form.enquiryId || 'DIRECT',
      parentName: form.parentName.trim(),
      branchId: form.branchId,
      programId: 'PRG-PG',
      counsellorId: 'STF-007',
      visitDate: form.visitDate,
      startTime: form.startTime,
      durationMins: 30,
      purpose: form.purpose,
      questions: '',
      outcome: '',
      followUpDate: form.visitDate,
      status: 'scheduled',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    toast.success('Centre visit scheduled.');
    setOpen(false);
  };

  const columns: ColumnDef<CentreVisit>[] = [
    { accessorKey: 'visitDate', header: 'Date', cell: ({ row }) => formatDate(row.original.visitDate) },
    { accessorKey: 'startTime', header: 'Time' },
    { accessorKey: 'parentName', header: 'Parent' },
    { accessorKey: 'purpose', header: 'Purpose' },
    { accessorKey: 'outcome', header: 'Outcome', cell: ({ row }) => row.original.outcome || '—' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'act',
      header: 'Actions',
      cell: ({ row }) =>
        row.original.status === 'scheduled' ? (
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              await db.centreVisits.update(row.original.id, { status: 'completed', outcome: 'Tour completed; positive interest.' });
              toast.success('Marked visit completed.');
            }}
          >
            Complete
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Parent Counselling & Centre Visits"
        description="Schedule orientation tours and detect overlapping staff appointments."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <CalendarPlus className="w-4 h-4" /> Schedule Visit
          </Button>
        }
      />
      <DataTable data={visits} columns={columns} searchPlaceholder="Search visits..." exportFilename="centre-visits" />

      <Modal open={open} onClose={() => setOpen(false)} title="Schedule Centre Visit">
        <div className="space-y-3">
          <FormField label="Link Enquiry (Optional)">
            <select
              className={inputCls}
              value={form.enquiryId}
              onChange={(e) => {
                const enq = enquiries.find((x) => x.id === e.target.value);
                setForm({ ...form, enquiryId: e.target.value, parentName: enq?.parentName ?? form.parentName });
              }}
            >
              <option value="">Direct appointment</option>
              {enquiries.slice(0, 30).map((e) => (
                <option key={e.id} value={e.id}>{e.enquiryCode} — {e.parentName}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Parent Name" required>
            <input className={inputCls} value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Date">
              <input type="date" className={inputCls} value={form.visitDate} onChange={(e) => setForm({ ...form, visitDate: e.target.value })} />
            </FormField>
            <FormField label="Start Time">
              <input type="time" className={inputCls} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Branch">
            <select className={inputCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </FormField>
          <FormField label="Purpose">
            <input className={inputCls} value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
          </FormField>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave}>Schedule</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ================= WAITING LIST ================= */
export function WaitingListPage() {
  const waitingList = useLiveQuery(() => db.waitingList.toArray(), []) ?? [];
  const programs = useLiveQuery(() => db.programs.toArray(), []) ?? [];

  const columns: ColumnDef<WaitingListEntry>[] = [
    { accessorKey: 'childRefName', header: 'Child Reference' },
    { accessorKey: 'programId', header: 'Program', cell: ({ row }) => programs.find((p) => p.id === row.original.programId)?.name ?? '—' },
    { accessorKey: 'desiredStartDate', header: 'Desired Start', cell: ({ row }) => formatDate(row.original.desiredStartDate) },
    { accessorKey: 'careSchedule', header: 'Schedule' },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <span className="capitalize text-xs font-medium">{row.original.priority}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'act',
      header: 'Actions',
      cell: ({ row }) =>
        row.original.status === 'waiting' ? (
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              await db.waitingList.update(row.original.id, { status: 'offer_recorded' });
              toast.success('Seat offer recorded locally (not externally sent).');
            }}
          >
            Record Offer
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Waiting List Management"
        description="Local waiting list queue. Recording an offer does not automatically send an external parent message."
      />
      <DataTable data={waitingList} columns={columns} searchPlaceholder="Search waiting list..." exportFilename="waiting-list" />
    </div>
  );
}

/* ================= APPLICATIONS ================= */
export function ApplicationsPage() {
  const navigate = useNavigate();
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];
  const apps = enquiries.filter((e) => e.status === 'application_pending' || e.status === 'admission_pending' || e.status === 'confirmed');
  const columns: ColumnDef<Enquiry>[] = [
    { accessorKey: 'enquiryCode', header: 'App / Enq Ref' },
    { accessorKey: 'parentName', header: 'Guardian' },
    { accessorKey: 'childDisplayName', header: 'Child' },
    { accessorKey: 'careRequirement', header: 'Care Schedule' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'act',
      header: 'Actions',
      cell: ({ row }) => (
        <Button size="sm" variant="outline" onClick={() => navigate(`/children/new?enquiryId=${row.original.id}`)}>
          Convert to Admission
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Admission Applications & Document Review"
        description="Review pending fictional applications and convert to active enrollments."
        actions={
          <Button size="sm" onClick={() => navigate('/children/new')}>
            <Plus className="w-4 h-4" /> Direct Admission
          </Button>
        }
      />
      <DataTable data={apps} columns={columns} searchPlaceholder="Search applications..." />
    </div>
  );
}
