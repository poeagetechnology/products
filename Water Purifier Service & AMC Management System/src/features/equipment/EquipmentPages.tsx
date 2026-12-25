import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import JsBarcode from 'jsbarcode';
import { Plus, CheckCircle2, ArrowLeft, Barcode, Droplets, Filter, ShieldCheck, AlertCircle, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { addDays, addMonths } from 'date-fns';
import { db, nextRef, logActivity } from '@/database/db';
import type { InstallationRequest, InstalledPurifier, SerializedEquipment, ServiceObservation } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/forms/ModalDrawer';
import { Button, Card, Input, Label, Select, Textarea, PageHeader, StatusBadge, DateDisplay, CurrencyDisplay } from '@/components/ui/primitives';
import { nowISO, todayISO, uid } from '@/utils/format';

export function InstallationsPage() {
  const [searchParams] = useSearchParams();
  const installs = useLiveQuery(() => db.installations.reverse().toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const locations = useLiveQuery(() => db.locations.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.filter((p) => !p.isService && p.category.includes('Purifier')).toArray(), []) ?? [];
  const techs = useLiveQuery(() => db.staff.filter((s) => s.isTechnician).toArray(), []) ?? [];

  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const techMap = new Map(techs.map((t) => [t.id, t.name]));

  const [open, setOpen] = useState(searchParams.get('new') === '1');
  const [form, setForm] = useState({ customerId: '', productId: '', serialNumber: '', technicianId: '', scheduledDate: todayISO(), window: '10:00 AM - 01:00 PM' });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cus = customers.find((c) => c.id === form.customerId);
    const prod = products.find((p) => p.id === form.productId);
    if (!cus || !prod || !form.serialNumber.trim()) {
      toast.error('Customer, purifier model and serial number are required.');
      return;
    }
    const loc = locations.find((l) => l.customerId === cus.id);
    const dup = await db.installedPurifiers.where('serialNumber').equals(form.serialNumber.trim()).first();
    if (dup) {
      toast.error(`Serial number ${form.serialNumber} is already registered to ${dup.assetCode}.`);
      return;
    }
    const ts = nowISO();
    const code = await nextRef('POEAGE-INS');
    await db.installations.add({
      id: uid(), installCode: code, customerId: cus.id, locationId: loc?.id || '',
      productId: prod.id, brand: prod.brand, model: prod.model, serialNumber: form.serialNumber.trim(),
      branchId: cus.branchId, technicianId: form.technicianId || undefined,
      scheduledDate: form.scheduledDate, appointmentWindow: form.window, chargePaise: 65000,
      status: form.technicianId ? 'Scheduled' : 'Awaiting Assignment', createdAt: ts, updatedAt: ts,
    });
    await logActivity({ module: 'Installations', action: 'Created', recordRef: code, description: `Scheduled installation for ${cus.name}` });
    toast.success(`Installation ${code} created`);
    setOpen(false);
  };

  const completeInstallation = async (ins: InstallationRequest) => {
    if (ins.status === 'Completed') return;
    const dup = await db.installedPurifiers.where('serialNumber').equals(ins.serialNumber).first();
    if (dup) {
      toast.error('Duplicate serial number detected in Installed Purifiers.');
      return;
    }
    const ts = nowISO();
    const assetCode = await nextRef('POEAGE-AQUA');
    const warCode = await nextRef('POEAGE-WAR');
    const f1 = await nextRef('POEAGE-FR');
    const f2 = await nextRef('POEAGE-FR');
    const pid = uid();
    const prod = products.find((p) => p.id === ins.productId);
    const loc = locations.find((l) => l.id === ins.locationId);
    const warExpiry = addMonths(new Date(), prod?.warrantyMonths || 12).toISOString().slice(0, 10);

    await db.transaction('rw', db.installations, db.installedPurifiers, db.warranties, db.purifierComponents, db.serialRegistry, async () => {
      await db.installedPurifiers.add({
        id: pid, assetCode, customerId: ins.customerId, locationId: ins.locationId,
        productId: ins.productId, brand: ins.brand, model: ins.model,
        category: prod?.category || 'Residential RO Purifiers', serialNumber: ins.serialNumber,
        internalTag: `TAG-${assetCode.slice(-4)}`, branchId: ins.branchId,
        installationDate: todayISO(), installationRequestId: ins.id, technicianId: ins.technicianId,
        warrantyStart: todayISO(), warrantyExpiry: warExpiry,
        waterSource: loc?.waterSource || 'Municipal Supply', status: 'Installed',
        createdAt: ts, updatedAt: ts,
      });
      await db.warranties.add({
        id: uid(), warrantyCode: warCode, category: 'Purifier Product Warranty',
        customerId: ins.customerId, purifierId: pid, productId: ins.productId,
        serialNumber: ins.serialNumber, startDate: todayISO(), expiryDate: warExpiry,
        terms: 'Recorded demonstration product warranty.', exclusions: 'Consumable filters excluded.',
        status: 'Active', createdAt: ts, updatedAt: ts,
      });
      await db.purifierComponents.bulkAdd([
        { id: uid(), recordCode: f1, purifierId: pid, customerId: ins.customerId, category: 'Sediment Filter', installedDate: todayISO(), reminderIntervalDays: 180, nextReviewDate: addDays(new Date(), 180).toISOString().slice(0, 10), coveredByAmc: false, recordedCondition: 'Installed with unit', estimatedChargePaise: 35000, status: 'Upcoming', createdAt: ts, updatedAt: ts },
        { id: uid(), recordCode: f2, purifierId: pid, customerId: ins.customerId, category: 'Activated Carbon Filter', installedDate: todayISO(), reminderIntervalDays: 180, nextReviewDate: addDays(new Date(), 180).toISOString().slice(0, 10), coveredByAmc: false, recordedCondition: 'Installed with unit', estimatedChargePaise: 45000, status: 'Upcoming', createdAt: ts, updatedAt: ts },
      ]);
      const ser = await db.serialRegistry.where('serialNumber').equals(ins.serialNumber).first();
      if (ser) {
        await db.serialRegistry.update(ser.id, { status: 'Installed', installedPurifierId: pid, customerId: ins.customerId, warrantyExpiry: warExpiry, updatedAt: ts });
      } else {
        await db.serialRegistry.add({
          id: uid(), serialNumber: ins.serialNumber, productId: ins.productId, brand: ins.brand, model: ins.model,
          installedPurifierId: pid, customerId: ins.customerId, warrantyExpiry: warExpiry, status: 'Installed', createdAt: ts, updatedAt: ts,
        });
      }
      await db.installations.update(ins.id, {
        status: 'Completed', completedDate: todayISO(), installedPurifierId: pid,
        workSummary: 'Administrative handover recorded (demo).', updatedAt: ts,
      });
    });
    await logActivity({ module: 'Installations', action: 'Completed', recordRef: ins.installCode, description: `Registered purifier ${assetCode} (${ins.serialNumber})` });
    toast.success(`Completed! Registered purifier ${assetCode}`);
  };

  const columns: ColumnDef<InstallationRequest>[] = [
    { accessorKey: 'installCode', header: 'Install Ref', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.installCode}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'model', header: 'Model', cell: ({ row }) => `${row.original.brand} ${row.original.model}` },
    { accessorKey: 'serialNumber', header: 'Serial #', cell: ({ row }) => <span className="font-mono text-xs">{row.original.serialNumber}</span> },
    { id: 'tech', header: 'Technician', cell: ({ row }) => (row.original.technicianId ? techMap.get(row.original.technicianId) : 'Unassigned') },
    { accessorKey: 'scheduledDate', header: 'Scheduled', cell: ({ row }) => <DateDisplay date={row.original.scheduledDate} /> },
    { accessorKey: 'chargePaise', header: 'Charge', cell: ({ row }) => <CurrencyDisplay paise={row.original.chargePaise} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => !['Completed', 'Cancelled'].includes(row.original.status) && (
        <Button variant="secondary" size="sm" onClick={() => completeInstallation(row.original)}>
          <CheckCircle2 className="h-3.5 w-3.5" /> Complete
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Installation Requests" description="Manage new purifier installations. Completing an installation registers the purifier asset, warranty and initial filter reminders."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Schedule Installation</Button>}
      />
      <DataTable data={installs} columns={columns} searchPlaceholder="Search installations..." exportTitle="Installations" />
      <Modal open={open} onClose={() => setOpen(false)} title="Schedule Installation Request"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Save Installation</Button></>}
      >
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2"><Label>Customer *</Label><Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} required><option value="">Select customer...</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
          <div className="sm:col-span-2"><Label>Purifier Product *</Label><Select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} required><option value="">Select model...</option>{products.map((p) => <option key={p.id} value={p.id}>{p.brand} {p.model} — {p.name}</option>)}</Select></div>
          <div><Label>Serial Number *</Label><Input value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} placeholder="SN-POEAGE-2026-..." required /></div>
          <div><Label>Technician</Label><Select value={form.technicianId} onChange={(e) => setForm({ ...form, technicianId: e.target.value })}><option value="">Unassigned</option>{techs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></div>
          <div><Label>Scheduled Date</Label><Input type="date" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} /></div>
          <div><Label>Appointment Window</Label><Input value={form.window} onChange={(e) => setForm({ ...form, window: e.target.value })} /></div>
        </form>
      </Modal>
    </div>
  );
}

