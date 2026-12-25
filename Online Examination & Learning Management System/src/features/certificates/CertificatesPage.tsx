import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { BadgeCheck, Download, Plus, Search } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { generateCertificatePdf } from '@/services/document.service';
import { formatDate, generateId } from '@/utils';
import type { Certificate } from '@/types/models';

export const CertificatesPage: React.FC = () => {
  const certificates = useLiveQuery(() => db.certificates.toArray(), []) ?? [];
  const learners = useLiveQuery(() => db.learners.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);

  const issueDemoCert = async () => {
    const l = learners[0];
    const c = courses[0];
    if (!l || !c) return;
    const now = new Date().toISOString();
    const cert: Certificate = {
      id: generateId('cert'),
      certificateNumber: `POEAGE-CERT-2026-${String(certificates.length + 1).padStart(4, '0')}`,
      referenceCode: `REF-${Date.now().toString(36).toUpperCase()}`,
      learnerId: l.id,
      learnerName: l.name,
      courseId: c.id,
      courseTitle: c.title,
      institutionId: c.institutionId,
      templateId: 'ctpl_1',
      completionDate: now.slice(0, 10),
      issueDate: now.slice(0, 10),
      approverName: 'Dr. Aravindhan Sundaram',
      status: 'Issued',
      createdAt: now,
      updatedAt: now,
      createdBy: 'admin',
      updatedBy: 'admin',
    };
    await db.certificates.put(cert);
    setPreviewCert(cert);
    toast.success(`Issued ${cert.certificateNumber}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Certification Management"
        description={`${certificates.length} issued demonstration certificates. All certificates carry a DEMO identifier.`}
        actions={
          <button
            onClick={issueDemoCert}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground"
          >
            <Plus className="h-3.5 w-3.5" /> Issue Demo Certificate
          </button>
        }
      />

      {previewCert && (
        <div className="rounded-xl border-2 border-primary/40 bg-card p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
              <BadgeCheck className="h-4 w-4" /> DEMO Certificate Preview
            </span>
            <h3 className="text-xl font-bold">{previewCert.learnerName}</h3>
            <p className="text-sm text-muted-foreground">{previewCert.courseTitle}</p>
            <p className="text-xs font-mono text-muted-foreground">{previewCert.certificateNumber} • Ref: {previewCert.referenceCode}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="rounded border bg-white p-2">
              <QRCodeSVG value={`POEAGE-DEMO:${previewCert.referenceCode}`} size={72} />
            </div>
            <button
              onClick={() => generateCertificatePdf(previewCert)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground"
            >
              <Download className="h-4 w-4" /> Download PDF
            </button>
          </div>
        </div>
      )}

      <DataTable
        data={certificates}
        exportFilename="poeage-certificates"
        onRowClick={(c) => setPreviewCert(c)}
        columns={[
          { accessorKey: 'certificateNumber', header: 'Certificate No', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'referenceCode', header: 'Ref Code', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'learnerName', header: 'Learner' },
          { accessorKey: 'courseTitle', header: 'Course' },
          { accessorKey: 'issueDate', header: 'Issued', cell: ({ getValue }) => <span className="font-mono text-xs">{formatDate(String(getValue()))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          {
            id: 'dl',
            header: 'PDF',
            cell: ({ row }) => (
              <button
                onClick={(e) => { e.stopPropagation(); generateCertificatePdf(row.original); }}
                className="inline-flex h-7 items-center gap-1 rounded border px-2 text-[11px] hover:bg-muted"
              >
                <Download className="h-3 w-3" /> PDF
              </button>
            ),
          },
        ]}
      />
    </div>
  );
};

export const CertificateLookupPage: React.FC = () => {
  const [refCode, setRefCode] = useState('');
  const [searched, setSearched] = useState(false);
  const certificates = useLiveQuery(() => db.certificates.toArray(), []) ?? [];
  const match = refCode.trim()
    ? certificates.find(
        (c) =>
          c.referenceCode.toLowerCase() === refCode.trim().toLowerCase() ||
          c.certificateNumber.toLowerCase() === refCode.trim().toLowerCase()
      )
    : undefined;

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader
        title="Local Certificate Reference Lookup"
        description="Checks the local browser demonstration database only. Does not verify official accreditation."
      />
      <div className="flex gap-2">
        <input
          value={refCode}
          onChange={(e) => { setRefCode(e.target.value); setSearched(true); }}
          placeholder="Enter Certificate Number or Reference Code (e.g., POEAGE-CERT-2026-0001)"
          className="h-10 flex-1 rounded-md border bg-card px-3 text-sm font-mono"
        />
        <button onClick={() => setSearched(true)} className="inline-flex h-10 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground">
          <Search className="h-4 w-4" /> Lookup
        </button>
      </div>
      {searched && (
        match ? (
          <div className="rounded-lg border bg-card p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-primary font-semibold">{match.certificateNumber}</span>
              <StatusBadge status={match.status} />
            </div>
            <h3 className="text-lg font-bold">{match.learnerName}</h3>
            <p className="text-sm text-muted-foreground">{match.courseTitle}</p>
            <p className="text-xs font-mono text-muted-foreground">Issued: {formatDate(match.issueDate)} • DEMO IDENTIFIER</p>
          </div>
        ) : (
          <div className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">
            No matching record found in the local demonstration database.
          </div>
        )
      )}
    </div>
  );
};
