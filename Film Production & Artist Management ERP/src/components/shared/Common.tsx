import * as React from 'react';
import { cn } from '@/lib/utils';
import { Badge, Button } from '@/components/ui/primitives';
import { ChevronLeft, ChevronRight, Download, Search, FileSpreadsheet, FileText } from 'lucide-react';
import { exportToCsv } from '@/lib/utils';
import { exportToExcel, generateBrandedPdf } from '@/lib/exporters';

export function statusTone(status: string): 'neutral' | 'primary' | 'gold' | 'success' | 'warning' | 'danger' | 'info' {
  const s = status.toLowerCase();
  if (/completed|approved|paid|settled|confirmed|selected|ready for delivery|active|preferred|recorded|available|delivered|present|full-time/.test(s)) return 'success';
  if (/shooting|in progress|editing|review|pending|tentative|partial|assigned|auditions scheduled|prepared|fitting|shortlisted|open/.test(s)) return 'warning';
  if (/overdue|cancelled|rejected|blocked|reshoot|no show|out of service|replaced|absent|danger/.test(s)) return 'danger';
  if (/pre-production|post-production|development|casting|scheduled|issued|draft|concept|info/.test(s)) return 'info';
  if (/gold|lock|master|lead/.test(s)) return 'gold';
  return 'neutral';
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge tone={statusTone(status)} className={className}>
      {status}
    </Badge>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  badge,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  badge?: string;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground truncate">
            {title}
          </h1>
          {badge && <Badge tone="gold">{badge}</Badge>}
        </div>
        {subtitle && <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon,
  tone = 'default',
  onClick,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'primary' | 'gold' | 'success' | 'warning' | 'danger' | 'info';
  onClick?: () => void;
}) {
  const accentMap = {
    default: 'text-foreground',
    primary: 'text-primary',
    gold: 'text-gold',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-destructive',
    info: 'text-info',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'text-left rounded-[11px] border border-border bg-card p-3.5 shadow-cinematic-sm transition-all w-full',
        onClick && 'hover:border-primary/50 hover:bg-card/80 cursor-pointer'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground truncate">
          {label}
        </span>
        {icon && <span className={cn('shrink-0 opacity-80', accentMap[tone])}>{icon}</span>}
      </div>
      <div className={cn('mt-2 font-display text-2xl font-bold tracking-tight', accentMap[tone])}>
        {value}
      </div>
      {hint && <p className="mt-1 text-[11px] text-muted-foreground truncate">{hint}</p>}
    </button>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-border bg-card/40 px-6 py-12 text-center">
      {icon && <div className="mb-3 rounded-full bg-secondary p-3 text-muted-foreground">{icon}</div>}
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export interface SimpleColumn<T> {
  key: string;
  label: string;
  render: (row: T) => React.ReactNode;
  exportValue?: (row: T) => string | number;
  className?: string;
}

export function SimpleDataTable<T extends { id: string }>({
  rows,
  columns,
  searchPlaceholder = 'Search records...',
  searchFn,
  exportTitle,
  exportFilename,
  pageSize = 12,
  onRowClick,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter, or add a new demonstration record.',
}: {
  rows: T[];
  columns: SimpleColumn<T>[];
  searchPlaceholder?: string;
  searchFn?: (row: T, query: string) => boolean;
  exportTitle?: string;
  exportFilename?: string;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [query, setQuery] = React.useState('');
  const [page, setPage] = React.useState(1);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !searchFn) return rows;
    return rows.filter((r) => searchFn(r, q));
  }, [rows, query, searchFn]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const exportable = columns.filter((c) => c.exportValue);
  const fname = exportFilename || 'poeage-film-erp-export';

  return (
    <div className="rounded-[11px] border border-border bg-card shadow-cinematic-sm overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 border-b border-border/70">
        {searchFn ? (
          <div className="relative flex-1 max-w-sm">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className="h-8 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        ) : (
          <div className="text-xs text-muted-foreground">{filtered.length} records</div>
        )}

        {exportable.length > 0 && (
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                exportToCsv(
                  fname,
                  exportable.map((c) => c.label),
                  filtered.map((r) => exportable.map((c) => c.exportValue!(r)))
                )
              }
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                exportToExcel(
                  fname,
                  exportTitle || 'Export',
                  exportable.map((c) => c.label),
                  filtered.map((r) => exportable.map((c) => c.exportValue!(r)))
                )
              }
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                generateBrandedPdf({
                  title: exportTitle || 'Poeage Film ERP Report',
                  reference: `RPT-${new Date().getFullYear()}-${String(filtered.length).padStart(4, '0')}`,
                  headers: exportable.map((c) => c.label),
                  rows: filtered.slice(0, 60).map((r) => exportable.map((c) => c.exportValue!(r))),
                  filename: fname,
                })
              }
            >
              <FileText className="h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="p-6">
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-secondary/45">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={cn(
                      'px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap',
                      col.className
                    )}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {pageRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'transition-colors hover:bg-accent/40 text-xs sm:text-[13px]',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {columns.map((col) => (
                    <td key={col.key} className={cn('px-3.5 py-3 align-middle', col.className)}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > pageSize && (
        <div className="flex items-center justify-between px-3.5 py-2.5 border-t border-border/70 text-xs text-muted-foreground">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="outline" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="px-2">
              {safePage} / {totalPages}
            </span>
            <Button size="sm" variant="outline" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
