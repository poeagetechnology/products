import { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import { Button, Card, Input } from '@/components/ui/Primitives';
import { exportToCsv, exportToExcel, exportToPdf, type ExportColumn } from '@/utils/export';
import { useAppStore } from '@/stores/useAppStore';
import { cn } from '@/utils/cn';
import { toast } from 'sonner';

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T, any>[];
  searchPlaceholder?: string;
  pageSize?: number;
  exportFilename?: string;
  exportTitle?: string;
  exportColumns?: ExportColumn<T>[];
  toolbarExtras?: React.ReactNode;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}

export function DataTable<T>({
  data,
  columns,
  searchPlaceholder = 'Search records…',
  pageSize = 12,
  exportFilename,
  exportTitle,
  exportColumns,
  toolbarExtras,
  onRowClick,
  emptyMessage = 'No matching records found.',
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

  const filteredRows = useMemo(
    () => table.getFilteredRowModel().rows.map((r) => r.original),
    [table, globalFilter, data]
  );

  const handleExportCsv = () => {
    if (!exportColumns || !exportFilename) return;
    exportToCsv(exportFilename, exportColumns, filteredRows);
    toast.success(`Exported ${filteredRows.length} rows to CSV`);
  };

  const handleExportExcel = async () => {
    if (!exportColumns || !exportFilename) return;
    try {
      await exportToExcel(exportFilename, exportTitle || 'Export', exportColumns, filteredRows);
      toast.success(`Exported ${filteredRows.length} rows to Excel`);
    } catch {
      toast.error('Excel export failed');
    }
  };

  const handleExportPdf = async () => {
    if (!exportColumns || !exportFilename) return;
    try {
      await exportToPdf(
        exportFilename,
        exportTitle || exportFilename,
        `Filtered Records: ${filteredRows.length}`,
        exportColumns,
        filteredRows
      );
      toast.success(`Exported ${filteredRows.length} rows to PDF`);
    } catch {
      toast.error('PDF export failed');
    }
  };

  const cellPad = density === 'compact' ? 'px-3 py-2' : 'px-3.5 py-3';

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 p-3 border-b border-border bg-card">
        <div className="relative w-full md:max-w-xs">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          <Input
            value={globalFilter ?? ''}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            className="pl-8 h-8 text-xs"
            aria-label={searchPlaceholder}
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {toolbarExtras}
          {exportColumns && exportFilename && (
            <div className="flex items-center gap-1">
              <Button size="xs" variant="outline" onClick={handleExportCsv}>
                <Download className="h-3 w-3" /> CSV
              </Button>
              <Button size="xs" variant="outline" onClick={handleExportExcel}>
                Excel
              </Button>
              <Button size="xs" variant="outline" onClick={handleExportPdf}>
                PDF
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-secondary/70 border-b border-border">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        'px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap select-none',
                        canSort && 'cursor-pointer hover:text-foreground'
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
                <td colSpan={columns.length} className="px-4 py-10 text-center text-xs text-muted-foreground">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={cn(
                    'transition-colors hover:bg-surface-secondary/50',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={cn(cellPad, 'text-[12.5px] text-foreground whitespace-nowrap')}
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

      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 border-t border-border bg-card text-[11.5px] text-muted-foreground">
        <span>
          Showing{' '}
          <strong className="text-foreground">
            {filteredRows.length === 0
              ? 0
              : table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
          </strong>{' '}
          –{' '}
          <strong className="text-foreground">
            {Math.min(
              (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
              filteredRows.length
            )}
          </strong>{' '}
          of <strong className="text-foreground">{filteredRows.length}</strong> records
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            size="xs"
            variant="outline"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <span className="px-2 tabular-nums">
            Page {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
          </span>
          <Button
            size="xs"
            variant="outline"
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
