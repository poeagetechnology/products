import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Printer } from 'lucide-react';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import type { Prescription } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { PrintDocumentDialog } from '@/components/printing/PrintDocumentDialog';

export const PrescriptionsPage: React.FC = () => {
  const { selectedBranchId } = useAppContext();
  const [printRx, setPrintRx] = useState<Prescription | null>(null);

  const data = useLiveQuery(async () => {
    const [prescriptions, patients, doctors] = await Promise.all([
      db.prescriptions.toArray(),
      db.patients.toArray(),
      db.doctors.toArray(),
    ]);
    return { prescriptions, patients, doctors };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const doctorMap = new Map(data.doctors.map((d) => [d.id, d]));

  const rows = data.prescriptions
    .filter((r) => selectedBranchId === 'all' || r.branchId === selectedBranchId)
    .sort((a, b) => b.prescriptionDate.localeCompare(a.prescriptionDate));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Prescription Record Management (Demo Only)"
        description="Fictional prescription documentation linked to OPD encounters and pharmacy dispensing queues. No dosage recommendations."
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Rx #</th>
                <th className="py-2 text-left">Patient</th>
                <th className="py-2 text-left">Doctor</th>
                <th className="py-2 text-left">Date</th>
                <th className="py-2 text-left">Items</th>
                <th className="py-2 text-left">Status</th>
                <th className="py-2 text-left">Print</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((rx) => (
                <tr key={rx.id}>
                  <td className="py-2 font-mono font-semibold">{rx.referenceNumber}</td>
                  <td className="py-2 font-medium">{patientMap.get(rx.patientId)?.fullName ?? rx.patientId}</td>
                  <td className="py-2">{doctorMap.get(rx.doctorId)?.name ?? '—'}</td>
                  <td className="py-2 tabular-nums">{rx.prescriptionDate}</td>
                  <td className="py-2">{rx.items.map((i) => `${i.medicineName} (${i.quantity})`).join(', ')}</td>
                  <td className="py-2"><StatusBadge status={rx.status} /></td>
                  <td className="py-2">
                    <Button size="sm" variant="ghost" onClick={() => setPrintRx(rx)}>
                      <Printer className="h-3.5 w-3.5" /> Print
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {printRx && (
        <PrintDocumentDialog
          open={Boolean(printRx)}
          onOpenChange={(o) => !o && setPrintRx(null)}
          title="Demonstration Prescription Record"
          referenceNumber={printRx.referenceNumber}
          watermarkText="DEMONSTRATION — NOT A VALID MEDICAL PRESCRIPTION"
        >
          <div className="space-y-3 text-xs">
            <p><strong>Patient:</strong> {patientMap.get(printRx.patientId)?.fullName}</p>
            <p><strong>Doctor:</strong> {doctorMap.get(printRx.doctorId)?.name}</p>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 p-2 text-left">Fictional Medicine</th>
                  <th className="border border-slate-300 p-2 text-left">Dosage Placeholder</th>
                  <th className="border border-slate-300 p-2 text-right">Qty</th>
                </tr>
              </thead>
              <tbody>
                {printRx.items.map((it) => (
                  <tr key={it.id}>
                    <td className="border border-slate-300 p-2">{it.medicineName}</td>
                    <td className="border border-slate-300 p-2">{it.dosageText} • {it.durationText}</td>
                    <td className="border border-slate-300 p-2 text-right">{it.quantity}</td>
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
