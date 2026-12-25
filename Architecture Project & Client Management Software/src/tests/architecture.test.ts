import { describe, expect, it } from 'vitest';
import {
  calculateAreaVariance,
  calculateBillingRateFromTargetMargin,
  calculateBOQLineAmount,
  calculateDevelopmentParameters,
  calculateEmployeeCapacity,
  calculateGrossMarginPct,
  calculateMarkupPct,
  calculateNetArea,
  calculateNetToGrossEfficiency,
  calculateProfessionalFeeEstimate,
  calculateProjectProfitability,
  calculateRectangularArea,
  calculateWeightedOpportunity,
  calculateWeightedProgress,
  calculateWorkedHours,
  convertArea,
  convertLength,
  formatDrawingNumber,
  getNextRevision,
} from '@/services/calculations/architecture';

describe('Measurement Unit Conversions & Area Calculations', () => {
  it('converts sq.ft to sq.m and back accurately', () => {
    const sqm = convertArea(1000, 'sq.ft', 'sq.m');
    expect(sqm).toBeCloseTo(92.903, 2);
    expect(convertArea(sqm, 'sq.m', 'sq.ft')).toBeCloseTo(1000, 1);
  });

  it('converts linear ft to m accurately', () => {
    expect(convertLength(10, 'ft', 'm')).toBeCloseTo(3.048, 3);
    expect(convertLength(0, 'm', 'ft')).toBe(0);
  });

  it('computes rectangular and net areas without negative totals', () => {
    expect(calculateRectangularArea(60, 40, 2)).toBe(4800);
    expect(calculateNetArea(2400, 120)).toBe(2280);
    expect(calculateNetArea(100, 250)).toBe(0);
  });

  it('computes area variance and net-to-gross efficiency safely', () => {
    expect(calculateAreaVariance(1000, 1150)).toEqual({ variance: 150, variancePct: 15 });
    expect(calculateAreaVariance(0, 500)).toEqual({ variance: 500, variancePct: 0 });
    expect(calculateNetToGrossEfficiency(750, 1000)).toBe(75);
    expect(calculateNetToGrossEfficiency(750, 0)).toBe(0);
  });
});

describe('Preliminary Development Parameters', () => {
  it('calculates FSI, ground coverage, and setback envelope correctly', () => {
    const res = calculateDevelopmentParameters({
      plotArea: 5400,
      permissibleFsi: 2.0,
      proposedFsiCountedArea: 9000,
      maxGroundCoveragePct: 60,
      proposedFootprintArea: 2700,
      plotWidth: 60,
      plotDepth: 90,
      frontSetback: 15,
      rearSetback: 10,
      leftSetback: 8,
      rightSetback: 8,
    });
    expect(res.permissibleFsiArea).toBe(10800);
    expect(res.proposedFsi).toBeCloseTo(1.67, 2);
    expect(res.proposedGroundCoveragePct).toBe(50);
    expect(res.envelopeWidth).toBe(44);
    expect(res.envelopeDepth).toBe(65);
    expect(res.envelopeArea).toBe(2860);
    expect(res.fsiExceeded).toBe(false);
    expect(res.coverageExceeded).toBe(false);
  });

  it('never produces negative envelope dimensions and flags exceeded thresholds', () => {
    const res = calculateDevelopmentParameters({
      plotArea: 2000,
      permissibleFsi: 1.5,
      proposedFsiCountedArea: 4000,
      maxGroundCoveragePct: 50,
      proposedFootprintArea: 1200,
      plotWidth: 20,
      plotDepth: 30,
      frontSetback: 20,
      rearSetback: 20,
      leftSetback: 15,
      rightSetback: 15,
    });
    expect(res.envelopeWidth).toBe(0);
    expect(res.envelopeDepth).toBe(0);
    expect(res.envelopeArea).toBe(0);
    expect(res.fsiExceeded).toBe(true);
    expect(res.coverageExceeded).toBe(true);
    expect(res.warnings.length).toBeGreaterThanOrEqual(3);
  });
});

describe('Professional Fee Estimation & Margins', () => {
  it('computes fixed, percentage, area-based, time-based, and hybrid fees', () => {
    expect(calculateProfessionalFeeEstimate({ method: 'Fixed', fixedFee: 1500000, taxRate: 18 }).finalFeeWithTax).toBe(1770000);
    expect(calculateProfessionalFeeEstimate({ method: 'Percentage', constructionBudget: 20000000, feePercentage: 6, taxRate: 18 }).netFee).toBe(1200000);
    expect(calculateProfessionalFeeEstimate({ method: 'Area-based', designArea: 5000, areaRate: 200, taxRate: 18 }).netFee).toBe(1000000);
    expect(calculateProfessionalFeeEstimate({ method: 'Time-based', hours: 400, hourlyBillingRate: 2500, taxRate: 18 }).netFee).toBe(1000000);
    expect(calculateProfessionalFeeEstimate({ method: 'Hybrid', fixedFee: 800000, consultantCost: 200000, siteVisitsCount: 10, siteVisitFee: 15000, taxRate: 18 }).netFee).toBe(1150000);
  });

  it('computes markup, margin, and target billing rate safely', () => {
    expect(calculateMarkupPct(1500, 1000)).toBe(50);
    expect(calculateGrossMarginPct(1500, 1000)).toBeCloseTo(33.33, 2);
    expect(calculateBillingRateFromTargetMargin(1000, 50)).toBe(2000);
  });
});

describe('Practice Operations, Drawings & Profitability', () => {
  it('formats drawing numbers and increments revisions correctly', () => {
    expect(
      formatDrawingNumber({
        projectCode: 'POEAGE026',
        disciplineCode: 'ARC',
        buildingCode: 'B01',
        floorCode: 'GF',
        typeCode: 'PLN',
        sequence: 1,
      }),
    ).toBe('POEAGE026-ARC-B01-GF-PLN-001');
    expect(getNextRevision('R00')).toBe('R01');
    expect(getNextRevision('P02')).toBe('P03');
  });

  it('computes weighted stage progress and resource capacity', () => {
    expect(calculateWeightedProgress([{ progress: 100, weight: 20 }, { progress: 50, weight: 80 }])).toBe(60);
    const cap = calculateEmployeeCapacity(42, 0, 46);
    expect(cap.isOverAllocated).toBe(true);
    expect(cap.remainingCapacity).toBe(-4);
  });

  it('computes worked hours, BOQ line amounts, weighted opportunity, and profitability', () => {
    expect(calculateWorkedHours(9, 18, 1)).toBe(8);
    expect(calculateBOQLineAmount(140, 7200)).toBe(1008000);
    expect(calculateWeightedOpportunity(1000000, 60)).toBe(600000);

    const prof = calculateProjectProfitability({
      contractedFee: 2000000,
      approvedAdditionalServices: 200000,
      recognizedLabourCost: 600000,
      recognizedConsultantCost: 300000,
      recognizedDirectExpenses: 50000,
      estimatedRemainingCost: 250000,
      approvedHours: 1000,
    });
    expect(prof.revisedContractedFee).toBe(2200000);
    expect(prof.projectedFinalCost).toBe(1200000);
    expect(prof.projectedGrossProfit).toBe(1000000);
    expect(prof.effectiveHourlyRevenue).toBe(2200);
  });
});
