import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Monitor, CheckCircle2, Cpu, Wrench, ShieldAlert, CalendarClock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { KpiCard } from '@/components/common/KpiCard';
import { StatusBadge } from '@/components/common/StatusBadge';

export function LabsDashboardPage() {
  const { activeBranchId } = useAppStore();
  const labs = useLiveQuery(() => db.labs.toArray(), []) ?? [];
  const pcs = useLiveQuery(() => db.computers.toArray(), []) ?? [];
  const reservations = useLiveQuery(() => db.labReservations.toArray(), []) ?? [];
  const tickets = useLiveQuery(() => db.maintenanceTickets.toArray(), []) ?? [];
  const licenses = useLiveQuery(() => db.softwareLicenses.toArray(), []) ?? [];

  const fLabs = labs.filter((l) => activeBranchId === 'ALL' || l.branchId === activeBranchId);
  const fPCs = pcs.filter((p) => activeBranchId === 'ALL' || p.branchId === activeBranchId);
  const openTickets = tickets.filter((t) => (activeBranchId === 'ALL' || t.branchId === activeBranchId) && !['Resolved', 'Verified', 'Closed'].includes(t.status));
  const licenseIssues = licenses.filter((l) => l.status !== 'Active');

  const chartData = fLabs.map((l) => {
    const labPCs = fPCs.filter((p) => p.labId === l.id);
    return {
      name: l.code,
      Available: labPCs.filter((p) => p.status === 'Available').length,
      Allocated: labPCs.filter((p) => p.status === 'Allocated' || p.status === 'Reserved').length,
      Maintenance: labPCs.filter((p) => ['Under Maintenance', 'Faulty', 'Out of Service'].includes(p.status)).length,
    };
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Computer Lab Operations Dashboard"
        subtitle="Statuses derive solely from recorded inventory, reservations, and maintenance tickets (no live hardware telemetry)."
        actions={
          <div className="flex gap-2">
            <Link to="/labs/workstations" className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">
              Open Workstation Map
            </Link>
            <Link to="/labs/reservations" className="rounded-lg border bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium">
              Lab Reservations
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard label="Laboratories" value={fLabs.length} icon={Monitor} tone="blue" />
        <KpiCard label="Total Workstations" value={fPCs.length} icon={Cpu} tone="cyan" to="/computers" />
        <KpiCard label="Available PCs" value={fPCs.filter((p) => p.status === 'Available').length} icon={CheckCircle2} tone="green" to="/labs/workstations" />
        <KpiCard label="Allocated / Reserved" value={fPCs.filter((p) => p.status === 'Allocated' || p.status === 'Reserved').length} icon={CalendarClock} tone="blue" to="/labs/reservations" />
        <KpiCard label="Maintenance / Faulty" value={fPCs.filter((p) => ['Under Maintenance', 'Faulty', 'Out of Service'].includes(p.status)).length} sublabel={`${openTickets.length} open tickets`} icon={Wrench} tone="purple" to="/maintenance" />
        <KpiCard label="License Alerts" value={licenseIssues.length} sublabel="Recorded expiries/seats" icon={ShieldAlert} tone="amber" to="/software" />
      </div>

      <div className="surface-card p-4">
        <h2 className="font-heading text-sm font-bold mb-3">Lab-wise Workstation Availability</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="Available" stackId="a" fill="#15803D" />
              <Bar dataKey="Allocated" stackId="a" fill="#1D4ED8" />
              <Bar dataKey="Maintenance" stackId="a" fill="#9333EA" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {fLabs.map((l) => {
          const labPCs = fPCs.filter((p) => p.labId === l.id);
          const avail = labPCs.filter((p) => p.status === 'Available').length;
          const resCount = reservations.filter((r) => r.labId === l.id && r.approvalStatus === 'Approved').length;
          return (
            <div key={l.id} className="surface-card p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono-num text-[11px] font-semibold text-blue-600 dark:text-sky-400">{l.code}</p>
                    <h3 className="font-heading text-sm font-bold">{l.name}</h3>
                  </div>
                  <StatusBadge status={l.status} />
                </div>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                  {l.building} • {l.floor} • Room {l.roomNo}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {l.powerBackup} • {l.networkType}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="surface-elevated p-2">
                    <p className="font-mono-num text-sm font-bold">{labPCs.length}</p>
                    <p className="text-[10px] text-[var(--text-secondary)]">Seats</p>
                  </div>
                  <div className="surface-elevated p-2">
                    <p className="font-mono-num text-sm font-bold text-emerald-600">{avail}</p>
                    <p className="text-[10px] text-[var(--text-secondary)]">Available</p>
                  </div>
                  <div className="surface-elevated p-2">
                    <p className="font-mono-num text-sm font-bold text-blue-600">{resCount}</p>
                    <p className="text-[10px] text-[var(--text-secondary)]">Bookings</p>
                  </div>
                </div>
              </div>
              <Link
                to={`/labs/${l.id}/workstations`}
                className="w-full rounded-lg border bg-[var(--bg-elevated)] py-1.5 text-center text-xs font-semibold hover:border-blue-400"
              >
                Inspect Seating Map →
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
