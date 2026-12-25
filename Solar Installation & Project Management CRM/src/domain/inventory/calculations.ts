export function calculateAvailableStock(onHandQty: number, reservedQty: number): number {
  return Math.max(0, onHandQty - reservedQty);
}

/**
 * Weighted-average unit cost (integer paise) when receiving new stock.
 */
export function calculateWeightedAverageCost(
  currentQty: number,
  currentAvgCostPaise: number,
  incomingQty: number,
  incomingUnitCostPaise: number
): number {
  const safeCurrentQty = Math.max(0, currentQty);
  const safeIncomingQty = Math.max(0, incomingQty);
  const totalQty = safeCurrentQty + safeIncomingQty;
  if (totalQty <= 0) return Math.max(0, Math.round(incomingUnitCostPaise));
  const totalValue = safeCurrentQty * Math.max(0, currentAvgCostPaise) + safeIncomingQty * Math.max(0, incomingUnitCostPaise);
  return Math.round(totalValue / totalQty);
}

export function validateMaterialIssue(params: {
  availableStock: number;
  approvedQty: number;
  alreadyIssuedQty: number;
  issueQty: number;
}): { valid: boolean; error?: string } {
  if (params.issueQty <= 0) return { valid: false, error: 'Issue quantity must be greater than zero.' };
  const remainingApproved = Math.max(0, params.approvedQty - params.alreadyIssuedQty);
  if (params.issueQty > remainingApproved) {
    return { valid: false, error: `Cannot issue more than remaining approved quantity (${remainingApproved}).` };
  }
  if (params.issueQty > params.availableStock) {
    return { valid: false, error: `Insufficient available stock (${params.availableStock}).` };
  }
  return { valid: true };
}

export function validateMaterialReturn(params: {
  issuedQty: number;
  consumedQty: number;
  alreadyReturnedQty: number;
  returnQty: number;
}): { valid: boolean; error?: string } {
  if (params.returnQty <= 0) return { valid: false, error: 'Return quantity must be greater than zero.' };
  const returnable = Math.max(0, params.issuedQty - params.consumedQty - params.alreadyReturnedQty);
  if (params.returnQty > returnable) {
    return { valid: false, error: `Cannot return more than unconsumed issued quantity (${returnable}).` };
  }
  return { valid: true };
}

export function validateGoodsReceiptLine(params: {
  orderedQty: number;
  previouslyReceivedQty: number;
  receivedQty: number;
  acceptedQty: number;
  rejectedQty: number;
}): { valid: boolean; error?: string } {
  if (params.receivedQty < 0 || params.acceptedQty < 0 || params.rejectedQty < 0) {
    return { valid: false, error: 'Quantities cannot be negative.' };
  }
  if (params.acceptedQty + params.rejectedQty !== params.receivedQty) {
    return { valid: false, error: 'Accepted + Rejected quantities must equal Received quantity.' };
  }
  const outstanding = Math.max(0, params.orderedQty - params.previouslyReceivedQty);
  if (params.receivedQty > outstanding) {
    return { valid: false, error: `Received quantity exceeds outstanding PO quantity (${outstanding}).` };
  }
  return { valid: true };
}
