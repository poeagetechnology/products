import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, ArrowRightLeft } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity } from '@/database/db';
import { finalizeAcquisitionTransaction } from '@/database/transactions/businessTransactions';
import { useAppStore, usePermission } from '@/stores/useAppStore';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Field, Input, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/Primitives';
import { formatCurrency, formatDate, generateId } from '@/utils/format';
import type { FuelType, SellerEnquiry, SellerSource, TransmissionType, VehicleCategory } from '@/types/models';

export function SellerEnquiriesPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const currentRole = useAppStore((s) => s.currentRole);
  const canApprovePurchase = usePermission('approvePurchases');

  const enquiries = useLiveQuery(() => db.sellerEnquiries.toArray(), []) || [];
  const sellers = useLiveQuery(() => db.sellers.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const stockyards = useLiveQuery(() => db.stockyards.toArray(), []) || [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) || [];

  const [createOpen, setCreateOpen] = useState(false);
  const [convertTarget, setConvertTarget] = useState<SellerEnquiry | null>(null);

  // Create form state
  const [form, setForm] = useState({
    sellerName: '',
    city: 'Erode',
    brand: 'Hyundai',
    model: 'Creta',
    variant: 'SX(O)',
    category: 'Compact SUV' as VehicleCategory,
    manufacturingYear: 2021,
    fuelType: 'Diesel' as FuelType,
    transmission: 'Automatic' as TransmissionType,
    odometerKm: 38000,
    ownershipCount: 1,
    expectedPrice: 1250000,
    source: 'Direct Seller' as SellerSource,
    reasonForSelling: 'Upgrading vehicle',
    conditionDescription: 'Single owner, regular showroom checks reported (demo).',
  });

  // Convert form state
  const [convForm, setConvForm] = useState({
    agreedAmount: 0,
    brokerageAmount: 0,
    initialDirectExpenses: 6000,
    amountPaid: 0,
    askingPrice: 0,
    demoRegRef: '',
    demoVinRef: '',
    color: 'Pearl White',
    conditionGrade: 'B' as const,
  });

  const filtered = useMemo(
    () => (branchId === 'all' ? enquiries : enquiries.filter((e) => e.branchId === branchId)),
    [enquiries, branchId]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.sellerName.trim()) {
      toast.error('Please enter seller name.');
      return;
    }
    const targetBranch = branchId === 'all' ? branches[0]?.id || 'br-erode' : branchId;
    const sellerId = generateId();
    const today = new Date().toISOString().slice(0, 10);
    const ref = `SENQ-${5001 + enquiries.length + 1}`;
    const exec = staff.find((s) => s.role === 'acquisition_executive') || staff[0];

    await db.sellers.add({
      id: sellerId,
      code: `SEL-${1001 + sellers.length + 1}`,
      name: form.sellerName.trim(),
      category: 'Individual Owner',
      phone: '+91 98400 00000 (Demo)',
      email: 'seller.demo@example.in',
      city: form.city,
      address: `${form.city}, Tamil Nadu (Demo)`,
      preferredPaymentMode: 'Bank Transfer',
      active: true,
      createdAt: today,
    });

    await db.sellerEnquiries.add({
      id: generateId(),
      reference: ref,
      sellerId,
      sellerName: form.sellerName.trim(),
      branchId: targetBranch,
      enquiryDate: today,
      city: form.city,
      brand: form.brand,
      model: form.model,
      variant: form.variant,
      category: form.category,
      manufacturingYear: Number(form.manufacturingYear),
      registrationYear: Number(form.manufacturingYear),
      fuelType: form.fuelType,
      transmission: form.transmission,
      odometerKm: Number(form.odometerKm),
      ownershipCount: Number(form.ownershipCount),
      expectedPrice: Number(form.expectedPrice),
      conditionDescription: form.conditionDescription,
      reasonForSelling: form.reasonForSelling,
      preferredEvaluationDate: today,
      source: form.source,
      assignedExecutiveId: exec?.id || 'st-05',
      assignedExecutiveName: exec?.name || 'Acquisition Exec',
      priority: 'Medium',
      status: 'New',
      stageHistory: [{ stage: 'New', date: today }],
      createdAt: today,
    });

    await logActivity({
      actorName: 'Demo User',
      actorRole: currentRole,
      module: 'Seller Enquiries',
      action: 'Created Enquiry',
      entityRef: ref,
      details: `${form.sellerName} — ${form.brand} ${form.model}`,
    });

    toast.success(`Seller enquiry ${ref} created.`);
    setCreateOpen(false);
    setForm((f) => ({ ...f, sellerName: '' }));
  };

  const openConvert = (enq: SellerEnquiry) => {
    if (!canApprovePurchase) {
      toast.error('Your simulated role does not have purchase approval permission.');
      return;
    }
    const agreed = enq.proposedOffer || Math.round(enq.expectedPrice * 0.92);
    setConvertTarget(enq);
    setConvForm({
      agreedAmount: agreed,
      brokerageAmount: enq.source === 'Automobile Broker' ? 12000 : 0,
      initialDirectExpenses: 6000,
      amountPaid: agreed,
      askingPrice: Math.round(agreed * 1.16),
      demoRegRef: `TN33-DEMO-${Math.floor(2000 + Math.random() * 7000)}`,
      demoVinRef: `MA3POEAGEDEMO${Math.floor(200000 + Math.random() * 700000)}`,
      color: 'Pearl White',
      conditionGrade: 'B',
    });
  };

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertTarget) return;
    try {
      const targetYard = stockyards.find((s) => s.branchId === convertTarget.branchId) || stockyards[0];
      const { vehicle } = await finalizeAcquisitionTransaction({
        enquiry: convertTarget,
        branchId: convertTarget.branchId,
        stockyardId: targetYard.id,
        agreedAmount: Number(convForm.agreedAmount),
        brokerageAmount: Number(convForm.brokerageAmount),
        initialDirectExpenses: Number(convForm.initialDirectExpenses),
        amountPaid: Number(convForm.amountPaid),
        demoRegRef: convForm.demoRegRef,
        demoVinRef: convForm.demoVinRef,
        askingPrice: Number(convForm.askingPrice),
        color: convForm.color,
        conditionGrade: convForm.conditionGrade,
        actorName: 'Demo User',
        actorRole: currentRole,
      });
      toast.success(`Acquired & registered as ${vehicle.stockRef}`);
      setConvertTarget(null);
    } catch (err: any) {
      toast.error(err?.message || 'Acquisition failed');
    }
  };

  const columns = useMemo<ColumnDef<SellerEnquiry, any>[]>(
    () => [
      { accessorKey: 'reference', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
      { accessorKey: 'sellerName', header: 'Seller' },
      {
        id: 'vehicle',
        header: 'Vehicle',
        accessorFn: (r) => `${r.brand} ${r.model} ${r.manufacturingYear}`,
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.brand} {row.original.model}</div>
            <div className="text-[11px] text-muted-foreground">{row.original.manufacturingYear} • {row.original.fuelType} • {row.original.transmission}</div>
          </div>
        ),
      },
      { accessorKey: 'expectedPrice', header: 'Expected', cell: ({ getValue }) => <span className="tabular-nums">{formatCurrency(getValue())}</span> },
      { accessorKey: 'source', header: 'Source' },
      { accessorKey: 'enquiryDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'actions',
        header: 'Action',
        cell: ({ row }) =>
          row.original.vehicleId ? (
            <span className="text-[11px] text-[#16834D] font-medium">Acquired</span>
          ) : (
            <Button
              size="xs"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                openConvert(row.original);
              }}
            >
              <ArrowRightLeft className="h-3 w-3" /> Acquire
            </Button>
          ),
      },
    ],
    [canApprovePurchase]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Seller Enquiries"
        description="Manage inbound vehicle sourcing leads, seller expectations, and atomic conversion into unique vehicle stock."
        actions={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New Seller Enquiry
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search seller, ref, brand, model…"
        exportFilename="poeage-seller-enquiries"
        exportTitle="Seller Enquiries Register"
        exportColumns={[
          { header: 'Reference', accessor: (r) => r.reference },
          { header: 'Seller', accessor: (r) => r.sellerName },
          { header: 'Vehicle', accessor: (r) => `${r.brand} ${r.model} ${r.manufacturingYear}` },
          { header: 'Expected Price', accessor: (r) => r.expectedPrice },
          { header: 'Source', accessor: (r) => r.source },
          { header: 'Status', accessor: (r) => r.status },
        ]}
      />

      {/* Create Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Seller Enquiry" description="Register a fictional seller lead offering a used vehicle.">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Seller Name" required>
              <Input value={form.sellerName} onChange={(e) => setForm({ ...form, sellerName: e.target.value })} placeholder="e.g. Suresh Natarajan" />
            </Field>
            <Field label="City">
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </Field>
            <Field label="Brand" required>
              <Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
            </Field>
            <Field label="Model" required>
              <Input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            </Field>
            <Field label="Variant">
              <Input value={form.variant} onChange={(e) => setForm({ ...form, variant: e.target.value })} />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as VehicleCategory })}>
                <option value="Hatchback">Hatchback</option>
                <option value="Sedan">Sedan</option>
                <option value="Compact SUV">Compact SUV</option>
                <option value="SUV">SUV</option>
                <option value="MPV">MPV</option>
                <option value="Luxury Car">Luxury Car</option>
                <option value="Electric Vehicle">Electric Vehicle</option>
              </Select>
            </Field>
            <Field label="Mfg Year">
              <Input type="number" value={form.manufacturingYear} onChange={(e) => setForm({ ...form, manufacturingYear: Number(e.target.value) })} />
            </Field>
            <Field label="Odometer (km)">
              <Input type="number" value={form.odometerKm} onChange={(e) => setForm({ ...form, odometerKm: Number(e.target.value) })} />
            </Field>
            <Field label="Fuel Type">
              <Select value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value as FuelType })}>
                <option>Petrol</option><option>Diesel</option><option>Electric</option><option>Hybrid</option><option>CNG</option>
              </Select>
            </Field>
            <Field label="Transmission">
              <Select value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value as TransmissionType })}>
                <option>Manual</option><option>Automatic</option><option>CVT</option><option>DCT</option><option>AMT</option>
              </Select>
            </Field>
            <Field label="Expected Price (₹)">
              <Input type="number" value={form.expectedPrice} onChange={(e) => setForm({ ...form, expectedPrice: Number(e.target.value) })} />
            </Field>
            <Field label="Sourcing Channel">
              <Select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as SellerSource })}>
                <option>Direct Seller</option><option>Customer Referral</option><option>Existing Customer Exchange</option>
                <option>Automobile Broker</option><option>Fleet Operator</option><option>Dealer Network</option>
              </Select>
            </Field>
          </div>
          <Field label="Condition Description">
            <Textarea value={form.conditionDescription} onChange={(e) => setForm({ ...form, conditionDescription: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Save Enquiry</Button>
          </div>
        </form>
      </Modal>

      {/* Convert to Acquisition Modal */}
      <Modal
        open={Boolean(convertTarget)}
        onClose={() => setConvertTarget(null)}
        title="Finalise Vehicle Acquisition"
        description={convertTarget ? `${convertTarget.reference} • ${convertTarget.brand} ${convertTarget.model} from ${convertTarget.sellerName}` : ''}
      >
        <form onSubmit={handleConvert} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Agreed Purchase Amount (₹)" required>
              <Input type="number" value={convForm.agreedAmount} onChange={(e) => setConvForm({ ...convForm, agreedAmount: Number(e.target.value) })} />
            </Field>
            <Field label="Amount Paid Now (₹)">
              <Input type="number" value={convForm.amountPaid} onChange={(e) => setConvForm({ ...convForm, amountPaid: Number(e.target.value) })} />
            </Field>
            <Field label="Brokerage Cost (₹)">
              <Input type="number" value={convForm.brokerageAmount} onChange={(e) => setConvForm({ ...convForm, brokerageAmount: Number(e.target.value) })} />
            </Field>
            <Field label="Initial Direct Expenses (₹)">
              <Input type="number" value={convForm.initialDirectExpenses} onChange={(e) => setConvForm({ ...convForm, initialDirectExpenses: Number(e.target.value) })} />
            </Field>
            <Field label="Target Asking Price (₹)" required>
              <Input type="number" value={convForm.askingPrice} onChange={(e) => setConvForm({ ...convForm, askingPrice: Number(e.target.value) })} />
            </Field>
            <Field label="Vehicle Colour">
              <Input value={convForm.color} onChange={(e) => setConvForm({ ...convForm, color: e.target.value })} />
            </Field>
            <Field label="Demo Reg. Reference" required>
              <Input value={convForm.demoRegRef} onChange={(e) => setConvForm({ ...convForm, demoRegRef: e.target.value })} />
            </Field>
            <Field label="Demo VIN / Chassis Ref" required>
              <Input value={convForm.demoVinRef} onChange={(e) => setConvForm({ ...convForm, demoVinRef: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setConvertTarget(null)}>Cancel</Button>
            <Button type="submit">Finalise &amp; Register Stock</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
