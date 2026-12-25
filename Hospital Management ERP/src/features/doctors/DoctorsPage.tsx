import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import type { Doctor } from '@/types/models';
import { DataTable } from '@/components/data-table/DataTable';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { todayIsoDate } from '@/utils/format';
import { formatINR, toPaise } from '@/utils/money';

export const DoctorsPage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, branches, actor, can } = useAppContext();
  const navigate = useNavigate();
  const today = todayIsoDate();
  const [newOpen, setNewOpen] = useState(false);

  const [name, setName] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [qualification, setQualification] = useState('MBBS, MD (Demo)');
  const [feeRupees, setFeeRupees] = useState(500);
  const [room, setRoom] = useState('Room 120');

  const data = useLiveQuery(async () => {
    const [doctors, departments, appointments, leaves] = await Promise.all([
      db.doctors.toArray(),
      db.departments.toArray(),
      db.appointments.where('appointmentDate').equals(today).toArray(),
      db.leaveRequests.where('status').equals('Approved').toArray(),
    ]);
    return { doctors, departments, appointments, leaves };
  }, [today]);

  if (!data) return <LoadingSkeleton rows={5} />;

  const deptMap = new Map(data.departments.map((d) => [d.id, d.name]));
  const rows = data.doctors.filter(
    (d) => selectedBranchId === 'all' || d.branchId === selectedBranchId
  );

  const handleAddDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !departmentId) return;
    const now = new Date().toISOString();
    const doc: Doctor = {
      id: crypto.randomUUID(),
      code: `DR-${String(data.doctors.length + 1).padStart(3, '0')}`,
      name: name.trim(),
      departmentId,
      specialization: specialization || `${deptMap.get(departmentId)} Specialist (Demo)`,
      qualification,
      experienceDescription: 'Fictional consultant demonstration profile',
      employmentType: 'Full-time',
      consultingRoom: room,
      consultationFeePaise: toPaise(feeRupees),
      followUpFeePaise: toPaise(Math.round(feeRupees * 0.6)),
      workingDays: [1, 2, 3, 4, 5, 6],
      sessionStart: '09:00',
      sessionEnd: '17:00',
      slotDurationMinutes: 15,
      branchId: effectiveBranchId,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
      updatedBy: actor.name,
      archivedAt: null,
      revision: 1,
    };
    await db.doctors.add(doc);
    toast.success(`Added fictional consultant ${doc.name}`);
    setNewOpen(false);
    setName('');
  };

  const columns: ColumnDef<Doctor, unknown>[] = [
    { accessorKey: 'code', header: 'Doctor ID', cell: ({ row }) => <span className="font-mono text-xs">{row.original.code}</span> },
    {
      accessorKey: 'name',
      header: 'Doctor Name (Fictional)',
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => navigate(`/doctors/${row.original.id}`)}
          className="font-medium text-primary hover:underline text-left"
        >
          {row.original.name}
        </button>
      ),
    },
    { id: 'dept', header: 'Department', accessorFn: (r) => deptMap.get(r.departmentId) ?? '—' },
    { accessorKey: 'specialization', header: 'Specialization' },
    { accessorKey: 'employmentType', header: 'Type' },
    {
      accessorKey: 'consultationFeePaise',
      header: 'Consultation Fee',
      cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.consultationFeePaise)}</span>,
    },
    {
      id: 'todayAppts',
      header: "Today's Appts",
      cell: ({ row }) => (
        <span className="tabular-nums">
          {data.appointments.filter((a) => a.doctorId === row.original.id).length}
        </span>
      ),
    },
    {
      id: 'availability',
      header: 'Today Availability',
      cell: ({ row }) => {
        const onLeave = data.leaves.some(
          (l) => l.doctorId === row.original.id && today >= l.startDate && today <= l.endDate
        );
        if (row.original.status === 'Inactive') return <StatusBadge status="Inactive" />;
        return <StatusBadge status={onLeave ? 'On Leave' : 'Available'} />;
      },
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Doctors & Consultants Directory"
        description="Fictional consultant profiles, consultation fee schedules, and leave-aware appointment availability."
        actions={
          can('doctors', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> Add Demo Doctor
            </Button>
          )
        }
      />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search doctor name, code, specialization..." />

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Add Fictional Consultant</DialogTitle></DialogHeader>
          <form onSubmit={handleAddDoctor} className="space-y-3">
            <div><Label required>Doctor Name (Fictional)</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Dr. Karthik Raja" required /></div>
            <div>
              <Label required>Department</Label>
              <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} required>
                <option value="">Select department...</option>
                {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
            <div><Label>Specialization</Label><Input value={specialization} onChange={(e) => setSpecialization(e.target.value)} /></div>
            <div><Label>Demo Qualification</Label><Input value={qualification} onChange={(e) => setQualification(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Consultation Fee (INR)</Label><Input type="number" min={0} value={feeRupees} onChange={(e) => setFeeRupees(Number(e.target.value))} /></div>
              <div><Label>Consulting Room</Label><Input value={room} onChange={(e) => setRoom(e.target.value)} /></div>
            </div>
            <div className="text-[11px] text-muted-foreground">
              Assigned Branch: {branches.find((b) => b.id === effectiveBranchId)?.name}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Save Doctor</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
