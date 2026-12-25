import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
} from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { exportToCsv, exportToExcel, exportToPdf, type ExportColumn } from '../../services/export/exportService';
import { useAppStore } from '../../stores/appStore';
import { cn } from '../../utils/cn';

interface DataTableProps<T extends object> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  searchPlaceholder?: string;
  title?: string;
  exportColumns?: ExportColumn[];
  getExportRow?: (row: T) => Record<string, unknown>;
  toolbarExtra?: ReactNode;
  pageSize?: number;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
}

export function DataTable<T extends object>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  title = 'Export',
  exportColumns,
  getExportRow,
  toolbarExtra,
  pageSize = 15,
  emptyMessage = 'No matching records found.',
  onRowClick,
}: DataTableProps<T>) {
  const tableDensity = useAppStore((s) => s.tableDensity);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  const rowsForExport = useMemo(() => {
    if (!exportColumns || !getExportRow) return [];
    return table.getFilteredRowModel().rows.map((r) => getExportRow(r.original));
  }, [exportColumns, getExportRow, table, globalFilter, sorting, data]);

  const cellPad = tableDensity === 'compact' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2.5 text-[13px]';

  return (
    <div className="rounded-lg border border-border bg-surface overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-2 border-b border-border p-3 sm:flex-row sm:items-center sm:justify-between bg-surface-muted/40 no-print">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-secondary" />
          <input
            type="text"
            value={globalFilter ?? ''}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-md border border-border bg-surface pl-8 pr-3 py-1.5 text-xs text-text placeholder:text-text-secondary focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {toolbarExtra}
          {exportColumns && getExportRow && (
            <>
              <button
                type="button"
                onClick={() =>
                  exportToCsv(title.toLowerCase().replace(/\s+/g, '-'), exportColumns, rowsForExport)
                }
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text hover:bg-surface-muted transition-colors"
                title="Export CSV"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">CSV</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void exportToExcel(
                    title.toLowerCase().replace(/\s+/g, '-'),
                    title,
                    title,
                    exportColumns,
                    rowsForExport,
                  )
                }
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text hover:bg-surface-muted transition-colors"
                title="Export Excel"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden sm:inline">Excel</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  exportToPdf({
                    fileName: title.toLowerCase().replace(/\s+/g, '-'),
                    title,
                    subtitle: `${rowsForExport.length} records`,
                    columns: exportColumns,
                    rows: rowsForExport,
                  })
                }
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text hover:bg-surface-muted transition-colors"
                title="Export PDF"
              >
                <FileText className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
                <span className="hidden sm:inline">PDF</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead className="bg-surface-muted/80 sticky top-0 z-10">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-border">
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        'whitespace-nowrap px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-text-secondary select-none',
                        canSort && 'cursor-pointer hover:text-text',
                      )}
                    >
                      <span className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && <ArrowUpDown className="h-3 w-3 opacity-50" />}
                      </span>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border/70">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-sm text-text-secondary"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={cn(
                    'hover:bg-surface-muted/50 transition-colors',
                    onRowClick && 'cursor-pointer',
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={cn('text-text align-middle', cellPad)}>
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
      <div className="flex flex-col gap-2 border-t border-border px-3 py-2.5 text-xs text-text-secondary sm:flex-row sm:items-center sm:justify-between bg-surface-muted/30 no-print">
        <div className="flex items-center gap-2">
          <span>
            Showing{' '}
            <strong className="text-text tabular-nums">
              {table.getFilteredRowModel().rows.length === 0
                ? 0
                : table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
            </strong>
            –
            <strong className="text-text tabular-nums">
              {Math.min(
                (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                table.getFilteredRowModel().rows.length,
              )}
            </strong>{' '}
            of{' '}
            <strong className="text-text tabular-nums">
              {table.getFilteredRowModel().rows.length}
            </strong>
          </span>
          <select
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="rounded border border-border bg-surface px-1.5 py-0.5 text-xs text-text"
            aria-label="Rows per page"
          >
            {[10, 15, 25, 50, 100].map((s) => (
              <option key={s} value={s}>
                {s} / page
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            className="inline-flex items-center rounded border border-border bg-surface px-2 py-1 text-text hover:bg-surface-muted disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="px-2 tabular-nums">
            Page {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
          </span>
          <button
            type="button"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            className="inline-flex items-center rounded border border-border bg-surface px-2 py-1 text-text hover:bg-surface-muted disabled:opacity-40"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
