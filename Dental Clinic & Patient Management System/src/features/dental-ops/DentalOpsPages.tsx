import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Armchair, CheckCircle2, Plus, Printer, Wrench } from 'lucide-react';
import { db } from '@/database/db';
import { BRANDING } from '@/config/branding';
import { formatDateDisplay, nowISO, todayISO } from '@/utils/date';
import { formatINR, rupeesToPaise } from '@/utils/money';
import { generateId } from '@/utils/id';
import { logActivity, nextReference } from '@/domain/services';
import { DataTable } from '@/components/data-table/DataTable';
import {
  Badge, Button, Card, CardContent, CardHeader, CardTitle,
  Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle,
  Input, Label, NativeSelect, PageHeader, StatusBadge, Textarea,
} from '@/components/ui/primitives';
import { generateDocumentPDF } from '@/utils/pdf';
import { toast } from 'sonner';
import type { ChairStatus, LabCaseStatus } from '@/types/models';

// Orthodontics
export const OrthodonticsPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [cases, patients, dentists] = await Promise.all([db.orthodonticCases.toArray(), db.patients.toArray(), db.dentists.toArray()]);
    const pm = new Map(patients.map((p) => [p.id, p.fullName]));
    const dm = new Map(dentists.map((d) => [d.id, d.name]));
    return cases.map((c) => ({ ...c, patientName: pm.get(c.patientId) || 'Unknown', doctorName: dm.get(c.orthodontistId) || 'Unknown', balancePaise: Math.max(0, c.packageAmountPaise - c.paidAmountPaise) }));
  }, []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Orthodontic Case Management" description="Track long-running orthodontic cases, manually entered milestones, and package balances." />
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Case ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'patientName', header: 'Patient' },
          { accessorKey: 'doctorName', header: 'Orthodontist' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'currentMilestone', header: 'Milestone' },
          { accessorKey: 'nextFollowUpDate', header: 'Next Follow-up', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.nextFollowUpDate || ''))}</span> },
          { accessorKey: 'balancePaise', header: 'Balance', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold text-warning">{formatINR(Number(row.original.balancePaise))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Orthodontic Cases — Demo"
        exportFilename="poeage-dental-orthodontics"
      />
    </div>
  );
};

// Implants
export const ImplantsPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [cases, patients, dentists] = await Promise.all([db.implantCases.toArray(), db.patients.toArray(), db.dentists.toArray()]);
    const pm = new Map(patients.map((p) => [p.id, p.fullName]));
    const dm = new Map(dentists.map((d) => [d.id, d.name]));
    return cases.map((c) => ({ ...c, patientName: pm.get(c.patientId) || 'Unknown', doctorName: dm.get(c.dentistId) || 'Unknown' }));
  }, []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Implant Case Management" description="Administrative tracking of fictional component references, batches, and recorded milestones." />
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Case ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'patientName', header: 'Patient' },
          { accessorKey: 'doctorName', header: 'Dentist' },
          { accessorKey: 'toothNumber', header: 'FDI', cell: ({ row }) => <span className="font-mono text-xs">{String(row.original.toothNumber)}</span> },
          { accessorKey: 'componentReference', header: 'Component Ref' },
          { accessorKey: 'recordedStage', header: 'Stage' },
          { accessorKey: 'financialStatus', header: 'Financial', cell: ({ row }) => <StatusBadge status={String(row.original.financialStatus)} /> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Implant Cases — Demo"
        exportFilename="poeage-dental-implants"
      />
    </div>
  );
};

