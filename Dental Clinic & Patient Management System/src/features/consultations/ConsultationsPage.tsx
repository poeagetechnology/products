import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus, ScanLine } from 'lucide-react';
import { db } from '@/database/db';
import { formatDateDisplay, nowISO, todayISO } from '@/utils/date';
import { generateId } from '@/utils/id';
import { logActivity, nextReference } from '@/domain/services';
import { DataTable } from '@/components/data-table/DataTable';
import {
  Button, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle,
  Input, Label, NativeSelect, PageHeader, StatusBadge, Textarea,
} from '@/components/ui/primitives';
import { toast } from 'sonner';
import type { Consultation } from '@/types/models';

export const ConsultationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Consultation | null>(null);
  const [form, setForm] = useState({ patientId: '', dentistId: '', reportedConcern: '', clinicalNotes: '', visitType: 'Initial Consultation' });

  const data = useLiveQuery(async () => {
    const [consultations, patients, dentists] = await Promise.all([
      db.consultations.toArray(),
      db.patients.toArray(),
      db.dentists.toArray(),
    ]);
    return { consultations, patients, dentists };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const patMap = new Map(data.patients.map((p) => [p.id, p.fullName]));
    const denMap = new Map(data.dentists.map((d) => [d.id, d.name]));
    return data.consultations
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate))
      .map((c) => ({
        ...c,
        patientName: patMap.get(c.patientId) || 'Unknown',
        dentistName: denMap.get(c.dentistId) || 'Unknown',
      }));
  }, [data]);

  const handleSaveNew = async () => {
    const pid = form.patientId || data?.patients[0]?.id;
    const did = form.dentistId || data?.dentists[0]?.id;
    if (!pid || !did) return;
    const den = data?.dentists.find((d) => d.id === did);
    const ref = await nextReference('consultation', 'CON', true);
    const ts = nowISO();
    await db.consultations.add({
      id: generateId(),
      referenceNumber: ref,
      branchId: den?.branchId || 'br-erode',
      patientId: pid,
      dentistId: did,
      visitDate: todayISO(),
      visitType: form.visitType,
      reportedConcern: form.reportedConcern || 'Routine review',
      historyNotes: '',
      examinationNotes: '',
      observations: '',
      clinicalNotes: form.clinicalNotes,
      consultationFeePaise: den?.consultationFeePaise ?? 30000,
      billingStatus: 'Unbilled',
      status: 'Consultation Recorded',
      createdAt: ts,
      updatedAt: ts,
    });
    await logActivity('Consultations', 'Create', `Created consultation ${ref}`, ref);
    toast.success(`Consultation ${ref} recorded.`);
    setOpen(false);
  };

  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'referenceNumber', header: 'Consultation ID', cell: ({ row }) => <span className="font-mono text-xs font-semibold text-primary">{row.original.referenceNumber}</span> },
    { accessorKey: 'patientName', header: 'Patient' },
    { accessorKey: 'dentistName', header: 'Dentist', cell: ({ row }) => <span className="text-xs">{row.original.dentistName}</span> },
    { accessorKey: 'visitType', header: 'Visit Type', cell: ({ row }) => <span className="text-xs">{row.original.visitType}</span> },
    { accessorKey: 'visitDate', header: 'Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDateDisplay(row.original.visitDate)}</span> },
    { accessorKey: 'billingStatus', header: 'Billing', cell: ({ row }) => <StatusBadge status={row.original.billingStatus} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Dental Consultations"
        description="Manually documented consultation encounters linked to appointments and patient profiles."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New Consultation</Button>}
      />
      <DataTable
        data={rows as Record<string, unknown>[]}
        columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
        searchPlaceholder="Search consultation ID, patient, dentist..."
        exportTitle="Consultation Register — Demo"
        exportFilename="poeage-dental-consultations"
        onRowClick={(r) => setSelected(r as unknown as Consultation)}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Consultation Record</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div><Label>Patient</Label><NativeSelect value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}>{(data?.patients || []).slice(0, 100).map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}</NativeSelect></div>
            <div><Label>Dentist</Label><NativeSelect value={form.dentistId} onChange={(e) => setForm({ ...form, dentistId: e.target.value })}>{(data?.dentists || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</NativeSelect></div>
            <div><Label>Visit Type</Label><Input value={form.visitType} onChange={(e) => setForm({ ...form, visitType: e.target.value })} /></div>
            <div><Label>Patient-Reported Concern</Label><Input value={form.reportedConcern} onChange={(e) => setForm({ ...form, reportedConcern: e.target.value })} /></div>
            <div><Label>Manually Entered Notes (Non-Clinical Demo)</Label><Textarea value={form.clinicalNotes} onChange={(e) => setForm({ ...form, clinicalNotes: e.target.value })} rows={3} /></div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveNew}>Save Consultation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Consultation {selected?.referenceNumber}</DialogTitle></DialogHeader>
          {selected && (
            <>
              <DialogBody className="space-y-3 text-xs">
                <div className="flex justify-between"><span className="text-text-muted">Status</span><StatusBadge status={selected.status} /></div>
                <div><span className="text-text-muted block">Reported Concern</span><strong>{selected.reportedConcern}</strong></div>
                <div><span className="text-text-muted block">Documentation Notes</span><p className="mt-0.5">{selected.clinicalNotes || selected.examinationNotes || 'None entered.'}</p></div>
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => navigate(`/dental-chart?patientId=${selected.patientId}`)}><ScanLine className="h-4 w-4" /> Dental Chart</Button>
                <Button onClick={() => navigate(`/treatment-plans?new=1&patientId=${selected.patientId}`)}>Create Treatment Plan</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
