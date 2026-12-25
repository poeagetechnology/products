import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import { useAppContext } from '@/hooks/useAppContext';
import type { Employee } from '@/types/models';
import { DataTable } from '@/components/data-table/DataTable';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { toPaise } from '@/utils/money';

export const EmployeesPage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const [newOpen, setNewOpen] = useState(false);

  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('Staff Nurse (Demo)');
  const [category, setCategory] = useState<Employee['staffCategory']>('Nurses');
  const [departmentId, setDepartmentId] = useState('');
  const [shiftId, setShiftId] = useState('sh-morning');
  const [basicSalaryRupees, setBasicSalaryRupees] = useState(28000);

  const data = useLiveQuery(async () => {
    const [employees, departments, shifts, branches] = await Promise.all([
      db.employees.toArray(),
      db.departments.toArray(),
      db.shifts.toArray(),
      db.branches.toArray(),
    ]);
    return { employees, departments, shifts, branches };
  }, []);

  if (!data) return <LoadingSkeleton rows={6} />;

  const deptMap = new Map(data.departments.map((d) => [d.id, d.name]));
  const shiftMap = new Map(data.shifts.map((s) => [s.id, s.name]));
  const branchMap = new Map(data.branches.map((b) => [b.id, b.name]));

  const rows = data.employees.filter(
    (e) => selectedBranchId === 'all' || e.branchId === selectedBranchId
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !departmentId) return;
    const now = new Date().toISOString();
    const ref = await generateNextReference('employee');
    const emp: Employee = {
      id: crypto.randomUUID(),
      referenceNumber: ref,
      name: name.trim(),
      designation,
      staffCategory: category,
      departmentId,
      employmentType: 'Full-time',
      shiftId,
      joiningDate: now.slice(0, 10),
      phone: '+91 98XXX XX000',
      email: `${ref.toLowerCase()}@example.com`,
      basicSalaryPaise: toPaise(basicSalaryRupees),
      allowancesPaise: toPaise(Math.round(basicSalaryRupees * 0.2)),
      defaultDeductionsPaise: toPaise(Math.round(basicSalaryRupees * 0.05)),
      branchId: effectiveBranchId,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
      updatedBy: actor.name,
      archivedAt: null,
      revision: 1,
    };
    await db.employees.add(emp);
    toast.success(`Added employee ${emp.referenceNumber}`);
    setNewOpen(false);
    setName('');
  };

  const columns: ColumnDef<Employee, unknown>[] = [
    { accessorKey: 'referenceNumber', header: 'Employee ID', cell: ({ row }) => <span className="font-mono text-xs">{row.original.referenceNumber}</span> },
    { accessorKey: 'name', header: 'Employee Name', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'designation', header: 'Designation' },
    { id: 'dept', header: 'Department', accessorFn: (r) => deptMap.get(r.departmentId) ?? '—' },
    { id: 'branch', header: 'Branch', accessorFn: (r) => branchMap.get(r.branchId ?? '') ?? '—' },
    { accessorKey: 'employmentType', header: 'Type' },
    { id: 'shift', header: 'Shift', accessorFn: (r) => shiftMap.get(r.shiftId) ?? '—' },
    { accessorKey: 'joiningDate', header: 'Joined', cell: ({ row }) => <span className="tabular-nums">{row.original.joiningDate}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Staff & Human Resource Directory"
        description="Fictional hospital staff roster with department, shift assignments, and salary structures."
        actions={
          can('employees', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> Add Demo Employee
            </Button>
          )
        }
      />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search employee ID, name, designation..." />

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Add Fictional Employee</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div><Label required>Fictional Employee Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
            <div><Label required>Designation</Label><Input value={designation} onChange={(e) => setDesignation(e.target.value)} required /></div>
            <div>
              <Label>Staff Category</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value as Employee['staffCategory'])}>
                {['Doctors', 'Nurses', 'Receptionists', 'Pharmacists', 'Laboratory Staff', 'Radiology Staff', 'Accountants', 'Administrative Staff', 'Housekeeping Staff', 'Technicians', 'Drivers', 'Security Staff'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Department</Label>
              <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} required>
                <option value="">Select department...</option>
                {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Shift</Label>
              <Select value={shiftId} onChange={(e) => setShiftId(e.target.value)}>
                {data.shifts.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.startTime}-{s.endTime})</option>)}
              </Select>
            </div>
            <div><Label>Basic Salary (INR)</Label><Input type="number" min={0} value={basicSalaryRupees} onChange={(e) => setBasicSalaryRupees(Number(e.target.value))} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Save Employee</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
