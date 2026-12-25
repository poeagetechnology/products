import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Monitor, Wrench, UserCheck, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { checkWorkstationAllocationConflict } from '@/services/business';
import { cn, generateId, nowISO, todayISO } from '@/utils/format';
import type { ComputerAsset } from '@/types/models';

const PC_TILE_STYLE: Record<string, string> = {
  Available: 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200',
  Reserved: 'border-cyan-300 bg-cyan-50 text-cyan-900 dark:border-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-200',
  Allocated: 'border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200',
  'Under Maintenance': 'border-purple-300 bg-purple-50 text-purple-900 dark:border-purple-800 dark:bg-purple-950/50 dark:text-purple-200',
  Faulty: 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200',
  'Out of Service': 'border-red-400 bg-red-100 text-red-950 dark:border-red-900 dark:bg-red-950/70 dark:text-red-200',
};

export function WorkstationMapPage() {
  const { id: paramLabId } = useParams<{ id: string }>();
  const { activeBranchId } = useAppStore();
  const labs = useLiveQuery(() => db.labs.toArray(), []) ?? [];
  const allPCs = useLiveQuery(() => db.computers.toArray(), []) ?? [];
  const allocations = useLiveQuery(() => db.workstationAllocations.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];

  const branchLabs = labs.filter((l) => activeBranchId === 'ALL' || l.branchId === activeBranchId);
  const [selectedLabId, setSelectedLabId] = useState<string>(paramLabId ?? '');
  const activeLabId = selectedLabId || paramLabId || branchLabs[0]?.id || '';
  const activeLab = labs.find((l) => l.id === activeLabId);

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedPCId, setSelectedPCId] = useState<string | null>(null);
  const [allocStudentId, setAllocStudentId] = useState<string>('');
  const [allocDate, setAllocDate] = useState(todayISO());
  const [allocStart, setAllocStart] = useState('14:00');
  const [allocEnd, setAllocEnd] = useState('16:00');

  const labPCs = allPCs
    .filter((p) => p.labId === activeLabId)
    .sort((a, b) => a.row - b.row || a.col - b.col);

  const selectedPC: ComputerAsset | undefined = labPCs.find((p) => p.id === selectedPCId) ?? labPCs[0];
  const pcAllocations = selectedPC
    ? allocations.filter((a) => a.computerAssetId === selectedPC.id && a.status !== 'Released' && a.status !== 'Cancelled')
    : [];

  const handleAllocate = async () => {
    if (!selectedPC || !allocStudentId) {
      toast.error('Please select a student to allocate.');
      return;
    }
    const check = checkWorkstationAllocationConflict(
      { computerAssetId: selectedPC.id, studentId: allocStudentId, date: allocDate, startTime: allocStart, endTime: allocEnd },
      selectedPC,
      allocations
    );
    if (!check.valid) {
      toast.error(check.reason);
      return;
    }
    const now = nowISO();
    await db.transaction('rw', [db.workstationAllocations, db.computers], async () => {
      await db.workstationAllocations.put({
        id: generateId('WSA'),
        studentId: allocStudentId,
        labId: selectedPC.labId,
        computerAssetId: selectedPC.id,
        workstationNo: selectedPC.workstationNo,
        date: allocDate,
        startTime: allocStart,
        endTime: allocEnd,
        allocationType: 'Scheduled practical session',
        status: 'Allocated',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo Admin',
        updatedBy: 'Demo Admin',
      });
      await db.computers.update(selectedPC.id, { status: 'Allocated', updatedAt: now });
    });
    toast.success(`Allocated ${selectedPC.workstationNo} to student.`);
  };

  const handleRelease = async () => {
    if (!selectedPC) return;
    const now = nowISO();
    await db.transaction('rw', [db.workstationAllocations, db.computers], async () => {
      for (const a of pcAllocations) {
        await db.workstationAllocations.update(a.id, { status: 'Released', updatedAt: now });
      }
      await db.computers.update(selectedPC.id, { status: 'Available', updatedAt: now });
    });
    toast.success(`Released ${selectedPC.workstationNo}. Status set to Available.`);
  };

  const handleRaiseTicket = async () => {
    if (!selectedPC) return;
    const now = nowISO();
    const ticketNo = `TCK-26-${Date.now().toString().slice(-4)}`;
    await db.transaction('rw', [db.maintenanceTickets, db.computers], async () => {
      await db.maintenanceTickets.put({
        id: generateId('MNT'),
        ticketNo,
        computerAssetId: selectedPC.id,
        labId: selectedPC.labId,
        branchId: selectedPC.branchId,
        reportedBy: 'Lab Administrator',
        reportDate: todayISO(),
        category: 'General inspection',
        description: `Reported from Workstation Map for ${selectedPC.code}.`,
        priority: 'High',
        assignedTechnician: 'IT Support Team',
        expectedResolutionDate: todayISO(),
        costPaise: 0,
        status: 'Reported',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo Admin',
        updatedBy: 'Demo Admin',
      });
      await db.computers.update(selectedPC.id, {
        status: 'Under Maintenance',
        condition: 'Requires Maintenance',
        updatedAt: now,
      });
    });
    toast.warning(`Ticket ${ticketNo} opened. ${selectedPC.workstationNo} marked Under Maintenance.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interactive Lab Workstation Map"
        subtitle="Click any workstation to inspect specifications, allocate students (with conflict validation), release seats, or raise maintenance tickets."
      />

      {/* Lab Selector & Filters */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeLabId}
            onChange={(e) => {
              setSelectedLabId(e.target.value);
              setSelectedPCId(null);
            }}
            className="rounded-lg border bg-[var(--bg-elevated)] px-3 py-1.5 text-sm font-medium"
          >
            {branchLabs.map((l) => (
              <option key={l.id} value={l.id}>{l.code} — {l.name}</option>
            ))}
          </select>
          {activeLab && <StatusBadge status={activeLab.status} />}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'Available', 'Reserved', 'Allocated', 'Under Maintenance', 'Faulty'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={cn(
                'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors',
                statusFilter === st
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Map + Detail Panel */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="surface-card p-5 xl:col-span-2">
          {/* Trainer podium bar */}
          <div className="mb-4 rounded-lg border border-dashed bg-[var(--bg-elevated)] py-2 text-center text-xs font-semibold text-[var(--text-secondary)]">
            TRAINER STATION &amp; PROJECTOR SCREEN — {activeLab?.name ?? 'Laboratory'}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {labPCs.map((pc) => {
              const dimmed = statusFilter !== 'ALL' && pc.status !== statusFilter;
              const isSelected = selectedPC?.id === pc.id;
              return (
                <button
                  key={pc.id}
                  onClick={() => setSelectedPCId(pc.id)}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-xl border-2 p-3 text-center transition-all focus:outline-none focus:ring-2 focus:ring-blue-500',
                    PC_TILE_STYLE[pc.status] ?? 'border-slate-300 bg-slate-50',
                    isSelected && 'ring-2 ring-blue-600 ring-offset-2 dark:ring-offset-slate-900',
                    dimmed && 'opacity-25'
                  )}
                >
                  <Monitor className="h-6 w-6 mb-1" />
                  <span className="font-mono-num text-xs font-bold">{pc.workstationNo}</span>
                  <span className="mt-0.5 text-[10px] font-medium leading-tight">{pc.status}</span>
                </button>
              );
            })}
          </div>
          {labPCs.length === 0 && (
            <p className="py-12 text-center text-sm text-[var(--text-secondary)]">No workstations configured for this lab.</p>
          )}
        </div>

        {/* Detail Panel */}
        <div className="surface-card p-4 space-y-4">
          {selectedPC ? (
            <>
              <div className="flex items-start justify-between gap-2 border-b pb-3">
                <div>
                  <p className="font-mono-num text-xs font-semibold text-blue-600 dark:text-sky-400">{selectedPC.assetId}</p>
                  <h3 className="font-heading text-base font-bold">{selectedPC.code}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">{selectedPC.manufacturer} {selectedPC.model}</p>
                </div>
                <StatusBadge status={selectedPC.status} />
              </div>

              <dl className="grid grid-cols-2 gap-2 text-xs">
                <dt className="text-[var(--text-secondary)]">Processor</dt><dd className="font-medium">{selectedPC.processor}</dd>
                <dt className="text-[var(--text-secondary)]">Memory</dt><dd className="font-mono-num">{selectedPC.ramGB} GB RAM</dd>
                <dt className="text-[var(--text-secondary)]">Storage</dt><dd className="font-mono-num">{selectedPC.storageGB} GB {selectedPC.storageType}</dd>
                <dt className="text-[var(--text-secondary)]">OS</dt><dd>{selectedPC.os}</dd>
                <dt className="text-[var(--text-secondary)]">Condition</dt><dd>{selectedPC.condition}</dd>
              </dl>

              {/* Allocate Student Form */}
              <div className="surface-elevated p-3 space-y-2.5">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-blue-600" />
                  Allocate Workstation
                </p>
                <select
                  value={allocStudentId}
                  onChange={(e) => setAllocStudentId(e.target.value)}
                  className="w-full rounded-md border bg-[var(--bg-surface)] px-2 py-1.5 text-xs"
                >
                  <option value="">Select student...</option>
                  {students.slice(0, 60).map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.studentId})</option>
                  ))}
                </select>
                <div className="grid grid-cols-3 gap-1.5">
                  <input type="date" value={allocDate} onChange={(e) => setAllocDate(e.target.value)} className="col-span-3 rounded-md border bg-[var(--bg-surface)] px-2 py-1 text-xs" />
                  <input type="time" value={allocStart} onChange={(e) => setAllocStart(e.target.value)} className="rounded-md border bg-[var(--bg-surface)] px-1.5 py-1 text-xs" />
                  <input type="time" value={allocEnd} onChange={(e) => setAllocEnd(e.target.value)} className="rounded-md border bg-[var(--bg-surface)] px-1.5 py-1 text-xs" />
                  <button onClick={handleAllocate} className="rounded-md bg-blue-700 px-2 py-1 text-xs font-semibold text-white hover:bg-blue-800">
                    Assign
                  </button>
                </div>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleRelease}
                  disabled={selectedPC.status === 'Available'}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-[var(--bg-elevated)] disabled:opacity-40"
                >
                  <Unlock className="h-3.5 w-3.5" /> Release Seat
                </button>
                <button
                  onClick={handleRaiseTicket}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-purple-300 bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-800 hover:bg-purple-100 dark:border-purple-800 dark:bg-purple-950/50 dark:text-purple-200"
                >
                  <Wrench className="h-3.5 w-3.5" /> Raise Ticket
                </button>
              </div>
            </>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">Select a workstation tile to inspect details.</p>
          )}
        </div>
      </div>
    </div>
  );
}
