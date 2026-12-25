import { useMemo, useState } from 'react';
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronLeft, ChevronRight, Download, FileSpreadsheet, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { downloadCsv } from '@/utils/csv';
import { exportTableToExcel } from '@/utils/exportExcel';
import { cn } from '@/utils/cn';

interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  searchPlaceholder?: string;
  exportFilename?: string;
  exportHeaders?: string[];
  exportRowMapper?: (row: TData) => unknown[];
  toolbarExtra?: React.ReactNode;
  pageSize?: number;
  onRowClick?: (row: TData) => void;
  emptyMessage?: string;
}

export function DataTable<TData>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  exportFilename,
  exportHeaders,
  exportRowMapper,
  toolbarExtra,
  pageSize = 10,
  onRowClick,
  emptyMessage = 'No records match your filters.',
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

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

  const canExport = useMemo(() => Boolean(exportFilename && exportHeaders && exportRowMapper), [exportFilename, exportHeaders, exportRowMapper]);

  const handleCsv = () => {
    if (!canExport || !exportFilename || !exportHeaders || !exportRowMapper) return;
    const rows = table.getFilteredRowModel().rows.map((r) => exportRowMapper(r.original));
    downloadCsv(exportFilename, exportHeaders, rows);
  };

  const handleExcel = async () => {
    if (!canExport || !exportFilename || !exportHeaders || !exportRowMapper) return;
    const rows = table.getFilteredRowModel().rows.map((r) => exportRowMapper(r.original));
    await exportTableToExcel(exportFilename, exportHeaders, rows);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={globalFilter ?? ''}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            className="pl-8 h-9"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {toolbarExtra}
          {canExport && (
            <>
              <Button variant="outline" size="sm" onClick={handleCsv} className="h-9">
                <Download className="h-3.5 w-3.5" />
                CSV
              </Button>
              <Button variant="outline" size="sm" onClick={handleExcel} className="h-9">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="rounded-lg border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-b bg-secondary/60">
                  {hg.headers.map((header) => {
                    const sortable = header.column.getCanSort();
                    return (
                      <th
                        key={header.id}
                        className={cn(
                          'px-3.5 py-2.5 text-[12px] font-semibold text-muted-foreground whitespace-nowrap select-none',
                          sortable && 'cursor-pointer hover:text-foreground'
                        )}
                        onClick={sortable ? header.column.getToggleSortingHandler() : undefined}
                      >
                        <div className="inline-flex items-center gap-1">
                          {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                          {sortable && <ArrowUpDown className="h-3 w-3 opacity-50" />}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-muted-foreground">
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={cn(
                      'border-b last:border-b-0 text-[13px] transition-colors hover:bg-secondary/40',
                      onRowClick && 'cursor-pointer'
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-3.5 py-2.5 align-middle whitespace-nowrap">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between px-3.5 py-2.5 border-t bg-secondary/25 text-xs text-muted-foreground">
          <div>
            Showing{' '}
            <span className="font-medium text-foreground tabular-nums">
              {table.getFilteredRowModel().rows.length === 0
                ? 0
                : table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
            </span>
            –
            <span className="font-medium text-foreground tabular-nums">
              {Math.min(
                (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                table.getFilteredRowModel().rows.length
              )}
            </span>{' '}
            of <span className="font-medium text-foreground tabular-nums">{table.getFilteredRowModel().rows.length}</span> records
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
            </Button>
            <span className="px-2 tabular-nums">
              Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
