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
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { Button, Input, Select, EmptyState } from '@/components/ui/primitives';
import { exportToCSV } from '@/utils/format';
import { exportToExcel, exportTableToPDF } from '@/utils/exports';
import { toast } from 'sonner';

interface ExportColumn<T> {
  header: string;
  accessor: (row: T) => string | number;
}

interface DataTableProps<T extends { id?: string }> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  searchPlaceholder?: string;
  exportTitle?: string;
  exportColumns?: ExportColumn<T>[];
  filters?: React.ReactNode;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function DataTable<T extends { id?: string }>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  exportTitle,
  exportColumns,
  filters,
  pageSize = 12,
  onRowClick,
  emptyTitle,
  emptyDescription,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize });

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter, pagination },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const filteredRows = useMemo(
    () => table.getFilteredRowModel().rows.map((r) => r.original),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [table.getFilteredRowModel().rows, data, globalFilter]
  );

  const handleCSV = () => {
    if (!exportColumns) return;
    const headers = exportColumns.map((c) => c.header);
    const rows = filteredRows.map((row) => exportColumns.map((c) => c.accessor(row)));
    exportToCSV(`${(exportTitle || 'export').toLowerCase().replace(/\s+/g, '-')}.csv`, headers, rows);
    toast.success('CSV exported');
  };

  const handleExcel = async () => {
    if (!exportColumns) return;
    const headers = exportColumns.map((c) => c.header);
    const rows = filteredRows.map((row) => exportColumns.map((c) => c.accessor(row)));
    await exportToExcel(
      `${(exportTitle || 'export').toLowerCase().replace(/\s+/g, '-')}.xlsx`,
      exportTitle || 'Report',
      headers,
      rows
    );
    toast.success('Excel exported');
  };

  const handlePDF = () => {
    if (!exportColumns) return;
    const headers = exportColumns.map((c) => c.header);
    const rows = filteredRows.map((row) => exportColumns.map((c) => c.accessor(row)));
    exportTableToPDF(
      `${(exportTitle || 'export').toLowerCase().replace(/\s+/g, '-')}.pdf`,
      exportTitle || 'Data Report',
      `Exported ${rows.length} record(s) from Poeage AquaCare`,
      headers,
      rows
    );
    toast.success('PDF exported');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={globalFilter ?? ''}
              onChange={(e) => {
                setGlobalFilter(e.target.value);
                setPagination((p) => ({ ...p, pageIndex: 0 }));
              }}
              placeholder={searchPlaceholder}
              className="pl-8"
              aria-label={searchPlaceholder}
            />
          </div>
          {filters}
        </div>
        {exportColumns && (
          <div className="flex items-center gap-1.5 shrink-0">
            <Button variant="outline" size="sm" onClick={handleCSV} title="Export CSV">
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CSV</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleExcel} title="Export Excel">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Excel</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handlePDF} title="Export PDF">
              <FileText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">PDF</span>
            </Button>
          </div>
        )}
      </div>

      {filteredRows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="rounded-[12px] border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] border-collapse">
              <thead className="bg-secondary/70 border-b border-border sticky top-0 z-10">
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((h) => {
                      const canSort = h.column.getCanSort();
                      const sorted = h.column.getIsSorted();
                      return (
                        <th
                          key={h.id}
                          onClick={canSort ? h.column.getToggleSortingHandler() : undefined}
                          className={`px-3.5 py-2.5 text-left font-semibold text-xs uppercase tracking-wide text-muted-foreground whitespace-nowrap ${
                            canSort ? 'cursor-pointer select-none hover:text-foreground' : ''
                          }`}
                        >
                          <div className="inline-flex items-center gap-1">
                            {flexRender(h.column.columnDef.header, h.getContext())}
                            {sorted === 'asc' && <ChevronUp className="h-3.5 w-3.5" />}
                            {sorted === 'desc' && <ChevronDown className="h-3.5 w-3.5" />}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-border">
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={`transition-colors hover:bg-secondary/40 ${onRowClick ? 'cursor-pointer' : ''}`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-3.5 py-2.5 align-middle text-foreground whitespace-nowrap">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-3.5 py-2.5 border-t border-border bg-secondary/30 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span className="tabular-nums">
                Showing {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}–
                {Math.min(
                  (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                  filteredRows.length
                )}{' '}
                of {filteredRows.length}
              </span>
              <Select
                className="h-7 w-20 text-xs"
                value={String(table.getState().pagination.pageSize)}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                aria-label="Rows per page"
              >
                {[10, 12, 25, 50, 100].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}/pg
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <span className="px-2 tabular-nums">
                Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
