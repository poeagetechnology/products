import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Car, UserCheck, Wrench } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Card, PageHeader } from '@/components/shared/UIPrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { selectCls } from '@/components/shared/Modal';

export function FleetAvailabilityPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [catFilter, setCatFilter] = useState('all');
  const [ownerFilter, setOwnerFilter] = useState('all');

  const data = useLiveQuery(async () => {
    const [vehicles, categories, drivers] = await Promise.all([
      db.vehicles.toArray(),
      db.vehicleCategories.toArray(),
      db.drivers.toArray(),
    ]);
    const list = branchId === 'all' ? vehicles : vehicles.filter((v) => v.branchId === branchId);
    return { vehicles: list, categories, drivers };
  }, [branchId]);

  const grouped = useMemo(() => {
    if (!data) return [];
    const filtered = data.vehicles.filter((v) => {
      if (catFilter !== 'all' && v.categoryId !== catFilter) return false;
      if (ownerFilter !== 'all' && v.ownershipType !== ownerFilter) return false;
      return true;
    });
    const groups = ['Available', 'Reserved', 'Assigned', 'On Trip', 'Maintenance', 'Inactive'];
    return groups.map((status) => ({
      status,
      items: filtered.filter((v) =>
        status === 'Inactive' ? v.status === 'Inactive' || v.status === 'Retired' || v.status === 'Administratively Blocked' : v.status === status
      ),
    }));
  }, [data, catFilter, ownerFilter]);

  const updateStatus = async (id: string, status: any) => {
    await db.vehicles.update(id, { status, updatedAt: new Date().toISOString() });
    toast.success(`Vehicle status updated to ${status}.`);
  };

  if (!data) return <div className="p-8 text-center text-[13px] text-muted-foreground">Loading fleet board...</div>;

  const catMap = new Map(data.categories.map((c) => [c.id, c.name]));
  const drvMap = new Map(data.drivers.map((d) => [d.id, d.name]));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vehicle Availability Board"
        subtitle="Visual fleet resource status grouped by operational readiness. Demo identifiers only."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className={`${selectCls} w-44`}>
              <option value="all">All Categories</option>
              {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)} className={`${selectCls} w-44`}>
              <option value="all">All Ownership</option>
              <option value="Company Owned">Company Owned</option>
              <option value="Leased Vehicle">Leased Vehicle</option>
              <option value="Contracted Vehicle">Contracted Vehicle</option>
              <option value="Vendor Vehicle">Vendor Vehicle</option>
            </select>
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {grouped.map((g) => (
          <Card key={g.status} className="flex flex-col max-h-[520px]">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5 bg-muted/40">
              <div className="flex items-center gap-2">
                {g.status === 'Maintenance' ? <Wrench className="h-4 w-4 text-[#B7791F]" /> : <Car className="h-4 w-4 text-primary" />}
                <h2 className="font-heading text-[15px] font-bold">{g.status}</h2>
              </div>
              <span className="rounded-full bg-card border border-border px-2 py-0.5 text-[11px] font-bold tabular-nums">{g.items.length}</span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {g.items.length === 0 ? (
                <p className="py-6 text-center text-[12px] text-muted-foreground">No vehicles in this status.</p>
              ) : (
                g.items.map((v) => (
                  <div key={v.id} className="rounded-lg border border-border bg-background p-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold tabular-nums text-foreground">{v.vehicleIdentifier}</span>
                      <StatusBadge status={v.ownershipType === 'Vendor Vehicle' ? 'Vendor' : v.status} />
                    </div>
                    <p className="text-[12px] text-foreground">{v.make} {v.model} · {catMap.get(v.categoryId) ?? 'Fleet'} ({v.seatingCapacity}S)</p>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{v.currentDriverId ? drvMap.get(v.currentDriverId) ?? 'Driver' : 'No driver'}</span>
                      <span className="tabular-nums">{v.currentOdometerKm.toLocaleString('en-IN')} km</span>
                    </div>
                    <div className="pt-1 flex justify-end">
                      <select
                        value={v.status}
                        onChange={(e) => updateStatus(v.id, e.target.value)}
                        aria-label={`Change status for ${v.vehicleIdentifier}`}
                        className="h-6 rounded border border-input bg-card px-1.5 text-[10.5px]"
                      >
                        <option>Available</option>
                        <option>Reserved</option>
                        <option>Assigned</option>
                        <option>On Trip</option>
                        <option>Maintenance</option>
                        <option>Inactive</option>
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function DriverAvailabilityPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const drivers = useLiveQuery(() => db.drivers.toArray(), []) ?? [];
  const filtered = useMemo(
    () => (branchId === 'all' ? drivers : drivers.filter((d) => d.branchId === branchId)),
    [drivers, branchId]
  );

  const groups = ['Available', 'Reserved', 'Assigned', 'On Trip', 'Off Duty', 'On Leave', 'Inactive'];
  const updateStatus = async (id: string, status: any) => {
    await db.drivers.update(id, { status, updatedAt: new Date().toISOString() });
    toast.success(`Driver status updated to ${status}.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Driver Availability Board"
        subtitle="Administrative scheduling board grouped by driver operational status (Demo)."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {groups.map((status) => {
          const items = filtered.filter((d) => d.status === status);
          return (
            <Card key={status} className="flex flex-col max-h-[480px]">
              <div className="flex items-center justify-between border-b border-border px-4 py-2.5 bg-muted/40">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-primary" />
                  <h2 className="font-heading text-[15px] font-bold">{status}</h2>
                </div>
                <span className="rounded-full bg-card border border-border px-2 py-0.5 text-[11px] font-bold tabular-nums">{items.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {items.length === 0 ? (
                  <p className="py-6 text-center text-[12px] text-muted-foreground">No drivers.</p>
                ) : (
                  items.map((d) => (
                    <div key={d.id} className="rounded-lg border border-border bg-background p-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-foreground truncate">{d.name}</span>
                        <span className="text-[10.5px] tabular-nums text-muted-foreground">{d.referenceNumber}</span>
                      </div>
                      <p className="text-[11.5px] text-muted-foreground">{d.employmentType} · {d.city} · {d.shift} shift</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] font-medium text-[#D97706]">★ {d.ratingAvg ?? 4.5} (Demo)</span>
                        <select
                          value={d.status}
                          onChange={(e) => updateStatus(d.id, e.target.value)}
                          aria-label={`Change status for ${d.name}`}
                          className="h-6 rounded border border-input bg-card px-1.5 text-[10.5px]"
                        >
                          <option>Available</option>
                          <option>Reserved</option>
                          <option>Assigned</option>
                          <option>On Trip</option>
                          <option>Off Duty</option>
                          <option>On Leave</option>
                          <option>Inactive</option>
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
