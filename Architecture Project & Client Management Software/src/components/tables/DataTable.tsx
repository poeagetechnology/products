import React, { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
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
  RotateCcw,
  Search,
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { Button, Card, Input, Select } from '@/components/ui/primitives';
import { exportTableToPDF, exportToCSV, exportToExcel, type ExportColumn } from '@/services/export/exportService';
import { cn } from '@/utils/format';

export interface DataTableFilter {
  key: string;
  label: string;
  options: string[];
}

interface DataTableProps<T extends Record<string, any>> {
  data: T[];
  columns: ColumnDef<T, any>[];
  exportColumns?: ExportColumn[];
  exportTitle?: string;
  searchPlaceholder?: string;
  filters?: DataTableFilter[];
  onRowClick?: (row: T) => void;
  toolbarExtra?: React.ReactNode;
  emptyMessage?: string;
  initialPageSize?: number;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  exportColumns,
  exportTitle = 'Poeage ArchStudio Export',
  searchPlaceholder = 'Search records...',
  filters = [],
  onRowClick,
  toolbarExtra,
  emptyMessage = 'No matching records found.',
  initialPageSize = 12,
}: DataTableProps<T>) {
  const density = useAppStore((s) => s.density);
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});

  const filteredData = useMemo(() => {
    return data.filter((row) =>
      Object.entries(filterValues).every(([key, val]) => {
        if (!val || val === 'ALL') return true;
        return String(row[key] ?? '') === val;
      }),
    );
  }, [data, filterValues]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      globalFilter,
      sorting,
    },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: initialPageSize } },
  });

  const resolvedExportCols: ExportColumn[] = useMemo(() => {
    if (exportColumns) return exportColumns;
    return columns
      .filter((c: any) => typeof c.accessorKey === 'string')
      .map((c: any) => ({
        header: typeof c.header === 'string' ? c.header : c.accessorKey,
        key: c.accessorKey,
      }));
  }, [columns, exportColumns]);

  const visibleRows = table.getFilteredRowModel().rows.map((r) => r.original);
  const hasFilters = globalFilter !== '' || Object.values(filterValues).some((v) => v && v !== 'ALL');

  const padCell = density === 'compact' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2.5 text-xs';

  return (
    <Card className="overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-3 border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center gap-2 flex-wrap flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-[var(--text-secondary)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8 h-8 text-xs"
            />
          </div>
          {filters.map((f) => (
            <Select
              key={f.key}
              value={filterValues[f.key] ?? 'ALL'}
              onChange={(e) => setFilterValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
              className="h-8 text-xs w-auto min-w-[130px]"
              aria-label={f.label}
            >
              <option value="ALL">All {f.label}</option>
              {f.options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          ))}
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setGlobalFilter('');
                setFilterValues({});
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          )}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {toolbarExtra}
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportToCSV(exportTitle.toLowerCase().replace(/\s+/g, '-'), resolvedExportCols, visibleRows)
            }
            title="Export CSV"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">CSV</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportToExcel(
                exportTitle.toLowerCase().replace(/\s+/g, '-'),
                exportTitle,
                resolvedExportCols,
                visibleRows,
              )
            }
            title="Export Excel"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Excel</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportTableToPDF({
                filename: exportTitle.toLowerCase().replace(/\s+/g, '-'),
                title: exportTitle,
                columns: resolvedExportCols,
                rows: visibleRows,
              })
            }
            title="Export PDF"
          >
            <FileText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">PDF</span>
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="bg-[var(--surface-alt)] border-b border-[var(--border)]">
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        'px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] whitespace-nowrap select-none',
                        canSort && 'cursor-pointer hover:text-[var(--text-primary)]',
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
          <tbody className="divide-y divide-[var(--border)]">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-[var(--text-secondary)]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={cn(
                    'transition-colors hover:bg-[var(--surface-alt)]/60',
                    onRowClick && 'cursor-pointer',
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={cn(padCell, 'text-[var(--text-primary)]')}>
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2 border-t border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2">
          <span>
            Showing {table.getRowModel().rows.length} of {visibleRows.length} records
          </span>
          <Select
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="h-7 text-xs w-20"
            aria-label="Rows per page"
          >
            {[10, 12, 20, 50, 100].map((s) => (
              <option key={s} value={s}>
                {s} / pg
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-1.5">
          <span>
            Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
