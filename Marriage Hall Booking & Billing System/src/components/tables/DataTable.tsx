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
import { ArrowUpDown, ChevronLeft, ChevronRight, Download, FileSpreadsheet, FileText, Search, X } from 'lucide-react';
import { Button, Input, Select } from '@/components/ui/primitives';
import { exportTableCSV, exportTableExcel, exportTablePDF } from '@/utils/export';
import { toast } from 'sonner';

interface DataTableProps<T extends object> {
  data: T[];
  columns: ColumnDef<T, any>[];
  searchPlaceholder?: string;
  exportTitle?: string;
  exportFileName?: string;
  exportColumns?: Array<{ header: string; accessor: (row: T) => string | number }>;
  filters?: Array<{
    key: string;
    label: string;
    options: string[];
    getValue: (row: T) => string;
  }>;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
  pageSizeDefault?: number;
}

export function DataTable<T extends object>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  exportTitle = 'Report',
  exportFileName = 'poeage-export',
  exportColumns,
  filters = [],
  emptyMessage = 'No matching records found.',
  onRowClick,
  pageSizeDefault = 10,
}: DataTableProps<T>) {
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});

  const filteredData = useMemo(() => {
    return data.filter((row) => {
      for (const f of filters) {
        const val = filterValues[f.key];
        if (val && val !== 'all' && f.getValue(row) !== val) return false;
      }
      if (!globalFilter.trim()) return true;
      const q = globalFilter.toLowerCase();
      return Object.values(row as Record<string, unknown>).some((v) =>
        String(v ?? '').toLowerCase().includes(q)
      );
    });
  }, [data, filters, filterValues, globalFilter]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: pageSizeDefault } },
  });

  const buildExport = () => {
    if (!exportColumns) return null;
    const cols = exportColumns.map((c) => c.header);
    const rows = filteredData.map((r) => exportColumns.map((c) => c.accessor(r)));
    return { cols, rows };
  };

  const hasActiveFilters =
    globalFilter.trim() !== '' || Object.values(filterValues).some((v) => v && v !== 'all');

  return (
    <div className="bg-surface border border-border rounded-[10px] overflow-hidden">
      {/* Toolbar */}
      <div className="p-3 sm:p-4 border-b border-border flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-muted absolute left-2.5 top-2.5 pointer-events-none" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8"
            />
          </div>
          {filters.map((f) => (
            <Select
              key={f.key}
              value={filterValues[f.key] ?? 'all'}
              onChange={(e) => setFilterValues((p) => ({ ...p, [f.key]: e.target.value }))}
              className="w-auto min-w-[140px]"
              aria-label={f.label}
            >
              <option value="all">All {f.label}</option>
              {f.options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </Select>
          ))}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setGlobalFilter('');
                setFilterValues({});
              }}
            >
              <X className="w-3.5 h-3.5" /> Clear
            </Button>
          )}
        </div>

        {exportColumns && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const exp = buildExport();
                if (!exp) return;
                exportTableCSV({ columns: exp.cols, rows: exp.rows, fileName: exportFileName });
                toast.success('CSV exported');
              }}
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const exp = buildExport();
                if (!exp) return;
                await exportTableExcel({
                  sheetName: exportTitle,
                  title: exportTitle,
                  columns: exp.cols,
                  rows: exp.rows,
                  fileName: exportFileName,
                });
                toast.success('Excel exported');
              }}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const exp = buildExport();
                if (!exp) return;
                await exportTablePDF({
                  title: exportTitle,
                  subtitle: `Filtered records: ${exp.rows.length}`,
                  columns: exp.cols,
                  rows: exp.rows,
                  fileName: exportFileName,
                });
                toast.success('PDF exported');
              }}
            >
              <FileText className="w-3.5 h-3.5" /> PDF
            </Button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="bg-surface-secondary/70 border-b border-border">
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary whitespace-nowrap"
                  >
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <ArrowUpDown className="w-3 h-3 opacity-60" />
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
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-muted">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={
                    onRowClick
                      ? 'hover:bg-gold-bg/40 cursor-pointer transition-colors'
                      : 'hover:bg-surface-secondary/40 transition-colors'
                  }
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 text-[13px] text-foreground whitespace-nowrap">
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
      <div className="px-4 py-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-foreground-secondary">
        <div className="flex items-center gap-2">
          <span>
            Showing <strong className="text-foreground">{filteredData.length}</strong> record(s)
          </span>
          <Select
            value={String(table.getState().pagination.pageSize)}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="h-7 w-20 text-xs px-2"
            aria-label="Rows per page"
          >
            {[10, 20, 50].map((s) => (
              <option key={s} value={s}>
                {s} / pg
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <span>
            Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
