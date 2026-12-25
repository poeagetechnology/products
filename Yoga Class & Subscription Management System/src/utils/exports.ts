import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import ExcelJS from 'exceljs'
import { BRAND } from '@/config/brand'
import { formatDate } from './format'

/**
 * Generate and download a branded PDF report or document with official Poeage attribution.
 */
export function exportTableToPDF(options: {
  title: string
  subtitle?: string
  filename: string
  headers: string[]
  rows: (string | number)[][]
  summaryLines?: { label: string; value: string }[]
}) {
  const doc = new jsPDF({ orientation: options.headers.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()

  // Header band
  doc.setFillColor(41, 61, 52) // #293D34
  doc.rect(0, 0, pageWidth, 68, 'F')

  doc.setTextColor(242, 247, 241)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text(BRAND.shortName, 36, 30)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(BRAND.tagline, 36, 46)

  doc.setFontSize(9)
  doc.text(`Generated: ${formatDate(new Date())}`, pageWidth - 36, 30, { align: 'right' })
  doc.text(`Powered by ${BRAND.company}`, pageWidth - 36, 46, { align: 'right' })

  // Title
  doc.setTextColor(41, 53, 45)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text(options.title, 36, 98)

  let startY = 114
  if (options.subtitle) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(94, 108, 98)
    doc.text(options.subtitle, 36, 114)
    startY = 132
  }

  // Table
  autoTable(doc, {
    startY,
    head: [options.headers],
    body: options.rows.map((r) => r.map((cell) => String(cell ?? '').replace(/₹/g, 'Rs. '))),
    styles: { fontSize: 8.5, cellPadding: 5, textColor: [41, 53, 45] },
    headStyles: { fillColor: [85, 119, 100], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 247, 242] },
    margin: { left: 36, right: 36 },
  })

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? startY + 40
  if (options.summaryLines && options.summaryLines.length > 0) {
    let sy = finalY + 20
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(41, 53, 45)
    for (const line of options.summaryLines) {
      doc.text(`${line.label}: ${line.value.replace(/₹/g, 'Rs. ')}`, 36, sy)
      sy += 15
    }
  }

  // Footer
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    const ph = doc.internal.pageSize.getHeight()
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(112, 123, 114)
    doc.text(BRAND.demoDisclosure, 36, ph - 24)
    doc.text(`Powered by ${BRAND.company} | Page ${i} of ${pageCount}`, pageWidth - 36, ph - 24, { align: 'right' })
  }

  doc.save(options.filename.endsWith('.pdf') ? options.filename : `${options.filename}.pdf`)
}

/**
 * Generate and download an Excel workbook using ExcelJS.
 */
export async function exportTableToExcel(options: {
  sheetName: string
  title: string
  filename: string
  headers: string[]
  rows: (string | number | null | undefined)[][]
}) {
  const wb = new ExcelJS.Workbook()
  wb.creator = BRAND.company
  wb.created = new Date()

  const ws = wb.addWorksheet(options.sheetName.slice(0, 31))
  ws.addRow([BRAND.fullName])
  ws.addRow([options.title])
  ws.addRow([`${BRAND.demoDisclosure} | Powered by ${BRAND.company}`])
  ws.addRow([])
  const headerRow = ws.addRow(options.headers)
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF557764' },
  }

  for (const row of options.rows) {
    ws.addRow(row.map((c) => c ?? ''))
  }

  ws.columns.forEach((col) => {
    col.width = 18
  })

  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = options.filename.endsWith('.xlsx') ? options.filename : `${options.filename}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}
