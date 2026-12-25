import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { logActivity, nextRef } from '@/database/helpers';
import { useAppStore } from '@/stores/appStore';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { DataTable } from './DataTable';
import { formatDate, formatINR, newId, toPaise, toRupees } from '@/utils/format';

export interface FieldSpec {
  name: string;
  label: string;
  type: 'text' | 'number' | 'currency' | 'date' | 'select' | 'textarea' | 'checkbox';
  options?: string[];
  required?: boolean;
  defaultValue?: any;
  placeholder?: string;
}

export interface ColumnSpec<T = Record<string, any>> {
  key: keyof T & string;
  header: string;
  type?: 'text' | 'ref' | 'date' | 'currency' | 'status' | 'number';
  render?: (row: T) => React.ReactNode;
}

interface EntityCrudPageProps<T extends { id: string; refNo: string; branchId: string; status: string } & Record<string, any> = Record<string, any> & { id: string; refNo: string; branchId: string; status: string }> {
  tableName: string;
  title: string;
  description: string;
  refPrefix: string;
  includeYearInRef?: boolean;
  columns: ColumnSpec<T>[];
  fields: FieldSpec[];
  filterKeys?: Array<{ key: keyof T & string; label: string }>;
  allowCreate?: boolean;
  allowEdit?: boolean;
  allowDelete?: boolean;
  extraHeaderActions?: React.ReactNode;
  rowExtraAction?: (row: T) => React.ReactNode;
  computeBeforeSave?: (values: Record<string, any>, existing?: T) => Record<string, any>;
}