export function InstalledPurifiersPage() {
  const navigate = useNavigate();
  const purifiers = useLiveQuery(() => db.installedPurifiers.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const amcs = useLiveQuery(() => db.amcContracts.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const amcMap = new Map(amcs.map((a) => [a.id, a.status]));

  const columns: ColumnDef<InstalledPurifier>[] = [
    { accessorKey: 'assetCode', header: 'Asset ID', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.assetCode}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'brand', header: 'Brand / Model', cell: ({ row }) => `${row.original.brand} ${row.original.model}` },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'serialNumber', header: 'Serial #', cell: ({ row }) => <span className="font-mono text-xs">{row.original.serialNumber}</span> },
    { accessorKey: 'installationDate', header: 'Installed', cell: ({ row }) => <DateDisplay date={row.original.installationDate} /> },
    { accessorKey: 'warrantyExpiry', header: 'Warranty Expiry', cell: ({ row }) => <DateDisplay date={row.original.warrantyExpiry} /> },
    { id: 'amc', header: 'AMC', cell: ({ row }) => (row.original.amcContractId ? <StatusBadge status={amcMap.get(row.original.amcContractId) || 'Active'} /> : <span className="text-xs text-muted-foreground">None</span>) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Installed Purifiers" description="Independent asset registry tracking installed units, serial numbers, warranties and maintenance history." />
      <DataTable
        data={purifiers}
        columns={columns}
        searchPlaceholder="Search asset ID, serial, customer..."
        onRowClick={(r) => navigate(`/installed-purifiers/${r.id}`)}
        exportTitle="Installed Purifiers"
        exportColumns={[
          { header: 'Asset ID', accessor: (r) => r.assetCode },
          { header: 'Customer', accessor: (r) => cusMap.get(r.customerId) || '' },
          { header: 'Model', accessor: (r) => `${r.brand} ${r.model}` },
          { header: 'Serial', accessor: (r) => r.serialNumber },
          { header: 'Installed', accessor: (r) => r.installationDate },
          { header: 'Status', accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function PurifierDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const details = useLiveQuery(async () => {
    if (!id) return null;
    const purifier = await db.installedPurifiers.get(id);
    if (!purifier) return null;
    const [customer, location, components, requests, workOrders, warranties, amcs, obs] = await Promise.all([
      db.customers.get(purifier.customerId),
      db.locations.get(purifier.locationId),
      db.purifierComponents.where('purifierId').equals(id).toArray(),
      db.serviceRequests.where('purifierId').equals(id).toArray(),
      db.workOrders.where('purifierId').equals(id).toArray(),
      db.warranties.where('purifierId').equals(id).toArray(),
      purifier.amcContractId ? db.amcContracts.get(purifier.amcContractId) : Promise.resolve(undefined),
      db.serviceObservations.where('purifierId').equals(id).toArray(),
    ]);
    return { purifier, customer, location, components, requests, workOrders, warranties, amc: amcs, obs };
  }, [id]);

  if (details === undefined) return <div className="p-6 text-sm text-muted-foreground">Loading purifier asset...</div>;
  if (!details) return <Card className="p-8 text-center">Purifier record not found.</Card>;

  const { purifier, customer, location, components, requests, warranties, amc, obs } = details;

  const events = [
    { date: purifier.installationDate, label: 'Equipment Installed', ref: purifier.assetCode, desc: `${purifier.brand} ${purifier.model} (${purifier.serialNumber}) registered.`, icon: Droplets },
    ...warranties.map((w) => ({ date: w.startDate, label: 'Warranty Registered', ref: w.warrantyCode, desc: `Recorded coverage until ${w.expiryDate}`, icon: ShieldCheck })),
    ...components.map((c) => ({ date: c.installedDate, label: `${c.category} Recorded`, ref: c.recordCode, desc: `Next review configured: ${c.nextReviewDate}`, icon: Filter })),
    ...requests.map((r) => ({ date: r.receivedAt, label: `Service Ticket: ${r.category}`, ref: r.ticketNumber, desc: r.reportedComplaint, icon: AlertCircle })),
    ...obs.map((o) => ({ date: o.date, label: 'Manual Observation Logged', ref: o.observationCode, desc: `Inlet TDS: ${o.inletTdsManual ?? '—'} / Outlet TDS: ${o.outletTdsManual ?? '—'} (demo manual reading)`, icon: Wrench })),
  ].sort((a, b) => (b.date > a.date ? 1 : -1));

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={() => navigate('/installed-purifiers')}><ArrowLeft className="h-4 w-4" /> Installed Purifiers</Button>
      <PageHeader
        title={`${purifier.brand} ${purifier.model}`}
        description={`${purifier.assetCode} • SN: ${purifier.serialNumber} • ${customer?.name || ''}`}
        badge={<StatusBadge status={purifier.status} />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 space-y-2.5 text-sm">
          <h3 className="font-heading font-semibold text-base">Asset Profile</h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div><span className="text-muted-foreground block">Category</span>{purifier.category}</div>
            <div><span className="text-muted-foreground block">Internal Tag</span><span className="font-mono">{purifier.internalTag}</span></div>
            <div><span className="text-muted-foreground block">Installed</span><DateDisplay date={purifier.installationDate} /></div>
            <div><span className="text-muted-foreground block">Warranty Expiry</span><DateDisplay date={purifier.warrantyExpiry} /></div>
            <div><span className="text-muted-foreground block">Location</span>{location?.city || '—'}</div>
            <div><span className="text-muted-foreground block">Water Source</span>{purifier.waterSource}</div>
          </div>
          {amc && (
            <div className="pt-2 border-t border-border">
              <div className="text-xs text-muted-foreground">Active AMC</div>
              <button type="button" onClick={() => navigate(`/amc-contracts/${amc.id}`)} className="text-xs font-medium text-primary hover:underline">
                {amc.contractNumber} — {amc.planName} ({amc.completedVisits}/{amc.includedVisits} visits)
              </button>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-2 p-4">
          <h3 className="font-heading font-semibold text-base mb-3">Purifier Lifecycle Timeline</h3>
          <div className="space-y-3 border-l-2 border-primary/30 pl-4 ml-1">
            {events.map((ev, i) => {
              const Icon = ev.icon;
              return (
                <div key={i} className="relative text-xs">
                  <span className="absolute -left-[25px] top-0.5 h-5 w-5 rounded-full bg-secondary border border-border flex items-center justify-center text-primary">
                    <Icon className="h-3 w-3" />
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{ev.label}</span>
                    <span className="font-mono text-[10px] text-muted-foreground"><DateDisplay date={ev.date} /> • {ev.ref}</span>
                  </div>
                  <div className="text-muted-foreground mt-0.5">{ev.desc}</div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}

function BarcodePreview({ value }: { value: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (ref.current && value) {
      try {
        JsBarcode(ref.current, value, { format: 'CODE128', width: 1.8, height: 55, displayValue: true, fontSize: 12 });
      } catch {
        // ignore invalid chars
      }
    }
  }, [value]);
  return <svg ref={ref} className="max-w-full" />;
}

export function SerialRegistryPage() {
  const serials = useLiveQuery(() => db.serialRegistry.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const [labelSerial, setLabelSerial] = useState<string | null>(null);

  const columns: ColumnDef<SerializedEquipment>[] = [
    { accessorKey: 'serialNumber', header: 'Serial Number', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.serialNumber}</span> },
    { accessorKey: 'brand', header: 'Brand' },
    { accessorKey: 'model', header: 'Model' },
    { id: 'customer', header: 'Customer', cell: ({ row }) => (row.original.customerId ? cusMap.get(row.original.customerId) : 'In Warehouse') },
    { accessorKey: 'warrantyExpiry', header: 'Warranty Expiry', cell: ({ row }) => <DateDisplay date={row.original.warrantyExpiry} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'barcode', header: 'Label', enableSorting: false,
      cell: ({ row }) => (
        <Button variant="outline" size="sm" onClick={() => setLabelSerial(row.original.serialNumber)}>
          <Barcode className="h-3.5 w-3.5" /> Label
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Equipment Serial Registry" description="Unique serial number traceability across warehouses, sales and installed assets with printable demonstration labels." />
      <DataTable data={serials} columns={columns} searchPlaceholder="Search serial number, model..." exportTitle="Serial Registry" />
      <Modal open={Boolean(labelSerial)} onClose={() => setLabelSerial(null)} title="Demonstration Barcode Label" maxWidth="max-w-sm"
        footer={<><Button variant="outline" onClick={() => setLabelSerial(null)}>Close</Button><Button onClick={() => window.print()}>Print</Button></>}
      >
        <div className="flex flex-col items-center p-4 bg-white rounded border border-border">
          <div className="text-xs font-semibold text-[#102C3E] mb-2">Poeage AquaCare Asset Label (Demo)</div>
          {labelSerial && <BarcodePreview value={labelSerial} />}
        </div>
      </Modal>
    </div>
  );
}

export function PurifierHistoryPage() {
  const purifiers = useLiveQuery(() => db.installedPurifiers.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <PageHeader title="Purifier Lifecycle History" description="Select any installed purifier asset to view its complete linked lifecycle timeline." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {purifiers.map((p) => (
          <Card key={p.id} className="p-4 cursor-pointer hover:border-primary/40 transition-colors" onClick={() => navigate(`/installed-purifiers/${p.id}`)}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium text-primary">{p.assetCode}</span>
              <StatusBadge status={p.status} />
            </div>
            <div className="font-semibold text-sm mt-1">{p.brand} {p.model}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{cusMap.get(p.customerId)}</div>
            <div className="text-[11px] font-mono text-muted-foreground mt-2 pt-2 border-t border-border flex justify-between">
              <span>{p.serialNumber}</span>
              <span><DateDisplay date={p.installationDate} /></span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ServiceObservationsPage() {
  const observations = useLiveQuery(() => db.serviceObservations.reverse().toArray(), []) ?? [];
  const purifiers = useLiveQuery(() => db.installedPurifiers.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const techs = useLiveQuery(() => db.staff.filter((s) => s.isTechnician).toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const purMap = new Map(purifiers.map((p) => [p.id, `${p.assetCode} (${p.model})`]));

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ purifierId: '', recordedById: '', reportedConcern: '', inletTds: '', outletTds: '', flow: 'Normal outlet flow observed', notes: '' });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const pur = purifiers.find((p) => p.id === form.purifierId);
    if (!pur) {
      toast.error('Select an installed purifier.');
      return;
    }
    const ts = nowISO();
    const code = await nextRef('POEAGE-OBS');
    await db.serviceObservations.add({
      id: uid(), observationCode: code, customerId: pur.customerId, purifierId: pur.id,
      date: todayISO(), recordedById: form.recordedById || techs[0]?.id || '',
      reportedConcern: form.reportedConcern || 'Scheduled observation',
      inletTdsManual: form.inletTds ? Number(form.inletTds) : undefined,
      outletTdsManual: form.outletTds ? Number(form.outletTds) : undefined,
      waterPressureNote: 'Manual observation (demo)', flowObservation: form.flow,
      equipmentCondition: 'Visual check documented', reviewRequired: false,
      notes: form.notes || 'Manual demonstration observation only.', createdAt: ts, updatedAt: ts,
    });
    await logActivity({ module: 'Observations', action: 'Recorded', recordRef: code, description: `Logged manual observation for ${pur.assetCode}` });
    toast.success(`Observation ${code} saved`);
    setOpen(false);
  };

  const columns: ColumnDef<ServiceObservation>[] = [
    { accessorKey: 'observationCode', header: 'Obs ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.observationCode}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { id: 'purifier', header: 'Purifier', cell: ({ row }) => purMap.get(row.original.purifierId) || '—' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.date} /> },
    { accessorKey: 'inletTdsManual', header: 'Inlet TDS (Manual)', cell: ({ row }) => <span className="font-mono text-xs">{row.original.inletTdsManual ?? '—'}</span> },
    { accessorKey: 'outletTdsManual', header: 'Outlet TDS (Manual)', cell: ({ row }) => <span className="font-mono text-xs">{row.original.outletTdsManual ?? '—'}</span> },
    { accessorKey: 'flowObservation', header: 'Flow Observation' },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Service Observation Records"
        description="Structured technician documentation of manually entered demonstration readings. TDS measurements alone do not determine drinking water safety or certify water quality."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Record Observation</Button>}
      />
      <DataTable data={observations} columns={columns} searchPlaceholder="Search observations..." exportTitle="Service Observations" />
      <Modal open={open} onClose={() => setOpen(false)} title="Record Manual Observation (Demo)"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSave}>Save Observation</Button></>}
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2"><Label>Installed Purifier *</Label><Select value={form.purifierId} onChange={(e) => setForm({ ...form, purifierId: e.target.value })} required><option value="">Select purifier...</option>{purifiers.map((p) => <option key={p.id} value={p.id}>{p.assetCode} — {cusMap.get(p.customerId)}</option>)}</Select></div>
          <div><Label>Manual Inlet TDS (ppm, demo)</Label><Input type="number" value={form.inletTds} onChange={(e) => setForm({ ...form, inletTds: e.target.value })} /></div>
          <div><Label>Manual Outlet TDS (ppm, demo)</Label><Input type="number" value={form.outletTds} onChange={(e) => setForm({ ...form, outletTds: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Customer-Reported Concern</Label><Input value={form.reportedConcern} onChange={(e) => setForm({ ...form, reportedConcern: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Flow Observation</Label><Input value={form.flow} onChange={(e) => setForm({ ...form, flow: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </form>
      </Modal>
    </div>
  );
}
