import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { Activity, Clock, Navigation, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { formatDateTime, formatINR } from '@/utils/format';
import { Card, KpiCard, PageHeader } from '@/components/shared/UIPrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function TodaysOperationsPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const filtered = useMemo(
    () => (branchId === 'all' ? bookings : bookings.filter((b) => b.branchId === branchId)),
    [bookings, branchId]
  );

  const today = format(new Date(), 'yyyy-MM-dd');
  const todayList = useMemo(
    () => filtered.filter((b) => b.pickupDateTime.slice(0, 10) === today || b.status === 'Trip Started' || b.status === 'Pending Assignment').slice(0, 40),
    [filtered, today]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Today's Operations"
        subtitle={`Live demonstration snapshot for ${format(new Date(), 'EEEE, dd MMMM yyyy')} — derived from persisted records.`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Scheduled Today" value={filtered.filter((b) => b.pickupDateTime.slice(0, 10) === today).length} icon={Clock} accent="amber" />
        <KpiCard label="Active / On Trip" value={filtered.filter((b) => b.status === 'Trip Started').length} icon={Navigation} accent="blue" />
        <KpiCard label="Pending Assignment" value={filtered.filter((b) => b.status === 'Pending Assignment').length} icon={AlertTriangle} accent="red" />
        <KpiCard label="Completed Total" value={filtered.filter((b) => b.status === 'Trip Completed' || b.status === 'Closed').length} icon={CheckCircle2} accent="green" />
      </div>

      <Card className="p-4">
        <h2 className="font-heading text-[16px] font-bold mb-3 flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" /> Operational Queue ({todayList.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-3">Ref</th>
                <th className="py-2 pr-3">Customer</th>
                <th className="py-2 pr-3">Route</th>
                <th className="py-2 pr-3">Pickup Time</th>
                <th className="py-2 pr-3">Driver</th>
                <th className="py-2 pr-3">Vehicle</th>
                <th className="py-2 pr-3 text-right">Est. Fare</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[13px]">
              {todayList.map((b) => (
                <tr key={b.id} className="hover:bg-muted/40">
                  <td className="py-2.5 pr-3 font-medium text-primary tabular-nums whitespace-nowrap">
                    <Link to={`/bookings/${b.id}`} className="hover:underline">{b.referenceNumber}</Link>
                  </td>
                  <td className="py-2.5 pr-3">{b.customerName}</td>
                  <td className="py-2.5 pr-3 whitespace-nowrap">{b.pickupCity} → {b.dropCity}</td>
                  <td className="py-2.5 pr-3 tabular-nums whitespace-nowrap">{formatDateTime(b.pickupDateTime, 'dd MMM, hh:mm a')}</td>
                  <td className="py-2.5 pr-3">{b.assignedDriverName ?? <span className="text-[#C63D4C]">Unassigned</span>}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{b.assignedVehicleIdentifier ?? '—'}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">{formatINR(b.estimatedFarePaise)}</td>
                  <td className="py-2.5"><StatusBadge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
