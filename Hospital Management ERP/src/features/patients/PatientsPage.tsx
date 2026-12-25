import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Archive, RotateCcw, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { archiveOrRestorePatient } from '@/domain/services/patientService';
import type { Patient } from '@/types/models';
import { DataTable } from '@/components/data-table/DataTable';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState, LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { calculateAgeYears, formatDateDisplay } from '@/utils/format';
import { exportRowsToCsv, exportRowsToExcel, exportRowsToPdf } from '@/utils/exporters';

export const PatientsPage: React.FC = () => {
  const { selectedBranchId, can, actor, settings, hospitalProfile } = useAppContext();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<'Active' | 'Archived' | 'All'>('Active');

  const data = useLiveQuery(async () => {
    const [patients, encounters, admissions] = await Promise.all([
      db.patients.toArray(),
      db.encounters.toArray(),
      db.admissions.toArray(),
    ]);
    return { patients, encounters, admissions };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const byBranch =
      selectedBranchId === 'all'
        ? data.patients
        : data.patients.filter((p) => p.branchId === selectedBranchId);
    return byBranch
      .filter((p) => statusFilter === 'All' || p.status === statusFilter)
      .sort((a, b) => b.registrationDate.localeCompare(a.registrationDate));
  }, [data, selectedBranchId, statusFilter]);

  const encounterByPatient = useMemo(() => {
    const map = new Map<string, { lastVisit: string; active: string }>();
    if (!data) return map;
    for (const e of data.encounters) {
      const prev = map.get(e.patientId);
      const isAct = e.status !== 'Completed' && e.status !== 'Cancelled';
      if (!prev || e.visitDate > prev.lastVisit) {
        map.set(e.patientId, {
          lastVisit: e.visitDate,
          active: isAct ? e.referenceNumber : prev?.active ?? '',
        });
      } else if (isAct && !prev.active) {
        prev.active = e.referenceNumber;
      }
    }
    for (const a of data.admissions) {
      if (a.status === 'Admitted' || a.status === 'Discharge Planned') {
        const prev = map.get(a.patientId) ?? { lastVisit: a.admissionDateTime.slice(0, 10), active: '' };
        prev.active = a.referenceNumber;
        map.set(a.patientId, prev);
      }
    }
    return map;
  }, [data]);

  const columns: ColumnDef<Patient, unknown>[] = [
    {
      accessorKey: 'referenceNumber',
      header: 'UHID / Patient ID',
      cell: ({ row }) => (
        <Link
          to={`/patients/${row.original.id}`}
          className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
        >
          {row.original.referenceNumber}
        </Link>
      ),
    },
    {
      accessorKey: 'fullName',
      header: 'Patient Name',
      cell: ({ row }) => (
        <div>
          <Link to={`/patients/${row.original.id}`} className="font-medium text-foreground hover:text-primary">
            {row.original.fullName}
          </Link>
          <p className="text-[11px] text-muted-foreground tabular-nums">{row.original.mobile}</p>
        </div>
      ),
    },
    {
      id: 'age',
      header: 'Age',
      accessorFn: (r) => calculateAgeYears(r.dateOfBirth),
      cell: ({ row }) => <span className="tabular-nums">{calculateAgeYears(row.original.dateOfBirth)} yrs</span>,
    },
    { accessorKey: 'gender', header: 'Gender' },
    { accessorKey: 'bloodGroup', header: 'Blood Group' },
    {
      accessorKey: 'city',
      header: 'Location',
      cell: ({ row }) => `${row.original.city}, ${row.original.district}`,
    },
    {
      id: 'lastVisit',
      header: 'Last Visit',
      cell: ({ row }) =>
        formatDateDisplay(encounterByPatient.get(row.original.id)?.lastVisit, settings.regional.dateFormat),
    },
    {
      id: 'activeEncounter',
      header: 'Active Encounter',
      cell: ({ row }) => {
        const act = encounterByPatient.get(row.original.id)?.active;
        return act ? (
          <span className="font-mono text-xs text-info">{act}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        );
      },
    },
    {
      accessorKey: 'registrationDate',
      header: 'Reg. Date',
      cell: ({ row }) => (
        <span className="tabular-nums">
          {formatDateDisplay(row.original.registrationDate, settings.regional.dateFormat)}
        </span>
      ),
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
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => navigate(`/patients/${row.original.id}`)}>
            View
          </Button>
          {can('patients', 'archive') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                const archive = row.original.status === 'Active';
                await archiveOrRestorePatient(row.original.id, archive, actor);
                toast.success(archive ? 'Patient archived.' : 'Patient restored.');
              }}
              title={row.original.status === 'Active' ? 'Archive patient' : 'Restore patient'}
            >
              {row.original.status === 'Active' ? (
                <Archive className="h-3.5 w-3.5" />
              ) : (
                <RotateCcw className="h-3.5 w-3.5" />
              )}
            </Button>
          )}
        </div>
      ),
    },
  ];

  if (!data) return <LoadingSkeleton rows={6} />;

  const exportCols = [
    { header: 'UHID', accessor: (p: Patient) => p.referenceNumber },
    { header: 'Patient Name', accessor: (p: Patient) => p.fullName },
    { header: 'Age', accessor: (p: Patient) => calculateAgeYears(p.dateOfBirth) },
    { header: 'Gender', accessor: (p: Patient) => p.gender },
    { header: 'Blood Group', accessor: (p: Patient) => p.bloodGroup },
    { header: 'City', accessor: (p: Patient) => p.city },
    { header: 'Reg. Date', accessor: (p: Patient) => p.registrationDate },
    { header: 'Status', accessor: (p: Patient) => p.status },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Patient Directory"
        description="Fictional demonstration patient registry linking appointments, OPD encounters, admissions, diagnostics, and billing."
        actions={
          can('patients', 'create') && (
            <Button size="sm" onClick={() => navigate('/patients/new')}>
              <UserPlus className="h-4 w-4" /> Register Patient
            </Button>
          )
        }
      />

      {rows.length === 0 && statusFilter === 'Active' ? (
        <EmptyState
          title="No patients registered"
          description="Register a fictional demonstration patient to begin appointments, OPD visits, or billing."
          actionLabel={can('patients', 'create') ? 'Register New Patient' : undefined}
          onAction={() => navigate('/patients/new')}
        />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          searchPlaceholder="Search patient name, UHID, city..."
          toolbarExtra={
            <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-0.5">
              {(['Active', 'Archived', 'All'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    statusFilter === st
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          }
          onExportCsv={
            can('patients', 'export')
              ? (r) => exportRowsToCsv('poeage-patients-demo', exportCols, r)
              : undefined
          }
          onExportExcel={
            can('patients', 'export')
              ? (r) =>
                  exportRowsToExcel(
                    'poeage-patients-demo',
                    'Patient Directory (Demo)',
                    hospitalProfile.name,
                    exportCols,
                    r,
                    `Status: ${statusFilter}`
                  )
              : undefined
          }
          onExportPdf={
            can('patients', 'export')
              ? (r) =>
                  exportRowsToPdf(
                    'poeage-patients-demo',
                    'Patient Directory (Demo)',
                    hospitalProfile.name,
                    exportCols,
                    r,
                    `Status: ${statusFilter}`
                  )
              : undefined
          }
        />
      )}
    </div>
  );
};
