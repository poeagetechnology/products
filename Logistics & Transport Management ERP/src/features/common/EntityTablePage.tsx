import { useMemo } from 'react'
import { PageHeader } from '@/components/ui/PageHeader'
import { DataTable, type TableColumn } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { exportToCsv, exportToExcel, exportToPdf } from '@/utils/export'
import { formatCurrency, formatDate } from '@/utils/format'

export interface ColumnConfig<T> {
  key: keyof T & string
  header: string
  type?: 'text' | 'mono' | 'currency' | 'date' | 'status' | 'number'
}

interface EntityTablePageProps<T extends object> {
  title: string
  subtitle: string
  badge?: string
  data: T[]
  columns: ColumnConfig<T>[]
  exportName: string
  searchPlaceholder?: string
  headerActions?: React.ReactNode
  summaryStats?: Array<{ label: string; value: string | number }>
}

export function EntityTablePage<T extends object>({
  title,
  subtitle,
  badge,
  data,
  columns,
  exportName,
  searchPlaceholder = 'Search records…',
  headerActions,
  summaryStats,
}: EntityTablePageProps<T>) {
  const tableColumns: TableColumn<T>[] = useMemo(
    () =>
      columns.map((col) => ({
        accessorKey: col.key,
        header: col.header,
        cell: ({ getValue }) => {
          const val = getValue()
          if (col.type === 'status') {
            return <StatusBadge status={String(val ?? 'pending')} />
          }
          if (col.type === 'mono') {
            return (
              <span className="font-mono-id font-semibold text-[var(--color-primary)]">
                {String(val ?? '—')}
              </span>
            )
          }
          if (col.type === 'currency') {
            return <span className="font-semibold tabular-nums">{formatCurrency(Number(val ?? 0))}</span>
          }
          if (col.type === 'date') {
            return <span className="tabular-nums">{formatDate(String(val ?? ''))}</span>
          }
          if (col.type === 'number') {
            return <span className="tabular-nums">{String(val ?? 0)}</span>
          }
          return <span className="truncate max-w-[240px] block">{String(val ?? '—')}</span>
        },
      })),
    [columns]
  )

  const exportHeaders = columns.map((c) => c.header)
  const exportRows = data.map((row) =>
    columns.map((c) => {
      const val = (row as Record<string, unknown>)[c.key]
      if (c.type === 'date') return formatDate(String(val ?? ''))
      return val ?? ''
    })
  )

  return (
    <div className="space-y-4">
      <PageHeader title={title} subtitle={subtitle} badge={badge} actions={headerActions} />

      {summaryStats && summaryStats.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {summaryStats.map((stat) => (
            <div key={stat.label} className="poeage-card px-3.5 py-2.5">
              <div className="text-[11px] text-[var(--color-text-muted)]">{stat.label}</div>
              <div className="font-display text-[20px] font-bold tabular-nums mt-0.5">{stat.value}</div>
            </div>
          ))}
        </div>
      )}

      <DataTable
        data={data}
        columns={tableColumns}
        searchPlaceholder={searchPlaceholder}
        onExportCsv={() => exportToCsv(exportName, exportHeaders, exportRows)}
        onExportExcel={() => exportToExcel(exportName, title.slice(0, 28), exportHeaders, exportRows)}
        onExportPdf={() =>
          exportToPdf(
            exportName,
            title,
            exportHeaders,
            exportRows.map((r) => r.map((v) => String(v)))
          )
        }
      />
    </div>
  )
}
