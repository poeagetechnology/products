import { BRAND } from '@/config/brand'
import { escapeCsvCell } from '@/utils/format'

export function exportToCsv(filename: string, headers: string[], rows: unknown[][]): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ]
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export async function exportToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: unknown[][]
): Promise<void> {
  const ExcelJS = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = `${BRAND.shortName} — ${BRAND.developer}`
  const ws = wb.addWorksheet(sheetName.slice(0, 31))

  const titleRow = ws.addRow([`${BRAND.fullName} — ${sheetName}`])
  titleRow.font = { bold: true, size: 13 }
  const noteRow = ws.addRow([BRAND.demoDocNotice])
  noteRow.font = { italic: true, size: 9, color: { argb: 'FF6B8091' } }
  ws.addRow([])

  const headerRow = ws.addRow(headers)
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF162638' },
  }

  for (const r of rows) {
    const safeRow = r.map((v) => {
      if (typeof v === 'string' && /^[=+\-@]/.test(v)) return `'${v}`
      return v
    })
    ws.addRow(safeRow)
  }

  ws.columns.forEach((col) => {
    col.width = 18
  })

  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}

export async function exportToPdf(
  filename: string,
  title: string,
  headers: string[],
  rows: (string | number)[][]
): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const autoTable = (await import('jspdf-autotable')).default

  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' })
  doc.setFontSize(15)
  doc.setTextColor(22, 38, 56)
  doc.text(BRAND.shortName, 14, 16)
  doc.setFontSize(11)
  doc.text(title, 14, 23)
  doc.setFontSize(7.5)
  doc.setTextColor(107, 128, 145)
  doc.text(BRAND.demoDocNotice, 14, 28)

  autoTable(doc, {
    startY: 33,
    head: [headers],
    body: rows,
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [22, 38, 56], textColor: 255 },
    alternateRowStyles: { fillColor: [243, 246, 249] },
  })

  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(7.5)
    doc.setTextColor(107, 128, 145)
    doc.text(
      `Powered by ${BRAND.developer} (${BRAND.developerUrl})  |  Page ${i} of ${pageCount}`,
      14,
      doc.internal.pageSize.height - 8
    )
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`)
}
