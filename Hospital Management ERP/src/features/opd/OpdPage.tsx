import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Stethoscope } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import { logActivity } from '@/domain/services/auditService';
import { useAppContext } from '@/hooks/useAppContext';
import type { Encounter, EncounterStatus } from '@/types/models';
import { DataTable } from '@/components/data-table/DataTable';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { todayIsoDate } from '@/utils/format';

export const OpdPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') ?? 'all');
  const [newOpen, setNewOpen] = useState(false);

  const [patientId, setPatientId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [visitReason, setVisitReason] = useState('Outpatient consultation (Demo)');

  const data = useLiveQuery(async () => {
    const [encounters, patients, doctors, departments, invoices] = await Promise.all([
      db.encounters.toArray(),
      db.patients.filter((p) => p.status === 'Active').toArray(),
      db.doctors.filter((d) => d.status === 'Active').toArray(),
      db.departments.toArray(),
      db.invoices.toArray(),
    ]);
    return { encounters, patients, doctors, departments, invoices };
  }, []);

  if (!data) return <LoadingSkeleton rows={6} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const doctorMap = new Map(data.doctors.map((d) => [d.id, d]));
  const deptMap = new Map(data.departments.map((d) => [d.id, d]));
  const invMap = new Map(data.invoices.map((i) => [i.id, i]));

  const filtered = data.encounters
    .filter((e) => selectedBranchId === 'all' || e.branchId === selectedBranchId)
    .filter((e) => statusFilter === 'all' || e.status === statusFilter)
    .sort((a, b) => `${b.visitDate} ${b.checkInTime}`.localeCompare(`${a.visitDate} ${a.checkInTime}`));

  const handleWalkInRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const doc = data.doctors.find((d) => d.id === doctorId);
    if (!patientId || !doc) {
      toast.error('Select a patient and consultant.');
      return;
    }
    const now = new Date().toISOString();
    const today = todayIsoDate();
    const todayCnt = data.encounters.filter((x) => x.visitDate === today).length;
    const ref = await generateNextReference('opd');
    const enc: Encounter = {
      id: crypto.randomUUID(),
      referenceNumber: ref,
      queueToken: `Q-${String(todayCnt + 1).padStart(3, '0')}`,
      patientId,
      departmentId: doc.departmentId,
      doctorId: doc.id,
      branchId: doc.branchId ?? effectiveBranchId,
      visitDate: today,
      checkInTime: now.slice(11, 16),
      visitType: 'New Consultation',
      visitReason,
      consultationFeePaise: doc.consultationFeePaise,
      status: 'Waiting',
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
      updatedBy: actor.name,
      archivedAt: null,
      revision: 1,
    };
    await db.encounters.add(enc);
    await logActivity({
      module: 'OPD',
      action: 'OPD Encounter Registered',
      recordId: enc.id,
      recordReference: enc.referenceNumber,
      demoUser: actor.name,
      role: actor.role,
      branchId: enc.branchId,
      summary: `Registered walk-in OPD ${enc.referenceNumber} (${enc.queueToken}).`,
      route: `/opd/${enc.id}`,
    });
    toast.success(`Registered ${enc.referenceNumber} (${enc.queueToken})`);
    setNewOpen(false);
    navigate(`/opd/${enc.id}`);
  };

  const columns: ColumnDef<Encounter, unknown>[] = [
    {
      accessorKey: 'referenceNumber',
      header: 'OPD #',
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => navigate(`/opd/${row.original.id}`)}
          className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
        >
          {row.original.referenceNumber}
        </button>
      ),
    },
    {
      accessorKey: 'queueToken',
      header: 'Token',
      cell: ({ row }) => <span className="font-mono text-xs font-bold">{row.original.queueToken}</span>,
    },
    {
      id: 'patient',
      header: 'Patient',
      accessorFn: (r) => patientMap.get(r.patientId)?.fullName ?? r.patientId,
    },
    {
      id: 'department',
      header: 'Department',
      accessorFn: (r) => deptMap.get(r.departmentId)?.name ?? '—',
    },
    {
      id: 'consultant',
      header: 'Consultant',
      accessorFn: (r) => doctorMap.get(r.doctorId)?.name ?? '—',
    },
    {
      accessorKey: 'visitDate',
      header: 'Date & Time',
      cell: ({ row }) => <span className="tabular-nums">{row.original.visitDate} {row.original.checkInTime}</span>,
    },
    { accessorKey: 'visitType', header: 'Visit Type' },
    {
      accessorKey: 'status',
      header: 'Consultation Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'billingStatus',
      header: 'Billing',
      cell: ({ row }) => {
        const inv = row.original.invoiceId ? invMap.get(row.original.invoiceId) : undefined;
        return inv ? <StatusBadge status={inv.status} /> : <StatusBadge status="Unbilled" tone="neutral" />;
      },
    },
    {
      id: 'actions',
      header: 'Workspace',
      enableSorting: false,
      cell: ({ row }) => (
        <Button size="sm" variant="outline" onClick={() => navigate(`/opd/${row.original.id}`)}>
          <Stethoscope className="h-3.5 w-3.5" /> Open
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="OPD Management & Patient Queue"
        description="Manage outpatient check-ins, queue tokens, manual consultation documentation, investigations, prescriptions, and billing."
        actions={
          can('opd', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> New Walk-in OPD
            </Button>
          )
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search OPD #, token, patient, doctor..."
        toolbarExtra={
          <Select
            aria-label="Filter OPD status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-48 text-xs"
          >
            <option value="all">All Queue Statuses</option>
            {(
              [
                'Registered',
                'Waiting',
                'In Consultation',
                'Consultation Recorded',
                'Investigation Requested',
                'Billing Pending',
                'Completed',
                'Cancelled',
              ] as EncounterStatus[]
            ).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        }
      />

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>New Walk-in OPD Registration</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleWalkInRegister} className="space-y-3">
            <div>
              <Label required>Patient</Label>
              <Select value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
                <option value="">Select patient...</option>
                {data.patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.fullName} ({p.referenceNumber})</option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Department</Label>
              <Select value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setDoctorId(''); }} required>
                <option value="">Select department...</option>
                {data.departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Consultant</Label>
              <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
                <option value="">Select consultant...</option>
                {data.doctors
                  .filter((d) => !departmentId || d.departmentId === departmentId)
                  .map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
              </Select>
            </div>
            <div>
              <Label required>Administrative Visit Reason</Label>
              <Input value={visitReason} onChange={(e) => setVisitReason(e.target.value)} required />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit">Register OPD Encounter</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
