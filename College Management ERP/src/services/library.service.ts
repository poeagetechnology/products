export interface LibraryFineInput {
  dueDate: string
  returnDate: string
  dailyFinePaise: number
  graceDays?: number
  maxFinePaise?: number
}

export function calculateOverdueDays(dueDate: string, returnDate: string): number {
  const due = new Date(dueDate)
  const ret = new Date(returnDate)
  if (Number.isNaN(due.getTime()) || Number.isNaN(ret.getTime())) return 0
  const diffMs = ret.getTime() - due.getTime()
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  return Math.max(0, days)
}

export function calculateLibraryFine(input: LibraryFineInput): {
  overdueDays: number
  chargeableDays: number
  finePaise: number
} {
  const overdueDays = calculateOverdueDays(input.dueDate, input.returnDate)
  const grace = Math.max(0, input.graceDays ?? 0)
  const chargeableDays = Math.max(0, overdueDays - grace)
  const rawFine = chargeableDays * Math.max(0, Math.round(input.dailyFinePaise))
  const finePaise =
    input.maxFinePaise !== undefined && input.maxFinePaise > 0
      ? Math.min(rawFine, Math.round(input.maxFinePaise))
      : rawFine

  return { overdueDays, chargeableDays, finePaise }
}

export function canBorrowBook(params: {
  activeIssuesCount: number
  borrowingLimit: number
  copyStatus: string
}): { allowed: boolean; reason?: string } {
  if (params.copyStatus !== 'Available') {
    return { allowed: false, reason: `Copy is currently ${params.copyStatus}.` }
  }
  if (params.activeIssuesCount >= params.borrowingLimit) {
    return {
      allowed: false,
      reason: `Borrowing limit of ${params.borrowingLimit} books reached.`,
    }
  }
  return { allowed: true }
}
