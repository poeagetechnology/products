import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { calculateBedOccupancyStats } from '@/domain/services/admissionService';
import { logActivity } from '@/domain/services/auditService';
import type { Bed, BedStatus } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR, toPaise } from '@/utils/money';

const BED_CARD_BORDER: Record<BedStatus, string> = {
  Available: 'border-success/40 bg-success/5',
  Occupied: 'border-info/40 bg-info/5',
  Reserved: 'border-warning/40 bg-warning/5',
  Cleaning: 'border-warning/40 bg-warning/10',
  Maintenance: 'border-danger/40 bg-danger/5',
  Inactive: 'border-border bg-surface opacity-60',
};

export const BedsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectedBranchId, actor, can } = useAppContext();

  const [wardFilter, setWardFilter] = useState(searchParams.get('wardId') ?? 'all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedBed, setSelectedBed] = useState<Bed | null>(null);
  const [newChargeRupees, setNewChargeRupees] = useState('');

  const data = useLiveQuery(async () => {
    const [wards, beds, patients, doctors] = await Promise.all([
      db.wards.toArray(),
      db.beds.toArray(),
      db.patients.toArray(),
      db.doctors.toArray(),
    ]);
    return { wards, beds, patients, doctors };
  }, []);

  const branchBeds = useMemo(() => {
    if (!data) return [];
    return data.beds.filter((b) => selectedBranchId === 'all' || b.branchId === selectedBranchId);
  }, [data, selectedBranchId]);

  if (!data) return <LoadingSkeleton rows={6} />;

  const overallStats = calculateBedOccupancyStats(branchBeds);
  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const doctorMap = new Map(data.doctors.map((d) => [d.id, d]));

  const visibleWards = data.wards.filter(
    (w) =>
      (selectedBranchId === 'all' || w.branchId === selectedBranchId) &&
      (wardFilter === 'all' || w.id === wardFilter)
  );

  const changeBedStatus = async (bed: Bed, status: BedStatus) => {
    if (bed.status === 'Occupied') {
      toast.error('Occupied beds must be transferred or discharged through the Admission workspace.');
      return;
    }
    const now = new Date().toISOString();
    await db.beds.update(bed.id, {
      status,
      updatedAt: now,
      updatedBy: actor.name,
      revision: bed.revision + 1,
    });
    await logActivity({
      module: 'Bed Management',
      action: `Bed -> ${status}`,
      recordId: bed.id,
      recordReference: bed.bedNumber,
      demoUser: actor.name,
      role: actor.role,
      branchId: bed.branchId,
      summary: `Updated bed ${bed.bedNumber} status to ${status}.`,
      route: '/beds',
    });
    toast.success(`Bed ${bed.bedNumber} marked as ${status}.`);
    setSelectedBed(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ward, Room & Visual Bed Map"
        description="Interactive hospital bed status map with ward occupancy, reservations, cleaning workflows, and room rate management."
        actions={
          <div className="flex flex-wrap gap-2">
            <Select value={wardFilter} onChange={(e) => setWardFilter(e.target.value)} className="w-48 text-xs">
              <option value="all">All Wards ({data.wards.length})</option>
              {data.wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-40 text-xs">
              <option value="all">All Statuses</option>
              {(['Available', 'Reserved', 'Occupied', 'Cleaning', 'Maintenance'] as BedStatus[]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
        }
      />

      {/* Hospital-Wide Occupancy Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
        {[
          { label: 'Total Active Beds', value: overallStats.totalActive },
          { label: 'Occupancy %', value: `${overallStats.occupancyPercent}%` },
          { label: 'Available', value: overallStats.available },
          { label: 'Occupied', value: overallStats.occupied },
          { label: 'Reserved', value: overallStats.reserved },
          { label: 'Cleaning', value: overallStats.cleaning },
          { label: 'Maintenance', value: overallStats.maintenance },
        ].map((s) => (
          <div key={s.label} className="rounded-[10px] border border-border bg-card p-3">
            <p className="text-[11px] text-muted-foreground">{s.label}</p>
            <p className="mt-1 font-heading text-xl font-bold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Ward-by-Ward Visual Bed Map */}
      {visibleWards.map((ward) => {
        const wBeds = branchBeds.filter(
          (b) => b.wardId === ward.id && (statusFilter === 'all' || b.status === statusFilter)
        );
        const wStats = calculateBedOccupancyStats(branchBeds.filter((b) => b.wardId === ward.id));
        if (wBeds.length === 0) return null;

        return (
          <Card key={ward.id}>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle>{ward.name}</CardTitle>
                <p className="text-xs text-muted-foreground">
                  {ward.category} • {ward.floor} • Default Rate: {formatINR(ward.defaultDailyChargePaise)}/day
                </p>
              </div>
              <div className="text-xs font-medium tabular-nums">
                Occupancy: <strong>{wStats.occupancyPercent}%</strong> ({wStats.occupied}/{wStats.totalActive})
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
                {wBeds.map((bed) => {
                  const pat = bed.currentPatientId ? patientMap.get(bed.currentPatientId) : undefined;
                  const doc = bed.assignedConsultantId ? doctorMap.get(bed.assignedConsultantId) : undefined;
                  return (
                    <button
                      key={bed.id}
                      type="button"
                      onClick={() => {
                        setSelectedBed(bed);
                        setNewChargeRupees(String(Math.round(bed.dailyChargePaise / 100)));
                      }}
                      className={`flex flex-col justify-between rounded-lg border p-3 text-left transition-shadow hover:shadow-md ${BED_CARD_BORDER[bed.status]}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-xs font-bold text-foreground">{bed.bedNumber}</span>
                        <StatusBadge status={bed.status} />
                      </div>
                      <div className="mt-2 min-h-[34px] text-[11px]">
                        {pat ? (
                          <>
                            <p className="font-semibold text-foreground truncate">{pat.fullName}</p>
                            <p className="text-muted-foreground truncate">{pat.referenceNumber} • {doc?.name ?? ''}</p>
                          </>
                        ) : (
                          <p className="text-muted-foreground">
                            {bed.status === 'Available' ? 'Ready for assignment' : `Status: ${bed.status}`}
                          </p>
                        )}
                      </div>
                      <div className="mt-2 border-t border-border/50 pt-1.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                        {formatINR(bed.dailyChargePaise)} / day
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Bed Action Dialog */}
      <Dialog open={Boolean(selectedBed)} onOpenChange={(o) => !o && setSelectedBed(null)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Bed {selectedBed?.bedNumber}</DialogTitle>
          </DialogHeader>
          {selectedBed && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Current Status</span>
                <StatusBadge status={selectedBed.status} />
              </div>

              {selectedBed.currentAdmissionId && (
                <Button
                  className="w-full"
                  size="sm"
                  onClick={() => navigate(`/admissions/${selectedBed.currentAdmissionId}`)}
                >
                  View Active Admission
                </Button>
              )}

              {selectedBed.status === 'Available' && can('admissions', 'create') && (
                <Button
                  className="w-full"
                  size="sm"
                  onClick={() => navigate(`/admissions/new?bedId=${selectedBed.id}`)}
                >
                  Admit Patient to This Bed
                </Button>
              )}

              {selectedBed.status !== 'Occupied' && can('beds', 'edit') && (
                <div className="grid grid-cols-2 gap-2">
                  {selectedBed.status === 'Available' && (
                    <Button variant="outline" size="sm" onClick={() => changeBedStatus(selectedBed, 'Reserved')}>
                      Reserve Bed
                    </Button>
                  )}
                  {(selectedBed.status === 'Reserved' ||
                    selectedBed.status === 'Cleaning' ||
                    selectedBed.status === 'Maintenance') && (
                    <Button variant="success" size="sm" onClick={() => changeBedStatus(selectedBed, 'Available')}>
                      Mark Available
                    </Button>
                  )}
                  {selectedBed.status !== 'Cleaning' && (
                    <Button variant="outline" size="sm" onClick={() => changeBedStatus(selectedBed, 'Cleaning')}>
                      Mark Cleaning
                    </Button>
                  )}
                  {selectedBed.status !== 'Maintenance' && (
                    <Button variant="outline" size="sm" onClick={() => changeBedStatus(selectedBed, 'Maintenance')}>
                      Set Maintenance
                    </Button>
                  )}
                </div>
              )}

              {can('beds', 'edit') && (
                <div className="border-t border-border pt-3 space-y-2">
                  <Label>Daily Room Charge (INR)</Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min={0}
                      value={newChargeRupees}
                      onChange={(e) => setNewChargeRupees(e.target.value)}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        const val = Number(newChargeRupees);
                        if (Number.isNaN(val) || val < 0) return;
                        await db.beds.update(selectedBed.id, { dailyChargePaise: toPaise(val) });
                        toast.success(`Updated daily charge for ${selectedBed.bedNumber}`);
                        setSelectedBed(null);
                      }}
                    >
                      Update Rate
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
