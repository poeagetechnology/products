import { useMemo, useState } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Download,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { Button, Input, SelectNative } from '@/components/ui/primitives';
import { cn } from '@/utils/cn';
import { exportToCSV, exportToExcel, exportTableToPDF, type ExportColumn } from '@/utils/exports';
import { toast } from 'sonner';

export interface SimpleColumn<T> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  render?: (row: T) => React.ReactNode;
  exportValue?: (row: T) => string | number;
  className?: string;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  searchPlaceholder = 'Search records…',
  searchKeys,
  pageSizeDefault = 10,
  exportTitle,
  exportFilename,
  toolbarExtra,
  onRowClick,
  emptyMessage = 'No matching records found.',
}: {
  data: T[];
  columns: SimpleColumn<T>[];
  searchPlaceholder?: string;
  searchKeys?: Array<keyof T | string>;
  pageSizeDefault?: 10 | 25 | 50 | 100;
  exportTitle?: string;
  exportFilename?: string;
  toolbarExtra?: React.ReactNode;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(pageSizeDefault);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let result = data;
    if (q) {
      result = data.filter((row) => {
        const keys = searchKeys ?? columns.map((c) => c.key);
        return keys.some((k) => String(row[k as keyof T] ?? '').toLowerCase().includes(q));
      });
    }
    if (sortKey) {
      result = [...result].sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        if (av === bv) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        const cmp =
          typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }
    return result;
  }, [data, query, searchKeys, columns, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const exportCols: ExportColumn<T>[] = columns
    .filter((c) => c.key !== 'actions')
    .map((c) => ({
      header: c.header,
      key: c.key,
      format: c.exportValue,
    }));

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <div className="surface-card overflow-hidden">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-border p-3 sm:p-4">
        <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className="pl-8 h-8 text-[12.5px]"
            />
          </div>
          {toolbarExtra}
        </div>
        {exportFilename && (
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                exportToCSV(exportFilename, filtered, exportCols);
                toast.success('CSV export downloaded');
              }}
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await exportToExcel(exportFilename, exportTitle ?? 'Export', filtered, exportCols);
                toast.success('Excel export downloaded');
              }}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await exportTableToPDF({
                  filename: exportFilename,
                  title: exportTitle ?? exportFilename,
                  rows: filtered.slice(0, 200),
                  columns: exportCols,
                });
                toast.success('PDF export downloaded');
              }}
            >
              <FileText className="h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border bg-surface-secondary/70">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'table-head-cell px-3.5 py-2.5 text-left',
                    col.align === 'right' && 'text-right',
                    col.align === 'center' && 'text-center',
                    col.className
                  )}
                >
                  {col.sortable !== false && col.key !== 'actions' ? (
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={cn(
                        'inline-flex items-center gap-1 hover:text-foreground transition-colors',
                        col.align === 'right' && 'ml-auto'
                      )}
                    >
                      <span>{col.header}</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-[13px] text-muted-foreground">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paged.map((row, idx) => (
                <tr
                  key={(row.id as string) ?? idx}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'h-[48px] transition-colors hover:bg-surface-secondary/50',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        'px-3.5 py-2.5 align-middle text-foreground',
                        col.align === 'right' && 'text-right tabular-nums',
                        col.align === 'center' && 'text-center',
                        col.className
                      )}
                    >
                      {col.render ? col.render(row) : String(row[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-border px-3.5 py-2.5 text-[12px] text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="tabular-nums">
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
          </span>
          <SelectNative
            value={String(pageSize)}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="h-7 w-20 text-[12px]"
            aria-label="Rows per page"
          >
            {[10, 25, 50, 100].map((s) => (
              <option key={s} value={s}>
                {s} / pg
              </option>
            ))}
          </SelectNative>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </Button>
          <span className="px-2 tabular-nums font-medium text-foreground">
            {safePage} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
