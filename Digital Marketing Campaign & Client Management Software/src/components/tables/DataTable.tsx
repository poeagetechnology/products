import { useState, useMemo } from 'react';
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
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
} from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { downloadCSV, toCSV } from '@/utils/csv';
import { cn } from '@/utils/cn';
import { EmptyState } from '@/components/common/EmptyState';

interface DataTableProps<T extends object> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  searchPlaceholder?: string;
  exportFilename?: string;
  exportColumns?: { key: keyof T; header: string }[];
  onRowClick?: (row: T) => void;
  pageSize?: number;
  toolbarExtra?: React.ReactNode;
}

export function DataTable<T extends object>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  exportFilename,
  exportColumns,
  onRowClick,
  pageSize = 10,
  toolbarExtra,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const density = useAppStore((s) => s.tableDensity);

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

  const handleExportCSV = () => {
    if (!exportFilename) return;
    const rows = table.getFilteredRowModel().rows.map((r) => r.original);
    const cols =
      exportColumns ??
      (Object.keys((rows[0] as Record<string, unknown>) ?? {})
        .filter((k) => !['id', 'createdAt', 'updatedAt'].includes(k))
        .map((k) => ({ key: k as keyof T, header: k })));
    const csv = toCSV(rows as Record<string, unknown>[], cols as { key: string; header: string }[]);
    downloadCSV(exportFilename, csv);
  };

  const cellPad = density === 'compact' ? 'px-3 py-2 text-[12.5px]' : 'px-3.5 py-2.5 text-[13px]';
  const filteredCount = useMemo(() => table.getFilteredRowModel().rows.length, [table.getFilteredRowModel().rows.length]);

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-border px-4 py-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-3 text-[13px] placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {toolbarExtra}
          {exportFilename && (
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-[12px] font-medium text-foreground hover:bg-secondary transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          )}
          <span className="text-[12px] text-muted-foreground tabular-nums">
            {filteredCount} record{filteredCount === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title="No records found"
            description="Create a new record or adjust your active filters to see results."
          />
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-secondary/60 border-b border-border sticky top-0 z-10">
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((header) => (
                      <th
                        key={header.id}
                        className="px-3.5 py-2.5 text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap"
                      >
                        {header.isPlaceholder ? null : header.column.getCanSort() ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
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
                    <td
                      colSpan={columns.length}
                      className="px-4 py-8 text-center text-[13px] text-muted-foreground"
                    >
                      No records match "{globalFilter}".
                    </td>
                  </tr>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => onRowClick?.(row.original)}
                      className={cn(
                        'transition-colors hover:bg-secondary/35',
                        onRowClick && 'cursor-pointer',
                      )}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className={cn(cellPad, 'align-middle')}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[12px] text-muted-foreground">
            <span className="tabular-nums">
              Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 disabled:opacity-40 hover:bg-secondary"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 disabled:opacity-40 hover:bg-secondary"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
