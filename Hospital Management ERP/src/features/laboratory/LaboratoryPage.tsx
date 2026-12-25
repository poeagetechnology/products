import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, FlaskConical, Plus, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import {
  createLabRequest,
  finalizeLabRequest,
  recordLabItemResult,
} from '@/domain/services/diagnosticsService';
import type { LabRequest, LabRequestItem } from '@/types/models';
import { DataTable } from '@/components/data-table/DataTable';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { PrintDocumentDialog } from '@/components/printing/PrintDocumentDialog';
import { formatINR } from '@/utils/money';

export const LaboratoryPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();

  const [tab, setTab] = useState<'requests' | 'catalogue'>('requests');
  const [newOpen, setNewOpen] = useState(searchParams.get('action') === 'new');
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);
  const [priority, setPriority] = useState<'Routine' | 'Priority'>('Routine');

  const [activeRequest, setActiveRequest] = useState<LabRequest | null>(null);
  const [resultDrafts, setResultDrafts] = useState<Record<string, { value: string; units: string; notes: string }>>({});
  const [printReq, setPrintReq] = useState<LabRequest | null>(null);

  const data = useLiveQuery(async () => {
    const [labRequests, labRequestItems, labTests, patients, doctors] = await Promise.all([
      db.labRequests.toArray(),
      db.labRequestItems.toArray(),
      db.labTests.toArray(),
      db.patients.filter((p) => p.status === 'Active').toArray(),
      db.doctors.filter((d) => d.status === 'Active').toArray(),
    ]);
    return { labRequests, labRequestItems, labTests, patients, doctors };
  }, []);

  if (!data) return <LoadingSkeleton rows={6} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const doctorMap = new Map(data.doctors.map((d) => [d.id, d]));

  const rows = data.labRequests
    .filter((r) => selectedBranchId === 'all' || r.branchId === selectedBranchId)
    .sort((a, b) => b.requestDate.localeCompare(a.requestDate));

  const openResultWorkspace = (req: LabRequest) => {
    const items = data.labRequestItems.filter((i) => i.labRequestId === req.id);
    const drafts: Record<string, { value: string; units: string; notes: string }> = {};
    for (const it of items) {
      drafts[it.id] = {
        value: it.resultText ?? '',
        units: it.unitsText ?? '',
        notes: it.resultNotes ?? '',
      };
    }
    setResultDrafts(drafts);
    setActiveRequest(req);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !doctorId || selectedTestIds.length === 0) {
      toast.error('Select patient, requesting doctor, and at least one test.');
      return;
    }
    try {
      const lr = await createLabRequest(
        {
          patientId,
          doctorId,
          branchId: effectiveBranchId,
          labTestIds: selectedTestIds,
          priorityLabel: priority,
          createInvoiceIfMissing: true,
        },
        actor
      );
      toast.success(`Created lab request ${lr.referenceNumber} (${lr.sampleId}) and draft invoice.`);
      setNewOpen(false);
      setSelectedTestIds([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create lab request');
    }
  };

  const columns: ColumnDef<LabRequest, unknown>[] = [
    { accessorKey: 'referenceNumber', header: 'Lab Request ID', cell: ({ row }) => <span className="font-mono text-xs font-semibold">{row.original.referenceNumber}</span> },
    { accessorKey: 'sampleId', header: 'Sample ID', cell: ({ row }) => <span className="font-mono text-xs">{row.original.sampleId}</span> },
    { id: 'patient', header: 'Patient', accessorFn: (r) => patientMap.get(r.patientId)?.fullName ?? r.patientId },
    { id: 'doctor', header: 'Requesting Doctor', accessorFn: (r) => doctorMap.get(r.doctorId)?.name ?? '—' },
    {
      id: 'tests',
      header: 'Tests',
      cell: ({ row }) => {
        const items = data.labRequestItems.filter((i) => i.labRequestId === row.original.id);
        return <span className="text-xs">{items.map((i) => i.testName).join(', ')}</span>;
      },
    },
    { accessorKey: 'requestDate', header: 'Request Date', cell: ({ row }) => <span className="tabular-nums">{row.original.requestDate}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          {can('laboratory', 'edit') && (
            <Button size="sm" variant="outline" onClick={() => openResultWorkspace(row.original)}>
              <FlaskConical className="h-3.5 w-3.5" /> Process / Results
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => setPrintReq(row.original)}>
            <Printer className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  const activeItems: LabRequestItem[] = activeRequest
    ? data.labRequestItems.filter((i) => i.labRequestId === activeRequest.id)
    : [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Laboratory Administration"
        description="Sample tracking, manual demonstration result entry, and printable non-clinical lab reports. No automated medical interpretations."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setTab(tab === 'requests' ? 'catalogue' : 'requests')}>
              {tab === 'requests' ? `Test Catalogue (${data.labTests.length})` : 'Lab Requests'}
            </Button>
            {can('laboratory', 'create') && (
              <Button size="sm" onClick={() => setNewOpen(true)}>
                <Plus className="h-4 w-4" /> New Lab Request
              </Button>
            )}
          </div>
        }
      />

      {tab === 'requests' ? (
        <DataTable data={rows} columns={columns} searchPlaceholder="Search LAB #, Sample ID, patient..." />
      ) : (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Code</th><th className="py-2 text-left">Test Name</th><th className="py-2 text-left">Category</th><th className="py-2 text-left">Sample</th><th className="py-2 text-right">Price</th><th className="py-2 text-right">TAT</th></tr></thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {data.labTests.map((t) => (
                  <tr key={t.id}><td className="py-2 font-mono">{t.code}</td><td className="py-2 font-medium">{t.name}</td><td className="py-2">{t.category}</td><td className="py-2">{t.sampleType}</td><td className="py-2 text-right">{formatINR(t.pricePaise)}</td><td className="py-2 text-right">{t.turnaroundHours}h</td></tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* New Lab Request Modal */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="md">
          <DialogHeader><DialogTitle>New Laboratory Request</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label required>Patient</Label>
                <Select value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
                  <option value="">Select patient...</option>
                  {data.patients.map((p) => <option key={p.id} value={p.id}>{p.fullName} ({p.referenceNumber})</option>)}
                </Select>
              </div>
              <div>
                <Label required>Requesting Doctor</Label>
                <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
                  <option value="">Select doctor...</option>
                  {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </Select>
              </div>
            </div>
            <div>
              <Label>Priority Label</Label>
              <Select value={priority} onChange={(e) => setPriority(e.target.value as 'Routine' | 'Priority')}>
                <option value="Routine">Routine</option>
                <option value="Priority">Priority</option>
              </Select>
            </div>
            <div>
              <Label required>Select Demonstration Tests ({selectedTestIds.length} selected)</Label>
              <div className="max-h-52 overflow-y-auto border border-border rounded-lg p-2 space-y-1">
                {data.labTests.map((t) => (
                  <label key={t.id} className="flex items-center justify-between text-xs p-1 rounded hover:bg-surface cursor-pointer">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedTestIds.includes(t.id)}
                        onChange={(e) =>
                          setSelectedTestIds((prev) =>
                            e.target.checked ? [...prev, t.id] : prev.filter((x) => x !== t.id)
                          )
                        }
                      />
                      <span>{t.name}</span>
                    </span>
                    <span className="tabular-nums">{formatINR(t.pricePaise)}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Submit Lab Request</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Result Entry & Review Modal */}
      <Dialog open={Boolean(activeRequest)} onOpenChange={(o) => !o && setActiveRequest(null)}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>Lab Processing & Result Entry: {activeRequest?.referenceNumber}</DialogTitle>
          </DialogHeader>
          {activeRequest && (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface p-2.5">
                <span>Sample: <strong>{activeRequest.sampleId}</strong> • Status: <StatusBadge status={activeRequest.status} /></span>
                <div className="flex gap-1.5">
                  {(['Sample Recorded', 'Processing'] as const).map((st) => (
                    <Button
                      key={st}
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await db.labRequests.update(activeRequest.id, { status: st });
                        setActiveRequest({ ...activeRequest, status: st });
                        toast.success(`Updated status to ${st}`);
                      }}
                    >
                      Mark {st}
                    </Button>
                  ))}
                </div>
              </div>

              {activeItems.map((it) => {
                const draft = resultDrafts[it.id] ?? { value: '', units: '', notes: '' };
                return (
                  <div key={it.id} className="rounded-lg border border-border p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{it.testName}</span>
                      <StatusBadge status={it.status} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <Label>Manual Demo Result</Label>
                        <Input
                          value={draft.value}
                          onChange={(e) =>
                            setResultDrafts((prev) => ({ ...prev, [it.id]: { ...draft, value: e.target.value } }))
                          }
                        />
                      </div>
                      <div>
                        <Label>Units Text</Label>
                        <Input
                          value={draft.units}
                          onChange={(e) =>
                            setResultDrafts((prev) => ({ ...prev, [it.id]: { ...draft, units: e.target.value } }))
                          }
                        />
                      </div>
                      <div>
                        <Label>Notes (Non-clinical)</Label>
                        <Input
                          value={draft.notes}
                          onChange={(e) =>
                            setResultDrafts((prev) => ({ ...prev, [it.id]: { ...draft, notes: e.target.value } }))
                          }
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await recordLabItemResult(it.id, draft.value, draft.units, draft.notes, actor);
                          toast.success(`Saved draft result for ${it.testName}`);
                        }}
                      >
                        Save Draft Result
                      </Button>
                    </div>
                  </div>
                );
              })}

              <div className="flex justify-end gap-2 border-t pt-3">
                <Button variant="outline" size="sm" onClick={() => setActiveRequest(null)}>Close</Button>
                <Button
                  size="sm"
                  onClick={async () => {
                    await finalizeLabRequest(activeRequest.id, actor);
                    toast.success(`Completed lab report ${activeRequest.referenceNumber}`);
                    setActiveRequest(null);
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Review & Complete Report
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {printReq && (
        <PrintDocumentDialog
          open={Boolean(printReq)}
          onOpenChange={(o) => !o && setPrintReq(null)}
          title="Demonstration Laboratory Report"
          referenceNumber={printReq.referenceNumber}
          watermarkText="DEMONSTRATION LAB REPORT — FICTIONAL DATA — NOT FOR CLINICAL DIAGNOSIS"
        >
          <div className="space-y-3 text-xs">
            <p><strong>Patient:</strong> {patientMap.get(printReq.patientId)?.fullName}</p>
            <p><strong>Sample ID:</strong> {printReq.sampleId} • <strong>Request Date:</strong> {printReq.requestDate}</p>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead><tr className="bg-slate-100"><th className="border p-2 text-left">Test</th><th className="border p-2 text-left">Entered Demo Result</th><th className="border p-2 text-left">Units</th><th className="border p-2 text-left">Notes</th></tr></thead>
              <tbody>
                {data.labRequestItems
                  .filter((i) => i.labRequestId === printReq.id)
                  .map((i) => (
                    <tr key={i.id}>
                      <td className="border p-2">{i.testName}</td>
                      <td className="border p-2">{i.resultText || 'Pending'}</td>
                      <td className="border p-2">{i.unitsText || '—'}</td>
                      <td className="border p-2">{i.resultNotes || '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </PrintDocumentDialog>
      )}
    </div>
  );
};
