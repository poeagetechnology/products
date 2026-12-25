import { useMemo, useState } from 'react'
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
} from 'lucide-react'
import { cn } from '@/utils/cn'

export interface TableColumn<TData> {
  id?: string
  accessorKey?: keyof TData & string
  header: string
  enableSorting?: boolean
  cell?: (ctx: { row: { original: TData }; getValue: () => unknown }) => React.ReactNode
}

interface DataTableProps<TData> {
  data: TData[]
  columns: TableColumn<TData>[]
  searchPlaceholder?: string
  pageSize?: number
  onRowClick?: (row: TData) => void
  onExportCsv?: () => void
  onExportExcel?: () => void
  onExportPdf?: () => void
  emptyMessage?: string
  toolbarExtra?: React.ReactNode
}

export function DataTable<TData>({
  data,
  columns,
  searchPlaceholder = 'Search records…',
  pageSize = 12,
  onRowClick,
  onExportCsv,
  onExportExcel,
  onExportPdf,
  emptyMessage = 'No records match your current filters.',
  toolbarExtra,
}: DataTableProps<TData>) {
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [globalFilter, setGlobalFilter] = useState('')
  const [pageIndex, setPageIndex] = useState(0)

  const filtered = useMemo(() => {
    const q = globalFilter.trim().toLowerCase()
    if (!q) return data
    return data.filter((row) =>
      Object.values(row as Record<string, unknown>).some((val) =>
        val !== null && val !== undefined && String(val).toLowerCase().includes(q)
      )
    )
  }, [data, globalFilter])

  const sorted = useMemo(() => {
    if (!sortKey) return filtered
    return [...filtered].sort((a, b) => {
      const av = (a as Record<string, unknown>)[sortKey]
      const bv = (b as Record<string, unknown>)[sortKey]
      if (av === bv) return 0
      if (av === null || av === undefined) return 1
      if (bv === null || bv === undefined) return -1
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv), undefined, { numeric: true })
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [filtered, sortKey, sortDir])

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(pageIndex, pageCount - 1)
  const pageRows = useMemo(
    () => sorted.slice(safePage * pageSize, safePage * pageSize + pageSize),
    [sorted, safePage, pageSize]
  )

  const toggleSort = (key?: string) => {
    if (!key) return
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  return (
    <div className="poeage-card overflow-hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 p-3 border-b border-[var(--color-border)]">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => {
              setGlobalFilter(e.target.value)
              setPageIndex(0)
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full h-8.5 pl-8.5 pr-3 text-[13px] rounded-md bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {toolbarExtra}
          {onExportCsv && (
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-[12px] font-medium rounded-md border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-surface)] text-[var(--color-text)] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          )}
          {onExportExcel && (
            <button
              type="button"
              onClick={onExportExcel}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-[12px] font-medium rounded-md border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-surface)] text-[var(--color-text)] transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
          )}
          {onExportPdf && (
            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-[12px] font-medium rounded-md border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-surface)] text-[var(--color-text)] transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" /> PDF
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[var(--color-surface)] border-b border-[var(--color-border)]">
              {columns.map((col, idx) => {
                const key = col.accessorKey ?? col.id ?? String(idx)
                const canSort = col.enableSorting !== false && Boolean(col.accessorKey)
                return (
                  <th
                    key={key}
                    onClick={canSort ? () => toggleSort(col.accessorKey) : undefined}
                    className={cn(
                      'px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] whitespace-nowrap select-none',
                      canSort && 'cursor-pointer hover:text-[var(--color-text)]'
                    )}
                  >
                    <div className="inline-flex items-center gap-1">
                      {col.header}
                      {canSort && <ArrowUpDown className="w-3 h-3 opacity-50" />}
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)] text-[13px]">
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-[var(--color-text-muted)]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              pageRows.map((row, rIdx) => (
                <tr
                  key={(row as { id?: string }).id ?? rIdx}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'transition-colors hover:bg-[var(--color-surface)]/55',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {columns.map((col, cIdx) => {
                    const rawVal = col.accessorKey
                      ? (row as Record<string, unknown>)[col.accessorKey]
                      : undefined
                    return (
                      <td
                        key={col.accessorKey ?? col.id ?? String(cIdx)}
                        className="px-3 py-2 text-[var(--color-text)] whitespace-nowrap"
                      >
                        {col.cell
                          ? col.cell({ row: { original: row }, getValue: () => rawVal })
                          : String(rawVal ?? '—')}
                      </td>
                    )
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2 border-t border-[var(--color-border)] bg-[var(--color-surface)]/40 text-[12px] text-[var(--color-text-secondary)]">
        <div>
          Showing <span className="font-medium text-[var(--color-text)]">{pageRows.length}</span> of{' '}
          <span className="font-medium text-[var(--color-text)]">{sorted.length}</span> records
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 0}
            onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
            className="inline-flex items-center justify-center h-7 w-7 rounded border border-[var(--color-border)] bg-[var(--color-card)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-[var(--color-surface)]"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 tabular-nums">
            Page {safePage + 1} of {pageCount}
          </span>
          <button
            type="button"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPageIndex((p) => Math.min(pageCount - 1, p + 1))}
            className="inline-flex items-center justify-center h-7 w-7 rounded border border-[var(--color-border)] bg-[var(--color-card)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-[var(--color-surface)]"
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
