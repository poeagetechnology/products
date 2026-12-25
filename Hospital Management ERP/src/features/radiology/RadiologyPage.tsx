import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { createImagingRequest } from '@/domain/services/diagnosticsService';
import { useAppContext } from '@/hooks/useAppContext';
import type { ImagingRequest } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { PrintDocumentDialog } from '@/components/printing/PrintDocumentDialog';

export const RadiologyPage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const [newOpen, setNewOpen] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [serviceId, setServiceId] = useState('');

  const [reportTarget, setReportTarget] = useState<ImagingRequest | null>(null);
  const [reportText, setReportText] = useState('');
  const [printTarget, setPrintTarget] = useState<ImagingRequest | null>(null);

  const data = useLiveQuery(async () => {
    const [requests, services, patients, doctors] = await Promise.all([
      db.imagingRequests.toArray(),
      db.imagingServices.toArray(),
      db.patients.filter((p) => p.status === 'Active').toArray(),
      db.doctors.filter((d) => d.status === 'Active').toArray(),
    ]);
    return { requests, services, patients, doctors };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p.fullName]));
  const rows = data.requests.filter(
    (r) => selectedBranchId === 'all' || r.branchId === selectedBranchId
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !doctorId || !serviceId) return;
    const req = await createImagingRequest(
      { patientId, doctorId, imagingServiceId: serviceId, branchId: effectiveBranchId },
      actor
    );
    toast.success(`Created imaging request ${req.referenceNumber}`);
    setNewOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Radiology & Imaging Administration"
        description="Imaging requests, scheduling, and manually entered demonstration report text. No image interpretation or automated diagnostics."
        actions={
          can('radiology', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> New Imaging Request
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Request ID</th>
                <th className="py-2 text-left">Patient</th>
                <th className="py-2 text-left">Service</th>
                <th className="py-2 text-left">Category</th>
                <th className="py-2 text-left">Technician</th>
                <th className="py-2 text-left">Status</th>
                <th className="py-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-2 font-mono">{r.referenceNumber}</td>
                  <td className="py-2 font-medium">{patientMap.get(r.patientId) ?? r.patientId}</td>
                  <td className="py-2">{r.serviceName}</td>
                  <td className="py-2">{r.imagingCategory}</td>
                  <td className="py-2">{r.assignedTechnician ?? 'Unassigned'}</td>
                  <td className="py-2"><StatusBadge status={r.status} /></td>
                  <td className="py-2 flex gap-1">
                    {can('radiology', 'edit') && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setReportTarget(r);
                          setReportText(r.reportText ?? '');
                        }}
                      >
                        Enter Report
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setPrintTarget(r)}>
                      <Printer className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>New Imaging Request</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <Label required>Patient</Label>
              <Select value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
                <option value="">Select patient...</option>
                {data.patients.map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}
              </Select>
            </div>
            <div>
              <Label required>Requesting Doctor</Label>
              <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
                <option value="">Select doctor...</option>
                {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
            <div>
              <Label required>Imaging Service</Label>
              <Select value={serviceId} onChange={(e) => setServiceId(e.target.value)} required>
                <option value="">Select service...</option>
                {data.services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.category})</option>)}
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Create Request</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(reportTarget)} onOpenChange={(o) => !o && setReportTarget(null)}>
        <DialogContent size="md">
          <DialogHeader><DialogTitle>Manual Imaging Report Entry: {reportTarget?.referenceNumber}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Textarea
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              placeholder="Manually enter fictional administrative imaging report text..."
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setReportTarget(null)}>Cancel</Button>
              <Button
                size="sm"
                onClick={async () => {
                  if (!reportTarget) return;
                  await db.imagingRequests.update(reportTarget.id, {
                    reportText,
                    reportedBy: actor.name,
                    reportedAt: new Date().toISOString(),
                    status: 'Completed',
                  });
                  toast.success(`Completed imaging report ${reportTarget.referenceNumber}`);
                  setReportTarget(null);
                }}
              >
                Save & Complete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {printTarget && (
        <PrintDocumentDialog
          open={Boolean(printTarget)}
          onOpenChange={(o) => !o && setPrintTarget(null)}
          title="Demonstration Imaging Report"
          referenceNumber={printTarget.referenceNumber}
          watermarkText="DEMONSTRATION IMAGING REPORT — NOT VALID FOR CLINICAL DIAGNOSIS"
        >
          <div className="space-y-2 text-xs">
            <p><strong>Patient:</strong> {patientMap.get(printTarget.patientId)}</p>
            <p><strong>Service:</strong> {printTarget.serviceName} ({printTarget.imagingCategory})</p>
            <div className="border-t pt-2">
              <p className="font-semibold">Report Text (Manual Entry):</p>
              <p>{printTarget.reportText || 'Pending'}</p>
            </div>
          </div>
        </PrintDocumentDialog>
      )}
    </div>
  );
};
