import { describe, it, expect } from 'vitest';
import {
  gramsToMg,
  caratsToMg,
  calculateNetWeightMg,
  calculateFineWeightMg,
  derivePurityRatePaise,
} from '@/domain/weights';
import {
  rupeesToPaise,
  calculateLineSnapshot,
  calculateInvoiceTotals,
} from '@/domain/pricing';
import { calculateOldGoldExchange } from '@/domain/exchange';
import { reconcileWorkshopMetal } from '@/domain/workshop';

describe('Jewellery Weight & Precision Engine', () => {
  it('converts carats to grams accurately (1 ct = 0.2 g = 200 mg)', () => {
    expect(caratsToMg(1)).toBe(200);
    expect(caratsToMg(0.85)).toBe(170);
    expect(caratsToMg(2.5)).toBe(500);
  });

  it('calculates Heritage Lakshmi Gold Necklace net weight accurately', () => {
    const res = calculateNetWeightMg(gramsToMg(28.65), gramsToMg(1.2), gramsToMg(0.15));
    expect(res.valid).toBe(true);
    expect(res.netWeightMg).toBe(27300); // 27.300 g
  });

  it('rejects stone weight exceeding gross weight', () => {
    const res = calculateNetWeightMg(10000, 12000, 0);
    expect(res.valid).toBe(false);
    expect(res.error).toBeDefined();
  });

  it('rejects negative net weight from combined deductions', () => {
    const res = calculateNetWeightMg(10000, 6000, 5000);
    expect(res.valid).toBe(false);
  });

  it('calculates fine metal weight using fineness ratio', () => {
    expect(calculateFineWeightMg(27300, 916)).toBe(25007);
    expect(calculateFineWeightMg(10000, 999)).toBe(9990);
  });

  it('derives 22K purity rate from 24K base rate', () => {
    expect(derivePurityRatePaise(825000, 916, 999)).toBe(756456);
  });
});

describe('Jewellery Pricing Engine (Integer Paise)', () => {
  it('matches the exact worked example: Heritage Lakshmi Gold Necklace subtotal ₹1,88,594', () => {
    const line = calculateLineSnapshot({
      id: 'l-1',
      itemId: 'item-0001',
      sku: 'POEAGE-GN-0001',
      barcode: '8901000000',
      name: 'Heritage Lakshmi Gold Necklace',
      categoryName: 'Gold Necklaces',
      metal: 'GOLD',
      purityLabel: '22K / 916',
      fineness: 916,
      pricingMethod: 'WEIGHT_BASED',
      grossWeightMg: 28650,
      stoneWeightMg: 1200,
      otherWeightMg: 150,
      netWeightMg: 27300,
      appliedMetalRatePaise: rupeesToPaise(6000),
      wastageMethod: 'PERCENT_OF_NET',
      wastageValue: 500, // 5%
      makingChargeMethod: 'PERCENT_OF_METAL',
      makingChargeValue: 800, // 8%
      stoneAmountPaise: rupeesToPaise(3500),
      taxRatePercent: 3,
      acquisitionCostSnapshotPaise: rupeesToPaise(150000),
    });

    expect(line.metalAmountPaise).toBe(rupeesToPaise(163800));
    expect(line.wastageAmountPaise).toBe(rupeesToPaise(8190));
    expect(line.makingChargeAmountPaise).toBe(rupeesToPaise(13104));
    expect(line.stoneAmountPaise).toBe(rupeesToPaise(3500));
    expect(line.grossLineAmountPaise).toBe(rupeesToPaise(188594));
    expect(line.taxAmountPaise).toBe(Math.round((rupeesToPaise(188594) * 3) / 100));
  });

  it('does not add metal charges again for fixed-price jewellery', () => {
    const line = calculateLineSnapshot({
      id: 'l-2',
      itemId: 'item-fixed',
      sku: 'POEAGE-DS-0001',
      barcode: '8901000001',
      name: 'Minimal Solitaire Ring',
      categoryName: 'Solitaire Jewellery',
      metal: 'GOLD',
      purityLabel: '18K / 750',
      fineness: 750,
      pricingMethod: 'FIXED_PRICE',
      grossWeightMg: 4000,
      stoneWeightMg: 200,
      otherWeightMg: 0,
      netWeightMg: 3800,
      appliedMetalRatePaise: rupeesToPaise(6200),
      wastageMethod: 'PERCENT_OF_NET',
      wastageValue: 500,
      makingChargeMethod: 'PERCENT_OF_METAL',
      makingChargeValue: 1000,
      stoneAmountPaise: rupeesToPaise(40000),
      fixedSellingPricePaise: rupeesToPaise(85000),
      taxRatePercent: 3,
      acquisitionCostSnapshotPaise: rupeesToPaise(65000),
    });

    expect(line.metalAmountPaise).toBe(0);
    expect(line.wastageAmountPaise).toBe(0);
    expect(line.makingChargeAmountPaise).toBe(0);
    expect(line.grossLineAmountPaise).toBe(rupeesToPaise(85000));
  });

  it('allocates invoice-level discount deterministically with rounding', () => {
    const l1 = calculateLineSnapshot({
      id: 'a',
      itemId: 'i1',
      sku: 'S1',
      barcode: 'B1',
      name: 'Chain',
      categoryName: 'Gold Chains',
      metal: 'GOLD',
      purityLabel: '22K / 916',
      fineness: 916,
      pricingMethod: 'FIXED_PRICE',
      grossWeightMg: 10000,
      stoneWeightMg: 0,
      otherWeightMg: 0,
      netWeightMg: 10000,
      appliedMetalRatePaise: 700000,
      wastageMethod: 'NONE',
      wastageValue: 0,
      makingChargeMethod: 'NONE',
      makingChargeValue: 0,
      stoneAmountPaise: 0,
      fixedSellingPricePaise: rupeesToPaise(100000),
      taxRatePercent: 3,
      acquisitionCostSnapshotPaise: rupeesToPaise(80000),
    });

    const { totals } = calculateInvoiceTotals([l1], 'PERCENT', 500, 'NEAREST_RUPEE');
    expect(totals.invoiceDiscountPaise).toBe(rupeesToPaise(5000));
    expect(totals.taxableAmountPaise).toBe(rupeesToPaise(95000));
    expect(totals.taxAmountPaise).toBe(rupeesToPaise(2850));
    expect(totals.invoiceTotalPaise).toBe(rupeesToPaise(97850));
  });
});

