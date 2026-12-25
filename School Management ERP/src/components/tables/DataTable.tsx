import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Search, ArrowUpDown, FileSpreadsheet, FileText } from 'lucide-react';
import { Button, Card, Input, Select } from '@/components/ui/primitives';
import { exportToCSV, exportToExcel, exportToPDF } from '@/utils/export';
import { useAppStore } from '@/stores/useAppStore';

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  render: (row: T) => React.ReactNode;
  exportValue?: (row: T) => string | number | null | undefined;
}

interface DataTableProps<T extends { id: string }> {
  title?: string;
  rows: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder?: string;
  searchKeys?: (row: T) => string;
  filterElement?: React.ReactNode;
  pageSizeDefault?: number;
  exportFilename?: string;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}

export function DataTable<T extends { id: string }>({
  title,
  rows,
  columns,
  searchPlaceholder = 'Search records...',
  searchKeys,
  filterElement,
  pageSizeDefault = 12,
  exportFilename,
  onRowClick,
  emptyMessage = 'No matching records found.',
}: DataTableProps<T>) {
  const { tableDensity } = useAppStore();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(pageSizeDefault);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = rows;
    if (q && searchKeys) {
      list = rows.filter((r) => searchKeys(r).toLowerCase().includes(q));
    }
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col?.exportValue) {
        list = [...list].sort((a, b) => {
          const av = col.exportValue!(a) ?? '';
          const bv = col.exportValue!(b) ?? '';
          if (typeof av === 'number' && typeof bv === 'number') return sortDir === 'asc' ? av - bv : bv - av;
          return sortDir === 'asc'
            ? String(av).localeCompare(String(bv))
            : String(bv).localeCompare(String(av));
        });
      }
    }
    return list;
  }, [rows, query, searchKeys, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const exportableCols = columns.filter((c) => c.exportValue);
  const buildExport = () => ({
    headers: exportableCols.map((c) => c.header),
    data: filtered.map((r) => exportableCols.map((c) => c.exportValue!(r))),
  });

  const handleSort = (key: string) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const cellPad = tableDensity === 'compact' ? 'px-3.5 py-2.5' : 'px-4 py-3.5';

  return (
    <Card className="overflow-hidden">
      <div className="p-3.5 border-b border-[#E2E8F0] dark:border-[#334155] flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex items-center gap-2.5 flex-1 min-w-0 flex-wrap">
          {searchKeys && (
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="pl-9 h-9 text-xs"
              />
            </div>
          )}
          {filterElement}
        </div>
        {exportFilename && exportableCols.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const { headers, data } = buildExport();
                exportToCSV(exportFilename, headers, data);
              }}
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const { headers, data } = buildExport();
                exportToExcel(exportFilename, title ?? 'Export', headers, data);
              }}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const { headers, data } = buildExport();
                exportToPDF({ filename: exportFilename, title: title ?? exportFilename, headers, rows: data });
              }}
            >
              <FileText className="h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] dark:bg-[#0F172A]/60 border-b border-[#E2E8F0] dark:border-[#334155]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`${cellPad} text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                  }`}
                >
                  {col.sortable && col.exportValue ? (
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-[#172033] dark:hover:text-white"
                    >
                      {col.header}
                      <ArrowUpDown className="h-3 w-3 opacity-60" />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row)}
                  className={`text-sm text-[#172033] dark:text-[#E2E8F0] transition-colors ${
                    onRowClick ? 'cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-[#1E293B]' : 'hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60'
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`${cellPad} ${
                        col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-2.5 border-t border-[#E2E8F0] dark:border-[#334155] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
        <div className="flex items-center gap-2">
          <span>
            Showing <strong>{filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}</strong>–
            <strong>{Math.min(currentPage * pageSize, filtered.length)}</strong> of <strong>{filtered.length}</strong> records
          </span>
          <Select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="h-7 w-20 text-xs py-0 px-2"
            aria-label="Rows per page"
          >
            <option value={10}>10</option>
            <option value={12}>12</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </Select>
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </Button>
          <span className="px-2 font-medium">
            Page {currentPage} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
