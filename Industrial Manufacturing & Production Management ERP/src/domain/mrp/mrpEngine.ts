import type {
  BOMHeader,
  InventoryBalance,
  Material,
  MRPRecommendation,
  Product,
  ProductionOrder,
  PurchaseOrder,
  PurchaseRequest,
  SalesOrder,
} from '@/types/entities';
import { explodeBOM, flattenMaterialRequirements } from '@/domain/bom/bomEngine';
import { addDaysISO, nowISO } from '@/utils/format';
import { createId } from '@/utils/ids';

export interface MRPEngineInput {
  runId: string;
  plantId: string;
  horizonStart: string;
  horizonEnd: string;
  salesOrders: SalesOrder[];
  productionOrders: ProductionOrder[];
  boms: BOMHeader[];
  products: Product[];
  materials: Material[];
  inventoryBalances: InventoryBalance[];
  purchaseOrders: PurchaseOrder[];
  existingPurchaseRequests: PurchaseRequest[];
  existingRecommendations: MRPRecommendation[];
}

export interface MRPEngineOutput {
  recommendations: MRPRecommendation[];
  totalShortages: number;
  totalPurchaseRecommendations: number;
  totalProductionRecommendations: number;
  exceptionsCount: number;
}

/**
 * Pure deterministic MRP calculation engine.
 * - Explodes multi-level BOMs for open confirmed demand within the horizon.
 * - Subtracts eligible available stock (excludes reserved & quality-hold quantities).
 * - Accounts for open PO scheduled receipts.
 * - Prevents duplicate recommendations for already-covered dedupKeys.
 */
