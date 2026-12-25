import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import {
  approveInsuranceClaim,
  settleInsuranceClaim,
} from '@/domain/services/billingService';
import type { InsuranceClaim } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR, toPaise } from '@/utils/money';

export const InsurancePage: React.FC = () => {
  const { selectedBranchId, actor, can } = useAppContext();
  const [settleClaim, setSettleClaim] = useState<InsuranceClaim | null>(null);
  const [settleAmtRupees, setSettleAmtRupees] = useState('');
  const [settleRef, setSettleRef] = useState('SETTLE-DEMO-REF');

  const data = useLiveQuery(async () => {
    const [claims, providers, patients] = await Promise.all([
      db.insuranceClaims.toArray(),
      db.insuranceProviders.toArray(),
      db.patients.toArray(),
    ]);
    return { claims, providers, patients };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;
  const provMap = new Map(data.providers.map((p) => [p.id, p.name]));
  const patMap = new Map(data.patients.map((p) => [p.id, p.fullName]));
  const rows = data.claims.filter((c) => selectedBranchId === 'all' || c.branchId === selectedBranchId);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Insurance & TPA Administration (Simulated)"
        description="Track fictional claims, approvals, and settlements. Claim approval does NOT mark invoices paid until settlement is explicitly recorded."
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Claim ID</th>
                <th className="py-2 text-left">Patient</th>
                <th className="py-2 text-left">Fictional Insurer / TPA</th>
                <th className="py-2 text-right">Claimed</th>
                <th className="py-2 text-right">Approved</th>
                <th className="py-2 text-right">Settled</th>
                <th className="py-2 text-left">Status</th>
                <th className="py-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="py-2 font-mono">{c.referenceNumber}</td>
                  <td className="py-2 font-medium">{patMap.get(c.patientId) ?? c.patientId}</td>
                  <td className="py-2">{provMap.get(c.providerId) ?? '—'}</td>
                  <td className="py-2 text-right">{formatINR(c.claimedAmountPaise)}</td>
                  <td className="py-2 text-right">{formatINR(c.approvedAmountPaise)}</td>
                  <td className="py-2 text-right text-success font-semibold">{formatINR(c.settledAmountPaise)}</td>
                  <td className="py-2"><StatusBadge status={c.status} /></td>
                  <td className="py-2 flex gap-1">
                    {can('insurance', 'approve') &&
                      (c.status === 'Submitted — Demo' || c.status === 'Under Review') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            await approveInsuranceClaim(c.id, c.claimedAmountPaise, actor);
                            toast.success(`Approved ${c.referenceNumber}. Invoice unchanged until settlement.`);
                          }}
                        >
                          Approve
                        </Button>
                      )}
                    {can('insurance', 'edit') &&
                      (c.status === 'Approved' || c.status === 'Partially Approved') &&
                      c.settledAmountPaise < c.approvedAmountPaise && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSettleClaim(c);
                            setSettleAmtRupees(String((c.approvedAmountPaise - c.settledAmountPaise) / 100));
                          }}
                        >
                          Record Settlement
                        </Button>
                      )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(settleClaim)} onOpenChange={(o) => !o && setSettleClaim(null)}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Record Simulated Settlement: {settleClaim?.referenceNumber}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label required>Settlement Amount (INR)</Label><Input type="number" min="1" step="0.01" value={settleAmtRupees} onChange={(e) => setSettleAmtRupees(e.target.value)} /></div>
            <div><Label required>Settlement Reference</Label><Input value={settleRef} onChange={(e) => setSettleRef(e.target.value)} /></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setSettleClaim(null)}>Cancel</Button>
              <Button
                size="sm"
                onClick={async () => {
                  if (!settleClaim) return;
                  try {
                    await settleInsuranceClaim(
                      { claimId: settleClaim.id, amountPaise: toPaise(Number(settleAmtRupees)), referenceText: settleRef },
                      actor
                    );
                    toast.success(`Settled ${settleClaim.referenceNumber}`);
                    setSettleClaim(null);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Settlement failed');
                  }
                }}
              >
                Confirm Settlement
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
