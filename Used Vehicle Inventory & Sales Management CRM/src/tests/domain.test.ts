import { describe, it, expect } from 'vitest';
import {
  calculateConditionAssessment,
  DEFAULT_INSPECTION_TEMPLATE,
} from '@/domain/inspection/conditionEngine';
import {
  calculateMedian,
  calculateVehicleValuation,
} from '@/domain/valuation/valuationEngine';
import {
  calculateConsignmentSettlement,
  calculateEmi,
  calculateVehicleProfitability,
} from '@/domain/costing/profitabilityEngine';
import { matchBuyerToVehicles } from '@/domain/buyer-matching/matchingEngine';
import {
  checkTestDriveConflict,
  findDuplicateIdentifier,
  getAgeingBand,
} from '@/domain/inventory/ageingEngine';
import type { Buyer, ComparableVehicle, InspectionChecklistItem, VehicleStock } from '@/types/models';

describe('Poeage AutoVault Domain Engines', () => {
  it('computes exact profitability for deterministic fixture POEAGE-UV-0001', () => {
    const result = calculateVehicleProfitability({
      acquisitionCost: 520000,
      brokerageCost: 0,
      refurbishmentCost: 24000,
      otherAttributableCosts: 6000,
      expectedSellingExpenses: 8000,
      askingPrice: 625000,
    });

    expect(result.totalInvestedCost).toBe(550000);
    expect(result.grossProfit).toBe(75000);
    expect(result.tradingContribution).toBe(67000);
    expect(result.grossMarginPct).toBeCloseTo(12, 1);
  });

  it('separates consignment commission revenue from owner settlement', () => {
    const s = calculateConsignmentSettlement(
      { commissionMethod: 'Percentage', commissionValue: 4, reimbursableExpenses: 5000 },
      1000000
    );
    expect(s.dealerCommissionRevenue).toBe(40000);
    expect(s.ownerSettlementAmount).toBe(955000);
  });

  it('calculates reducing-balance EMI and handles 0% interest correctly', () => {
    const standard = calculateEmi(500000, 10, 48);
    expect(standard.monthlyEmi).toBeGreaterThan(12600);
    expect(standard.monthlyEmi).toBeLessThan(12800);
    expect(standard.schedule).toHaveLength(48);
    expect(standard.schedule[47].closingBalance).toBe(0);

    const zero = calculateEmi(120000, 0, 12);
    expect(zero.monthlyEmi).toBe(10000);
    expect(zero.totalInterest).toBe(0);
    expect(zero.totalRepayment).toBe(120000);
  });

  it('returns Assessment Incomplete when fewer than 75% of inspection items are checked', () => {
    const items: InspectionChecklistItem[] = DEFAULT_INSPECTION_TEMPLATE.map((t, idx) => ({
      ...t,
      status: idx < 10 ? 'Satisfactory Observation' : 'Not Checked',
    }));
    const res = calculateConditionAssessment(items);
    expect(res.conditionGrade).toBe('Incomplete');
    expect(res.label).toBe('Assessment Incomplete');
  });

  it('computes Grade A when all inspection items are satisfactory', () => {
    const items: InspectionChecklistItem[] = DEFAULT_INSPECTION_TEMPLATE.map((t) => ({
      ...t,
      status: 'Satisfactory Observation',
    }));
    const res = calculateConditionAssessment(items);
    expect(res.completionPercent).toBe(100);
    expect(res.overallScore).toBe(100);
    expect(res.conditionGrade).toBe('A');
  });

  it('computes comparable median and explainable valuation without double-counting refurb', () => {
    expect(calculateMedian([600000, 620000, 700000])).toBe(620000);
    expect(calculateMedian([600000, 640000])).toBe(620000);

    const comps: ComparableVehicle[] = [
      { id: 'c1', brand: 'Hyundai', model: 'i20', variant: 'Asta', manufacturingYear: 2021, odometerRange: '30-40k', odometerMid: 35000, fuelType: 'Petrol', transmission: 'CVT', conditionGrade: 'B', city: 'Erode', askingPrice: 800000, completedSalePrice: 760000, observationDate: '2026-12-01', sourceDescription: 'Demo' },
      { id: 'c2', brand: 'Hyundai', model: 'i20', variant: 'Asta', manufacturingYear: 2021, odometerRange: '35-45k', odometerMid: 40000, fuelType: 'Petrol', transmission: 'CVT', conditionGrade: 'B', city: 'Salem', askingPrice: 810000, completedSalePrice: 780000, observationDate: '2026-12-05', sourceDescription: 'Demo' },
    ];
    const val = calculateVehicleValuation({
      manufacturingYear: 2021,
      odometerKm: 37500,
      conditionGrade: 'B',
      comparables: comps,
      estimatedRefurbishmentCost: 20000,
      estimatedSellingExpenses: 10000,
      targetGrossMarginPct: 10,
      sellerExpectedPrice: 650000,
    });
    expect(val.hasSufficientData).toBe(true);
    expect(val.baselineComparableValue).toBe(770000);
    expect(val.suggestedAcquisitionCeiling).toBe(770000 - 20000 - 10000 - 77000);

    const empty = calculateVehicleValuation({
      manufacturingYear: 2021,
      odometerKm: 37500,
      conditionGrade: 'B',
      comparables: [],
      estimatedRefurbishmentCost: 20000,
      estimatedSellingExpenses: 10000,
      targetGrossMarginPct: 10,
      sellerExpectedPrice: 650000,
    });
    expect(empty.hasSufficientData).toBe(false);
  });

  it('detects duplicate vehicle identifiers and test-drive scheduling conflicts', () => {
    const vehicles = [
      { id: 'v1', stockRef: 'POEAGE-UV-0001', demoRegRef: 'TN33-DEMO-0001', demoVinRef: 'VIN001' },
    ] as VehicleStock[];
    expect(findDuplicateIdentifier(vehicles, 'tn33-demo-0001', 'VIN999')).toContain('Duplicate registration');
    expect(findDuplicateIdentifier(vehicles, 'TN33-NEW', 'vin001')).toContain('Duplicate VIN');
    expect(findDuplicateIdentifier(vehicles, 'TN33-NEW', 'VIN999')).toBeNull();

    const conflict = checkTestDriveConflict(
      [{ vehicleId: 'v1', consultantName: 'Arun', date: '2026-12-25', timeSlot: '11:00 AM', status: 'Scheduled' }],
      { vehicleId: 'v1', consultantName: 'Bala', date: '2026-12-25', timeSlot: '11:00 AM' }
    );
    expect(conflict).toContain('already booked');
  });

  it('classifies stock ageing bands properly', () => {
    expect(getAgeingBand(10)).toBe('0–15 Days');
    expect(getAgeingBand(25)).toBe('16–30 Days');
    expect(getAgeingBand(50)).toBe('31–60 Days');
    expect(getAgeingBand(75)).toBe('61–90 Days');
    expect(getAgeingBand(120)).toBe('Over 90 Days');
  });

  it('filters out ineligible vehicles during buyer-to-vehicle matching', () => {
    const buyer: Buyer = {
      id: 'b1', code: 'BUY-1', name: 'Test Buyer', phone: '', email: '', city: 'Erode', address: '',
      budgetMin: 500000, budgetMax: 700000, preferredCategories: ['Hatchback'], preferredBrands: ['Maruti'],
      preferredFuel: ['Petrol'], preferredTransmission: ['AMT'], minYear: 2020,
      financeRequired: false, exchangeRequired: false, createdAt: '2026-12-01',
    };
    const vehicles = [
      { id: 'v1', stockRef: 'S1', brand: 'Maruti', model: 'Swift', category: 'Hatchback', fuelType: 'Petrol', transmission: 'AMT', manufacturingYear: 2021, odometerKm: 30000, askingPrice: 650000, conditionGrade: 'A', branchId: 'b', status: 'Ready for Sale' },
      { id: 'v2', stockRef: 'S2', brand: 'BMW', model: '3 Series', category: 'Luxury Car', fuelType: 'Diesel', transmission: 'Automatic', manufacturingYear: 2022, odometerKm: 20000, askingPrice: 3200000, conditionGrade: 'A', branchId: 'b', status: 'Ready for Sale' },
      { id: 'v3', stockRef: 'S3', brand: 'Maruti', model: 'Swift', category: 'Hatchback', fuelType: 'Petrol', transmission: 'AMT', manufacturingYear: 2021, odometerKm: 30000, askingPrice: 650000, conditionGrade: 'A', branchId: 'b', status: 'Sold' },
    ] as VehicleStock[];

    const matches = matchBuyerToVehicles(buyer, vehicles);
    expect(matches).toHaveLength(1);
    expect(matches[0].vehicle.id).toBe('v1');
    expect(matches[0].score).toBeGreaterThanOrEqual(90);
  });
});
