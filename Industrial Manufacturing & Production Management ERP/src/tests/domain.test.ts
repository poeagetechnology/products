import { describe, it, expect } from 'vitest';
import {
  calculateBOMMaterialCostPaise,
  convertProcurementQty,
  detectBOMCycle,
  scaleBOMLineQty,
} from '@/domain/bom/bomEngine';
import {
  calculateFirstPassYield,
  calculateIllustrativeOEE,
  calculateRate,
  computeWorkCentreCapacity,
  detectRoutingCycle,
  detectScheduleConflict,
} from '@/domain/production/productionEngine';
import {
  calculateAvailableInventory,
  calculateInvoiceTotals,
  calculateProductionOrderCosting,
  calculateWeightedAverageCost,
  getInvoiceAgingBucket,
} from '@/domain/finance/financeEngine';
import { escapeCSVCell } from '@/utils/export';
import { validateBackupPayload } from '@/database/backup/backupService';
import { formatSequenceCode } from '@/utils/ids';
import { addDaysISO, todayISO } from '@/utils/format';
import type { BOMHeader, ProductionOrder, ShopFloorJobCard, WorkCentre } from '@/types/entities';

describe('Reference Numbering & CSV Safety', () => {
  it('formats unique padded reference codes', () => {
    expect(formatSequenceCode('POEAGE-PRO', 7, 4)).toBe('POEAGE-PRO-0007');
    expect(formatSequenceCode('POEAGE-INV', 124, 4)).toBe('POEAGE-INV-0124');
  });

  it('prevents CSV formula injection', () => {
    expect(escapeCSVCell('=SUM(A1:A5)')).toBe(`"'=SUM(A1:A5)"`);
    expect(escapeCSVCell('+cmd')).toBe(`"'+cmd"`);
    expect(escapeCSVCell('Normal Text')).toBe('"Normal Text"');
    expect(escapeCSVCell('Quote "here"')).toBe('"Quote ""here"""');
  });
});

describe('BOM Engine', () => {
  it('scales quantities with allowance % accurately', () => {
    expect(scaleBOMLineQty(2.5, 1, 10, 4)).toBe(26);
    expect(scaleBOMLineQty(0, 1, 10, 0)).toBe(0);
    expect(scaleBOMLineQty(2, 0, 10, 0)).toBe(0);
  });

  it('calculates BOM material cost in integer paise', () => {
    const cost = calculateBOMMaterialCostPaise([
      { id: '1', componentType: 'material', componentId: 'm1', componentCode: 'M1', componentName: 'Plate', quantity: 2, uom: 'kg', allowancePercent: 10, issueMethod: 'manual', unitCostPaise: 10000 },
    ]);
    expect(cost).toBe(22000);
  });

  it('detects direct and indirect BOM cycles', () => {
    const bomB = {
      id: 'b2',
      bomNumber: 'BOM-2',
      productId: 'B',
      productRevision: 'Rev A',
      revision: '1',
      baseQuantity: 1,
      effectiveFrom: '2026-01-01',
      preparedBy: 'Eng',
      approvalStatus: 'Effective' as const,
      lines: [{ id: 'l1', componentType: 'product' as const, componentId: 'A', componentCode: 'A', componentName: 'Prod A', quantity: 1, uom: 'Nos', allowancePercent: 0, issueMethod: 'manual' as const, unitCostPaise: 100 }],
      materialCostPaise: 100,
      createdAt: '',
      updatedAt: '',
    } satisfies BOMHeader;

    expect(detectBOMCycle('A', [{ componentType: 'product', componentId: 'A' }], [])).toBe(true);
    expect(detectBOMCycle('A', [{ componentType: 'product', componentId: 'B' }], [bomB])).toBe(true);
    expect(detectBOMCycle('A', [{ componentType: 'product', componentId: 'C' }], [bomB])).toBe(false);
  });

  it('validates approved unit conversions', () => {
    expect(convertProcurementQty(5, 1000)).toBe(5000);
    expect(() => convertProcurementQty(-1, 10)).toThrow();
    expect(() => convertProcurementQty(5, 0)).toThrow();
  });
});

