import { useMemo, useState, type ReactNode } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  ArrowUpDown,
} from 'lucide-react';
import { exportToCSV, cn } from '@/utils/format';

export interface ColumnDef<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
}

interface DataTableProps<T extends { id: string }> {
  data: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder?: string;
  searchKeys?: (row: T) => string;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  exportFilename?: string;
  toolbarExtra?: ReactNode;
  emptyMessage?: string;
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  searchKeys,
  pageSize = 12,
  onRowClick,
  exportFilename,
  toolbarExtra,
  emptyMessage = 'No records match the current filter criteria.',
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = data;
    if (q) {
      list = list.filter((row) => {
        if (searchKeys) return searchKeys(row).toLowerCase().includes(q);
        return JSON.stringify(row).toLowerCase().includes(q);
      });
    }
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      list = [...list].sort((a, b) => {
        const av = col?.sortValue ? col.sortValue(a) : String((a as any)[sortKey] ?? '');
        const bv = col?.sortValue ? col.sortValue(b) : String((b as any)[sortKey] ?? '');
        const cmp =
          typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [data, query, sortKey, sortDir, columns, searchKeys]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const handleExport = () => {
    const rows = filtered.map((r) => {
      const out: Record<string, unknown> = {};
      for (const c of columns) {
        if (c.key !== 'actions') {
          out[c.header] = c.sortValue ? c.sortValue(r) : (r as any)[c.key] ?? '';
        }
      }
      return out;
    });
    exportToCSV(exportFilename ?? 'poeage-erp-export', rows);
  };

  return (
    <div className="surface-card overflow-hidden">
      <div className="flex flex-col gap-2.5 border-b p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="w-full rounded-lg border bg-[var(--bg-elevated)] py-1.5 pl-8 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {toolbarExtra}
          {exportFilename && (
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-blue-400"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          )}
          <span className="font-mono-num text-xs text-[var(--text-secondary)]">
            {filtered.length} records
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-[var(--bg-elevated)] text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={cn('px-3.5 py-2.5 whitespace-nowrap', col.className)}>
                  {col.key !== 'actions' ? (
                    <button
                      onClick={() => handleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                    >
                      {col.header}
                      <ArrowUpDown className="h-3 w-3 opacity-50" />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-sm text-[var(--text-secondary)]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row)}
                  className={cn(
                    'transition-colors hover:bg-[var(--bg-elevated)]/70',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn('px-3.5 py-2.5 text-[var(--text-primary)]', col.className)}
                    >
                      {col.render ? col.render(row) : String((row as any)[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
          <span>
            Page <strong className="font-mono-num text-[var(--text-primary)]">{safePage}</strong> of{' '}
            <strong className="font-mono-num text-[var(--text-primary)]">{totalPages}</strong>
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md border p-1 hover:bg-[var(--bg-elevated)] disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-md border p-1 hover:bg-[var(--bg-elevated)] disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
