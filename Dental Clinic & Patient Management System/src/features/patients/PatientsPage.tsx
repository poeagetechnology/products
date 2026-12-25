import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Archive, RotateCcw, UserPlus } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { calculateAge, formatDateDisplay, nowISO } from '@/utils/date';
import { formatINR } from '@/utils/money';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, NativeSelect, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { logActivity } from '@/domain/services';
import { toast } from 'sonner';

interface PatientRow extends Record<string, unknown> {
  id: string;
  referenceNumber: string;
  fullName: string;
  age: number;
  gender: string;
  phone: string;
  city: string;
  dentistName: string;
  outstandingPaise: number;
  registrationDate: string;
  status: string;
}

export const PatientsPage: React.FC = () => {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Archived'>('Active');

  const raw = useLiveQuery(async () => {
    const [patients, dentists, invoices] = await Promise.all([
      db.patients.toArray(),
      db.dentists.toArray(),
      db.invoices.toArray(),
    ]);
    return { patients, dentists, invoices };
  }, []);

  const rows: PatientRow[] = useMemo(() => {
    if (!raw) return [];
    const denMap = new Map(raw.dentists.map((d) => [d.id, d.name]));
    const balMap = new Map<string, number>();
    raw.invoices.forEach((inv) => {
      if (inv.status !== 'Cancelled' && inv.status !== 'Draft') {
        balMap.set(inv.patientId, (balMap.get(inv.patientId) || 0) + inv.outstandingPaise);
      }
    });
    return raw.patients
      .filter((p) => (branchId === 'all' || p.branchId === branchId) && (statusFilter === 'all' || p.status === statusFilter))
      .sort((a, b) => b.registrationDate.localeCompare(a.registrationDate))
      .map((p) => ({
        id: p.id,
        referenceNumber: p.referenceNumber,
        fullName: p.fullName,
        age: calculateAge(p.dateOfBirth),
        gender: p.gender,
        phone: p.phone,
        city: p.city,
        dentistName: denMap.get(p.preferredDentistId || '') || 'Unassigned',
        outstandingPaise: balMap.get(p.id) || 0,
        registrationDate: p.registrationDate,
        status: p.status,
      }));
  }, [raw, branchId, statusFilter]);

  const columns: ColumnDef<PatientRow, unknown>[] = useMemo(
    () => [
      {
        accessorKey: 'referenceNumber',
        header: 'Patient ID',
        cell: ({ row }) => <span className="font-mono text-xs font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span>,
      },
      {
        accessorKey: 'fullName',
        header: 'Patient Name',
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-text-primary">{row.original.fullName}</div>
            <div className="text-[11px] text-text-muted">{row.original.city}</div>
          </div>
        ),
      },
      {
        accessorKey: 'age',
        header: 'Age / Gender',
        cell: ({ row }) => <span className="tabular-nums text-xs">{row.original.age} yrs • {row.original.gender}</span>,
      },
      { accessorKey: 'phone', header: 'Contact (Demo)', cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.phone}</span> },
      { accessorKey: 'dentistName', header: 'Assigned Dentist', cell: ({ row }) => <span className="text-xs">{row.original.dentistName}</span> },
      {
        accessorKey: 'outstandingPaise',
        header: 'Balance',
        cell: ({ row }) => (
          <span className={`tabular-nums text-xs font-semibold ${row.original.outstandingPaise > 0 ? 'text-warning' : 'text-text-muted'}`}>
            {formatINR(row.original.outstandingPaise)}
          </span>
        ),
      },
      {
        accessorKey: 'registrationDate',
        header: 'Registered',
        cell: ({ row }) => <span className="text-xs tabular-nums">{formatDateDisplay(row.original.registrationDate)}</span>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="xs" onClick={() => navigate(`/patients/${row.original.id}`)}>View</Button>
            {row.original.status === 'Active' ? (
              <Button
                variant="ghost"
                size="xs"
                title="Archive patient"
                onClick={async () => {
                  await db.patients.update(row.original.id, { status: 'Archived', archivedAt: nowISO(), updatedAt: nowISO() });
                  await logActivity('Patients', 'Archive', `Archived patient ${row.original.fullName}`, row.original.referenceNumber);
                  toast.success(`Archived ${row.original.fullName}.`);
                }}
              >
                <Archive className="h-3.5 w-3.5 text-text-muted" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="xs"
                title="Restore patient"
                onClick={async () => {
                  await db.patients.update(row.original.id, { status: 'Active', archivedAt: null, updatedAt: nowISO() });
                  await logActivity('Patients', 'Restore', `Restored patient ${row.original.fullName}`, row.original.referenceNumber);
                  toast.success(`Restored ${row.original.fullName}.`);
                }}
              >
                <RotateCcw className="h-3.5 w-3.5 text-success" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [navigate]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Patient Directory"
        description="Manage fictional patient profiles, linked appointments, charts, and account balances."
        actions={
          <Button onClick={() => navigate('/patients/new')}>
            <UserPlus className="h-4 w-4" /> Register Patient
          </Button>
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search by patient name, ID, city, or dentist..."
        exportTitle="Patient Directory — Demo"
        exportFilename="poeage-dental-patients"
        onRowClick={(r) => navigate(`/patients/${r.id}`)}
        toolbarExtras={
          <NativeSelect className="w-36 text-xs" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'Active' | 'Archived')}>
            <option value="Active">Active Only</option>
            <option value="Archived">Archived Only</option>
            <option value="all">All Statuses</option>
          </NativeSelect>
        }
      />
    </div>
  );
};
