import React, { useMemo, useState } from 'react';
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
import { ArrowUpDown, ChevronLeft, ChevronRight, Download, FileSpreadsheet, FileText, Search } from 'lucide-react';
import { Button, Card, EmptyState, Input, Select } from './primitives';
import { downloadCSV } from '@/utils/format';
import { exportTableToExcel, exportTableToPDF } from '@/utils/exportDocs';
import { toast } from 'sonner';

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T, any>[];
  searchPlaceholder?: string;
  title?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  pageSizeDefault?: number;
  exportFilename?: string;
  toolbarExtra?: React.ReactNode;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  title = 'Report Export',
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  pageSizeDefault = 10,
  exportFilename = 'poeage-salon-export',
  toolbarExtra,
  onRowClick,
}: DataTableProps<T>) {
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
    initialState: { pagination: { pageSize: pageSizeDefault } },
  });

  const exportableData = useMemo(() => {
    const visibleCols = table.getVisibleLeafColumns().filter((c) => c.id !== 'actions');
    const headers = visibleCols.map((c) => (typeof c.columnDef.header === 'string' ? c.columnDef.header : c.id));
    const rows = table.getFilteredRowModel().rows.map((row) =>
      visibleCols.map((c) => {
        const v = row.getValue(c.id);
        return v == null ? '' : String(v);
      }),
    );
    return { headers, rows };
  }, [table]);

  const handleCSV = () => {
    downloadCSV(exportFilename, exportableData.headers, exportableData.rows);
    toast.success('CSV exported successfully');
  };

  const handleExcel = async () => {
    await exportTableToExcel({
      title,
      filename: exportFilename,
      headers: exportableData.headers,
      rows: exportableData.rows,
    });
    toast.success('Excel file exported');
  };

  const handlePDF = async () => {
    await exportTableToPDF({
      title,
      filename: exportFilename,
      headers: exportableData.headers,
      rows: exportableData.rows,
    });
    toast.success('PDF exported');
  };

  return (
    <Card className="overflow-hidden">
      <div className="p-3.5 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={globalFilter ?? ''}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {toolbarExtra}
          <Button variant="outline" size="sm" onClick={handleCSV} title="Export CSV">
            <Download className="w-3.5 h-3.5" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={handleExcel} title="Export Excel">
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </Button>
          <Button variant="outline" size="sm" onClick={handlePDF} title="Export PDF">
            <FileText className="w-3.5 h-3.5" /> PDF
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13px]">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="bg-secondary/70 border-b border-border">
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-3.5 py-2.5 font-semibold text-xs uppercase tracking-wider text-muted-foreground whitespace-nowrap select-none"
                  >
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <button
                        className="inline-flex items-center gap-1 hover:text-foreground"
                        onClick={header.column.getToggleSortingHandler()}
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
          <tbody>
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
                  className={`border-b border-border/70 h-[50px] transition-colors ${
                    onRowClick ? 'cursor-pointer hover:bg-secondary/50' : 'hover:bg-secondary/30'
                  }`}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3.5 py-2 align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="px-3.5 py-2.5 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>
            Showing {table.getRowModel().rows.length} of {table.getFilteredRowModel().rows.length} records
          </span>
          <Select
            className="h-7 w-20 text-xs px-2"
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
          >
            {[10, 20, 50, 100].map((s) => (
              <option key={s} value={s}>
                {s}/pg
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
            <ChevronLeft className="w-3.5 h-3.5" />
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
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
