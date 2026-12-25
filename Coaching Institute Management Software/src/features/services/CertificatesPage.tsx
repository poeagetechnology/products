import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { generateCertificatePDF } from '@/services/export.service';
import { formatDate } from '@/utils/format';
import type { CertificateRecord } from '@/types/entities';

export function CertificatesPage() {
  const certs = useLiveQuery(() => db.certificates.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const settings = useLiveQuery(() => db.settings.get('default'), []);

  const columns = useMemo<ColumnDef<CertificateRecord, any>[]>(
    () => [
      { accessorKey: 'certificateNo', header: 'Certificate No', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'studentId', header: 'Student', cell: ({ getValue }) => students.find((s) => s.id === getValue())?.name ?? '—' },
      { accessorKey: 'courseId', header: 'Course', cell: ({ getValue }) => courses.find((c) => c.id === getValue())?.name ?? '—' },
      { accessorKey: 'type', header: 'Type' },
      { accessorKey: 'issueDate', header: 'Issued', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'actions',
        header: 'Download',
        cell: ({ row }) => (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const s = students.find((x) => x.id === row.original.studentId);
              const c = courses.find((x) => x.id === row.original.courseId);
              if (s && c && settings) generateCertificatePDF({ settings, student: s, course: c, certificate: row.original });
            }}
          >
            <Download className="h-3.5 w-3.5" /> PDF
          </Button>
        ),
      },
    ],
    [students, courses, settings]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Certificate Management" description="Generate printable demonstration course completion certificates (not officially accredited)." />
      <DataTable data={certs} columns={columns} exportTitle="Certificates Issued" exportFilename="poeage-certificates" />
    </div>
  );
}
