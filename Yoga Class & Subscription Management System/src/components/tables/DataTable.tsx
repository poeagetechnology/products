import React, { useMemo, useState } from 'react'
import { Search, ArrowUpDown, Download, FileSpreadsheet, FileText, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { Button, Card, EmptyState, Input, Select } from '@/components/ui/primitives'
import { downloadCSV } from '@/utils/format'
import { exportTableToExcel, exportTableToPDF } from '@/utils/exports'

export interface Column<T> {
  key: string
  header: string
  accessor: (row: T) => string | number | null | undefined
  render?: (row: T) => React.ReactNode
  sortable?: boolean
  className?: string
  mono?: boolean
}

export interface DataTableProps<T extends { id: string }> {
  title?: string
  data: T[]
  columns: Column<T>[]
  searchPlaceholder?: string
  filterOptions?: {
    label: string
    key: string
    options: string[]
    getValue: (row: T) => string
  }[]
  exportFilename?: string
  emptyTitle?: string
  emptyDescription?: string
  headerActions?: React.ReactNode
  onRowClick?: (row: T) => void
  defaultPageSize?: number
}

export function DataTable<T extends { id: string }>({
  title,
  data,
  columns,
  searchPlaceholder = 'Search records…',
  filterOptions = [],
  exportFilename = 'poeage-yoga-export',
  emptyTitle = 'No matching records found',
  emptyDescription = 'Adjust your search or filters, or create a new record.',
  headerActions,
  onRowClick,
  defaultPageSize = 10,
}: DataTableProps<T>) {
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(defaultPageSize)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return data.filter((row) => {
      for (const f of filterOptions) {
        const val = filters[f.key]
        if (val && val !== 'all' && f.getValue(row) !== val) return false
      }
      if (!q) return true
      return columns.some((c) => {
        const v = c.accessor(row)
        return v !== null && v !== undefined && String(v).toLowerCase().includes(q)
      })
    })
  }, [data, search, filters, filterOptions, columns])

  const sorted = useMemo(() => {
    if (!sortKey) return filtered
    const col = columns.find((c) => c.key === sortKey)
    if (!col) return filtered
    return [...filtered].sort((a, b) => {
      const av = col.accessor(a) ?? ''
      const bv = col.accessor(b) ?? ''
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av))
    })
  }, [filtered, sortKey, sortDir, columns])

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paged = useMemo(
    () => sorted.slice((safePage - 1) * pageSize, safePage * pageSize),
    [sorted, safePage, pageSize],
  )

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const clearFilters = () => {
    setSearch('')
    setFilters({})
    setPage(1)
  }

  const hasActiveFilters = search.trim() !== '' || Object.values(filters).some((v) => v && v !== 'all')

  const handleCSV = () => {
    downloadCSV(
      exportFilename,
      columns.map((c) => c.header),
      sorted.map((r) => columns.map((c) => c.accessor(r) ?? '')),
    )
  }

  const handleExcel = () => {
    void exportTableToExcel({
      sheetName: title || 'Data',
      title: title || exportFilename,
      filename: exportFilename,
      headers: columns.map((c) => c.header),
      rows: sorted.map((r) => columns.map((c) => c.accessor(r) ?? '')),
    })
  }

  const handlePDF = () => {
    exportTableToPDF({
      title: title || 'Studio Report',
      filename: exportFilename,
      headers: columns.map((c) => c.header),
      rows: sorted.slice(0, 150).map((r) => columns.map((c) => String(c.accessor(r) ?? ''))),
    })
  }

  return (
    <Card className="overflow-hidden">
      <div className="p-4 border-b border-[var(--border-color)] flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder={searchPlaceholder}
                className="pl-9"
              />
            </div>
            {filterOptions.map((f) => (
              <Select
                key={f.key}
                value={filters[f.key] ?? 'all'}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, [f.key]: e.target.value }))
                  setPage(1)
                }}
                className="w-auto min-w-[140px]"
                aria-label={f.label}
              >
                <option value="all">All {f.label}</option>
                {f.options.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </Select>
            ))}
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {headerActions}
            <Button variant="outline" size="sm" onClick={handleCSV} title="Export CSV">
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CSV</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleExcel} title="Export Excel">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Excel</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handlePDF} title="Export PDF">
              <FileText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">PDF</span>
            </Button>
          </div>
        </div>
      </div>

      {paged.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--surface-alt)]/70 border-b border-[var(--border-color)]">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-3 text-[12px] font-semibold uppercase tracking-wide text-[var(--text-secondary)] whitespace-nowrap ${col.className ?? ''}`}
                  >
                    {col.sortable !== false ? (
                      <button
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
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
            <tbody className="divide-y divide-[var(--border-color)]">
              {paged.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`h-[50px] text-[13px] hover:bg-[var(--surface-alt)]/45 transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-2.5 text-[var(--text-primary)] whitespace-nowrap ${col.mono ? 'font-mono text-xs' : ''} ${col.className ?? ''}`}
                    >
                      {col.render ? col.render(row) : (col.accessor(row) ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="px-4 py-3 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)] bg-[var(--bg)]/40">
        <div className="flex items-center gap-2">
          <span className="tabular-nums">
            Showing {sorted.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sorted.length)} of {sorted.length}
          </span>
          <Select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value))
              setPage(1)
            }}
            className="h-7 w-auto text-xs px-2"
            aria-label="Rows per page"
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
          </Select>
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </Button>
          <span className="px-2 tabular-nums font-medium">
            {safePage} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  )
}