// Imaging & Documents
export const ImagingPage: React.FC = () => {
  const docs = useLiveQuery(async () => {
    const [list, patients] = await Promise.all([db.patientDocuments.toArray(), db.patients.toArray()]);
    const pm = new Map(patients.map((p) => [p.id, p.fullName]));
    return list.map((d) => ({ ...d, patientName: pm.get(d.patientId) || 'Unknown' }));
  }, []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Dental Records, Imaging & Documents" description="Fictional local document metadata only. Not a clinically validated diagnostic imaging system." />
      <DataTable
        data={docs as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Doc ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'patientName', header: 'Patient' },
          { accessorKey: 'title', header: 'Title' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'fileName', header: 'File' },
          { accessorKey: 'recordedDate', header: 'Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.recordedDate))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Patient Documents — Demo"
        exportFilename="poeage-dental-documents"
      />
    </div>
  );
};

// Prescriptions
export const PrescriptionsPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [list, patients, dentists] = await Promise.all([db.prescriptions.toArray(), db.patients.toArray(), db.dentists.toArray()]);
    const pm = new Map(patients.map((p) => [p.id, p.fullName]));
    const dm = new Map(dentists.map((d) => [d.id, d.name]));
    return list.map((r) => ({ ...r, patientName: pm.get(r.patientId) || 'Unknown', dentistName: dm.get(r.dentistId) || 'Unknown', itemCount: r.items.length }));
  }, []) ?? [];

  const handlePrint = async (r: (typeof data)[number]) => {
    await generateDocumentPDF(
      {
        title: 'Demo Prescription Record',
        referenceNumber: r.referenceNumber,
        metaRows: [
          { label: 'Patient', value: r.patientName },
          { label: 'Dentist', value: r.dentistName },
          { label: 'Date', value: formatDateDisplay(r.date) },
          { label: 'Status', value: r.status },
        ],
        columns: [
          { header: 'Placeholder Item', dataKey: 'name' },
          { header: 'Strength', dataKey: 'strength' },
          { header: 'Instruction', dataKey: 'inst' },
          { header: 'Duration', dataKey: 'dur' },
        ],
        rows: r.items.map((it) => ({ name: it.medicineName, strength: it.strength, inst: it.instruction, dur: it.duration })),
        watermark: BRANDING.prescriptionWatermark,
      },
      `demo-rx-${r.referenceNumber}`
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Prescription Documentation (Demo)" description={BRANDING.prescriptionWatermark} />
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Rx ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'patientName', header: 'Patient' },
          { accessorKey: 'dentistName', header: 'Dentist' },
          { accessorKey: 'date', header: 'Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.date))}</span> },
          { accessorKey: 'itemCount', header: 'Items' },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
          {
            id: 'print',
            header: 'Print',
            cell: ({ row }) => (
              <Button size="xs" variant="outline" onClick={() => handlePrint(row.original as (typeof data)[number])}><Printer className="h-3 w-3" /> PDF</Button>
            ),
          },
        ]}
        exportTitle="Demo Prescriptions"
        exportFilename="poeage-dental-prescriptions"
      />
    </div>
  );
};

// Dentists & Specialists
export const DentistsPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [dentists, branches, appts] = await Promise.all([db.dentists.toArray(), db.branches.toArray(), db.appointments.where('date').equals(todayISO()).toArray()]);
    const bm = new Map(branches.map((b) => [b.id, b.city]));
    return dentists.map((d) => ({
      ...d,
      branchCity: bm.get(d.branchId) || '—',
      todayCount: appts.filter((a) => a.dentistId === d.id && a.status !== 'Cancelled').length,
    }));
  }, []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Dentists & Specialists" description="Fictional practitioner profiles, specializations, working hours, and consultation fees." />
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'name', header: 'Dentist Name', cell: ({ row }) => <div><div className="font-semibold text-xs">{String(row.original.name)}</div><div className="text-[10.5px] text-text-muted">{String(row.original.qualification)}</div></div> },
          { accessorKey: 'specialization', header: 'Specialization' },
          { accessorKey: 'branchCity', header: 'Branch' },
          { accessorKey: 'consultationFeePaise', header: 'Consult Fee', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold">{formatINR(Number(row.original.consultationFeePaise))}</span> },
          { accessorKey: 'todayCount', header: "Today's Appts", cell: ({ row }) => <span className="tabular-nums text-xs font-bold text-primary">{String(row.original.todayCount)}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Dentists & Specialists — Demo"
        exportFilename="poeage-dental-dentists"
      />
    </div>
  );
};

