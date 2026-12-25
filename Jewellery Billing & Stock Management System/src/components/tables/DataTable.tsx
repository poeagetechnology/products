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
} from '@tanstack/react-table';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Download,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { useUIStore } from '@/stores/uiStore';
import { Button, Input, Select, EmptyState } from '@/components/ui/primitives';
import { exportToCSV, exportToExcel, exportToPDF } from '@/utils/export';
import { toast } from 'sonner';

interface DataTableProps<T extends Record<string, any>> {
  data: T[];
  columns: ColumnDef<T, any>[];
  searchPlaceholder?: string;
  exportTitle?: string;
  exportHeaders?: string[];
  exportRowMapper?: (row: T) => (string | number)[];
  toolbarExtra?: React.ReactNode;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  searchPlaceholder = 'Search records…',
  exportTitle,
  exportHeaders,
  exportRowMapper,
  toolbarExtra,
  pageSize = 15,
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  onRowClick,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const density = useUIStore((s) => s.tableDensity);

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

  const filteredRows = table.getFilteredRowModel().rows;
  const cellPad = density === 'compact' ? 'px-3 py-1.5' : 'px-3.5 py-2.5';

  const canExport = useMemo(
    () => Boolean(exportTitle && exportHeaders && exportRowMapper),
    [exportTitle, exportHeaders, exportRowMapper]
  );

  const handleExportCSV = () => {
    if (!exportTitle || !exportHeaders || !exportRowMapper) return;
    exportToCSV(
      exportTitle.toLowerCase().replace(/\s+/g, '-'),
      exportHeaders,
      filteredRows.map((r) => exportRowMapper(r.original))
    );
    toast.success(`Exported ${filteredRows.length} rows to CSV.`);
  };

  const handleExportExcel = async () => {
    if (!exportTitle || !exportHeaders || !exportRowMapper) return;
    await exportToExcel(
      exportTitle.toLowerCase().replace(/\s+/g, '-'),
      exportTitle,
      exportHeaders,
      filteredRows.map((r) => exportRowMapper(r.original))
    );
    toast.success(`Exported ${filteredRows.length} rows to Excel.`);
  };

  const handleExportPDF = async () => {
    if (!exportTitle || !exportHeaders || !exportRowMapper) return;
    await exportToPDF(
      exportTitle.toLowerCase().replace(/\s+/g, '-'),
      exportTitle,
      exportHeaders,
      filteredRows.map((r) => exportRowMapper(r.original))
    );
    toast.success(`Generated PDF for ${filteredRows.length} rows.`);
  };

  return (
    <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between px-4 py-3 border-b border-border/80 bg-champagne/40">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="relative w-full max-w-xs">
            <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8 h-8 text-xs"
            />
          </div>
          {toolbarExtra}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-muted-foreground mr-1 tabular-nums">
            {filteredRows.length} record{filteredRows.length === 1 ? '' : 's'}
          </span>
          {canExport && (
            <>
              <Button variant="outline" size="sm" onClick={handleExportCSV} title="Export CSV">
                <Download className="h-3.5 w-3.5" />
                <span className="hidden md:inline">CSV</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportExcel} title="Export Excel">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Excel</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportPDF} title="Export PDF">
                <FileText className="h-3.5 w-3.5" />
                <span className="hidden md:inline">PDF</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-border bg-secondary/50">
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        'px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap select-none',
                        canSort && 'cursor-pointer hover:text-foreground'
                      )}
                    >
                      <div className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && <ArrowUpDown className="h-3 w-3 opacity-45" />}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border/70">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={cn(
                    'transition-colors hover:bg-champagne/60',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={cn(cellPad, 'text-[13px] text-foreground align-middle')}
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
      {table.getPageCount() > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 py-2.5 border-t border-border/80 bg-champagne/30 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <Select
              className="h-7 w-16 text-xs"
              value={table.getState().pagination.pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
            >
              {[10, 15, 25, 50, 100].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="tabular-nums">
              Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