export function computeMRP(input: MRPEngineInput): MRPEngineOutput {
  const {
    runId,
    plantId,
    horizonStart,
    horizonEnd,
    salesOrders,
    productionOrders,
    boms,
    products,
    materials,
    inventoryBalances,
    purchaseOrders,
    existingPurchaseRequests,
    existingRecommendations,
  } = input;

  const materialMap = new Map(materials.map((m) => [m.id, m]));
  const productMap = new Map(products.map((p) => [p.id, p]));

  // Available stock = sum(onHand - reserved - qualityHold) >= 0
  const getAvailableQty = (itemId: string): number => {
    let total = 0;
    for (const bal of inventoryBalances) {
      if (bal.itemId !== itemId) continue;
      const avail = Math.max(0, bal.onHandQty - bal.reservedQty - bal.qualityHoldQty);
      total += avail;
    }
    return Math.round(total * 1000) / 1000;
  };

  // Scheduled PO receipts for materials
  const scheduledReceiptsByMat = new Map<string, number>();
  for (const po of purchaseOrders) {
    if (po.status === 'Cancelled' || po.status === 'Fully Received' || po.status === 'Draft') continue;
    for (const item of po.items) {
      const pending = Math.max(0, item.quantity - item.receivedQty);
      scheduledReceiptsByMat.set(item.materialId, (scheduledReceiptsByMat.get(item.materialId) ?? 0) + pending);
    }
  }

  // Already covered dedup keys from open PRs or accepted recommendations
  const coveredKeys = new Set<string>();
  for (const pr of existingPurchaseRequests) {
    if (pr.dedupKey && pr.status !== 'Cancelled' && pr.status !== 'Rejected') {
      coveredKeys.add(pr.dedupKey);
    }
  }
  for (const rec of existingRecommendations) {
    if (rec.status === 'PR Created' || rec.status === 'PO Created' || rec.status === 'Production Created') {
      coveredKeys.add(rec.dedupKey);
    }
  }

  const grossMatDemand = new Map<string, { qty: number; earliestDate: string; sources: Set<string> }>();
  const exceptions: MRPRecommendation[] = [];
  const prodRecs: MRPRecommendation[] = [];
  const ts = nowISO();

  const relevantSOs = salesOrders.filter(
    (so) =>
      (plantId === 'all' || so.plantId === plantId) &&
      ['Confirmed', 'Planning Pending', 'Production Planned', 'In Production', 'Partially Fulfilled'].includes(so.status) &&
      so.promisedDeliveryDate >= horizonStart &&
      so.promisedDeliveryDate <= horizonEnd
  );

  for (const so of relevantSOs) {
    for (const item of so.items) {
      const remaining = Math.max(0, item.quantity - item.allocatedFgQty - item.producedQty - item.dispatchedQty);
      if (remaining <= 0) continue;

      const product = productMap.get(item.productId);
      const bom = boms.find(
        (b) =>
          b.productId === item.productId &&
          (b.approvalStatus === 'Approved' || b.approvalStatus === 'Effective')
      );

      if (!bom) {
        exceptions.push({
          id: createId(),
          runId,
          type: 'exception',
          itemType: 'product',
          itemId: item.productId,
          itemName: item.productName,
          itemCode: product?.productCode ?? item.productId,
          uom: product?.uom ?? 'Nos',
          grossRequirement: remaining,
          availableStock: getAvailableQty(item.productId),
          scheduledReceipts: 0,
          safetyStock: 0,
          netRequirement: remaining,
          suggestedQty: 0,
          requiredByDate: item.promisedDate,
          sourceOrderRef: so.orderNumber,
          dedupKey: `EXC-NOBOM-${so.orderNumber}-${item.productId}`,
          status: 'Pending',
          exceptionMessage: `No approved BOM revision found for ${item.productName}.`,
          createdAt: ts,
          updatedAt: ts,
        });
        continue;
      }

      const fgAvail = getAvailableQty(item.productId);
      const netProdQty = Math.max(0, remaining - fgAvail);
      if (netProdQty > 0) {
        const dedupKey = `PROD-${so.orderNumber}-${item.productId}-${horizonEnd}`;
        if (!coveredKeys.has(dedupKey)) {
          prodRecs.push({
            id: createId(),
            runId,
            type: 'production',
            itemType: 'product',
            itemId: item.productId,
            itemCode: product?.productCode ?? '',
            itemName: item.productName,
            uom: product?.uom ?? 'Nos',
            grossRequirement: remaining,
            availableStock: fgAvail,
            scheduledReceipts: 0,
            safetyStock: 0,
            netRequirement: netProdQty,
            suggestedQty: netProdQty,
            requiredByDate: addDaysISO(item.promisedDate, -(product?.leadTimeDays ?? 7)),
            sourceOrderRef: so.orderNumber,
            dedupKey,
            status: 'Pending',
            createdAt: ts,
            updatedAt: ts,
          });
        }
      }

      // Explode multi-level BOM into raw material gross requirements
      const tree = explodeBOM(bom, remaining, boms, materialMap, productMap);
      const flat = flattenMaterialRequirements(tree);
      for (const req of flat) {
        const existing = grossMatDemand.get(req.materialId);
        if (existing) {
          existing.qty = Math.round((existing.qty + req.totalRequiredQty) * 1000) / 1000;
          if (item.promisedDate < existing.earliestDate) existing.earliestDate = item.promisedDate;
          existing.sources.add(so.orderNumber);
        } else {
          grossMatDemand.set(req.materialId, {
            qty: req.totalRequiredQty,
            earliestDate: item.promisedDate,
            sources: new Set([so.orderNumber]),
          });
        }
      }
    }
  }

  // Also include open planned/released production orders not yet completed
  const activePOs = productionOrders.filter(
    (po) =>
      (plantId === 'all' || po.plantId === plantId) &&
      ['Planned', 'Released', 'Material Pending'].includes(po.status)
  );
  for (const po of activePOs) {
    const remaining = Math.max(0, po.plannedQty - po.completedQty);
    if (remaining <= 0) continue;
    const bom = boms.find((b) => b.id === po.bomId);
    if (!bom) continue;
    const tree = explodeBOM(bom, remaining, boms, materialMap, productMap);
    const flat = flattenMaterialRequirements(tree);
    for (const req of flat) {
      const existing = grossMatDemand.get(req.materialId);
      if (existing) {
        existing.qty = Math.round((existing.qty + req.totalRequiredQty) * 1000) / 1000;
        if (po.plannedStartDate < existing.earliestDate) existing.earliestDate = po.plannedStartDate;
        existing.sources.add(po.orderNumber);
      } else {
        grossMatDemand.set(req.materialId, {
          qty: req.totalRequiredQty,
          earliestDate: po.plannedStartDate,
          sources: new Set([po.orderNumber]),
        });
      }
    }
  }

  // Compute net material requirements & purchase recommendations
  const purchaseRecs: MRPRecommendation[] = [];
  for (const [materialId, demand] of grossMatDemand.entries()) {
    const mat = materialMap.get(materialId);
    if (!mat) continue;
    const available = getAvailableQty(materialId);
    const scheduled = scheduledReceiptsByMat.get(materialId) ?? 0;
    const net = Math.max(0, Math.round((demand.qty + mat.safetyStock - available - scheduled) * 1000) / 1000);
    if (net <= 0) continue;

    const dedupKey = `PUR-${materialId}-${horizonEnd}`;
    if (coveredKeys.has(dedupKey)) continue;

    const leadDays = mat.leadTimeDays > 0 ? mat.leadTimeDays : 7;
    purchaseRecs.push({
      id: createId(),
      runId,
      type: 'purchase',
      itemType: 'material',
      itemId: materialId,
      itemCode: mat.materialCode,
      itemName: mat.name,
      uom: mat.uom,
      grossRequirement: demand.qty,
      availableStock: available,
      scheduledReceipts: scheduled,
      safetyStock: mat.safetyStock,
      netRequirement: net,
      suggestedQty: Math.ceil(net),
      requiredByDate: addDaysISO(demand.earliestDate, -leadDays),
      sourceOrderRef: Array.from(demand.sources).slice(0, 3).join(', '),
      dedupKey,
      status: 'Pending',
      createdAt: ts,
      updatedAt: ts,
    });
  }

  const recommendations = [...purchaseRecs, ...prodRecs, ...exceptions];
  return {
    recommendations,
    totalShortages: purchaseRecs.length,
    totalPurchaseRecommendations: purchaseRecs.length,
    totalProductionRecommendations: prodRecs.length,
    exceptionsCount: exceptions.length,
  };
}