// Dental Chairs
export const ChairsPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [chairs, branches] = await Promise.all([db.chairs.toArray(), db.branches.toArray()]);
    const bm = new Map(branches.map((b) => [b.id, b.name]));
    return chairs.map((c) => ({ ...c, branchName: bm.get(c.branchId) || '—' }));
  }, []) ?? [];

  const updateStatus = async (id: string, status: ChairStatus) => {
    await db.chairs.update(id, { status, updatedAt: nowISO() });
    await logActivity('Dental Chairs', 'Status Change', `Set chair status to ${status}`);
    toast.success(`Chair status updated to ${status}.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Dental Chair & Resource Management" description="Visual chair occupancy layout. Turnover status is an administrative record only." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {data.map((c) => (
          <Card key={c.id}>
            <CardHeader className="py-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><Armchair className="h-4 w-4" /></div>
                <div>
                  <CardTitle className="text-sm">{c.name}</CardTitle>
                  <div className="text-[11px] text-text-muted">{c.code} • {c.room}</div>
                </div>
              </div>
              <StatusBadge status={c.status} />
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="text-text-secondary">{c.branchName}</div>
              <div className="flex flex-wrap gap-1">{c.specialistCategories.map((sc) => <Badge key={sc} tone="neutral" className="text-[10px]">{sc}</Badge>)}</div>
              <div>
                <Label>Update Status</Label>
                <NativeSelect value={c.status} onChange={(e) => updateStatus(c.id, e.target.value as ChairStatus)}>
                  {(['Available', 'Reserved', 'Occupied', 'Turnover Pending', 'Under Maintenance', 'Inactive'] as ChairStatus[]).map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </NativeSelect>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

// Procedure Catalogue
export const ProceduresPage: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', category: 'General Dentistry', price: '1000', duration: '30' });
  const procs = useLiveQuery(() => db.procedures.toArray(), []) ?? [];

  const handleAdd = async () => {
    if (!form.code || !form.name) return;
    const ts = nowISO();
    await db.procedures.add({
      id: generateId(),
      referenceNumber: `SVC-${String(procs.length + 1).padStart(3, '0')}`,
      code: form.code,
      name: form.name,
      category: form.category,
      description: 'Demonstration catalogue entry.',
      pricePaise: rupeesToPaise(Number(form.price)),
      durationMinutes: Number(form.duration),
      taxRatePercent: 0,
      specialistCategory: form.category,
      branchScope: 'all',
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    });
    toast.success('Added service to catalogue.');
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Dental Procedure & Service Catalogue" description="Illustrative demonstration pricing used for planning, estimates, and billing snapshots." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Service</Button>} />
      <DataTable
        data={procs as unknown as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'code', header: 'Code', cell: ({ row }) => <span className="font-mono text-xs font-semibold text-primary">{String(row.original.code)}</span> },
          { accessorKey: 'name', header: 'Procedure Name' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'pricePaise', header: 'Demo Price', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold">{formatINR(Number(row.original.pricePaise))}</span> },
          { accessorKey: 'durationMinutes', header: 'Duration', cell: ({ row }) => <span className="tabular-nums text-xs">{String(row.original.durationMinutes)} min</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Procedure Catalogue — Demo"
        exportFilename="poeage-dental-procedures"
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Procedure / Service</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div><Label>Code</Label><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="GEN-099" /></div>
            <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Price (₹)</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
              <div><Label>Duration (min)</Label><Input type="number" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></div>
            </div>
          </DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleAdd}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Dental Laboratory Cases
export const DentalLabPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [cases, patients, dentists, labs] = await Promise.all([db.labCases.toArray(), db.patients.toArray(), db.dentists.toArray(), db.dentalLabs.toArray()]);
    const pm = new Map(patients.map((p) => [p.id, p.fullName]));
    const dm = new Map(dentists.map((d) => [d.id, d.name]));
    const lm = new Map(labs.map((l) => [l.id, l.name]));
    return cases.map((c) => ({ ...c, patientName: pm.get(c.patientId) || 'Unknown', dentistName: dm.get(c.dentistId) || 'Unknown', labName: lm.get(c.labId) || 'Unknown' }));
  }, []) ?? [];

  const advanceStatus = async (id: string, status: LabCaseStatus) => {
    await db.labCases.update(id, {
      status,
      receivedDate: status === 'Received' ? todayISO() : undefined,
      updatedAt: nowISO(),
    });
    await logActivity('Dental Lab', 'Status Update', `Updated lab case status to ${status}`);
    toast.success(`Lab case marked ${status}.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Dental Laboratory Cases" description="Local tracking of external lab partners, delivery timelines, and prosthetic case statuses." />
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Case ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'patientName', header: 'Patient' },
          { accessorKey: 'labName', header: 'Lab Partner' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'toothNumber', header: 'FDI', cell: ({ row }) => <span className="font-mono text-xs">{String(row.original.toothNumber || '—')}</span> },
          { accessorKey: 'expectedDeliveryDate', header: 'Expected', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.expectedDeliveryDate))}</span> },
          { accessorKey: 'labCostPaise', header: 'Cost', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold">{formatINR(Number(row.original.labCostPaise))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
          {
            id: 'actions',
            header: 'Action',
            cell: ({ row }) =>
              row.original.status !== 'Received' && row.original.status !== 'Administratively Closed' ? (
                <Button size="xs" variant="outline" onClick={() => advanceStatus(String(row.original.id), 'Received')}>
                  <CheckCircle2 className="h-3 w-3 text-success" /> Mark Received
                </Button>
              ) : null,
          },
        ]}
        exportTitle="Dental Lab Cases — Demo"
        exportFilename="poeage-dental-lab-cases"
      />
    </div>
  );
};

