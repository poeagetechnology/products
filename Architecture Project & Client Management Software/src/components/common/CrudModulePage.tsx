import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { Table } from 'dexie';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/stores/appStore';
import { canViewInternalCosts, hasPermission } from '@/config/permissions';
import { nextReference } from '@/database/db';
import { logActivity } from '@/services/activity';
import { DataTable, type DataTableFilter } from '@/components/tables/DataTable';
import { Badge, Button, Input, KPICard, Label, Modal, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { formatDate, formatINR, formatNumber, generateId } from '@/utils/format';

export interface FieldConfig {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'checkbox';
  required?: boolean;
  options?: string[];
  defaultValue?: any;
  placeholder?: string;
  colSpan?: 1 | 2;
}

export interface ColumnConfig {
  key: string;
  header: string;
  format?: 'text' | 'mono' | 'status' | 'currency' | 'date' | 'number' | 'percent' | 'badge';
  hideForExternal?: boolean;
}

interface CrudModulePageProps {
  title: string;
  subtitle: string;
  badge?: string;
  disclaimer?: string;
  table: Table<any, string>;
  entityType: string;
  refPrefix?: string;
  refField?: string;
  columns: ColumnConfig[];
  fields: FieldConfig[];
  filters?: DataTableFilter[];
  projectScoped?: boolean;
  kpis?: (rows: any[]) => { label: string; value: string | number; sublabel?: string; accent?: 'navy' | 'terracotta' | 'success' | 'warning' | 'danger' | 'info' }[];
  customFilter?: (row: any) => boolean;
  rowExtraActions?: (row: any) => React.ReactNode;
  onRowClick?: (row: any) => void;
  preventDeleteWhen?: (row: any) => string | null;
}

export const CrudModulePage: React.FC<CrudModulePageProps> = ({
  title,
  subtitle,
  badge,
  disclaimer,
  table,
  entityType,
  refPrefix,
  refField = 'referenceNumber',
  columns,
  fields,
  filters = [],
  projectScoped = false,
  kpis,
  customFilter,
  rowExtraActions,
  onRowClick,
  preventDeleteWhen,
}) => {
  const activeRole = useAppStore((s) => s.activeRole);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const canCreate = hasPermission(activeRole, 'create');
  const canEdit = hasPermission(activeRole, 'edit');
  const canDelete = hasPermission(activeRole, 'delete');
  const showInternal = canViewInternalCosts(activeRole);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<any | null>(null);
  const [formState, setFormState] = useState<Record<string, any>>({});

  const rawRows = useLiveQuery(() => table.toArray(), [table]) ?? [];

  const rows = useMemo(() => {
    return rawRows
      .filter((r) => (!projectScoped || activeProjectId === 'all' ? true : r.projectId === activeProjectId))
      .filter((r) => (customFilter ? customFilter(r) : true))
      .sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')));
  }, [rawRows, projectScoped, activeProjectId, customFilter]);

  const tableColumns = useMemo<ColumnDef<any, any>[]>(() => {
    const baseCols: ColumnDef<any, any>[] = columns
      .filter((c) => !(c.hideForExternal && !showInternal))
      .map((col) => ({
        accessorKey: col.key,
        header: col.header,
        cell: ({ getValue }) => {
          const val = getValue();
          if (col.format === 'mono') return <Badge variant="mono">{val || '—'}</Badge>;
          if (col.format === 'status') return <Badge variant="status">{val || '—'}</Badge>;
          if (col.format === 'badge') return <Badge>{val || '—'}</Badge>;
          if (col.format === 'currency') return <span className="tabular-nums font-medium">{formatINR(Number(val ?? 0))}</span>;
          if (col.format === 'number') return <span className="tabular-nums">{formatNumber(Number(val ?? 0))}</span>;
          if (col.format === 'percent') return <span className="tabular-nums">{Number(val ?? 0).toFixed(1)}%</span>;
          if (col.format === 'date') return <span className="whitespace-nowrap">{formatDate(val)}</span>;
          return <span className="max-w-[240px] truncate block">{val ?? '—'}</span>;
        },
      }));

    baseCols.push({
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div
          className="flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          {rowExtraActions?.(row.original)}
          {canEdit && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => openEdit(row.original)}
              title="Edit"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
          {canDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-[#b54545] hover:bg-rose-500/10"
              onClick={() => handleDelete(row.original)}
              title="Delete"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ),
    });

    return baseCols;
  }, [columns, showInternal, canEdit, canDelete, rowExtraActions]);

  function openCreate() {
    const initial: Record<string, any> = {};
    fields.forEach((f) => {
      initial[f.name] =
        f.defaultValue !== undefined
          ? f.defaultValue
          : f.type === 'number'
            ? 0
            : f.type === 'checkbox'
              ? false
              : f.type === 'select'
                ? f.options?.[0] ?? ''
                : '';
    });
    setEditingRow(null);
    setFormState(initial);
    setModalOpen(true);
  }

  function openEdit(row: any) {
    setEditingRow(row);
    setFormState({ ...row });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    for (const f of fields) {
      if (f.required && !String(formState[f.name] ?? '').trim()) {
        toast.error(`${f.label} is required.`);
        return;
      }
      if (f.type === 'number' && Number(formState[f.name]) < 0) {
        toast.error(`${f.label} cannot be negative.`);
        return;
      }
    }

    try {
      const now = new Date().toISOString();
      if (editingRow) {
        await table.update(editingRow.id, { ...formState, updatedAt: now });
        await logActivity({
          action: 'Updated',
          entityType,
          entityId: editingRow.id,
          entityRef: String(formState[refField] ?? editingRow[refField] ?? editingRow.id.slice(0, 8)),
          projectId: formState.projectId,
          projectName: formState.projectName,
          description: `Updated ${entityType.toLowerCase()} record.`,
        });
        toast.success(`${entityType} updated.`);
      } else {
        const id = generateId();
        const refVal = refPrefix ? await nextReference(refPrefix) : undefined;
        const payload: any = {
          ...formState,
          id,
          createdAt: now,
          updatedAt: now,
        };
        if (refVal && !payload[refField]) {
          payload[refField] = refVal;
        }
        await table.add(payload);
        await logActivity({
          action: 'Created',
          entityType,
          entityId: id,
          entityRef: String(payload[refField] ?? id.slice(0, 8)),
          projectId: payload.projectId,
          projectName: payload.projectName,
          description: `Created new ${entityType.toLowerCase()} record.`,
        });
        toast.success(`${entityType} created.`);
      }
      setModalOpen(false);
    } catch (err: any) {
      toast.error(err?.message ?? 'Failed to save record.');
    }
  }

  async function handleDelete(row: any) {
    if (preventDeleteWhen) {
      const reason = preventDeleteWhen(row);
      if (reason) {
        toast.error(reason);
        return;
      }
    }
    if (!window.confirm(`Delete this ${entityType.toLowerCase()} record? This action cannot be undone.`)) return;
    await table.delete(row.id);
    await logActivity({
      action: 'Deleted',
      entityType,
      entityId: row.id,
      entityRef: String(row[refField] ?? row.id.slice(0, 8)),
      description: `Deleted ${entityType.toLowerCase()} record.`,
    });
    toast.success(`${entityType} deleted.`);
  }

  const kpiItems = kpis ? kpis(rows) : [];

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        subtitle={subtitle}
        badge={badge}
        disclaimer={disclaimer}
        actions={
          canCreate && (
            <Button variant="primary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              New {entityType}
            </Button>
          )
        }
      />

      {kpiItems.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {kpiItems.map((k) => (
            <KPICard key={k.label} label={k.label} value={k.value} sublabel={k.sublabel} accent={k.accent} />
          ))}
        </div>
      )}

      <DataTable
        data={rows}
        columns={tableColumns}
        exportTitle={title}
        filters={filters}
        onRowClick={onRowClick}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRow ? `Edit ${entityType}` : `Create ${entityType}`}
        subtitle={`All changes persist immediately in local IndexedDB storage.`}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {fields.map((f) => (
              <div key={f.name} className={f.colSpan === 2 ? 'sm:col-span-2' : ''}>
                {f.type === 'checkbox' ? (
                  <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] pt-5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formState[f.name])}
                      onChange={(e) => setFormState((s) => ({ ...s, [f.name]: e.target.checked }))}
                      className="rounded border-[var(--border)]"
                    />
                    {f.label}
                  </label>
                ) : (
                  <>
                    <Label required={f.required}>{f.label}</Label>
                    {f.type === 'select' ? (
                      <Select
                        value={formState[f.name] ?? ''}
                        onChange={(e) => setFormState((s) => ({ ...s, [f.name]: e.target.value }))}
                      >
                        {f.options?.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </Select>
                    ) : f.type === 'textarea' ? (
                      <Textarea
                        value={formState[f.name] ?? ''}
                        onChange={(e) => setFormState((s) => ({ ...s, [f.name]: e.target.value }))}
                        placeholder={f.placeholder}
                      />
                    ) : (
                      <Input
                        type={f.type}
                        value={formState[f.name] ?? ''}
                        onChange={(e) =>
                          setFormState((s) => ({
                            ...s,
                            [f.name]: f.type === 'number' ? Number(e.target.value) : e.target.value,
                          }))
                        }
                        placeholder={f.placeholder}
                      />
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border)]">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingRow ? 'Save Changes' : `Create ${entityType}`}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
