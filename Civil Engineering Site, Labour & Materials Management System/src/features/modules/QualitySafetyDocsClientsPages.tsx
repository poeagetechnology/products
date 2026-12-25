import { type ColumnDef } from '@tanstack/react-table';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { CrudModulePage } from '../../components/common/CrudModulePage';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { db } from '../../database/db';
import type {
  Client,
  ClientUpdate,
  MaterialTestRecord,
  NonConformanceReport,
  QualityInspection,
  SafetyRecord,
  SiteDocument,
} from '../../types/models';
import { formatDate, formatDateTime } from '../../utils/format';

export function QualityInspectionsPage() {
  const data = useLiveQuery(() => db.qualityInspections.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<QualityInspection, unknown>[] = [
    { accessorKey: 'code', header: 'QC No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'inspectionDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'inspectionType', header: 'Inspection Type' },
    { accessorKey: 'inspectorName', header: 'Inspector' },
    { id: 'chk', header: 'Checklist', cell: ({ row }) => <span className="font-mono-tech">{row.original.checklistPassed}/{row.original.checklistTotal}</span> },
    { accessorKey: 'observations', header: 'Observations' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<QualityInspection>
      title="Quality Inspections"
      description="Demonstration QA/QC checklists across reinforcement, formwork, concrete, masonry, and waterproofing."
      entityName="Inspection"
      refPrefix="QC"
      table={db.qualityInspections}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="passed"
      statusOptions={['requested', 'scheduled', 'in_progress', 'passed', 'failed', 'reinspection_required']}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'Type', key: 'type' }, { header: 'Inspector', key: 'ins' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, date: r.inspectionDate, type: r.inspectionType, ins: r.inspectorName, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'inspectionType', label: 'Inspection Type', type: 'select', required: true, options: ['Reinforcement inspection', 'Formwork inspection', 'Concrete work inspection', 'Masonry inspection', 'Waterproofing inspection', 'Plastering inspection'].map((v) => ({ value: v, label: v })) },
        { name: 'inspectorName', label: 'Inspector', type: 'text', defaultValue: 'Anitha Selvam', required: true },
        { name: 'inspectionDate', label: 'Date', type: 'date', required: true },
        { name: 'observations', label: 'Observations', type: 'textarea', required: true },
      ]}
      beforeSave={(v) => ({ ...v, checklistPassed: 10, checklistTotal: 10, status: 'scheduled' })}
    />
  );
}

