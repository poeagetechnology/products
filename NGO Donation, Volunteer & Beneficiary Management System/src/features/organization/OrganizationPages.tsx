import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { CheckSquare, Eye, FileUp, ShieldAlert } from 'lucide-react';
import { db } from '@/database/db';
import { formatBytes, formatDate, makeRef, uuid } from '@/utils/format';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Modal, PageHeader, StatusBadge } from '@/components/common/ui';
import type { DocumentRecord } from '@/types/models';

export function EmployeesPage() {
  const rows = useLiveQuery(() => db.employees.filter((e) => !e.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Employees" subtitle="Organization staff directory across Tamil Nadu branches" />
      <DataTable
        data={rows}
        exportTitle="Employees"
        exportHeaders={['Ref', 'Name', 'Designation', 'Email', 'Type', 'Status']}
        exportRow={(e) => [e.ref, e.fullName, e.designation, e.email, e.employmentType, e.status]}
        columns={[
          { accessorKey: 'ref', header: 'ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'fullName', header: 'Full Name' },
          { accessorKey: 'designation', header: 'Designation' },
          { accessorKey: 'email', header: 'Email' },
          { accessorKey: 'employmentType', header: 'Type' },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function DepartmentsPage() {
  const rows = useLiveQuery(() => db.departments.filter((d) => !d.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Departments" subtitle="Functional units supporting operations & compliance" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rows.map((d) => (
          <Card key={d.id} className="p-4">
            <div className="flex justify-between">
              <span className="font-mono text-xs text-[var(--text-secondary)]">{d.ref} • {d.code}</span>
              <StatusBadge status={d.status} />
            </div>
            <h3 className="mt-2 font-heading text-base font-bold">{d.name}</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">{d.description}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function BranchesPage() {
  const rows = useLiveQuery(() => db.branches.filter((b) => !b.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Branches" subtitle="Regional offices serving communities across Tamil Nadu" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rows.map((b) => (
          <Card key={b.id} className="p-4">
            <div className="flex justify-between">
              <span className="font-mono text-xs text-[var(--text-secondary)]">{b.ref} • {b.code}</span>
              <StatusBadge status={b.status} />
            </div>
            <h3 className="mt-2 font-heading text-base font-bold">{b.name}</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">{b.address}</p>
            <p className="mt-2 text-xs">{b.email} • {b.mobile}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function TasksPage() {
  const rows = useLiveQuery(() => db.tasks.filter((t) => !t.archived).toArray(), [], []);
  const markDone = async (id: string) => {
    await db.tasks.update(id, { status: 'Completed', updatedAt: new Date().toISOString() });
    toast.success('Task marked Completed.');
  };
  return (
    <div className="space-y-4">
      <PageHeader title="Task Management" subtitle="Organizational workflow tracking across programs & teams" />
      <DataTable
        data={rows}
        exportTitle="Tasks"
        exportHeaders={['Ref', 'Title', 'Priority', 'Due Date', 'Status']}
        exportRow={(t) => [t.ref, t.title, t.priority, t.dueDate, t.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'title', header: 'Task Title' },
          { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          {
            id: 'done',
            header: 'Action',
            enableSorting: false,
            cell: ({ row }) =>
              row.original.status !== 'Completed' ? (
                <Button variant="outline" size="sm" onClick={() => markDone(row.original.id)}>
                  <CheckSquare className="h-3.5 w-3.5 text-emerald-600" />
                  Done
                </Button>
              ) : null,
          },
        ]}
      />
    </div>
  );
}

export function MeetingsPage() {
  const rows = useLiveQuery(() => db.meetings.filter((m) => !m.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Meetings" subtitle="Board reviews, program syncs, and volunteer huddles" />
      <DataTable
        data={rows}
        exportTitle="Meetings"
        exportHeaders={['Ref', 'Title', 'Type', 'Date', 'Time', 'Location', 'Status']}
        exportRow={(m) => [m.ref, m.title, m.type, m.date, m.time, m.location, m.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'title', header: 'Title' },
          { accessorKey: 'type', header: 'Type' },
          { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'time', header: 'Time' },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function DocumentsPage() {
  const docs = useLiveQuery(() => db.documents.filter((d) => !d.archived).toArray(), [], []);
  const [previewDoc, setPreviewDoc] = useState<{ rec: DocumentRecord; text: string } | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File exceeds 5 MB demo upload limit.');
      return;
    }
    const id = uuid();
    const now = new Date().toISOString();
    await db.documents.put({
      id,
      ref: makeRef('DOC', docs.length + 1, 3),
      fileName: file.name,
      category: 'Program Documents',
      description: 'Uploaded via Document Management (stored in IndexedDB).',
      financialYear: 'FY 2026-27',
      fileType: file.type || 'application/octet-stream',
      fileSizeBytes: file.size,
      uploadedBy: 'Kavitha Subramanian',
      uploadDate: now.slice(0, 10),
      hasBlob: true,
      tags: ['uploaded'],
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
      archived: false,
      version: 1,
    });
    await db.documentBlobs.put({
      id: `blob-${id}`,
      documentId: id,
      mimeType: file.type || 'application/octet-stream',
      blob: file,
      createdAt: now,
    });
    toast.success(`Uploaded "${file.name}" to IndexedDB.`);
    e.target.value = '';
  };

  const openPreview = async (rec: DocumentRecord) => {
    const blobRec = await db.documentBlobs.where('documentId').equals(rec.id).first();
    if (!blobRec) {
      toast.info('Metadata-only demo record (no attached file blob).');
      return;
    }
    if (blobRec.mimeType.startsWith('text/')) {
      const text = await blobRec.blob.text();
      setPreviewDoc({ rec, text });
    } else {
      const url = URL.createObjectURL(blobRec.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = rec.fileName;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${rec.fileName}.`);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Document Management"
        subtitle="Files & blobs stored inside IndexedDB (never inside LocalStorage)"
        actions={
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-[#166534] px-3.5 text-sm font-medium text-white hover:bg-[#14532d]">
            <FileUp className="h-4 w-4" />
            Upload File
            <input type="file" className="hidden" onChange={handleUpload} />
          </label>
        }
      />
      <DataTable
        data={docs}
        exportTitle="Documents"
        exportHeaders={['Ref', 'File Name', 'Category', 'Size', 'Uploaded', 'Has Blob', 'Status']}
        exportRow={(d) => [d.ref, d.fileName, d.category, formatBytes(d.fileSizeBytes), d.uploadDate, d.hasBlob ? 'Yes' : 'No', d.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'fileName', header: 'File Name' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'fileSizeBytes', header: 'Size', cell: ({ getValue }) => formatBytes(Number(getValue())) },
          { accessorKey: 'uploadDate', header: 'Uploaded', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'hasBlob', header: 'Stored Blob', cell: ({ getValue }) => (getValue() ? <StatusBadge status="Active" /> : <span className="text-xs text-[var(--text-secondary)]">Meta</span>) },
          {
            id: 'preview',
            header: 'Open',
            enableSorting: false,
            cell: ({ row }) => (
              <Button variant="ghost" size="icon" onClick={() => openPreview(row.original)} title="Preview / Download">
                <Eye className="h-4 w-4" />
              </Button>
            ),
          },
        ]}
      />

      <Modal open={Boolean(previewDoc)} onClose={() => setPreviewDoc(null)} title={previewDoc?.rec.fileName ?? 'Preview'}>
        <pre className="whitespace-pre-wrap rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-4 text-xs leading-relaxed">
          {previewDoc?.text}
        </pre>
      </Modal>
    </div>
  );
}

export function CompliancePage() {
  const rows = useLiveQuery(() => db.complianceRecords.filter((c) => !c.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Compliance Management (Demo Tracker)"
        subtitle="Configurable demonstration schedules for Indian nonprofits — not official government status or legal advice"
      />
      <Card className="flex items-center gap-2 border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
        <ShieldAlert className="h-4 w-4 shrink-0" />
        <span>All 12AB, 80G, CSR-1, and FCRA entries below are fictional configurable demonstration placeholders.</span>
      </Card>
      <DataTable
        data={rows}
        exportTitle="Compliance Tracker"
        exportHeaders={['Ref', 'Category', 'Reg Ref (Demo)', 'Due Date', 'Expiry', 'Status']}
        exportRow={(c) => [c.ref, c.category, c.registrationRef, c.dueDate, c.expiryDate ?? '', c.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'category', header: 'Compliance Category' },
          { accessorKey: 'registrationRef', header: 'Demo Ref' },
          { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ getValue }) => (getValue() ? formatDate(String(getValue())) : '—') },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function CommunicationsPage() {
  const rows = useLiveQuery(() => db.communications.orderBy('date').reverse().toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Communication Centre"
        subtitle="Drafts and simulated communication logs — no external emails, SMS, or WhatsApp messages sent"
      />
      <DataTable
        data={rows}
        exportTitle="Communications Log"
        exportHeaders={['Ref', 'Date', 'Channel', 'Recipient', 'Category', 'Subject', 'Status']}
        exportRow={(c) => [c.ref, c.date, c.channel, c.recipientName, c.category, c.subject, c.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'channel', header: 'Channel' },
          { accessorKey: 'recipientName', header: 'Recipient' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}
