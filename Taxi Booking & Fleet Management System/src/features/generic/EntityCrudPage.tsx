import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import type { EntityTable } from 'dexie';
import { toast } from 'sonner';
import { Plus, Pencil, Archive } from 'lucide-react';
import { db, logActivity, nextReference } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { exportRowsToCsv, exportRowsToExcel } from '@/database/backup/backupService';
import { makeId } from '@/utils/format';
import { DataTable } from '@/components/shared/DataTable';
import { Button, PageHeader } from '@/components/shared/UIPrimitives';
import { InputField, inputCls, Modal, selectCls } from '@/components/shared/Modal';

export interface FieldSpec {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'date' | 'checkbox';
  required?: boolean;
  options?: string[];
  defaultValue?: any;
  isPaise?: boolean;
}

export interface CrudPageConfig<T extends Record<string, any>> {
  title: string;
  subtitle: string;
  tableName: keyof typeof db;
  refKey?: string;
  refPrefix?: string;
  refIncludeYear?: boolean;
  branchScoped?: boolean;
  filterFn?: (row: T) => boolean;
  columns: ColumnDef<T, any>[];
  fields: FieldSpec[];
  defaultSortKey?: string;
  allowCreate?: boolean;
  allowEdit?: boolean;
  allowArchive?: boolean;
  exportName: string;
  extraHeaderAction?: React.ReactNode;
  beforeSave?: (draft: Record<string, any>, isEdit: boolean) => Record<string, any>;
}

