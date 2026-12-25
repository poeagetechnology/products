import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { ColumnDef } from '@tanstack/react-table'
import { BookOpen, RotateCcw, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { calculateLibraryFine } from '@/services/library.service'
import { PageHeader } from '@/components/common/PageHeader'
import { KpiCard } from '@/components/common/KpiCard'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDate, formatINRFromPaise, generateId } from '@/utils/format'
import type { Book, BookIssue } from '@/types/erp'

export function LibraryPage({ mode = 'dashboard' }: { mode?: 'dashboard' | 'books' | 'circulation' }) {
  const books = useLiveQuery(() => db.books.toArray(), []) || []
  const copies = useLiveQuery(() => db.bookCopies.toArray(), []) || []
  const issues = useLiveQuery(() => db.bookIssues.toArray(), []) || []
  const students = useLiveQuery(() => db.students.limit(100).toArray(), []) || []

  const [issueBookId, setIssueBookId] = useState('')
  const [issueMemberId, setIssueMemberId] = useState('')

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault()
    const b = books.find((x) => x.id === issueBookId) || books.find((x) => x.availableCopies > 0)
    const m = students.find((x) => x.id === issueMemberId) || students[0]
    if (!b || !m) return toast.error('Select a valid book and student.')
    const copy = await db.bookCopies.where('bookId').equals(b.id).filter((c) => c.status === 'Available').first()
    if (!copy) return toast.error('No available physical copy for this title.')

    const now = new Date()
    const due = new Date(now)
    due.setDate(due.getDate() + 14)

    await db.transaction('rw', [db.bookIssues, db.bookCopies, db.books], async () => {
      await db.bookIssues.add({
        id: generateId('iss'),
        createdAt: now.toISOString(), updatedAt: now.toISOString(),
        createdBy: 'librarian', updatedBy: 'librarian',
        bookId: b.id, copyId: copy.id, accessionNumber: copy.accessionNumber,
        bookTitle: b.title, memberId: m.id, memberType: 'Student', memberName: m.fullName,
        issueDate: now.toISOString().slice(0, 10),
        dueDate: due.toISOString().slice(0, 10),
        overdueDays: 0, finePaise: 0, finePaid: false, renewCount: 0, status: 'Issued',
      })
      await db.bookCopies.update(copy.id, { status: 'Issued' })
      await db.books.update(b.id, { availableCopies: Math.max(0, b.availableCopies - 1) })
    })
    toast.success(`Issued "${b.title}" (${copy.accessionNumber}) to ${m.fullName}.`)
  }

  const handleReturn = async (iss: BookIssue) => {
    const today = '2026-12-21'
    const fine = calculateLibraryFine({
      dueDate: iss.dueDate,
      returnDate: today,
      dailyFinePaise: 500,
      graceDays: 1,
      maxFinePaise: 25000,
    })
    await db.transaction('rw', [db.bookIssues, db.bookCopies, db.books], async () => {
      await db.bookIssues.update(iss.id, {
        status: 'Returned',
        returnDate: today,
        overdueDays: fine.overdueDays,
        finePaise: fine.finePaise,
      })
      await db.bookCopies.update(iss.copyId, { status: 'Available' })
      const bk = await db.books.get(iss.bookId)
      if (bk) await db.books.update(bk.id, { availableCopies: bk.availableCopies + 1 })
    })
    toast.success(`Returned "${iss.bookTitle}".${fine.finePaise > 0 ? ` Fine: ${formatINRFromPaise(fine.finePaise)}` : ''}`)
  }

  const bookCols: ColumnDef<Book, any>[] = [
    { accessorKey: 'isbn', header: 'ISBN', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { accessorKey: 'title', header: 'Book Title', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { accessorKey: 'author', header: 'Author' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'shelfLocation', header: 'Shelf' },
    { id: 'avail', header: 'Copies', cell: ({ row }) => <span className="font-numeric font-bold">{row.original.availableCopies} / {row.original.totalCopies}</span> },
  ]

  const issueCols: ColumnDef<BookIssue, any>[] = [
    { accessorKey: 'accessionNumber', header: 'Acc No', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { accessorKey: 'bookTitle', header: 'Book Title', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: (i) => formatDate(i.getValue()) },
    { accessorKey: 'finePaise', header: 'Fine', cell: (i) => <span className="font-numeric">{formatINRFromPaise(i.getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    {
      id: 'act',
      header: 'Action',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status !== 'Returned' ? (
          <button type="button" onClick={() => handleReturn(row.original)} className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer">
            <RotateCcw className="h-3 w-3" /> Return
          </button>
        ) : null,
    },
  ]

  const availCopies = copies.filter((c) => c.status === 'Available').length
  const overdueCount = issues.filter((i) => i.status === 'Overdue').length
  const finesTotal = issues.reduce((s, i) => s + i.finePaise, 0) / 100

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'books' ? 'Library Book Catalogue' : mode === 'circulation' ? 'Issue & Return Circulation' : 'Library Management Dashboard'}
        subtitle="Catalogue, physical accession copies, circulation, renewals, and overdue fines"
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard title="Book Titles" value={books.length} icon={BookOpen} tone="navy" />
        <KpiCard title="Available Copies" value={`${availCopies} / ${copies.length}`} icon={CheckCircle2} tone="emerald" />
        <KpiCard title="Overdue Issues" value={overdueCount} icon={AlertTriangle} tone="rose" />
        <KpiCard title="Total Fines" value={`₹${finesTotal.toFixed(0)}`} icon={BookOpen} tone="amber" />
      </div>

      {mode === 'circulation' && (
        <form onSubmit={handleIssue} className="erp-card p-4 grid grid-cols-1 gap-3 sm:grid-cols-3 items-end">
          <div>
            <label className="text-[11px] font-medium text-[var(--text-secondary)]">Select Available Book</label>
            <select value={issueBookId} onChange={(e) => setIssueBookId(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs">
              <option value="">Choose title...</option>
              {books.filter((b) => b.availableCopies > 0).slice(0, 60).map((b) => (
                <option key={b.id} value={b.id}>{b.title} ({b.availableCopies} avail)</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-medium text-[var(--text-secondary)]">Select Student Member</label>
            <select value={issueMemberId} onChange={(e) => setIssueMemberId(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs">
              <option value="">Choose student...</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.registerNumber} — {s.fullName}</option>)}
            </select>
          </div>
          <button type="submit" className="rounded-lg bg-[#193B60] px-4 py-2 text-xs font-medium text-white cursor-pointer">Issue Book Copy</button>
        </form>
      )}

      {mode === 'books' ? (
        <DataTable data={books} columns={bookCols} searchPlaceholder="Search ISBN, title, author..." exportFilename="poeage-library-books" />
      ) : (
        <DataTable data={issues} columns={issueCols} searchPlaceholder="Search issues, accession no..." exportFilename="poeage-library-issues" />
      )}
    </div>
  )
}
