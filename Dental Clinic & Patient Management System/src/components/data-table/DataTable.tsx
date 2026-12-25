import React, { useMemo, useState } from 'react';
import {
  type ColumnDef,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
} from 'lucide-react';
import { Button, Input, NativeSelect } from '@/components/ui/primitives';
import { cn } from '@/utils/cn';
import { exportToCSV, exportToExcel } from '@/utils/csv';
import { generateDocumentPDF } from '@/utils/pdf';
import { useAppStore } from '@/stores/appStore';
import { toast } from 'sonner';

export interface DataTableProps<T extends Record<string, unknown>> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  searchPlaceholder?: string;
  exportTitle?: string;
  exportFilename?: string;
  exportColumns?: { key: string; label: string }[];
  toolbarExtras?: React.ReactNode;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
  defaultPageSize?: number;
}

export function DataTable<T extends Record<string, unknown>>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  exportTitle = 'Exported Records',
  exportFilename = 'poeage-dental-export',
  exportColumns,
  toolbarExtras,
  emptyMessage = 'No matching records found.',
  onRowClick,
  defaultPageSize = 10,
}: DataTableProps<T>) {
  const compact = useAppStore((s) => s.compactTable);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [showColMenu, setShowColMenu] = useState(false);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter, columnVisibility },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: defaultPageSize } },
  });

  const filteredRows = table.getFilteredRowModel().rows.map((r) => r.original);

  const effectiveExportCols = useMemo(() => {
    if (exportColumns) return exportColumns;
    return columns
      .filter((c) => typeof (c as { accessorKey?: string }).accessorKey === 'string')
      .map((c) => ({
        key: (c as { accessorKey: string }).accessorKey,
        label: typeof c.header === 'string' ? c.header : (c as { accessorKey: string }).accessorKey,
      }));
  }, [columns, exportColumns]);

  const handleCSV = () => {
    exportToCSV(exportFilename, effectiveExportCols, filteredRows);
    toast.success(`Exported ${filteredRows.length} rows to CSV.`);
  };

  const handleExcel = async () => {
    await exportToExcel(exportFilename, exportTitle, effectiveExportCols, filteredRows, {
      title: exportTitle,
    });
    toast.success(`Exported ${filteredRows.length} rows to Excel.`);
  };

  const handlePDF = async () => {
    await generateDocumentPDF(
      {
        title: exportTitle,
        columns: effectiveExportCols.slice(0, 8).map((c) => ({ header: c.label, dataKey: c.key })),
        rows: filteredRows.slice(0, 200).map((r) => {
          const out: Record<string, string | number> = {};
          effectiveExportCols.slice(0, 8).forEach((c) => {
            const v = r[c.key];
            out[c.key] = v == null ? '' : String(v);
          });
          return out;
        }),
      },
      exportFilename
    );
    toast.success('Generated PDF document.');
  };

  return (
    <div className="rounded-card border border-border bg-surface shadow-soft">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-border/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-text-muted" />
            <Input
              value={globalFilter ?? ''}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8"
              aria-label={searchPlaceholder}
            />
          </div>
          {toolbarExtras}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative">
            <Button variant="outline" size="sm" onClick={() => setShowColMenu((v) => !v)}>
              <Columns3 className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Columns</span>
            </Button>
            {showColMenu && (
              <div className="absolute right-0 top-9 z-30 w-48 rounded-lg border border-border bg-surface p-2 shadow-elevated">
                <div className="mb-1 px-1.5 text-[11px] font-semibold text-text-muted">Toggle Columns</div>
                {table.getAllLeafColumns().map((col) => (
                  <label
                    key={col.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs text-text-primary hover:bg-surface-secondary"
                  >
                    <input
                      type="checkbox"
                      checked={col.getIsVisible()}
                      onChange={col.getToggleVisibilityHandler()}
                      className="rounded border-border accent-primary"
                    />
                    <span className="truncate">{typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id}</span>
                  </label>
                ))}
                <button
                  className="mt-1 w-full rounded bg-surface-secondary py-1 text-[11px] font-medium text-text-secondary hover:text-text-primary"
                  onClick={() => setShowColMenu(false)}
                >
                  Done
                </button>
              </div>
            )}
          </div>
          {effectiveExportCols.length > 0 && (
            <>
              <Button variant="outline" size="sm" onClick={handleCSV} title="Export CSV">
                <Download className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">CSV</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleExcel} title="Export Excel">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Excel</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handlePDF} title="Export PDF">
                <FileText className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">PDF</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Table */}
      <div className={cn('overflow-x-auto', compact && 'compact-table')}>
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead className="border-b border-border bg-surface-secondary/70 text-[11.5px] font-semibold uppercase tracking-wide text-text-secondary">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        'px-3.5 py-2.5 whitespace-nowrap select-none',
                        canSort && 'cursor-pointer hover:text-text-primary'
                      )}
                    >
                      <div className="flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort &&
                          (sorted === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-primary" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown className="h-3 w-3 text-primary" />
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-40" />
                          ))}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border/60">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-text-muted">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={cn(
                    'transition-colors hover:bg-surface-secondary/45',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3.5 py-3 align-middle text-text-primary">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-2.5 border-t border-border/70 px-3.5 py-2.5 text-xs text-text-secondary sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 tabular-nums">
          <span>
            Showing{' '}
            <strong className="text-text-primary">
              {filteredRows.length === 0
                ? 0
                : table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
            </strong>
            –
            <strong className="text-text-primary">
              {Math.min(
                (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                filteredRows.length
              )}
            </strong>{' '}
            of <strong className="text-text-primary">{filteredRows.length}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <NativeSelect
            className="h-8 w-20 text-xs"
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            aria-label="Rows per page"
          >
            {[10, 25, 50, 100].map((ps) => (
              <option key={ps} value={ps}>
                {ps} / pg
              </option>
            ))}
          </NativeSelect>
          <span className="tabular-nums whitespace-nowrap">
            Page {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
          </span>
          <Button
            variant="outline"
            size="xs"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="xs"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
