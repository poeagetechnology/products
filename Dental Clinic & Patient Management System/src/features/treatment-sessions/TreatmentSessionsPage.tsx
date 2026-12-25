import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { CheckCircle2 } from 'lucide-react';
import { db } from '@/database/db';
import { formatDateDisplay, nowISO } from '@/utils/date';
import { deductSessionInventorySafe, logActivity } from '@/domain/services';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { toast } from 'sonner';

export const TreatmentSessionsPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [sessions, patients, dentists, chairs] = await Promise.all([
      db.treatmentSessions.toArray(),
      db.patients.toArray(),
      db.dentists.toArray(),
      db.chairs.toArray(),
    ]);
    return { sessions, patients, dentists, chairs };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const patMap = new Map(data.patients.map((p) => [p.id, p.fullName]));
    const denMap = new Map(data.dentists.map((d) => [d.id, d.name]));
    const chrMap = new Map(data.chairs.map((c) => [c.id, c.name]));
    return data.sessions
      .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate))
      .map((s) => ({
        ...s,
        patientName: patMap.get(s.patientId) || 'Unknown',
        dentistName: denMap.get(s.dentistId) || 'Unknown',
        chairName: chrMap.get(s.chairId || '') || '—',
      }));
  }, [data]);

  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'referenceNumber', header: 'Session ID', cell: ({ row }) => <span className="font-mono text-xs font-semibold text-primary">{row.original.referenceNumber}</span> },
    { accessorKey: 'patientName', header: 'Patient' },
    { accessorKey: 'procedureName', header: 'Procedure', cell: ({ row }) => <span className="text-xs">{row.original.procedureName}</span> },
    { accessorKey: 'toothNumber', header: 'FDI', cell: ({ row }) => <span className="font-mono text-xs tabular-nums">{row.original.toothNumber || '—'}</span> },
    { accessorKey: 'dentistName', header: 'Dentist', cell: ({ row }) => <span className="text-xs">{row.original.dentistName}</span> },
    { accessorKey: 'sessionDate', header: 'Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDateDisplay(row.original.sessionDate)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          {row.original.status !== 'Recorded Complete' && (
            <Button
              size="xs"
              variant="outline"
              onClick={async () => {
                await db.treatmentSessions.update(row.original.id, { status: 'Recorded Complete', updatedAt: nowISO() });
                await deductSessionInventorySafe(row.original.id);
                await logActivity('Treatment Sessions', 'Complete', `Completed ${row.original.referenceNumber}`, row.original.referenceNumber);
                toast.success(`Marked ${row.original.referenceNumber} complete.`);
              }}
            >
              <CheckCircle2 className="h-3 w-3 text-success" /> Complete
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Treatment Sessions"
        description="Track administrative treatment session documentation, chair usage, and confirmed inventory deductions."
      />
      <DataTable data={rows as Record<string, unknown>[]} columns={columns as ColumnDef<Record<string, unknown>, unknown>[]} searchPlaceholder="Search session ID, patient, procedure..." exportTitle="Treatment Sessions — Demo" exportFilename="poeage-dental-sessions" />
    </div>
  );
};
