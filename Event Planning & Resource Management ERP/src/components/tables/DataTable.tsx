import React, { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import {
  Search, ArrowUpDown, ArrowUp, ArrowDown, Download, ChevronLeft, ChevronRight,
  SlidersHorizontal, X, FileSpreadsheet, FileText,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { downloadCSV } from '@/utils/format';
import { exportToExcel, generateBrandedPdf } from '@/utils/export';
import { useAppStore } from '@/stores/appStore';

export interface DataTableFilterOption {
  key: string;
  label: string;
  options: { label: string; value: string }[];
}

interface DataTableProps<T extends { id: string }> {
  data: T[];
  columns: ColumnDef<T, any>[];
  searchPlaceholder?: string;
  filters?: DataTableFilterOption[];
  exportTitle?: string;
  exportHeaders?: string[];
  exportRow?: (row: T) => (string | number)[];
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  toolbarExtra?: React.ReactNode;
  initialPageSize?: number;
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  searchPlaceholder = 'Search records…',
  filters = [],
  exportTitle,
  exportHeaders,
  exportRow,
  onRowClick,
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search or filter criteria, or create a new record.',
  emptyAction,
  toolbarExtra,
  initialPageSize = 10,
}: DataTableProps<T>) {
  const tableDensity = useAppStore((s) => s.tableDensity);
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});
  const [showColMenu, setShowColMenu] = useState(false);

  const filteredData = useMemo(() => {
    return data.filter((row) => {
      for (const [k, v] of Object.entries(activeFilters)) {
        if (!v || v === 'ALL') continue;
        const val = (row as Record<string, unknown>)[k];
        if (String(val ?? '') !== v) return false;
      }
      return true;
    });
  }, [data, activeFilters]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, columnVisibility },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: initialPageSize } },
  });

  const hasFilters = globalFilter.length > 0 || Object.values(activeFilters).some((v) => v && v !== 'ALL');

  const handleExportCSV = () => {
    if (!exportHeaders || !exportRow) return;
    const rows = table.getFilteredRowModel().rows.map((r) => exportRow(r.original));
    downloadCSV(exportTitle || 'poeage-export', exportHeaders, rows);
  };

  const handleExportExcel = async () => {
    if (!exportHeaders || !exportRow) return;
    const rows = table.getFilteredRowModel().rows.map((r) => exportRow(r.original));
    await exportToExcel(exportTitle || 'poeage-export', exportTitle || 'Records', exportHeaders, rows);
  };

  const handleExportPDF = async () => {
    if (!exportHeaders || !exportRow) return;
    const rows = table.getFilteredRowModel().rows.map((r) => exportRow(r.original));
    await generateBrandedPdf({
      title: exportTitle || 'Poeage ERP Report',
      headers: exportHeaders,
      rows,
    });
  };

  return (
    <div className="rounded-card border border-border bg-card shadow-card">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 border-b border-border p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-4">
        <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-9 w-full rounded-input border border-border bg-input pl-8 pr-8 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
            {globalFilter && (
              <button
                type="button"
                onClick={() => setGlobalFilter('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {filters.map((f) => (
            <select
              key={f.key}
              value={activeFilters[f.key] ?? 'ALL'}
              onChange={(e) => setActiveFilters((prev) => ({ ...prev, [f.key]: e.target.value }))}
              aria-label={f.label}
              className="h-9 rounded-input border border-border bg-input px-2.5 text-[13px] text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
            >
              <option value="ALL">All {f.label}</option>
              {f.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ))}

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setGlobalFilter('');
                setActiveFilters({});
              }}
              className="inline-flex h-9 items-center gap-1 rounded-btn border border-border bg-secondary px-2.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              <X className="h-3.5 w-3.5" /> Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {toolbarExtra}
          {exportHeaders && exportRow && (
            <div className="inline-flex items-center rounded-btn border border-border bg-secondary/60 p-0.5">
              <button
                type="button"
                onClick={handleExportCSV}
                title="Export CSV"
                className="inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium text-foreground hover:bg-card"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={handleExportExcel}
                title="Export Excel"
                className="inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium text-foreground hover:bg-card"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> XLSX
              </button>
              <button
                type="button"
                onClick={handleExportPDF}
                title="Export PDF"
                className="inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium text-foreground hover:bg-card"
              >
                <FileText className="h-3.5 w-3.5" /> PDF
              </button>
            </div>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColMenu((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-btn border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-secondary"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Columns
            </button>
            {showColMenu && (
              <div
                className="absolute right-0 z-30 mt-1 w-48 rounded-card border border-border bg-popover p-2 shadow-elevated"
                onMouseLeave={() => setShowColMenu(false)}
              >
                {table.getAllLeafColumns().map((col) => {
                  if (!col.getCanHide()) return null;
                  return (
                    <label key={col.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-secondary">
                      <input
                        type="checkbox"
                        checked={col.getIsVisible()}
                        onChange={col.getToggleVisibilityHandler()}
                        className="rounded border-border text-primary"
                      />
                      <span className="truncate">{typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead className="border-b border-border bg-secondary/60 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sortDir = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        'whitespace-nowrap px-3.5 py-2.5 select-none',
                        canSort && 'cursor-pointer hover:text-foreground',
                      )}
                    >
                      <div className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort &&
                          (sortDir === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-primary" />
                          ) : sortDir === 'desc' ? (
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
          <tbody className="divide-y divide-border">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center">
                  <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{emptyDescription}</p>
                  {emptyAction && <div className="mt-3">{emptyAction}</div>}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={cn(
                    'transition-colors hover:bg-secondary/50',
                    onRowClick && 'cursor-pointer',
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={cn(
                        'px-3.5 whitespace-nowrap',
                        tableDensity === 'compact' ? 'py-2' : 'py-3',
                      )}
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
      <div className="flex flex-col items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground sm:flex-row">
        <div className="flex items-center gap-2">
          <span>
            Showing <strong className="text-foreground">{table.getRowModel().rows.length}</strong> of{' '}
            <strong className="text-foreground">{table.getFilteredRowModel().rows.length}</strong> records
          </span>
          <select
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            aria-label="Rows per page"
            className="h-7 rounded border border-border bg-input px-1.5 text-xs text-foreground"
          >
            {[10, 20, 50, 100].map((sz) => (
              <option key={sz} value={sz}>
                {sz} / page
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <span>
            Page <strong className="text-foreground">{table.getState().pagination.pageIndex + 1}</strong> of{' '}
            <strong className="text-foreground">{Math.max(1, table.getPageCount())}</strong>
          </span>
          <button
            type="button"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            aria-label="Previous page"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-border bg-card text-foreground disabled:opacity-40 hover:bg-secondary"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            aria-label="Next page"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-border bg-card text-foreground disabled:opacity-40 hover:bg-secondary"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