describe('Capacity, Scheduling & Quality Metrics', () => {
  it('handles zero available capacity without division-by-zero', () => {
    const wc: WorkCentre = {
      id: 'wc1', code: 'WC-01', name: 'Zero Cap Cell', plantId: 'p1', departmentId: 'd1',
      shiftHoursPerDay: 0, plannedCapacityHoursPerDay: 0, labourCapacity: 0, hourlyCostPaise: 0,
      supervisorName: 'Sup', status: 'Maintenance', createdAt: '', updatedAt: '',
    };
    const res = computeWorkCentreCapacity([wc], [], [], 7);
    expect(res[0].utilizationPercent).toBe(0);
    expect(res[0].isOverloaded).toBe(false);
  });

  it('detects overlapping machine schedules', () => {
    const existing: ShopFloorJobCard = {
      id: 'jc1', jobCardNumber: 'JC-1', productionOrderId: 'po1', operationSeq: 10, operationName: 'Cut',
      productId: 'p1', workCentreId: 'wc1', machineId: 'm1', shiftId: 's1', plannedQty: 10,
      inputQty: 0, acceptedQty: 0, reworkQty: 0, rejectedQty: 0, holdQty: 0,
      plannedStart: '2026-12-23T08:00:00.000Z', plannedFinish: '2026-12-23T12:00:00.000Z',
      plannedHours: 4, recordedHours: 0, status: 'Scheduled', createdAt: '', updatedAt: '',
    };
    expect(detectScheduleConflict({ machineId: 'm1', plannedStart: '2026-12-23T10:00:00.000Z', plannedFinish: '2026-12-23T14:00:00.000Z' }, [existing])).not.toBeNull();
    expect(detectScheduleConflict({ machineId: 'm1', plannedStart: '2026-12-23T12:00:00.000Z', plannedFinish: '2026-12-23T16:00:00.000Z' }, [existing])).toBeNull();
  });

  it('detects routing dependency cycles', () => {
    expect(detectRoutingCycle([{ sequence: 10, dependsOnSeq: 20 }, { sequence: 20, dependsOnSeq: 10 }])).toBe(true);
    expect(detectRoutingCycle([{ sequence: 10 }, { sequence: 20, dependsOnSeq: 10 }])).toBe(false);
  });

  it('computes First-Pass Yield, rates, and illustrative OEE safely', () => {
    expect(calculateFirstPassYield(95, 100)).toBe(95);
    expect(calculateFirstPassYield(0, 0)).toBe(0);
    expect(calculateRate(5, 200)).toBe(2.5);
    const oee = calculateIllustrativeOEE({ plannedHours: 10, downtimeHours: 2, totalProcessedQty: 80, acceptedQty: 76, standardOutputPerHour: 10 });
    expect(oee.availability).toBe(80);
    expect(oee.performance).toBe(100);
    expect(oee.quality).toBe(95);
    expect(oee.oee).toBe(76);
  });
});

describe('Finance, Inventory & Costing', () => {
  it('excludes reservations and quality holds from available inventory', () => {
    expect(calculateAvailableInventory({ onHandQty: 100, reservedQty: 25, qualityHoldQty: 10 })).toBe(65);
    expect(calculateAvailableInventory({ onHandQty: 10, reservedQty: 20, qualityHoldQty: 5 })).toBe(0);
  });

  it('calculates weighted-average inventory cost accurately', () => {
    expect(calculateWeightedAverageCost(100, 10000, 100, 12000)).toBe(11000);
    expect(calculateWeightedAverageCost(0, 0, 50, 9500)).toBe(9500);
  });

  it('calculates invoice totals with deterministic rounding', () => {
    const totals = calculateInvoiceTotals([{ quantity: 2, unitPricePaise: 100000, discountPercent: 10, taxPercent: 18 }]);
    expect(totals.subtotalPaise).toBe(200000);
    expect(totals.discountPaise).toBe(20000);
    expect(totals.taxPaise).toBe(32400);
    expect(totals.totalPaise).toBe(212400);
  });

  it('classifies invoice aging buckets properly', () => {
    const overdue45 = addDaysISO(todayISO(), -45);
    const res = getInvoiceAgingBucket({ dueDate: overdue45, totalPaise: 100000, paidPaise: 0, creditPaise: 0, status: 'Overdue' });
    expect(res.bucket).toBe('31–60 Days');
    expect(res.outstandingPaise).toBe(100000);
  });

  it('guards unit cost calculation against zero accepted output', () => {
    const po = {
      plannedCostPaise: 500000, actualMaterialCostPaise: 200000, actualLabourCostPaise: 50000,
      actualMachineCostPaise: 0, actualSubcontractCostPaise: 0, actualOverheadCostPaise: 0,
      actualReworkCostPaise: 0, actualScrapCostPaise: 0, acceptedQty: 0,
    } as ProductionOrder;
    const c = calculateProductionOrderCosting(po);
    expect(c.unitCostPaise).toBe(0);
    expect(c.totalActualPaise).toBe(250000);
  });
});

describe('Backup Validation', () => {
  it('rejects invalid backup payloads safely', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(validateBackupPayload({ app: 'WrongApp', schemaVersion: 1, tables: { plants: [{}] } }).valid).toBe(false);
    expect(validateBackupPayload({ app: 'Poeage ForgeWorks', schemaVersion: 99, tables: { plants: [{}] } }).valid).toBe(false);
    expect(validateBackupPayload({ app: 'Poeage ForgeWorks', schemaVersion: 1, tables: { plants: [] } }).valid).toBe(false);
  });

  it('accepts valid versioned backup payloads', () => {
    const res = validateBackupPayload({
      app: 'Poeage ForgeWorks',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      tables: { plants: [{ id: '1' }] },
    });
    expect(res.valid).toBe(true);
    expect(res.recordCount).toBe(1);
  });
});
