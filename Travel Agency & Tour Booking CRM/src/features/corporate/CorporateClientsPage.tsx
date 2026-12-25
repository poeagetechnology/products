import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { useAppStore } from '@/stores/useAppStore';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, Input, Label, Modal, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatINR } from '@/utils/format';
import { uid } from '@/utils/cn';
import type { CorporateAccount } from '@/types/models';
import { toast } from 'sonner';

export const CorporateClientsPage: React.FC = () => {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    companyName: '',
    contactPerson: '',
    phone: '+91 98XXX XX777',
    email: 'traveldesk@example.com',
    city: 'Coimbatore',
    creditLimit: 500000,
    paymentTermsDays: 30,
  });

  const accounts = useLiveQuery(() => db.corporateAccounts.toArray(), []) || [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) || [];

  const rows = accounts
    .filter((a) => branchId === 'all' || a.branchId === branchId)
    .map((a) => {
      const corpBks = bookings.filter((b) => b.corporateAccountId === a.id && b.status !== 'Cancelled');
      const outstanding = corpBks.reduce((s, b) => s + b.outstandingAmount, 0);
      return { ...a, bookingCount: corpBks.length, outstanding };
    });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('corporate');
    const now = new Date().toISOString();
    await db.corporateAccounts.add({
      id: uid('corp'),
      referenceNumber: ref,
      branchId: branchId === 'all' ? 'br-erode' : branchId,
      companyName: form.companyName,
      contactPerson: form.contactPerson,
      phone: form.phone,
      email: form.email,
      address: `${form.city}, Tamil Nadu`,
      city: form.city,
      creditLimit: form.creditLimit,
      paymentTermsDays: form.paymentTermsDays,
      assignedConsultantId: 'emp-13',
      contractedNotes: 'Standard demo B2B agreement.',
      notes: '',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Corporate client ${ref} added.`);
    setOpen(false);
  };

  type Row = (typeof rows)[number];
  const columns: ColumnDef<Row>[] = [
    { accessorKey: 'referenceNumber', header: 'Code', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'companyName', header: 'Company', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
    { accessorKey: 'contactPerson', header: 'Contact Person' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'creditLimit', header: 'Credit Limit', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'outstanding', header: 'Outstanding', cell: ({ row }) => <span className={`tabular-nums font-medium ${row.original.outstanding > row.original.creditLimit ? 'text-danger' : 'text-warning'}`}>{formatINR(row.original.outstanding)}</span> },
    { accessorKey: 'paymentTermsDays', header: 'Terms', cell: ({ getValue }) => `${getValue()} days` },
    { accessorKey: 'bookingCount', header: 'Bookings', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Corporate Clients & B2B Accounts"
        subtitle="Manage fictional corporate travel desks, contracted rates, credit limits, and outstanding balances."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Corporate Client</Button>}
      />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search corporate accounts..." />
      <Modal open={open} onClose={() => setOpen(false)} title="Add Corporate Client">
        <form onSubmit={handleSave} className="space-y-3">
          <div><Label>Company Name *</Label><Input required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Contact Person *</Label><Input required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></div>
            <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
            <div><Label>Credit Limit (INR)</Label><Input type="number" value={form.creditLimit} onChange={(e) => setForm({ ...form, creditLimit: Number(e.target.value) })} /></div>
            <div><Label>Payment Terms (Days)</Label><Input type="number" value={form.paymentTermsDays} onChange={(e) => setForm({ ...form, paymentTermsDays: Number(e.target.value) })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Client</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
