import React, { useMemo, useState } from 'react';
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
import { cn } from '@/utils/cn';
import { exportToCsv, exportToExcel, exportToPdf, type ExportColumn } from '@/utils/exports';
import { toast } from 'sonner';

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T, any>[];
  searchPlaceholder?: string;
  exportTitle?: string;
  exportColumns?: ExportColumn<T>[];
  toolbarExtra?: React.ReactNode;
  defaultPageSize?: number;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  exportTitle,
  exportColumns,
  toolbarExtra,
  defaultPageSize = 10,
  emptyMessage = 'No matching records found.',
  onRowClick,
}: DataTableProps<T>) {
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
    initialState: { pagination: { pageSize: defaultPageSize } },
  });

  const filteredRows = useMemo(
    () => table.getFilteredRowModel().rows.map((r) => r.original),
    [table, globalFilter, data]
  );

  const handleExportCsv = () => {
    if (!exportColumns || !exportTitle) return;
    exportToCsv(exportTitle.toLowerCase().replace(/\s+/g, '-'), filteredRows, exportColumns);
    toast.success(`Exported ${filteredRows.length} rows to CSV.`);
  };

  const handleExportExcel = async () => {
    if (!exportColumns || !exportTitle) return;
    await exportToExcel(
      exportTitle.toLowerCase().replace(/\s+/g, '-'),
      exportTitle,
      filteredRows,
      exportColumns
    );
    toast.success(`Exported ${filteredRows.length} rows to Excel.`);
  };

  const handleExportPdf = async () => {
    if (!exportColumns || !exportTitle) return;
    await exportToPdf(
      exportTitle.toLowerCase().replace(/\s+/g, '-'),
      exportTitle,
      filteredRows,
      exportColumns
    );
    toast.success(`Exported ${filteredRows.length} rows to PDF.`);
  };

  return (
    <div className="bakery-card overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-app p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-app-muted" />
          <input
            type="text"
            value={globalFilter ?? ''}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-lg border border-app bg-app py-2 pl-9 pr-3 text-sm text-app placeholder:text-app-muted focus:border-[var(--color-primary)]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {toolbarExtra}
          {exportColumns && exportTitle && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-app bg-surface-secondary p-0.5">
              <button
                type="button"
                onClick={handleExportCsv}
                title="Export filtered CSV"
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-app hover:bg-surface cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={handleExportExcel}
                title="Export filtered Excel"
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-app hover:bg-surface cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                title="Export filtered PDF"
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-app hover:bg-surface cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" /> PDF
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-surface-secondary/70 border-b border-app">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        'whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-app-secondary',
                        canSort && 'cursor-pointer select-none hover:text-app'
                      )}
                    >
                      <div className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && <ArrowUpDown className="h-3 w-3 opacity-50" />}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-sm text-app-muted"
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
                    'transition-colors hover:bg-surface-secondary/45',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="px-4 py-3 align-middle text-[13.5px] text-app"
                    >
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
      <div className="flex flex-col gap-2 border-t border-app px-4 py-3 text-xs text-app-secondary sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="tabular-nums">
            Showing{' '}
            <strong className="text-app">{table.getRowModel().rows.length}</strong> of{' '}
            <strong className="text-app">{filteredRows.length}</strong> records
          </span>
          <select
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            aria-label="Rows per page"
            className="rounded-md border border-app bg-app px-2 py-1 text-xs text-app"
          >
            {[10, 25, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="inline-flex items-center gap-1 rounded-md border border-app px-2.5 py-1.5 font-medium text-app hover:bg-surface-secondary disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <span className="px-2 tabular-nums">
            Page {table.getState().pagination.pageIndex + 1} of{' '}
            {Math.max(1, table.getPageCount())}
          </span>
          <button
            type="button"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="inline-flex items-center gap-1 rounded-md border border-app px-2.5 py-1.5 font-medium text-app hover:bg-surface-secondary disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
