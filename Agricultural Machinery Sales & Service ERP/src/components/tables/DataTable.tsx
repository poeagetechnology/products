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
  FileSpreadsheet,
  FileText,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { exportToCSV, exportToExcel, exportTableToPDF } from '@/utils/export';
import { cn } from '@/utils/cn';
import { EmptyState } from '@/components/common/EmptyState';
import { toast } from 'sonner';

interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, any>[];
  searchPlaceholder?: string;
  exportFilename?: string;
  exportTitle?: string;
  filterSlot?: React.ReactNode;
  onRowClick?: (row: TData) => void;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function DataTable<TData extends Record<string, any>>({
  data,
  columns,
  searchPlaceholder = 'Search records…',
  exportFilename = 'poeage-agromach-export',
  exportTitle = 'Poeage AgroMach Report',
  filterSlot,
  onRowClick,
  pageSize = 12,
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search or filter criteria, or create a new record.',
}: DataTableProps<TData>) {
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
    initialState: { pagination: { pageSize } },
  });

  const exportPayload = useMemo(() => {
    const visibleCols = table.getVisibleLeafColumns().filter((c) => c.id !== 'actions');
    const headers = visibleCols.map((c) => {
      const h = c.columnDef.header;
      return typeof h === 'string' ? h : c.id;
    });
    const rows = table.getFilteredRowModel().rows.map((row) =>
      visibleCols.map((c) => {
        const val = row.getValue(c.id);
        if (val === null || val === undefined) return '';
        if (typeof val === 'object') return JSON.stringify(val);
        return val as string | number | boolean;
      }),
    );
    return { headers, rows };
  }, [table, data, globalFilter, columnVisibility, sorting]);

  const handleCSV = () => {
    exportToCSV(exportFilename, exportPayload.headers, exportPayload.rows);
    toast.success(`Exported ${exportPayload.rows.length} rows to CSV`);
  };

  const handleExcel = async () => {
    await exportToExcel(exportFilename, exportTitle, exportPayload.headers, exportPayload.rows);
    toast.success(`Exported ${exportPayload.rows.length} rows to Excel`);
  };

  const handlePDF = async () => {
    await exportTableToPDF(
      exportFilename,
      exportTitle,
      exportPayload.headers,
      exportPayload.rows.slice(0, 200).map((r) => r.map((c) => (typeof c === 'boolean' ? (c ? 'Yes' : 'No') : c))),
      `${exportPayload.rows.length} filtered records`,
    );
    toast.success('PDF report downloaded');
  };

  return (
    <div className="rounded-[8px] border border-border bg-surface shadow-subtle overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-border px-3.5 py-2.5 bg-surface-secondary/35">
        <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted" />
            <input
              type="text"
              value={globalFilter ?? ''}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-[6px] border border-border bg-surface pl-8 pr-3 py-1.5 text-[13px] text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none"
            />
          </div>
          {filterSlot}
        </div>
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColMenu((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-surface px-2.5 py-1.5 text-[12px] font-medium text-text-secondary hover:bg-surface-secondary transition-colors"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Columns
            </button>
            {showColMenu && (
              <div className="absolute right-0 mt-1 z-30 w-48 rounded-[8px] border border-border bg-surface shadow-elevated p-2">
                {table.getAllLeafColumns().filter((c) => c.getCanHide() && c.id !== 'actions').map((col) => (
                  <label key={col.id} className="flex items-center gap-2 px-2 py-1 text-[12px] hover:bg-surface-secondary rounded-[4px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={col.getIsVisible()}
                      onChange={col.getToggleVisibilityHandler()}
                      className="rounded border-border accent-primary"
                    />
                    <span className="truncate">{typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleCSV}
            title="Export CSV"
            className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-surface px-2.5 py-1.5 text-[12px] font-medium text-text-secondary hover:bg-surface-secondary transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={handleExcel}
            title="Export Excel"
            className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-surface px-2.5 py-1.5 text-[12px] font-medium text-text-secondary hover:bg-surface-secondary transition-colors"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Excel
          </button>
          <button
            type="button"
            onClick={handlePDF}
            title="Export PDF"
            className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-surface px-2.5 py-1.5 text-[12px] font-medium text-text-secondary hover:bg-surface-secondary transition-colors"
          >
            <FileText className="h-3.5 w-3.5" />
            PDF
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13px]">
          <thead className="bg-surface-secondary/70 border-b border-border sticky top-0 z-10">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        'px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-text-secondary whitespace-nowrap select-none',
                        canSort && 'cursor-pointer hover:text-foreground',
                      )}
                    >
                      <div className="inline-flex items-center gap-1">
                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && <ArrowUpDown className="h-3 w-3 opacity-50" />}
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
                <td colSpan={columns.length} className="p-6">
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={cn(
                    'transition-colors hover:bg-surface-secondary/50',
                    onRowClick && 'cursor-pointer',
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3.5 py-2.5 text-foreground align-middle">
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-border px-3.5 py-2 text-[12px] text-text-secondary bg-surface-secondary/20">
        <div>
          Showing{' '}
          <span className="font-semibold text-foreground tabular-nums">
            {table.getFilteredRowModel().rows.length === 0
              ? 0
              : table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
          </span>
          –
          <span className="font-semibold text-foreground tabular-nums">
            {Math.min(
              (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
              table.getFilteredRowModel().rows.length,
            )}
          </span>{' '}
          of{' '}
          <span className="font-semibold text-foreground tabular-nums">
            {table.getFilteredRowModel().rows.length}
          </span>{' '}
          records
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="inline-flex items-center rounded-[6px] border border-border bg-surface p-1.5 disabled:opacity-40 hover:bg-surface-secondary"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="px-2 tabular-nums">
            Page {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
          </span>
          <button
            type="button"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="inline-flex items-center rounded-[6px] border border-border bg-surface p-1.5 disabled:opacity-40 hover:bg-surface-secondary"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