// Sterilization Records
export const SterilizationPage: React.FC = () => {
  const records = useLiveQuery(() => db.sterilizationRecords.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Sterilization & Instrument Records" description="Administrative log documentation only — does not certify clinical sterilization or safety." />
      <DataTable
        data={records as unknown as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Record ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'instrumentSet', header: 'Instrument Set' },
          { accessorKey: 'equipmentReference', header: 'Equipment' },
          { accessorKey: 'cycleReference', header: 'Cycle Ref' },
          { accessorKey: 'operator', header: 'Operator' },
          { accessorKey: 'status', header: 'Documentation Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Sterilization Logs — Demo"
        exportFilename="poeage-dental-sterilization"
      />
    </div>
  );
};

// Equipment & Maintenance
export const EquipmentPage: React.FC = () => {
  const list = useLiveQuery(() => db.equipment.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Equipment & Maintenance" description="Asset register and scheduled administrative service history." />
      <DataTable
        data={list as unknown as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Asset ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'name', header: 'Equipment Name' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'location', header: 'Location' },
          { accessorKey: 'nextServiceDate', header: 'Next Service', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.nextServiceDate))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
          {
            id: 'act',
            header: 'Action',
            cell: ({ row }) =>
              row.original.status === 'Under Maintenance' ? (
                <Button size="xs" variant="outline" onClick={async () => { await db.equipment.update(String(row.original.id), { status: 'Available', updatedAt: nowISO() }); toast.success('Marked Available.'); }}>
                  <Wrench className="h-3 w-3" /> Complete Service
                </Button>
              ) : null,
          },
        ]}
        exportTitle="Equipment Register — Demo"
        exportFilename="poeage-dental-equipment"
      />
    </div>
  );
};

// Follow-up & Recall
export const FollowUpsPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [list, patients, dentists] = await Promise.all([db.followUps.toArray(), db.patients.toArray(), db.dentists.toArray()]);
    const pm = new Map(patients.map((p) => [p.id, p.fullName]));
    const dm = new Map(dentists.map((d) => [d.id, d.name]));
    return list.sort((a, b) => a.dueDate.localeCompare(b.dueDate)).map((f) => ({ ...f, patientName: pm.get(f.patientId) || 'Unknown', dentistName: dm.get(f.dentistId) || 'Unknown' }));
  }, []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Follow-up & Recall Management" description="Manually scheduled follow-ups and local reminders. No automated SMS/WhatsApp is sent." />
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Follow-up ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'patientName', header: 'Patient' },
          { accessorKey: 'dentistName', header: 'Dentist' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.dueDate))}</span> },
          { accessorKey: 'contactStatus', header: 'Contact' },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
          {
            id: 'done',
            header: 'Action',
            cell: ({ row }) =>
              row.original.status !== 'Completed' ? (
                <Button size="xs" variant="outline" onClick={async () => { await db.followUps.update(String(row.original.id), { status: 'Completed', contactStatus: 'Confirmed', updatedAt: nowISO() }); toast.success('Follow-up marked Completed.'); }}>
                  Complete
                </Button>
              ) : null,
          },
        ]}
        exportTitle="Follow-up Register — Demo"
        exportFilename="poeage-dental-follow-ups"
      />
    </div>
  );
};
