import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { ShieldAlert, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { hasPermission } from '@/config/roles';
import { useAppStore } from '@/store/useAppStore';
import { formatDate, makeId, todayISO } from '@/utils/format';
import type { WellnessRecord, IncidentReport, SafeguardingRecord } from '@/types';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, EmptyState, FormField, Modal, PageHeader, StatusBadge, inputCls } from '@/components/common/UIPrimitives';

export function WellnessPage() {
  const { activeRole } = useAppStore();
  const records = useLiveQuery(() => db.wellnessRecords.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];

  if (!hasPermission(activeRole, 'view_wellness')) {
    return (
      <EmptyState
        icon={<ShieldAlert className="w-10 h-10 text-amber-600" />}
        title="Restricted Wellness View"
        description="Your current demonstration role does not have permission to view allergy or wellness instructions."
      />
    );
  }

  const columns: ColumnDef<WellnessRecord>[] = [
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'recordType', header: 'Type' },
    { accessorKey: 'ingredientRef', header: 'Ingredient Ref', cell: ({ row }) => row.original.ingredientRef ?? '—' },
    { accessorKey: 'description', header: 'Guardian-Provided Note' },
    { accessorKey: 'reviewedDate', header: 'Last Reviewed', cell: ({ row }) => formatDate(row.original.reviewedDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Wellness, Allergy & Dietary Records"
        description="Fictional guardian-supplied reminders only. Never prescribes medication, doses, or diagnoses."
      />
      <DataTable data={records} columns={columns} searchPlaceholder="Search wellness records..." />
    </div>
  );
}

export function IncidentsPage() {
  const { activeUserName } = useAppStore();
  const incidents = useLiveQuery(() => db.incidentReports.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ childId: 'CH-001', category: 'Accidental injury' as IncidentReport['category'], location: 'Indoor play area', factualDescription: '', immediateActions: '' });

  const handleSave = async () => {
    if (!form.factualDescription.trim()) { toast.error('Factual description is required.'); return; }
    const ch = children.find((c) => c.id === form.childId);
    if (!ch) return;
    const now = new Date().toISOString();
    await db.incidentReports.add({
      id: makeId('INC'),
      incidentCode: `INC-26-${Date.now().toString().slice(-4)}`,
      childId: ch.id,
      branchId: ch.branchId,
      classroomId: ch.classroomId,
      date: todayISO(),
      time: '11:00',
      location: form.location,
      category: form.category,
      factualDescription: form.factualDescription.trim(),
      immediateActions: form.immediateActions.trim() || 'Comforted child and notified supervisor.',
      reportingStaff: activeUserName,
      parentContacted: false,
      status: 'reported',
      createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
    });
    toast.success('Incident report logged for authorized supervisor review.');
    setOpen(false);
    setForm({ ...form, factualDescription: '', immediateActions: '' });
  };

  const columns: ColumnDef<IncidentReport>[] = [
    { accessorKey: 'incidentCode', header: 'ID' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'location', header: 'Location' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'act',
      header: 'Review',
      cell: ({ row }) =>
        row.original.status === 'reported' ? (
          <Button size="sm" variant="outline" onClick={async () => { await db.incidentReports.update(row.original.id, { status: 'under_review', supervisorReview: `Reviewed by ${activeUserName}` }); toast.success('Marked under review.'); }}>
            Review
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Incident Management"
        description="Restricted factual incident documentation. Never published to classroom feeds."
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Log Incident</Button>}
      />
      <DataTable data={incidents} columns={columns} searchPlaceholder="Search incidents..." />
      <Modal open={open} onClose={() => setOpen(false)} title="Log Fictional Incident Report">
        <div className="space-y-3">
          <FormField label="Child">
            <select className={inputCls} value={form.childId} onChange={(e) => setForm({ ...form, childId: e.target.value })}>
              {children.slice(0, 50).map((c) => <option key={c.id} value={c.id}>{c.displayName}</option>)}
            </select>
          </FormField>
          <FormField label="Category">
            <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as any })}>
              <option>Accidental injury</option>
              <option>Health observation</option>
              <option>Property damage</option>
              <option>Care concern</option>
              <option>Handover concern</option>
            </select>
          </FormField>
          <FormField label="Location"><input className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></FormField>
          <FormField label="Factual Description" required><textarea rows={2} className={inputCls} value={form.factualDescription} onChange={(e) => setForm({ ...form, factualDescription: e.target.value })} /></FormField>
          <FormField label="Immediate Staff Action"><input className={inputCls} value={form.immediateActions} onChange={(e) => setForm({ ...form, immediateActions: e.target.value })} /></FormField>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave}>Save Report</Button>
        </div>
      </Modal>
    </div>
  );
}

export function SafeguardingPage() {
  const { activeRole } = useAppStore();
  const records = useLiveQuery(() => db.safeguardingRecords.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];

  if (!hasPermission(activeRole, 'view_safeguarding')) {
    return (
      <EmptyState
        icon={<ShieldAlert className="w-10 h-10 text-destructive" />}
        title="Restricted Safeguarding Workspace"
        description="Access is limited to Designated Safeguarding Staff, Principal, Centre Director, Owner, and Super Admin demonstration roles."
      />
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Restricted Safeguarding Records (DEMO)"
        description="Fictional non-graphic demonstration notes only. Real safeguarding concerns must follow statutory procedures through qualified personnel."
      />
      <Card className="p-4 divide-y">
        {records.map((r) => (
          <div key={r.id} className="py-3 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-sm">{r.concernCode} — {children.find((c) => c.id === r.childId)?.displayName ?? r.childId}</p>
              <StatusBadge status={r.status} />
            </div>
            <p className="text-xs text-muted-foreground">{r.factualObservation}</p>
            <p className="text-[11px] text-muted-foreground">Assigned: {r.assignedDesignatedStaff} · Reported {formatDate(r.reportedDate)}</p>
          </div>
        ))}
      </Card>
    </div>
  );
}
