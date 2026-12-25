import { type ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import type { Table } from 'dexie';
import { canPerformAction, getRole } from '../../config/permissions';
import { logActivity, nextRefNumber } from '../../database/db';
import type { ExportColumn } from '../../services/export/exportService';
import { useAppStore } from '../../stores/appStore';
import { generateId } from '../../utils/format';
import { DataTable } from '../tables/DataTable';
import { Modal } from '../ui/Modal';
import { PageHeader } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';

export interface FormFieldDef {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea';
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
  defaultValue?: string | number;
  min?: number;
  step?: string | number;
}

export interface CrudModulePageProps<T extends { id: string; code?: string; siteId?: string; status?: string }> {
  title: string;
  description: string;
  badge?: string;
  entityName: string;
  refPrefix?: string;
  table: Table<T, string>;
  data: T[];
  columns: ColumnDef<T, unknown>[];
  exportColumns: ExportColumn[];
  getExportRow: (row: T) => Record<string, unknown>;
  fields?: FormFieldDef[];
  statusOptions?: string[];
  hasSiteFilter?: boolean;
  sites?: Array<{ id: string; name: string }>;
  defaultValues?: (activeSiteId: string) => Record<string, unknown>;
  beforeSave?: (values: Record<string, unknown>, isEdit: boolean) => Record<string, unknown>;
  canApprove?: boolean;
  approveStatus?: string;
  summaryBar?: (filtered: T[]) => ReactNode;
  headerExtra?: ReactNode;
  onRowNavigate?: (row: T) => void;
  disableCreate?: boolean;
  disableDelete?: boolean;
  filterFn?: (row: T) => boolean;
}

export function CrudModulePage<T extends { id: string; code?: string; siteId?: string; status?: string }>({
  title,
  description,
  badge,
  entityName,
  refPrefix,
  table,
  data,
  columns,
  exportColumns,
  getExportRow,
  fields = [],
  statusOptions,
  hasSiteFilter = true,
  sites = [],
  defaultValues,
  beforeSave,
  canApprove,
  approveStatus = 'approved',
  summaryBar,
  headerExtra,
  onRowNavigate,
  disableCreate = false,
  disableDelete = false,
  filterFn,
}: CrudModulePageProps<T>) {
  const activeRole = useAppStore((s) => s.activeRole);
  const activeSiteId = useAppStore((s) => s.activeSiteId);
  const role = getRole(activeRole);
  const allowCreate = !disableCreate && canPerformAction(activeRole, 'create') && fields.length > 0;
  const allowEdit = canPerformAction(activeRole, 'edit') && fields.length > 0;
  const allowDelete = !disableDelete && canPerformAction(activeRole, 'delete');
  const allowApprove = Boolean(canApprove && canPerformAction(activeRole, 'approve'));

  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [viewing, setViewing] = useState<T | null>(null);
  const [formState, setFormState] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);

  const filteredData = useMemo(() => {
    return data.filter((row) => {
      if (hasSiteFilter && activeSiteId !== 'all' && row.siteId && row.siteId !== activeSiteId) {
        return false;
      }
      if (statusFilter !== 'all' && row.status !== statusFilter) {
        return false;
      }
      if (filterFn && !filterFn(row)) return false;
      return true;
    });
  }, [data, activeSiteId, hasSiteFilter, statusFilter, filterFn]);

  const openCreate = () => {
    setEditing(null);
    const initial: Record<string, unknown> = {};
    fields.forEach((f) => {
      initial[f.name] = f.defaultValue ?? (f.type === 'number' ? 0 : '');
    });
    if (defaultValues) Object.assign(initial, defaultValues(activeSiteId));
    setFormState(initial);
    setModalOpen(true);
  };

  const openEdit = (row: T) => {
    setEditing(row);
    const initial: Record<string, unknown> = {};
    fields.forEach((f) => {
      initial[f.name] = (row as Record<string, unknown>)[f.name] ?? '';
    });
    setFormState(initial);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const f of fields) {
      if (f.required) {
        const val = formState[f.name];
        if (val === undefined || val === null || String(val).trim() === '') {
          toast.error(`${f.label} is required`);
          return;
        }
      }
    }
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const processed = beforeSave ? beforeSave({ ...formState }, Boolean(editing)) : { ...formState };
      if (editing) {
        const updated = {
          ...editing,
          ...processed,
          updatedAt: now,
          updatedBy: role.userName,
        } as T;
        await table.put(updated);
        await logActivity({
          userName: role.userName,
          userRole: role.label,
          action: `Updated ${entityName}`,
          entityType: entityName,
          entityId: editing.id,
          referenceNumber: editing.code,
          siteId: (updated as Record<string, unknown>).siteId as string | undefined,
          description: `Updated ${entityName} record ${editing.code ?? editing.id}`,
        });
        toast.success(`${entityName} updated`);
      } else {
        const code = refPrefix ? await nextRefNumber(refPrefix) : `${entityName.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`;
        const created = {
          id: generateId(),
          code,
          ...processed,
          createdAt: now,
          updatedAt: now,
          createdBy: role.userName,
          updatedBy: role.userName,
        } as unknown as T;
        await table.add(created);
        await logActivity({
          userName: role.userName,
          userRole: role.label,
          action: `Created ${entityName}`,
          entityType: entityName,
          entityId: created.id,
          referenceNumber: code,
          siteId: (created as Record<string, unknown>).siteId as string | undefined,
          description: `Created ${entityName} record ${code}`,
        });
        toast.success(`${entityName} created (${code})`);
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(`Save failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (row: T) => {
    try {
      await table.put({
        ...row,
        status: approveStatus,
        updatedAt: new Date().toISOString(),
        updatedBy: role.userName,
      });
      await logActivity({
        userName: role.userName,
        userRole: role.label,
        action: `Approved ${entityName}`,
        entityType: entityName,
        entityId: row.id,
        referenceNumber: row.code,
        siteId: row.siteId,
        description: `Status updated to ${approveStatus} for ${row.code ?? row.id}`,
      });
      toast.success(`${row.code ?? entityName} marked ${approveStatus}`);
    } catch {
      toast.error('Unable to update status');
    }
  };

  const handleDelete = async (row: T) => {
    if (!window.confirm(`Delete ${entityName} record ${row.code ?? row.id}?`)) return;
    try {
      await table.delete(row.id);
      await logActivity({
        userName: role.userName,
        userRole: role.label,
        action: `Deleted ${entityName}`,
        entityType: entityName,
        entityId: row.id,
        referenceNumber: row.code,
        siteId: row.siteId,
        description: `Removed ${entityName} record ${row.code ?? row.id}`,
      });
      toast.success(`${entityName} deleted`);
    } catch {
      toast.error('Unable to delete record');
    }
  };

  const actionColumn: ColumnDef<T, unknown> = {
    id: '_actions',
    header: 'Actions',
    enableSorting: false,
    cell: ({ row }) => (
      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={() => (onRowNavigate ? onRowNavigate(row.original) : setViewing(row.original))}
          className="rounded p-1 text-text-secondary hover:bg-surface-muted hover:text-primary"
          title="View details"
        >
          <Eye className="h-3.5 w-3.5" />
        </button>
        {allowApprove && row.original.status !== approveStatus && (
          <button
            type="button"
            onClick={() => void handleApprove(row.original)}
            className="rounded p-1 text-emerald-600 hover:bg-emerald-500/10"
            title={`Approve (${approveStatus})`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
          </button>
        )}
        {allowEdit && (
          <button
            type="button"
            onClick={() => openEdit(row.original)}
            className="rounded p-1 text-text-secondary hover:bg-surface-muted hover:text-text"
            title="Edit"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
        {allowDelete && (
          <button
            type="button"
            onClick={() => void handleDelete(row.original)}
            className="rounded p-1 text-red-600 hover:bg-red-500/10"
            title="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    ),
  };

  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        badge={badge ?? `${filteredData.length} records`}
        actions={
          <>
            {headerExtra}
            {allowCreate && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark transition-colors dark:text-slate-950"
              >
                <Plus className="h-3.5 w-3.5" />
                Add {entityName}
              </button>
            )}
          </>
        }
      />

      {summaryBar && <div className="mb-4">{summaryBar(filteredData)}</div>}

      <DataTable
        data={filteredData}
        columns={[...columns, actionColumn]}
        title={title}
        exportColumns={exportColumns}
        getExportRow={getExportRow}
        onRowClick={onRowNavigate}
        toolbarExtra={
          statusOptions && statusOptions.length > 0 ? (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-text focus:border-primary focus:outline-none"
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              {statusOptions.map((st) => (
                <option key={st} value={st}>
                  {st.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                </option>
              ))}
            </select>
          ) : null
        }
      />

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${entityName}` : `New ${entityName}`}
        subtitle="Changes persist immediately to local IndexedDB storage."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-md border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-text hover:bg-surface-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="crud-entity-form"
              disabled={saving}
              className="rounded-md bg-primary px-4 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark disabled:opacity-50 dark:text-slate-950"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : `Create ${entityName}`}
            </button>
          </>
        }
      >
        <form id="crud-entity-form" onSubmit={handleSave} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {fields.map((f) => {
            const val = formState[f.name] ?? '';
            return (
              <div key={f.name} className={f.type === 'textarea' ? 'sm:col-span-2' : ''}>
                <label className="mb-1 block text-xs font-medium text-text">
                  {f.label} {f.required && <span className="text-red-500">*</span>}
                </label>
                {f.type === 'select' ? (
                  <select
                    value={String(val)}
                    onChange={(e) => setFormState((s) => ({ ...s, [f.name]: e.target.value }))}
                    className="w-full rounded-md border border-border bg-surface px-2.5 py-2 text-xs text-text focus:border-primary focus:outline-none"
                  >
                    <option value="">Select {f.label}...</option>
                    {(f.name === 'siteId' && (!f.options || f.options.length === 0)
                      ? sites.map((st) => ({ value: st.id, label: st.name }))
                      : (f.options ?? [])
                    ).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : f.type === 'textarea' ? (
                  <textarea
                    rows={3}
                    value={String(val)}
                    placeholder={f.placeholder}
                    onChange={(e) => setFormState((s) => ({ ...s, [f.name]: e.target.value }))}
                    className="w-full rounded-md border border-border bg-surface px-2.5 py-2 text-xs text-text focus:border-primary focus:outline-none"
                  />
                ) : (
                  <input
                    type={f.type}
                    value={String(val)}
                    min={f.min}
                    step={f.step}
                    placeholder={f.placeholder}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        [f.name]: f.type === 'number' ? Number(e.target.value) : e.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-border bg-surface px-2.5 py-2 text-xs text-text focus:border-primary focus:outline-none"
                  />
                )}
              </div>
            );
          })}
        </form>
      </Modal>

      {/* View Detail Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={`${entityName} Details`}
        subtitle={viewing?.code ?? viewing?.id}
        size="md"
        footer={
          <button
            type="button"
            onClick={() => setViewing(null)}
            className="rounded-md border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-text hover:bg-surface-muted"
          >
            Close
          </button>
        }
      >
        {viewing && (
          <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
            {Object.entries(viewing)
              .filter(([k]) => !['createdBy', 'updatedBy', 'archivedAt'].includes(k))
              .map(([key, value]) => (
                <div key={key} className="rounded border border-border bg-surface-muted/40 p-2">
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-text-secondary">
                    {key.replace(/([A-Z])/g, ' $1')}
                  </dt>
                  <dd className="mt-0.5 text-text break-words font-medium">
                    {key === 'status' && typeof value === 'string' ? (
                      <StatusBadge status={value} />
                    ) : value === undefined || value === null || value === '' ? (
                      '—'
                    ) : Array.isArray(value) ? (
                      value.join(', ')
                    ) : (
                      String(value)
                    )}
                  </dd>
                </div>
              ))}
          </dl>
        )}
      </Modal>
    </div>
  );
}
