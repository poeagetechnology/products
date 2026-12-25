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
  type VisibilityState,
} from '@tanstack/react-table';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { Button, Input, Select } from '@/components/ui/primitives';
import { cn } from '@/utils/cn';
import { useAppStore } from '@/stores/useAppStore';

interface DataTableProps<T extends object> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  searchPlaceholder?: string;
  onRowClick?: (row: T) => void;
  toolbarExtra?: React.ReactNode;
  onExportCsv?: (filteredRows: T[]) => void;
  onExportExcel?: (filteredRows: T[]) => void;
  onExportPdf?: (filteredRows: T[]) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  initialPageSize?: number;
}

export function DataTable<T extends object>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  onRowClick,
  toolbarExtra,
  onExportCsv,
  onExportExcel,
  onExportPdf,
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  initialPageSize = 10,
}: DataTableProps<T>) {
  const compactTables = useAppStore((s) => s.compactTables);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [showColMenu, setShowColMenu] = useState(false);

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter,
      columnVisibility,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: initialPageSize },
    },
  });

  const filteredRows = useMemo(
    () => table.getFilteredRowModel().rows.map((r) => r.original),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, globalFilter, sorting, table.getFilteredRowModel().rows.length],
  );

  return (
    <div className="rounded-card border border-border bg-surface shadow-card">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border px-4 py-3">
        <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[200px]">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-subtle-foreground" />
            <Input
              value={globalFilter ?? ''}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8 h-9"
              aria-label="Search table"
            />
          </div>
          {toolbarExtra}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {onExportCsv && (
            <Button variant="outline" size="sm" onClick={() => onExportCsv(filteredRows)}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
          )}
          {onExportExcel && (
            <Button variant="outline" size="sm" onClick={() => onExportExcel(filteredRows)}>
              <Download className="h-3.5 w-3.5" /> Excel
            </Button>
          )}
          {onExportPdf && (
            <Button variant="outline" size="sm" onClick={() => onExportPdf(filteredRows)}>
              <Download className="h-3.5 w-3.5" /> PDF
            </Button>
          )}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowColMenu((v) => !v)}
              aria-label="Toggle columns"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Columns
            </Button>
            {showColMenu && (
              <div className="absolute right-0 top-9 z-30 w-48 rounded-lg border border-border bg-surface p-2 shadow-elevated">
                <div className="mb-1 px-2 text-[11px] font-semibold uppercase text-subtle-foreground">
                  Visible Columns
                </div>
                <div className="max-h-60 overflow-y-auto space-y-1">
                  {table
                    .getAllColumns()
                    .filter((col) => col.getCanHide())
                    .map((col) => (
                      <label
                        key={col.id}
                        className="flex items-center gap-2 rounded px-2 py-1 text-xs hover:bg-surface-secondary cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={col.getIsVisible()}
                          onChange={col.getToggleVisibilityHandler()}
                          className="accent-primary"
                        />
                        <span className="truncate">
                          {typeof col.columnDef.header === 'string'
                            ? col.columnDef.header
                            : col.id}
                        </span>
                      </label>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className={cn('w-full text-left text-sm', compactTables && 'compact-table')}>
          <thead className="bg-surface-secondary/60 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-border">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 whitespace-nowrap select-none"
                  >
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <ArrowUpDown className="h-3 w-3 opacity-60" />
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center">
                  <div className="font-heading text-sm font-semibold text-foreground">{emptyTitle}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{emptyDescription}</div>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={cn(
                    'transition-colors hover:bg-surface-secondary/45',
                    onRowClick && 'cursor-pointer',
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 align-middle text-[13px] whitespace-nowrap">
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
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
        <div className="tabular-nums">
          Showing <strong className="text-foreground">{table.getRowModel().rows.length}</strong> of{' '}
          <strong className="text-foreground">{table.getFilteredRowModel().rows.length}</strong> records
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span>Rows:</span>
            <Select
              value={String(table.getState().pagination.pageSize)}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
              className="h-7 w-[68px] text-xs px-2"
              aria-label="Rows per page"
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </Select>
          </div>
          <span className="tabular-nums px-1">
            Page {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