export function EntityCrudPage<T extends Record<string, any>>(config: CrudPageConfig<T>) {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const actor = useAppStore((s) => s.activeUserName);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);

  const table = (db as any)[config.tableName] as EntityTable<T, 'id'>;
  const rawRows = useLiveQuery(() => table.toArray(), [config.tableName]) ?? [];

  const rows = useMemo(() => {
    let list = rawRows;
    if (config.branchScoped && branchId !== 'all') {
      list = list.filter((r) => r.branchId === branchId);
    }
    if (config.filterFn) {
      list = list.filter(config.filterFn);
    }
    if (config.defaultSortKey) {
      const k = config.defaultSortKey;
      list = [...list].sort((a, b) => String(b[k] ?? '').localeCompare(String(a[k] ?? '')));
    }
    return list;
  }, [rawRows, branchId, config]);

  const openCreate = () => {
    const initial: Record<string, any> = {};
    for (const f of config.fields) {
      initial[f.key] =
        f.defaultValue !== undefined
          ? f.defaultValue
          : f.type === 'number'
            ? 0
            : f.type === 'checkbox'
              ? false
              : f.type === 'select'
                ? f.options?.[0] ?? ''
                : f.type === 'date'
                  ? new Date().toISOString().slice(0, 10)
                  : '';
    }
    setEditing(null);
    setForm(initial);
    setModalOpen(true);
  };

  const openEdit = (row: T) => {
    const initial: Record<string, any> = {};
    for (const f of config.fields) {
      const v = row[f.key];
      initial[f.key] = f.isPaise ? (Number(v) || 0) / 100 : v ?? '';
    }
    setEditing(row);
    setForm(initial);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const f of config.fields) {
      if (f.required && (form[f.key] === '' || form[f.key] == null)) {
        toast.error(`${f.label} is required.`);
        return;
      }
    }
    setSaving(true);
    try {
      const payload: Record<string, any> = {};
      for (const f of config.fields) {
        if (f.type === 'number') {
          const num = Number(form[f.key]) || 0;
          payload[f.key] = f.isPaise ? Math.round(num * 100) : num;
        } else {
          payload[f.key] = form[f.key];
        }
      }
      const processed = config.beforeSave ? config.beforeSave(payload, !!editing) : payload;
      const ts = new Date().toISOString();

      if (editing) {
        await table.update(editing.id as any, {
          ...processed,
          updatedAt: ts,
          updatedBy: actor,
          revision: (editing.revision ?? 1) + 1,
        } as any);
        await logActivity({
          branchId: editing.branchId ?? (branchId === 'all' ? 'br-erode' : branchId),
          module: config.title,
          action: 'Updated',
          recordRef: editing.referenceNumber ?? editing.code ?? editing.id,
          actor,
          description: `Updated record in ${config.title}.`,
        });
        toast.success('Record updated.');
      } else {
        const ref =
          config.refKey && config.refPrefix
            ? await nextReference(config.refKey, config.refPrefix, config.refIncludeYear ?? true, 5)
            : undefined;
        const newRow = {
          id: makeId(String(config.tableName)),
          ...(ref ? { referenceNumber: ref } : {}),
          branchId: branchId === 'all' ? 'br-erode' : branchId,
          createdAt: ts,
          updatedAt: ts,
          createdBy: actor,
          updatedBy: actor,
          revision: 1,
          ...processed,
        };
        await table.add(newRow as any);
        await logActivity({
          branchId: newRow.branchId,
          module: config.title,
          action: 'Created',
          recordRef: ref ?? newRow.id,
          actor,
          description: `Created record in ${config.title}.`,
        });
        toast.success(`Record${ref ? ` ${ref}` : ''} created.`);
      }
      setModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (row: T) => {
    if (!confirm('Archive this record?')) return;
    await table.update(row.id as any, {
      status: 'Archived',
      archivedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as any);
    toast.success('Record archived.');
  };

  const columnsWithActions = useMemo<ColumnDef<T, any>[]>(() => {
    if (config.allowEdit === false && config.allowArchive === false) return config.columns;
    return [
      ...config.columns,
      {
        id: '_actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            {config.allowEdit !== false && (
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  openEdit(row.original);
                }}
                title="Edit"
                className="h-7 px-2"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            )}
            {config.allowArchive && row.original.status !== 'Archived' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleArchive(row.original);
                }}
                title="Archive"
                className="h-7 px-2 text-muted-foreground hover:text-[#C63D4C]"
              >
                <Archive className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        ),
      },
    ];
  }, [config.columns, config.allowEdit, config.allowArchive]);

  const toExportRows = () =>
    rows.map((r) => {
      const out: Record<string, any> = {};
      Object.entries(r).forEach(([k, v]) => {
        if (typeof v === 'object' && v !== null) return;
        out[k] = k.endsWith('Paise') && typeof v === 'number' ? v / 100 : v;
      });
      return out;
    });

  return (
    <div className="space-y-4">
      <PageHeader
        title={config.title}
        subtitle={config.subtitle}
        actions={
          <>
            {config.extraHeaderAction}
            {config.allowCreate !== false && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Add New
              </Button>
            )}
          </>
        }
      />

      <DataTable
        data={rows}
        columns={columnsWithActions}
        onExportCsv={() => exportRowsToCsv(toExportRows(), `${config.exportName}.csv`)}
        onExportExcel={() => exportRowsToExcel(toExportRows(), config.exportName, `${config.exportName}.xlsx`)}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit — ${config.title}` : `New — ${config.title}`}
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Record'}</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {config.fields.map((f) => (
            <InputField key={f.key} label={f.label} required={f.required}>
              {f.type === 'select' ? (
                <select
                  value={form[f.key] ?? ''}
                  onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                  className={selectCls}
                >
                  {(f.options ?? []).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : f.type === 'checkbox' ? (
                <input
                  type="checkbox"
                  checked={!!form[f.key]}
                  onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.checked }))}
                  className="h-4 w-4 mt-2"
                />
              ) : (
                <input
                  type={f.type}
                  step={f.type === 'number' ? 'any' : undefined}
                  value={form[f.key] ?? ''}
                  onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                  className={inputCls}
                />
              )}
            </InputField>
          ))}
        </form>
      </Modal>
    </div>
  );
}
