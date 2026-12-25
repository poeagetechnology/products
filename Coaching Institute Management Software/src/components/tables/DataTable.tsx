import { useMemo, useState } from 'react';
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
  Search,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { exportTablePDF, exportToCSV, exportToExcel } from '@/services/export.service';
import { cn } from '@/utils/cn';

interface DataTableProps<T extends Record<string, any>> {
  data: T[];
  columns: ColumnDef<T, any>[];
  searchPlaceholder?: string;
  exportTitle?: string;
  exportFilename?: string;
  filterSlot?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  pageSize?: number;
  onRowClick?: (row: T) => void;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  searchPlaceholder = 'Search records…',
  exportTitle,
  exportFilename = 'poeage-export',
  filterSlot,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  emptyAction,
  pageSize = 12,
  onRowClick,
}: DataTableProps<T>) {
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);

  const table = useReactTable({
    data,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  const exportRows = useMemo(() => {
    const visibleCols = table.getAllLeafColumns().filter((c) => c.id !== 'actions');
    return table.getFilteredRowModel().rows.map((row) => {
      const obj: Record<string, any> = {};
      visibleCols.forEach((col) => {
        const header = typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id;
        const v = row.getValue(col.id);
        obj[header] = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : v;
      });
      return obj;
    });
  }, [table]);

  return (
    <div className="card-surface overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 border-b border-[var(--border-color)] p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              value={globalFilter ?? ''}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-8 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary)] focus:outline-none"
            />
          </div>
          {filterSlot}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportToCSV(exportRows, exportFilename)}
            title="Export CSV"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">CSV</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportToExcel(exportRows, exportFilename)}
            title="Export Excel"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Excel</span>
          </Button>
          {exportTitle && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const headers = exportRows.length > 0 ? Object.keys(exportRows[0]) : [];
                const rows = exportRows.map((r) => headers.map((h) => String(r[h] ?? '')));
                exportTablePDF({ title: exportTitle, headers, rows, filename: exportFilename });
              }}
              title="Export PDF"
            >
              <FileText className="h-3.5 w-3.5" />
              <span className="hidden md:inline">PDF</span>
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 border-b border-[var(--border-color)] bg-[var(--bg)]/80">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        'whitespace-nowrap px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]',
                        canSort && 'cursor-pointer select-none hover:text-[var(--text-primary)]'
                      )}
                    >
                      <div className="flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && header.column.id !== 'actions' && (
                          <ArrowUpDown className="h-3 w-3 opacity-50" />
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[var(--border-color)]">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-6">
                  <EmptyState
                    title={emptyTitle}
                    description={emptyDescription}
                    action={emptyAction}
                  />
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={cn(
                    'transition-colors hover:bg-[var(--bg)]/60',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3.5 py-2.5 text-[var(--text-primary)]">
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
      <div className="flex flex-col gap-2 border-t border-[var(--border-color)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          Showing{' '}
          <span className="font-num font-semibold text-[var(--text-primary)]">
            {table.getFilteredRowModel().rows.length === 0
              ? 0
              : table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
          </span>
          –
          <span className="font-num font-semibold text-[var(--text-primary)]">
            {Math.min(
              (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
              table.getFilteredRowModel().rows.length
            )}
          </span>{' '}
          of{' '}
          <span className="font-num font-semibold text-[var(--text-primary)]">
            {table.getFilteredRowModel().rows.length}
          </span>{' '}
          records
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
          <span className="font-num px-2 text-[11px]">
            Page {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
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
