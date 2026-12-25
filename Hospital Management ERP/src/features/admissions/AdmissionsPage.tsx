import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { BedDouble, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { calculateLengthOfStayDays } from '@/domain/services/admissionService';
import type { Admission } from '@/types/models';
import { DataTable } from '@/components/data-table/DataTable';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR } from '@/utils/money';

export const AdmissionsPage: React.FC = () => {
  const { selectedBranchId, can, settings } = useAppContext();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('all');

  const data = useLiveQuery(async () => {
    const [admissions, patients, doctors, departments, wards, beds] = await Promise.all([
      db.admissions.toArray(),
      db.patients.toArray(),
      db.doctors.toArray(),
      db.departments.toArray(),
      db.wards.toArray(),
      db.beds.toArray(),
    ]);
    return { admissions, patients, doctors, departments, wards, beds };
  }, []);

  if (!data) return <LoadingSkeleton rows={6} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const doctorMap = new Map(data.doctors.map((d) => [d.id, d]));
  const deptMap = new Map(data.departments.map((d) => [d.id, d]));
  const wardMap = new Map(data.wards.map((w) => [w.id, w]));
  const bedMap = new Map(data.beds.map((b) => [b.id, b]));

  const rows = data.admissions
    .filter((a) => selectedBranchId === 'all' || a.branchId === selectedBranchId)
    .filter((a) => statusFilter === 'all' || a.status === statusFilter)
    .sort((a, b) => b.admissionDateTime.localeCompare(a.admissionDateTime));

  const columns: ColumnDef<Admission, unknown>[] = [
    {
      accessorKey: 'referenceNumber',
      header: 'Admission #',
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => navigate(`/admissions/${row.original.id}`)}
          className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums whitespace-nowrap"
        >
          {row.original.referenceNumber}
        </button>
      ),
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
      id: 'ward',
      header: 'Ward',
      accessorFn: (r) => wardMap.get(r.wardId)?.name ?? '—',
    },
    {
      id: 'bed',
      header: 'Bed #',
      accessorFn: (r) => bedMap.get(r.bedId)?.bedNumber ?? '—',
    },
    {
      accessorKey: 'admissionDateTime',
      header: 'Admitted On',
      cell: ({ row }) => <span className="tabular-nums text-xs">{row.original.admissionDateTime.slice(0, 10)}</span>,
    },
    {
      id: 'los',
      header: 'LOS',
      cell: ({ row }) => {
        const days = calculateLengthOfStayDays(
          row.original.admissionDateTime,
          row.original.actualDischargeDateTime,
          settings.admissions.roomChargePolicy
        );
        return <span className="tabular-nums">{days} d</span>;
      },
    },
    {
      id: 'estCharges',
      header: 'Est. Room Charges',
      cell: ({ row }) => {
        const days = calculateLengthOfStayDays(
          row.original.admissionDateTime,
          row.original.actualDischargeDateTime,
          settings.admissions.roomChargePolicy
        );
        const rate = bedMap.get(row.original.bedId)?.dailyChargePaise ?? 0;
        return <span className="tabular-nums font-medium">{formatINR(days * rate)}</span>;
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: 'Workspace',
      enableSorting: false,
      cell: ({ row }) => (
        <Button size="sm" variant="outline" onClick={() => navigate(`/admissions/${row.original.id}`)}>
          Open
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="IPD & Admission Management"
        description="Manage inpatient admissions, bed allocations, transfers, length-of-stay calculations, and discharge preparation."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/beds')}>
              <BedDouble className="h-4 w-4" /> Bed Map
            </Button>
            {can('admissions', 'create') && (
              <Button size="sm" onClick={() => navigate('/admissions/new')}>
                <Plus className="h-4 w-4" /> New Admission
              </Button>
            )}
          </div>
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search IPD #, patient, ward, bed..."
        toolbarExtra={
          <Select
            aria-label="Filter admission status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-44 text-xs"
          >
            <option value="all">All Statuses</option>
            {['Planned', 'Admitted', 'In Transfer', 'Discharge Planned', 'Discharged', 'Cancelled'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        }
      />
    </div>
  );
};