export function EntityCrudPage<T extends { id: string; refNo: string; branchId: string; status: string } & Record<string, any> = Record<string, any> & { id: string; refNo: string; branchId: string; status: string }>({
  tableName,
  title,
  description,
  refPrefix,
  includeYearInRef = true,
  columns,
  fields,
  filterKeys = [],
  allowCreate = true,
  allowEdit = true,
  allowDelete = false,
  extraHeaderActions,
  rowExtraAction,
  computeBeforeSave,
}: EntityCrudPageProps<T>) {
  const { activeBranchId } = useAppStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [formState, setFormState] = useState<Record<string, any>>({});

  const table = (db as unknown as Record<string, any>)[tableName];
  const rawRows = useLiveQuery<T[]>(() => (table ? table.toArray() : Promise.resolve([])), [tableName]) ?? [];

  const rows = useMemo(() => {
    return rawRows
      .filter((r) => activeBranchId === 'all' || !r.branchId || r.branchId === 'all' || r.branchId === activeBranchId)
      .sort((a, b) => (b.refNo || '').localeCompare(a.refNo || ''));
  }, [rawRows, activeBranchId]);

  const openCreate = () => {
    setEditing(null);
    const initial: Record<string, any> = {};
    fields.forEach((f) => {
      initial[f.name] = f.defaultValue ?? (f.type === 'number' || f.type === 'currency' ? 0 : f.type === 'checkbox' ? false : f.options?.[0] ?? '');
    });
    setFormState(initial);
    setModalOpen(true);
  };

  const openEdit = (row: T) => {
    setEditing(row);
    const initial: Record<string, any> = {};
    fields.forEach((f) => {
      const val = (row as Record<string, any>)[f.name];
      initial[f.name] = f.type === 'currency' ? toRupees(Number(val) || 0) : val ?? '';
    });
    setFormState(initial);
    setModalOpen(true);
  };

  const handleSave = async () => {
    for (const f of fields) {
      if (f.required && (formState[f.name] === '' || formState[f.name] === undefined || formState[f.name] === null)) {
        return toast.error(`${f.label} is required.`);
      }
    }
    const now = new Date().toISOString();
    const converted: Record<string, any> = { ...formState };
    fields.forEach((f) => {
      if (f.type === 'currency') converted[f.name] = toPaise(Number(converted[f.name]) || 0);
      if (f.type === 'number') converted[f.name] = Number(converted[f.name]) || 0;
    });
    const finalValues = computeBeforeSave ? computeBeforeSave(converted, editing ?? undefined) : converted;

    if (editing) {
      await table.put({ ...editing, ...finalValues, updatedAt: now, updatedBy: 'Demo User' });
      await logActivity({
        module: title,
        action: 'UPDATE',
        recordRef: editing.refNo,
        summary: `Updated ${title} record ${editing.refNo}.`,
        branchId: editing.branchId,
      });
      toast.success(`${editing.refNo} updated`);
    } else {
      const refNo = await nextRef(refPrefix, includeYearInRef);
      const record = {
        id: newId(),
        refNo,
        branchId: activeBranchId === 'all' ? (rawRows[0]?.branchId ?? 'all') : activeBranchId,
        status: finalValues.status ?? 'Active',
        ...finalValues,
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo User',
        updatedBy: 'Demo User',
      };
      await table.put(record);
      await logActivity({
        module: title,
        action: 'CREATE',
        recordRef: refNo,
        summary: `Created new ${title} record ${refNo}.`,
        branchId: record.branchId,
      });
      toast.success(`${refNo} created`);
    }
    setModalOpen(false);
  };

  const handleDelete = async (row: T) => {
    await table.delete(row.id);
    await logActivity({
      module: title,
      action: 'DELETE',
      recordRef: row.refNo,
      summary: `Removed ${title} record ${row.refNo}.`,
      branchId: row.branchId,
    });
    toast.success(`${row.refNo} removed`);
  };

  const tableColumns = useMemo<ColumnDef<T>[]>(() => {
    const cols: ColumnDef<T>[] = columns.map((c) => ({
      accessorKey: c.key,
      header: c.header,
      cell: ({ row }) => {
        if (c.render) return c.render(row.original);
        const val = row.original[c.key];
        if (c.type === 'ref') return <span className="font-mono text-xs font-semibold text-primary">{String(val ?? '')}</span>;
        if (c.type === 'date') return formatDate(String(val ?? ''));
        if (c.type === 'currency') return <span className="tabular-nums font-semibold">{formatINR(Number(val) || 0)}</span>;
        if (c.type === 'status') return <StatusBadge status={String(val ?? '')} />;
        return <span>{String(val ?? '—')}</span>;
      },
    }));

    if (allowEdit || allowDelete || rowExtraAction) {
      cols.push({
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            {rowExtraAction?.(row.original)}
            {allowEdit && (
              <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => openEdit(row.original)} title="Edit">
                <Pencil className="w-3.5 h-3.5" />
              </Button>
            )}
            {allowDelete && (
              <Button variant="ghost" size="sm" className="h-7 px-2 text-danger" onClick={() => handleDelete(row.original)} title="Delete">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        ),
      });
    }
    return cols;
  }, [columns, allowEdit, allowDelete, rowExtraAction]);

  const filters = useMemo(
    () =>
      filterKeys.map((fk) => ({
        key: fk.key,
        label: fk.label,
        options: Array.from(new Set(rows.map((r) => String(r[fk.key] ?? '')).filter(Boolean))).sort(),
        getValue: (r: T) => String(r[fk.key] ?? ''),
      })),
    [filterKeys, rows]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            {extraHeaderActions}
            {allowCreate && (
              <Button onClick={openCreate}>
                <Plus className="w-4 h-4" /> Add New
              </Button>
            )}
          </>
        }
      />

      <DataTable
        data={rows}
        columns={tableColumns}
        searchPlaceholder={`Search ${title.toLowerCase()}...`}
        exportTitle={title}
        exportFileName={`poeage-${tableName}`}
        exportColumns={columns.map((c) => ({
          header: c.header,
          accessor: (r: T) => {
            const v = r[c.key];
            if (c.type === 'currency') return (Number(v) || 0) / 100;
            if (c.type === 'date') return formatDate(String(v ?? ''));
            return String(v ?? '');
          },
        }))}
        filters={filters}
        emptyMessage={`No ${title.toLowerCase()} records found.`}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.refNo}` : `New ${title}`}
        subtitle="Changes are saved immediately to local browser storage (IndexedDB)."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map((f) => (
            <div key={f.name} className={f.type === 'textarea' ? 'sm:col-span-2' : ''}>
              {f.type !== 'checkbox' && (
                <Label>
                  {f.label} {f.required && <span className="text-danger">*</span>}
                </Label>
              )}
              {f.type === 'select' ? (
                <Select
                  value={String(formState[f.name] ?? '')}
                  onChange={(e) => setFormState((p) => ({ ...p, [f.name]: e.target.value }))}
                >
                  {(f.options ?? []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </Select>
              ) : f.type === 'textarea' ? (
                <Textarea
                  value={String(formState[f.name] ?? '')}
                  onChange={(e) => setFormState((p) => ({ ...p, [f.name]: e.target.value }))}
                  placeholder={f.placeholder}
                />
              ) : f.type === 'checkbox' ? (
                <label className="flex items-center gap-2 text-sm text-foreground h-9 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!formState[f.name]}
                    onChange={(e) => setFormState((p) => ({ ...p, [f.name]: e.target.checked }))}
                  />
                  {f.label}
                </label>
              ) : (
                <Input
                  type={f.type === 'currency' ? 'number' : f.type}
                  step={f.type === 'currency' ? '0.01' : undefined}
                  value={formState[f.name] ?? ''}
                  onChange={(e) => setFormState((p) => ({ ...p, [f.name]: e.target.value }))}
                  placeholder={f.placeholder}
                />
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-border">
          <Button variant="outline" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>{editing ? 'Save Changes' : 'Create Record'}</Button>
        </div>
      </Modal>
    </div>
  );
}