export function MaterialTestingPage() {
  const data = useLiveQuery(() => db.materialTests.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const mName = (id: string) => materials.find((m) => m.id === id)?.name ?? '—';
  const columns: ColumnDef<MaterialTestRecord, unknown>[] = [
    { accessorKey: 'code', header: 'Test Ref', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'testType', header: 'Test Type' },
    { accessorKey: 'materialId', header: 'Material', cell: ({ row }) => mName(row.original.materialId) },
    { accessorKey: 'batchRef', header: 'Batch' },
    { accessorKey: 'recordedResult', header: 'Result', cell: ({ getValue }) => <span className="font-mono-tech font-semibold">{String(getValue())}</span> },
    { accessorKey: 'assessment', header: 'Assessment', cell: ({ getValue }) => <StatusBadge status={String(getValue()) === 'pass' ? 'passed' : String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<MaterialTestRecord>
      title="Material Testing Records"
      description="Fictional demonstration lab test logs (cube strength, slump, steel, aggregate). Not certified lab certificates."
      entityName="Test Record"
      refPrefix="TEST"
      table={db.materialTests}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="verified"
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Test', key: 'test' }, { header: 'Material', key: 'mat' }, { header: 'Result', key: 'res' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, test: r.testType, mat: mName(r.materialId), res: r.recordedResult, status: r.status })}
      disableCreate
    />
  );
}

export function NcrPage() {
  const data = useLiveQuery(() => db.ncrRecords.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<NonConformanceReport, unknown>[] = [
    { accessorKey: 'code', header: 'NCR No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'raisedDate', header: 'Raised', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'description', header: 'Non-Conformance' },
    { accessorKey: 'severity', header: 'Severity', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'responsiblePerson', header: 'Owner' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<NonConformanceReport>
      title="Non-Conformance Reports (NCR)"
      description="Track root cause, corrective actions, and closure verification."
      entityName="NCR"
      refPrefix="NCR"
      table={db.ncrRecords}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="closed"
      statusOptions={['open', 'in_progress', 'pending_verification', 'closed']}
      exportColumns={[{ header: 'NCR No', key: 'code' }, { header: 'Description', key: 'desc' }, { header: 'Severity', key: 'sev' }, { header: 'Owner', key: 'own' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, desc: r.description, sev: r.severity, own: r.responsiblePerson, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'severity', label: 'Severity', type: 'select', defaultValue: 'major', options: ['minor', 'major', 'critical'].map((v) => ({ value: v, label: v })) },
        { name: 'responsiblePerson', label: 'Responsible Person', type: 'text', required: true },
        { name: 'dueDate', label: 'Due Date', type: 'date', required: true },
        { name: 'description', label: 'Description', type: 'textarea', required: true },
        { name: 'correctiveAction', label: 'Corrective Action', type: 'textarea', required: true },
      ]}
      beforeSave={(v) => ({ ...v, raisedDate: new Date().toISOString().slice(0, 10), rootCause: 'Under site review', status: 'open' })}
    />
  );
}

export function SafetyRecordsPage({ recordType, title }: { recordType: SafetyRecord['recordType']; title: string }) {
  const data = useLiveQuery(() => db.safetyRecords.where('recordType').equals(recordType).toArray(), [recordType]) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<SafetyRecord, unknown>[] = [
    { accessorKey: 'code', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'recordDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'title', header: 'Title / Item' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'riskLevel', header: 'Risk', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'assignedTo', header: 'Safety Lead' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<SafetyRecord>
      title={title}
      description="Safety recordkeeping only — does not replace qualified site HSE professionals or statutory inspections."
      entityName="Safety Record"
      refPrefix="SAF"
      table={db.safetyRecords}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="closed"
      exportColumns={[{ header: 'Ref', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'Title', key: 'title' }, { header: 'Risk', key: 'risk' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, date: r.recordDate, title: r.title, risk: r.riskLevel, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'title', label: 'Title', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'text', defaultValue: 'Site Safety' },
        { name: 'riskLevel', label: 'Risk Level', type: 'select', defaultValue: 'medium', options: ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v })) },
        { name: 'assignedTo', label: 'Assigned To', type: 'text', defaultValue: 'Saravanan T.', required: true },
        { name: 'description', label: 'Description', type: 'textarea', required: true },
      ]}
      beforeSave={(v) => ({ ...v, recordDate: new Date().toISOString().slice(0, 10), recordType, status: 'open' })}
    />
  );
}

export function DocumentsPage({ mode = 'all' }: { mode?: 'all' | 'drawings' | 'expiry' }) {
  const data = useLiveQuery(() => db.siteDocuments.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<SiteDocument, unknown>[] = [
    { accessorKey: 'code', header: 'Doc No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'title', header: 'Title' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'revision', header: 'Rev', cell: ({ getValue }) => <span className="font-mono-tech font-bold">{String(getValue())}</span> },
    { accessorKey: 'issueDate', header: 'Issue Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ getValue }) => formatDate(String(getValue() ?? '')) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<SiteDocument>
      title={mode === 'drawings' ? 'Construction Drawings & Revisions' : mode === 'expiry' ? 'Document Expiry Reminders' : 'Site Documents'}
      description="Revision-controlled drawings, test reports, approvals, and site records."
      entityName="Document"
      refPrefix={mode === 'drawings' ? 'DWG' : 'DOC'}
      table={db.siteDocuments}
      data={data}
      columns={columns}
      sites={sites}
      filterFn={(r) => (mode === 'drawings' ? r.fileType === 'drawing' : mode === 'expiry' ? Boolean(r.expiryDate) : true)}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Title', key: 'title' }, { header: 'Category', key: 'cat' }, { header: 'Rev', key: 'rev' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, title: r.title, cat: r.category, rev: r.revision, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'title', label: 'Document Title', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'text', required: true, defaultValue: mode === 'drawings' ? 'Construction drawings' : 'Approval documents' },
        { name: 'revision', label: 'Revision', type: 'text', defaultValue: 'R0' },
        { name: 'issueDate', label: 'Issue Date', type: 'date', required: true },
        { name: 'expiryDate', label: 'Expiry Date', type: 'date' },
      ]}
      beforeSave={(v) => ({ ...v, uploadedBy: 'Karthik Subramanian', fileName: `${String(v.title).slice(0, 18)}.pdf`, fileType: mode === 'drawings' ? 'drawing' : 'pdf', status: mode === 'drawings' ? 'issued_for_construction' : 'approved' })}
    />
  );
}

export function ClientsPage() {
  const data = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const columns: ColumnDef<Client, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Client Name' },
    { accessorKey: 'contactPerson', header: 'Contact Person' },
    { accessorKey: 'mobile', header: 'Mobile' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'paymentTerms', header: 'Terms' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<Client>
      title="Clients Directory"
      description="Client records connected to construction projects, sites, progress updates, and billing."
      entityName="Client"
      refPrefix="CLI"
      table={db.clients}
      data={data}
      columns={columns}
      hasSiteFilter={false}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Client', key: 'name' }, { header: 'Contact', key: 'contact' }, { header: 'City', key: 'city' }]}
      getExportRow={(r) => ({ code: r.code, name: r.name, contact: r.contactPerson, city: r.city })}
      fields={[
        { name: 'name', label: 'Client Name', type: 'text', required: true },
        { name: 'companyName', label: 'Company Name', type: 'text', required: true },
        { name: 'contactPerson', label: 'Contact Person', type: 'text', required: true },
        { name: 'mobile', label: 'Mobile', type: 'text', required: true },
        { name: 'city', label: 'City', type: 'text', required: true },
        { name: 'paymentTerms', label: 'Payment Terms', type: 'text', defaultValue: 'Milestone Based' },
      ]}
      beforeSave={(v) => ({ ...v, email: 'client@demo.example', address: `${v.city}, Tamil Nadu`, status: 'active' })}
    />
  );
}

export function ClientUpdatesPage() {
  const data = useLiveQuery(() => db.clientUpdates.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const columns: ColumnDef<ClientUpdate, unknown>[] = [
    { accessorKey: 'code', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'updateDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'periodLabel', header: 'Period' },
    { accessorKey: 'physicalProgress', header: 'Progress', cell: ({ getValue }) => <span className="font-mono-tech font-bold text-primary">{String(getValue())}%</span> },
    { accessorKey: 'summary', header: 'Summary' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<ClientUpdate>
      title="Client Site Progress Updates"
      description="Approved local client progress statements (not emailed externally)."
      entityName="Client Update"
      refPrefix="CUP"
      table={db.clientUpdates}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="published"
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Period', key: 'per' }, { header: 'Progress', key: 'prog' }, { header: 'Summary', key: 'sum' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, per: r.periodLabel, prog: `${r.physicalProgress}%`, sum: r.summary, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'clientId', label: 'Client', type: 'select', required: true, options: clients.map((c) => ({ value: c.id, label: c.name })) },
        { name: 'periodLabel', label: 'Reporting Period', type: 'text', required: true },
        { name: 'physicalProgress', label: 'Physical Progress %', type: 'number', required: true },
        { name: 'summary', label: 'Progress Summary', type: 'textarea', required: true },
        { name: 'upcomingWork', label: 'Upcoming Work', type: 'textarea', required: true },
      ]}
      beforeSave={(v) => ({ ...v, updateDate: new Date().toISOString().slice(0, 10), status: 'draft' })}
    />
  );
}

export function NotificationsPage() {
  const notifications = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), []) ?? [];

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    await db.notifications.bulkPut(unread.map((n) => ({ ...n, read: true })));
    toast.success('All notifications marked read');
  };

  const toggleRead = async (id: string, cur: boolean) => {
    await db.notifications.update(id, { read: !cur });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Operational Notification Centre"
        description="Alerts for low material stock, pending attendance, delayed activities, safety actions, and maintenance."
        badge={`${notifications.filter((n) => !n.read).length} unread`}
        actions={
          <button
            type="button"
            onClick={() => void markAllRead()}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-muted"
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
          </button>
        }
      />
      <div className="rounded-lg border border-border bg-surface divide-y divide-border/70">
        {notifications.map((n) => (
          <div key={n.id} className={`flex items-start gap-3 p-3.5 text-xs ${n.read ? 'opacity-70' : 'bg-primary/[0.03]'}`}>
            <div className="rounded-md bg-orange-500/10 p-1.5 text-orange-600 shrink-0 mt-0.5">
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-text">{n.title}</p>
                <StatusBadge status={n.priority} />
                <span className="ml-auto text-[10px] text-text-secondary">{formatDateTime(n.createdAt)}</span>
              </div>
              <p className="text-text-secondary mt-0.5">{n.description}</p>
              <div className="mt-2 flex items-center gap-3">
                <Link to={n.targetPath} className="font-semibold text-primary hover:underline">Open module →</Link>
                <button type="button" onClick={() => void toggleRead(n.id, n.read)} className="text-text-secondary hover:text-text">
                  {n.read ? 'Mark unread' : 'Mark read'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
