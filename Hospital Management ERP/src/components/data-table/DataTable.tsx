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
  Columns3,
  Download,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/FormControls';
import { useUIStore } from '@/stores/uiStore';
import { cn } from '@/utils/cn';

interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  searchPlaceholder?: string;
  toolbarExtra?: React.ReactNode;
  onExportCsv?: (rows: TData[]) => void;
  onExportExcel?: (rows: TData[]) => void;
  onExportPdf?: (rows: TData[]) => void;
  initialPageSize?: number;
  emptyMessage?: string;
}

export function DataTable<TData>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  toolbarExtra,
  onExportCsv,
  onExportExcel,
  onExportPdf,
  initialPageSize = 10,
  emptyMessage = 'No matching records found.',
}: DataTableProps<TData>) {
  const compactTables = useUIStore((s) => s.compactTables);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [colMenuOpen, setColMenuOpen] = useState(false);

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter,
      columnVisibility,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: initialPageSize },
    },
  });

  const filteredRowModel = table.getFilteredRowModel();
  const filteredRows = useMemo(
    () => filteredRowModel.rows.map((r) => r.original),
    [filteredRowModel]
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8"
              aria-label={searchPlaceholder}
            />
          </div>
          {toolbarExtra}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 relative">
          {onExportCsv && (
            <Button variant="outline" size="sm" onClick={() => onExportCsv(filteredRows)}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
          )}
          {onExportExcel && (
            <Button variant="outline" size="sm" onClick={() => onExportExcel(filteredRows)}>
              <Download className="h-3.5 w-3.5" /> Excel
            </Button>
          )}
          {onExportPdf && (
            <Button variant="outline" size="sm" onClick={() => onExportPdf(filteredRows)}>
              <Download className="h-3.5 w-3.5" /> PDF
            </Button>
          )}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setColMenuOpen((v) => !v)}
              aria-expanded={colMenuOpen}
            >
              <Columns3 className="h-3.5 w-3.5" /> Columns
            </Button>
            {colMenuOpen && (
              <div className="absolute right-0 top-10 z-30 w-52 rounded-lg border border-border bg-card p-2 shadow-lg">
                <p className="mb-1.5 px-2 text-[11px] font-semibold text-muted-foreground">
                  Toggle Columns
                </p>
                <div className="max-h-56 overflow-y-auto space-y-1">
                  {table
                    .getAllLeafColumns()
                    .filter((c) => c.getCanHide())
                    .map((col) => (
                      <label
                        key={col.id}
                        className="flex items-center gap-2 rounded px-2 py-1 text-xs hover:bg-surface cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={col.getIsVisible()}
                          onChange={col.getToggleVisibilityHandler()}
                          className="rounded border-border"
                        />
                        <span className="truncate">
                          {typeof col.columnDef.header === 'string'
                            ? col.columnDef.header
                            : col.id}
                        </span>
                      </label>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[11px] border border-border bg-card shadow-sm">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 bg-surface/90 text-[12px] font-medium text-muted-foreground border-b border-border">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      className="px-3.5 py-2.5 font-medium whitespace-nowrap select-none"
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-foreground"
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
                <td
                  colSpan={table.getAllLeafColumns().length}
                  className="px-4 py-10 text-center text-xs text-muted-foreground"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-surface/40 transition-colors">
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={cn(
                        'px-3.5 align-middle text-[13px] text-foreground',
                        compactTables ? 'py-2' : 'py-3'
                      )}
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

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-2 tabular-nums">
          <span>
            Showing {table.getRowModel().rows.length} of {filteredRows.length} records
          </span>
          <Select
            aria-label="Rows per page"
            className="h-8 w-24 text-xs"
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
          >
            {[10, 25, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size} / pg
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center gap-1.5 tabular-nums">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </Button>
          <span className="px-2">
            Page {table.getState().pagination.pageIndex + 1} of{' '}
            {Math.max(1, table.getPageCount())}
          </span>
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
