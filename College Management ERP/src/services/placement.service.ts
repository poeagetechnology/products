export function calculatePlacementRate(
  uniquePlacedStudentIds: Iterable<string>,
  eligibleCohortCount: number,
): number | null {
  if (eligibleCohortCount <= 0) return null
  const uniqueCount = new Set(uniquePlacedStudentIds).size
  return Number(((uniqueCount / eligibleCohortCount) * 100).toFixed(2))
}

export function isStudentEligibleForDrive(
  student: { departmentId: string; cgpa: number; activeArrears: number; batch: string },
  drive: { eligibleDepartmentIds: string[]; minCgpa: number; maxArrears: number; graduationBatch?: string },
): { eligible: boolean; reasons: string[] } {
  const reasons: string[] = []
  if (drive.eligibleDepartmentIds.length > 0 && !drive.eligibleDepartmentIds.includes(student.departmentId)) {
    reasons.push('Department not eligible')
  }
  if (student.cgpa < drive.minCgpa) {
    reasons.push(`CGPA ${student.cgpa} is below minimum ${drive.minCgpa}`)
  }
  if (student.activeArrears > drive.maxArrears) {
    reasons.push(`${student.activeArrears} active arrear(s) exceeds limit ${drive.maxArrears}`)
  }
  return { eligible: reasons.length === 0, reasons }
}

export function calculateOccupancyPercentage(occupied: number, capacity: number): number | null {
  if (capacity <= 0) return null
  return Number(((Math.max(0, occupied) / capacity) * 100).toFixed(1))
}

export function calculateStockQuantity(
  transactions: Array<{ type: 'Opening Stock' | 'Purchase Receipt' | 'Issue' | 'Return' | 'Transfer' | 'Adjustment' | 'Write-off'; quantity: number }>,
): number {
  let stock = 0
  for (const tx of transactions) {
    switch (tx.type) {
      case 'Opening Stock':
      case 'Purchase Receipt':
      case 'Return':
        stock += tx.quantity
        break
      case 'Issue':
      case 'Transfer':
      case 'Write-off':
        stock -= tx.quantity
        break
      case 'Adjustment':
        stock += tx.quantity
        break
    }
  }
  return stock
}
