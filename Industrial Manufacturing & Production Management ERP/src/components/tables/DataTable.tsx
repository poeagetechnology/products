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
import { Input, Select } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { exportToCSV, exportToExcel, exportToPDF } from '@/utils/export';
import { useAppStore } from '@/stores/appStore';
import { toast } from 'sonner';

interface DataTableProps<T extends Record<string, unknown>> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  searchPlaceholder?: string;
  exportFilename?: string;
  exportTitle?: string;
  statusFilterKey?: keyof T;
  statusOptions?: string[];
  onRowClick?: (row: T) => void;
  pageSize?: number;
}

export function DataTable<T extends Record<string, unknown>>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  exportFilename = 'poeage-forgeworks-export',
  exportTitle = 'Export Report',
  statusFilterKey,
  statusOptions,
  onRowClick,
  pageSize = 12,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const density = useAppStore((s) => s.tableDensity);

  const filteredData = useMemo(() => {
    if (!statusFilterKey || statusFilter === 'All') return data;
    return data.filter((row) => String(row[statusFilterKey] ?? '') === statusFilter);
  }, [data, statusFilterKey, statusFilter]);

  const table = useReactTable({
    data: filteredData,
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

  const getExportMatrix = () => {
    const visibleCols = table.getAllLeafColumns().filter((c) => c.id !== 'actions');
    const headers = visibleCols.map((c) => (typeof c.columnDef.header === 'string' ? c.columnDef.header : c.id));
    const rows = table.getFilteredRowModel().rows.map((r) =>
      visibleCols.map((c) => {
        const val = r.getValue(c.id);
        return typeof val === 'object' ? JSON.stringify(val) : (val as string | number | boolean | null);
      })
    );
    return { headers, rows };
  };

  const handleExport = async (kind: 'csv' | 'excel' | 'pdf') => {
    const { headers, rows } = getExportMatrix();
    try {
      if (kind === 'csv') exportToCSV(exportFilename, headers, rows);
      else if (kind === 'excel') await exportToExcel(exportFilename, exportTitle, headers, rows);
      else exportToPDF(exportFilename, exportTitle, headers, rows);
      toast.success(`Exported ${rows.length} rows as ${kind.toUpperCase()}.`);
    } catch (err) {
      toast.error(`Export failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const cellPad = density === 'compact' ? 'px-3 py-2' : 'px-3.5 py-3';

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-2 border-b border-border bg-secondary/35 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8 bg-background"
              aria-label="Search table"
            />
          </div>
          {statusFilterKey && statusOptions && (
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-40 bg-background"
              aria-label="Filter by status"
            >
              <option value="All">All Statuses</option>
              {statusOptions.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </Select>
          )}
          <span className="text-[11px] text-muted-foreground font-tabular">
            {table.getFilteredRowModel().rows.length} records
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
            <Download className="h-3 w-3" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('excel')}>
            <Download className="h-3 w-3" /> Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('pdf')}>
            <Download className="h-3 w-3" /> PDF
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 border-b border-border bg-secondary/70 text-[11px] uppercase tracking-wider text-muted-foreground">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th key={header.id} className={cnHeader('px-3 py-2.5 font-semibold whitespace-nowrap')}>
                      {header.isPlaceholder ? null : canSort ? (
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
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border/70">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-xs text-muted-foreground">
                  No matching records found. Try clearing your filters or adding a new record.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={cnRow(Boolean(onRowClick))}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={`${cellPad} whitespace-nowrap text-foreground`}>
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
      <div className="flex flex-col gap-2 border-t border-border bg-secondary/20 px-3 py-2 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="font-tabular">
          Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function cnHeader(base: string) {
  return base;
}

function cnRow(clickable: boolean) {
  return clickable
    ? 'hover:bg-secondary/50 cursor-pointer transition-colors'
    : 'hover:bg-secondary/35 transition-colors';
}
