import { useMemo, useState } from 'react';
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
  Printer,
  Search,
  X,
} from 'lucide-react';
import { Button, Input, Select } from '@/components/common/ui';
import { exportTablePdf, exportToCsv, exportToExcel } from '@/services/export.service';
import { cn } from '@/utils/format';

export interface DataTableFilter<T> {
  id: string;
  label: string;
  accessor: (row: T) => string;
  options: string[];
}

export function DataTable<T extends { id?: string }>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  exportTitle = 'Export',
  exportHeaders,
  exportRow,
  filters = [],
  onRowClick,
  initialPageSize = 15,
  toolbarExtra,
}: {
  data: T[];
  columns: ColumnDef<T, any>[];
  searchPlaceholder?: string;
  exportTitle?: string;
  exportHeaders?: string[];
  exportRow?: (row: T) => (string | number)[];
  filters?: DataTableFilter<T>[];
  onRowClick?: (row: T) => void;
  initialPageSize?: number;
  toolbarExtra?: React.ReactNode;
}) {
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});

  const filteredData = useMemo(() => {
    return data.filter((row) => {
      for (const f of filters) {
        const val = activeFilters[f.id];
        if (val && val !== 'ALL' && f.accessor(row) !== val) {
          return false;
        }
      }
      return true;
    });
  }, [data, filters, activeFilters]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: initialPageSize } },
  });

  const activeFilterCount = Object.values(activeFilters).filter((v) => v && v !== 'ALL').length;
  const rowsForExport = () => table.getFilteredRowModel().rows.map((r) => r.original);

  const handleExport = (type: 'csv' | 'xlsx' | 'pdf') => {
    const src = rowsForExport();
    if (!exportHeaders || !exportRow) return;
    const rows = src.map(exportRow);
    const slug = exportTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (type === 'csv') exportToCsv(slug, exportHeaders, rows);
    else if (type === 'xlsx') exportToExcel(slug, exportTitle, exportHeaders, rows);
    else exportTablePdf(exportTitle, `${src.length} records`, exportHeaders, rows, `${slug}.pdf`);
  };

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      {/* Toolbar */}
      <div className="no-print flex flex-col gap-3 border-b border-[var(--border)] p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[210px] flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8 pr-7"
            />
            {globalFilter && (
              <button
                type="button"
                onClick={() => setGlobalFilter('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {filters.map((f) => (
            <Select
              key={f.id}
              value={activeFilters[f.id] ?? 'ALL'}
              onChange={(e) =>
                setActiveFilters((prev) => ({ ...prev, [f.id]: e.target.value }))
              }
              className="w-auto min-w-[140px]"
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

          {activeFilterCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActiveFilters({})}
              className="text-xs text-rose-600"
            >
              Clear ({activeFilterCount})
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {toolbarExtra}
          {exportHeaders && exportRow && (
            <>
              <Button variant="outline" size="sm" onClick={() => handleExport('csv')} title="Export CSV">
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">CSV</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExport('xlsx')} title="Export Excel">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Excel</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExport('pdf')} title="Export PDF">
                <FileText className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">PDF</span>
              </Button>
            </>
          )}
          <Button variant="outline" size="sm" onClick={() => window.print()} title="Print">
            <Printer className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[var(--surface-elevated)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-[var(--border)]">
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        'whitespace-nowrap px-3.5 py-2.5 select-none',
                        canSort && 'cursor-pointer hover:text-[var(--text-primary)]'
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
          <tbody className="divide-y divide-[var(--border)]">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-10 text-center text-sm text-[var(--text-secondary)]"
                >
                  No matching records found.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={cn(
                    'transition-colors hover:bg-[var(--surface-elevated)]',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3.5 py-2.5 align-middle text-[var(--text-primary)]">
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
      <div className="no-print flex flex-col gap-2 border-t border-[var(--border)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="tabular-nums">
            Showing {table.getFilteredRowModel().rows.length === 0 ? 0 : table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}–
            {Math.min(
              (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
              table.getFilteredRowModel().rows.length
            )}{' '}
            of {table.getFilteredRowModel().rows.length}
          </span>
          <Select
            value={String(table.getState().pagination.pageSize)}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="h-7 w-[74px] text-xs"
            aria-label="Rows per page"
          >
            {[10, 15, 25, 50, 100].map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </Button>
          <span className="px-2 font-medium tabular-nums">
            {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
