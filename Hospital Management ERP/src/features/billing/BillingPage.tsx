import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { createInvoice } from '@/domain/services/billingService';
import type { BillableCategory, Invoice } from '@/types/models';
import { DataTable } from '@/components/data-table/DataTable';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR, toPaise } from '@/utils/money';

export const BillingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectedBranchId, effectiveBranchId, actor, can, settings } = useAppContext();

  const [statusFilter, setStatusFilter] = useState('all');
  const [newOpen, setNewOpen] = useState(searchParams.get('action') === 'new');
  const [patientId, setPatientId] = useState('');
  const [category, setCategory] = useState<BillableCategory>('Consultation');
  const [desc, setDesc] = useState('Outpatient Consultation Fee');
  const [qty, setQty] = useState(1);
  const [unitPriceRupees, setUnitPriceRupees] = useState(500);
  const [discountRupees, setDiscountRupees] = useState(0);
  const [taxPercent, setTaxPercent] = useState(settings.billing.defaultTaxRatePercent);
  const [asDraft, setAsDraft] = useState(false);

  const data = useLiveQuery(async () => {
    const [invoices, patients] = await Promise.all([
      db.invoices.toArray(),
      db.patients.filter((p) => p.status === 'Active').toArray(),
    ]);
    return { invoices, patients };
  }, []);

  if (!data) return <LoadingSkeleton rows={6} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const rows = data.invoices
    .filter((i) => selectedBranchId === 'all' || i.branchId === selectedBranchId)
    .filter((i) => statusFilter === 'all' || i.status === statusFilter)
    .sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) return toast.error('Select a patient.');
    try {
      const inv = await createInvoice(
        {
          patientId,
          branchId: effectiveBranchId,
          category,
          asDraft,
          lines: [
            {
              category,
              description: desc,
              quantity: qty,
              unitPricePaise: toPaise(unitPriceRupees),
              discountPaise: toPaise(discountRupees),
              taxRatePercent: taxPercent,
            },
          ],
        },
        actor
      );
      toast.success(`Created invoice ${inv.referenceNumber}`);
      setNewOpen(false);
      navigate(`/billing/${inv.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create invoice');
    }
  };

  const columns: ColumnDef<Invoice, unknown>[] = [
    {
      accessorKey: 'referenceNumber',
      header: 'Invoice #',
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => navigate(`/billing/${row.original.id}`)}
          className="font-mono text-xs font-semibold text-primary hover:underline"
        >
          {row.original.referenceNumber}
        </button>
      ),
    },
    { id: 'patient', header: 'Patient', accessorFn: (r) => patientMap.get(r.patientId)?.fullName ?? r.patientId },
    { accessorKey: 'invoiceDate', header: 'Date', cell: ({ row }) => <span className="tabular-nums">{row.original.invoiceDate}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'netAmountPaise', header: 'Net Amount', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.netAmountPaise)}</span> },
    { accessorKey: 'paidAmountPaise', header: 'Paid', cell: ({ row }) => <span className="tabular-nums text-success">{formatINR(row.original.paidAmountPaise)}</span> },
    { accessorKey: 'balancePaise', header: 'Balance', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.balancePaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Open',
      enableSorting: false,
      cell: ({ row }) => (
        <Button size="sm" variant="outline" onClick={() => navigate(`/billing/${row.original.id}`)}>
          Details
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Billing & Invoices"
        description="Integer-paise hospital billing engine with draft editing, credit notes, PDF export, and payment allocation."
        actions={
          can('billing', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> New Invoice
            </Button>
          )
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search invoice #, patient..."
        toolbarExtra={
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-40 text-xs">
            <option value="all">All Statuses</option>
            {['Draft', 'Issued', 'Partially Paid', 'Paid', 'Overdue', 'Cancelled', 'Credited'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        }
      />

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="md">
          <DialogHeader><DialogTitle>Create Demonstration Invoice</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <Label required>Patient</Label>
              <Select value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
                <option value="">Select patient...</option>
                {data.patients.map((p) => <option key={p.id} value={p.id}>{p.fullName} ({p.referenceNumber})</option>)}
              </Select>
            </div>
            <div>
              <Label>Category</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value as BillableCategory)}>
                {['Registration', 'Consultation', 'Room Charges', 'Laboratory', 'Radiology', 'Pharmacy', 'Procedures', 'Ambulance', 'Administrative Services'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div><Label required>Description</Label><Input value={desc} onChange={(e) => setDesc(e.target.value)} required /></div>
            <div><Label required>Quantity</Label><Input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} required /></div>
            <div><Label required>Unit Price (INR)</Label><Input type="number" min={0} step="0.01" value={unitPriceRupees} onChange={(e) => setUnitPriceRupees(Number(e.target.value))} required /></div>
            <div><Label>Line Discount (INR)</Label><Input type="number" min={0} step="0.01" value={discountRupees} onChange={(e) => setDiscountRupees(Number(e.target.value))} /></div>
            <div><Label>Demo Tax %</Label><Input type="number" min={0} max={28} step="0.5" value={taxPercent} onChange={(e) => setTaxPercent(Number(e.target.value))} /></div>
            <label className="sm:col-span-2 flex items-center gap-2 text-xs">
              <input type="checkbox" checked={asDraft} onChange={(e) => setAsDraft(e.target.checked)} />
              Save as Draft Invoice (editable before issuing)
            </label>
            <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Create Invoice</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
