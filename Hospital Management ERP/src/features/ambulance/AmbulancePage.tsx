import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import { useAppContext } from '@/hooks/useAppContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR } from '@/utils/money';

export const AmbulancePage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const [newOpen, setNewOpen] = useState(false);
  const [ambulanceId, setAmbulanceId] = useState('');
  const [pickup, setPickup] = useState('');
  const [dest, setDest] = useState('Erode Main Campus');

  const data = useLiveQuery(async () => {
    const [ambulances, trips] = await Promise.all([
      db.ambulances.toArray(),
      db.ambulanceTrips.toArray(),
    ]);
    return { ambulances, trips };
  }, []);

  if (!data) return <LoadingSkeleton rows={4} />;

  const ambMap = new Map(data.ambulances.map((a) => [a.id, a]));
  const trips = data.trips.filter((t) => selectedBranchId === 'all' || t.branchId === selectedBranchId);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const amb = data.ambulances.find((a) => a.id === ambulanceId);
    if (!amb || amb.status !== 'Available') {
      return toast.error('Select an Available vehicle.');
    }
    const now = new Date().toISOString();
    const ref = await generateNextReference('ambulanceTrip');
    await db.transaction('rw', [db.ambulanceTrips, db.ambulances], async () => {
      await db.ambulanceTrips.add({
        id: crypto.randomUUID(),
        referenceNumber: ref,
        ambulanceId: amb.id,
        driverName: amb.driverName,
        pickupLocation: pickup,
        destination: dest,
        scheduledDateTime: now,
        tripCategory: 'Patient Transfer — Demo',
        chargePaise: amb.baseRatePaise,
        branchId: effectiveBranchId,
        status: 'In Transit — Demo',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      });
      await db.ambulances.update(amb.id, { status: 'In Transit — Demo' });
    });
    toast.success(`Recorded demo trip ${ref}`);
    setNewOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Ambulance Transport Administration (Demo)"
        description="Local trip logging and vehicle availability. No live GPS, routing APIs, or emergency dispatch integration."
        actions={
          can('ambulance', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> Log Transport Request
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {data.ambulances.map((a) => (
          <Card key={a.id}>
            <CardContent className="pt-4 text-xs space-y-1">
              <p className="font-mono font-bold">{a.vehicleNumber}</p>
              <p className="text-muted-foreground">{a.vehicleModel}</p>
              <p>Driver: {a.driverName}</p>
              <p className="tabular-nums">Base Rate: {formatINR(a.baseRatePaise)}</p>
              <StatusBadge status={a.status} />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Trip ID</th><th className="py-2 text-left">Vehicle</th><th className="py-2 text-left">Driver</th><th className="py-2 text-left">Pickup → Destination</th><th className="py-2 text-right">Charge</th><th className="py-2 text-left">Status</th><th className="py-2 text-left">Action</th></tr></thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {trips.map((t) => (
                <tr key={t.id}>
                  <td className="py-2 font-mono">{t.referenceNumber}</td>
                  <td className="py-2">{ambMap.get(t.ambulanceId)?.vehicleNumber ?? t.ambulanceId}</td>
                  <td className="py-2">{t.driverName}</td>
                  <td className="py-2">{t.pickupLocation} → {t.destination}</td>
                  <td className="py-2 text-right">{formatINR(t.chargePaise)}</td>
                  <td className="py-2"><StatusBadge status={t.status} /></td>
                  <td className="py-2">
                    {t.status !== 'Completed' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await db.ambulanceTrips.update(t.id, { status: 'Completed' });
                          await db.ambulances.update(t.ambulanceId, { status: 'Available' });
                          toast.success(`Trip ${t.referenceNumber} completed.`);
                        }}
                      >
                        Complete
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Log Demo Ambulance Trip</DialogTitle></DialogHeader>
          <form onSubmit={handleAssign} className="space-y-3">
            <div>
              <Label required>Available Vehicle</Label>
              <Select value={ambulanceId} onChange={(e) => setAmbulanceId(e.target.value)} required>
                <option value="">Select available vehicle...</option>
                {data.ambulances.filter((a) => a.status === 'Available').map((a) => (
                  <option key={a.id} value={a.id}>{a.vehicleNumber} ({a.driverName})</option>
                ))}
              </Select>
            </div>
            <div><Label required>Pickup Description</Label><Input value={pickup} onChange={(e) => setPickup(e.target.value)} required /></div>
            <div><Label required>Destination</Label><Input value={dest} onChange={(e) => setDest(e.target.value)} required /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Assign Trip</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