describe('Old Gold Exchange Engine', () => {
  it('never double-applies purity reduction when using FINE_24K basis', () => {
    const res = calculateOldGoldExchange({
      grossWeightMg: 10000,
      nonMetalWeightMg: 0,
      assessedFineness: 916,
      ratePurityBasis: 'FINE_24K',
      buyingRatePerGramPaise: rupeesToPaise(8000),
      deductionPercent: 0,
    });
    expect(res.valid).toBe(true);
    expect(res.fineWeightMg).toBe(9160);
    expect(res.grossValuationPaise).toBe(rupeesToPaise(73280));
  });

  it('uses accepted net weight directly when using ASSESSED_PURITY basis', () => {
    const res = calculateOldGoldExchange({
      grossWeightMg: 10000,
      nonMetalWeightMg: 0,
      assessedFineness: 916,
      ratePurityBasis: 'ASSESSED_PURITY',
      buyingRatePerGramPaise: rupeesToPaise(7300),
      deductionPercent: 2,
    });
    expect(res.valid).toBe(true);
    expect(res.grossValuationPaise).toBe(rupeesToPaise(73000));
    expect(res.deductionAmountPaise).toBe(rupeesToPaise(1460));
    expect(res.calculatedValuePaise).toBe(rupeesToPaise(71540));
  });
});

describe('Workshop Metal Reconciliation Engine', () => {
  it('detects balanced reconciliation within tolerance', () => {
    const res = reconcileWorkshopMetal({
      fineness: 916,
      issuedNetWeightMg: 30000,
      actualFinishedWeightMg: 27500,
      unusedMetalReturnedMg: 1600,
      scrapRecoveredMg: 600,
      recordedLossMg: 200,
      toleranceMg: 250,
    });
    expect(res.isWithinTolerance).toBe(true);
    expect(Math.abs(res.unexplainedVarianceFineMg)).toBeLessThanOrEqual(250);
  });

  it('flags out-of-tolerance unexplained variance', () => {
    const res = reconcileWorkshopMetal({
      fineness: 916,
      issuedNetWeightMg: 30000,
      actualFinishedWeightMg: 26000,
      unusedMetalReturnedMg: 1000,
      scrapRecoveredMg: 500,
      recordedLossMg: 200,
      toleranceMg: 250,
    });
    expect(res.isWithinTolerance).toBe(false);
    expect(res.unexplainedVarianceFineMg).toBeGreaterThan(250);
  });
});
