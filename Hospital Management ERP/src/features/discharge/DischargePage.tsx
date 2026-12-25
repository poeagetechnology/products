import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Printer } from 'lucide-react';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import type { DischargeRecord } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { PrintDocumentDialog } from '@/components/printing/PrintDocumentDialog';
import { formatINR } from '@/utils/money';

export const DischargePage: React.FC = () => {
  const { selectedBranchId } = useAppContext();
  const navigate = useNavigate();
  const [printRec, setPrintRec] = useState<DischargeRecord | null>(null);

  const data = useLiveQuery(async () => {
    const [admissions, discharges, patients, doctors, wards, invoices] = await Promise.all([
      db.admissions.toArray(),
      db.dischargeRecords.toArray(),
      db.patients.toArray(),
      db.doctors.toArray(),
      db.wards.toArray(),
      db.invoices.toArray(),
    ]);
    return { admissions, discharges, patients, doctors, wards, invoices };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const doctorMap = new Map(data.doctors.map((d) => [d.id, d]));
  const wardMap = new Map(data.wards.map((w) => [w.id, w.name]));
  const invMap = new Map(data.invoices.map((i) => [i.id, i]));

  const plannedOrActive = data.admissions.filter(
    (a) =>
      (selectedBranchId === 'all' || a.branchId === selectedBranchId) &&
      (a.status === 'Discharge Planned' || a.status === 'Admitted')
  );
  const completedDischarges = data.discharges
    .filter((d) => selectedBranchId === 'all' || d.branchId === selectedBranchId)
    .sort((a, b) => b.dischargeDateTime.localeCompare(a.dischargeDateTime));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Discharge Management"
        description="Coordinate planned discharges, room-charge finalization, bed cleaning release, and printable demonstration discharge summaries."
      />

      <Card>
        <CardHeader>
          <CardTitle>Active & Planned Discharges ({plannedOrActive.length})</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Admission #</th>
                <th className="py-2 text-left">Patient</th>
                <th className="py-2 text-left">Consultant</th>
                <th className="py-2 text-left">Ward</th>
                <th className="py-2 text-left">Status</th>
                <th className="py-2 text-left">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {plannedOrActive.slice(0, 12).map((a) => (
                <tr key={a.id}>
                  <td className="py-2 font-mono">{a.referenceNumber}</td>
                  <td className="py-2 font-medium">{patientMap.get(a.patientId)?.fullName}</td>
                  <td className="py-2">{doctorMap.get(a.doctorId)?.name}</td>
                  <td className="py-2">{wardMap.get(a.wardId)}</td>
                  <td className="py-2"><StatusBadge status={a.status} /></td>
                  <td className="py-2">
                    <Button size="sm" onClick={() => navigate(`/admissions/${a.id}`)}>
                      Discharge Workspace
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Completed Discharges ({completedDischarges.length})</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Discharge ID</th>
                <th className="py-2 text-left">Patient</th>
                <th className="py-2 text-left">Ward</th>
                <th className="py-2 text-left">Discharged On</th>
                <th className="py-2 text-right">LOS</th>
                <th className="py-2 text-left">Billing</th>
                <th className="py-2 text-left">Print</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {completedDischarges.map((d) => {
                const inv = d.invoiceId ? invMap.get(d.invoiceId) : undefined;
                return (
                  <tr key={d.id}>
                    <td className="py-2 font-mono">{d.referenceNumber}</td>
                    <td className="py-2 font-medium">
                      <Link to={`/patients/${d.patientId}`} className="text-primary hover:underline">
                        {patientMap.get(d.patientId)?.fullName}
                      </Link>
                    </td>
                    <td className="py-2">{wardMap.get(d.wardId)}</td>
                    <td className="py-2">{d.dischargeDateTime.slice(0, 10)}</td>
                    <td className="py-2 text-right">{d.lengthOfStayDays} d</td>
                    <td className="py-2">
                      {inv ? (
                        <Link to={`/billing/${inv.id}`} className="text-primary hover:underline">
                          {inv.status} ({formatINR(inv.balancePaise)} due)
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-2">
                      <Button size="sm" variant="ghost" onClick={() => setPrintRec(d)}>
                        <Printer className="h-3.5 w-3.5" /> Summary
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {printRec && (
        <PrintDocumentDialog
          open={Boolean(printRec)}
          onOpenChange={(o) => !o && setPrintRec(null)}
          title="Demonstration Discharge Summary"
          referenceNumber={printRec.referenceNumber}
          watermarkText="DEMONSTRATION DISCHARGE RECORD — FICTIONAL DATA — NOT VALID FOR CLINICAL USE"
        >
          <div className="space-y-3 text-xs">
            <p><strong>Patient:</strong> {patientMap.get(printRec.patientId)?.fullName}</p>
            <p><strong>Consultant:</strong> {doctorMap.get(printRec.doctorId)?.name}</p>
            <p><strong>Ward:</strong> {wardMap.get(printRec.wardId)} • Length of Stay: {printRec.lengthOfStayDays} day(s)</p>
            <div className="border-t pt-2">
              <p className="font-semibold">Discharge Summary (Manually Entered Demo Text):</p>
              <p>{printRec.dischargeSummaryText}</p>
            </div>
            <div>
              <p className="font-semibold">Follow-up Plan:</p>
              <p>{printRec.followUpDocumentation}</p>
            </div>
          </div>
        </PrintDocumentDialog>
      )}
    </div>
  );
};
