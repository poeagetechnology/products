import type { ConsignmentAgreement, SalesInvoice, VehicleStock } from '@/types/models';

export interface VehicleProfitabilityMetrics {
  acquisitionPrice: number;
  eligibleCapitalisedExtras: number;
  refurbishmentCost: number;
  totalInvestedCost: number;
  expectedNetSellingRevenue: number;
  directSellingExpenses: number;
  grossProfit: number;
  tradingContribution: number;
  grossMarginPct: number;
  returnOnCostPct: number;
}

export function calculateVehicleProfitability(
  vehicle: Pick<
    VehicleStock,
    | 'acquisitionCost'
    | 'brokerageCost'
    | 'refurbishmentCost'
    | 'otherAttributableCosts'
    | 'expectedSellingExpenses'
    | 'askingPrice'
  >,
  actualNetSellingRevenue?: number
): VehicleProfitabilityMetrics {
  const acquisitionPrice = vehicle.acquisitionCost || 0;
  const eligibleCapitalisedExtras =
    (vehicle.brokerageCost || 0) + (vehicle.otherAttributableCosts || 0);
  const refurbishmentCost = vehicle.refurbishmentCost || 0;
  const totalInvestedCost = acquisitionPrice + eligibleCapitalisedExtras + refurbishmentCost;
  const expectedNetSellingRevenue =
    actualNetSellingRevenue !== undefined ? actualNetSellingRevenue : vehicle.askingPrice || 0;
  const directSellingExpenses = vehicle.expectedSellingExpenses || 0;
  const grossProfit = expectedNetSellingRevenue - totalInvestedCost;
  const tradingContribution = grossProfit - directSellingExpenses;
  const grossMarginPct =
    expectedNetSellingRevenue > 0 ? (grossProfit / expectedNetSellingRevenue) * 100 : 0;
  const returnOnCostPct = totalInvestedCost > 0 ? (grossProfit / totalInvestedCost) * 100 : 0;

  return {
    acquisitionPrice,
    eligibleCapitalisedExtras,
    refurbishmentCost,
    totalInvestedCost,
    expectedNetSellingRevenue,
    directSellingExpenses,
    grossProfit,
    tradingContribution,
    grossMarginPct,
    returnOnCostPct,
  };
}

export function calculateInvoiceProfitability(invoice: SalesInvoice) {
  const netRevenue = invoice.sellingAmount - invoice.discount;
  const costBasis = invoice.acquisitionCostSnapshot + invoice.capitalisedCostSnapshot;
  const grossProfit = netRevenue - costBasis;
  const tradingContribution = grossProfit - invoice.directSellingExpenseSnapshot;
  const grossMarginPct = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;
  return {
    netRevenue,
    costBasis,
    grossProfit,
    tradingContribution,
    grossMarginPct,
  };
}

export interface ConsignmentSettlementBreakdown {
  grossSaleAmount: number;
  dealerCommissionRevenue: number;
  reimbursableExpenses: number;
  ownerSettlementAmount: number;
}

export function calculateConsignmentSettlement(
  agreement: Pick<ConsignmentAgreement, 'commissionMethod' | 'commissionValue' | 'reimbursableExpenses'>,
  grossSaleAmount: number
): ConsignmentSettlementBreakdown {
  const dealerCommissionRevenue =
    agreement.commissionMethod === 'Percentage'
      ? Math.round((grossSaleAmount * agreement.commissionValue) / 100)
      : Math.round(agreement.commissionValue);
  const reimbursableExpenses = Math.round(agreement.reimbursableExpenses || 0);
  const ownerSettlementAmount = Math.max(
    0,
    grossSaleAmount - dealerCommissionRevenue - reimbursableExpenses
  );
  return {
    grossSaleAmount,
    dealerCommissionRevenue,
    reimbursableExpenses,
    ownerSettlementAmount,
  };
}

export interface EmiScheduleRow {
  month: number;
  openingBalance: number;
  emi: number;
  principal: number;
  interest: number;
  closingBalance: number;
}

export interface EmiResult {
  principal: number;
  monthlyEmi: number;
  totalInterest: number;
  totalRepayment: number;
  schedule: EmiScheduleRow[];
}

export function calculateEmi(
  principal: number,
  annualInterestRatePct: number,
  tenureMonths: number
): EmiResult {
  const safePrincipal = Math.max(0, principal);
  const safeTenure = Math.max(1, Math.round(tenureMonths));
  const monthlyRate = Math.max(0, annualInterestRatePct) / 12 / 100;

  if (safePrincipal === 0) {
    return { principal: 0, monthlyEmi: 0, totalInterest: 0, totalRepayment: 0, schedule: [] };
  }

  let monthlyEmi = 0;
  if (monthlyRate === 0) {
    monthlyEmi = safePrincipal / safeTenure;
  } else {
    const factor = Math.pow(1 + monthlyRate, safeTenure);
    monthlyEmi = (safePrincipal * monthlyRate * factor) / (factor - 1);
  }

  const schedule: EmiScheduleRow[] = [];
  let balance = safePrincipal;
  let totalInterest = 0;

  for (let m = 1; m <= safeTenure; m++) {
    const interest = monthlyRate === 0 ? 0 : balance * monthlyRate;
    const principalPaid = m === safeTenure ? balance : Math.min(balance, monthlyEmi - interest);
    const closing = Math.max(0, balance - principalPaid);
    totalInterest += interest;
    schedule.push({
      month: m,
      openingBalance: Math.round(balance),
      emi: Math.round(principalPaid + interest),
      principal: Math.round(principalPaid),
      interest: Math.round(interest),
      closingBalance: Math.round(closing),
    });
    balance = closing;
  }

  const roundedEmi = Math.round(monthlyEmi);
  const roundedInterest = Math.round(totalInterest);

  return {
    principal: Math.round(safePrincipal),
    monthlyEmi: roundedEmi,
    totalInterest: roundedInterest,
    totalRepayment: Math.round(safePrincipal + roundedInterest),
    schedule,
  };
}
