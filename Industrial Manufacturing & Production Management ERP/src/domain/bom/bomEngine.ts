import type { BOMHeader, BOMLine, Material, Paise, Product } from '@/types/entities';

export interface BOMExplosionNode {
  level: number;
  componentType: 'material' | 'product';
  componentId: string;
  componentCode: string;
  componentName: string;
  uom: string;
  requiredQty: number; // scaled quantity including allowance
  baseQty: number;
  allowancePercent: number;
  unitCostPaise: Paise;
  extendedCostPaise: Paise;
  bomId?: string;
  children: BOMExplosionNode[];
}

export interface FlattenedMaterialRequirement {
  materialId: string;
  materialCode: string;
  materialName: string;
  uom: string;
  totalRequiredQty: number;
  unitCostPaise: Paise;
  totalCostPaise: Paise;
}

/**
 * Detect circular relationships in a product BOM graph.
 * Returns true if adding `childProductId` under `rootProductId` (or traversing existing BOMs) creates a cycle.
 */
export function detectBOMCycle(
  rootProductId: string,
  candidateLines: Pick<BOMLine, 'componentType' | 'componentId'>[],
  allBoms: BOMHeader[]
): boolean {
  const activeBomByProduct = new Map<string, BOMHeader>();
  for (const b of allBoms) {
    if (b.approvalStatus === 'Approved' || b.approvalStatus === 'Effective') {
      if (!activeBomByProduct.has(b.productId)) {
        activeBomByProduct.set(b.productId, b);
      }
    }
  }

  const visited = new Set<string>();
  const stack = new Set<string>([rootProductId]);

  const dfs = (lines: Pick<BOMLine, 'componentType' | 'componentId'>[]): boolean => {
    for (const line of lines) {
      if (line.componentType !== 'product') continue;
      if (stack.has(line.componentId)) return true;
      if (visited.has(line.componentId)) continue;
      const subBom = activeBomByProduct.get(line.componentId);
      if (subBom) {
        stack.add(line.componentId);
        if (dfs(subBom.lines)) return true;
        stack.delete(line.componentId);
      }
      visited.add(line.componentId);
    }
    return false;
  };

  return dfs(candidateLines);
}

/**
 * Scale a single BOM line quantity by target production qty / base qty, applying expected allowance %.
 */
export function scaleBOMLineQty(
  lineQty: number,
  baseQty: number,
  targetQty: number,
  allowancePercent = 0
): number {
  if (baseQty <= 0 || targetQty <= 0 || lineQty <= 0) return 0;
  const raw = (lineQty / baseQty) * targetQty;
  const withAllowance = raw * (1 + Math.max(0, allowancePercent) / 100);
  return Math.round(withAllowance * 1000) / 1000;
}

/**
 * Calculate extended material cost in integer paise for a BOM header.
 */
export function calculateBOMMaterialCostPaise(lines: BOMLine[], baseQty = 1): Paise {
  if (baseQty <= 0) return 0;
  let total = 0;
  for (const line of lines) {
    const effectiveQty = line.quantity * (1 + Math.max(0, line.allowancePercent) / 100);
    total += Math.round(effectiveQty * line.unitCostPaise);
  }
  return Math.round(total);
}

/**
 * Multi-level BOM explosion tree for a given product and target quantity.
 */
export function explodeBOM(
  bom: BOMHeader,
  targetQty: number,
  allBoms: BOMHeader[],
  materialMap: Map<string, Material>,
  productMap: Map<string, Product>,
  level = 1,
  ancestors: Set<string> = new Set([bom.productId])
): BOMExplosionNode[] {
  if (level > 8 || targetQty <= 0) return [];
  const nodes: BOMExplosionNode[] = [];

  for (const line of bom.lines) {
    const reqQty = scaleBOMLineQty(line.quantity, bom.baseQuantity, targetQty, line.allowancePercent);
    if (line.componentType === 'material') {
      const mat = materialMap.get(line.componentId);
      const unitCost = mat?.unitCostPaise ?? line.unitCostPaise;
      nodes.push({
        level,
        componentType: 'material',
        componentId: line.componentId,
        componentCode: mat?.materialCode ?? line.componentCode,
        componentName: mat?.name ?? line.componentName,
        uom: mat?.uom ?? line.uom,
        requiredQty: reqQty,
        baseQty: line.quantity,
        allowancePercent: line.allowancePercent,
        unitCostPaise: unitCost,
        extendedCostPaise: Math.round(reqQty * unitCost),
        children: [],
      });
    } else {
      const subProd = productMap.get(line.componentId);
      if (ancestors.has(line.componentId)) continue; // cycle guard
      const subBom = allBoms.find(
        (b) =>
          b.productId === line.componentId &&
          (b.approvalStatus === 'Approved' || b.approvalStatus === 'Effective')
      );
      const nextAncestors = new Set(ancestors);
      nextAncestors.add(line.componentId);
      const children = subBom
        ? explodeBOM(subBom, reqQty, allBoms, materialMap, productMap, level + 1, nextAncestors)
        : [];
      const subUnitCost =
        children.length > 0
          ? Math.round(children.reduce((s, c) => s + c.extendedCostPaise, 0) / (reqQty || 1))
          : subProd?.standardCostPaise ?? line.unitCostPaise;
      nodes.push({
        level,
        componentType: 'product',
        componentId: line.componentId,
        componentCode: subProd?.productCode ?? line.componentCode,
        componentName: subProd?.name ?? line.componentName,
        uom: subProd?.uom ?? line.uom,
        requiredQty: reqQty,
        baseQty: line.quantity,
        allowancePercent: line.allowancePercent,
        unitCostPaise: subUnitCost,
        extendedCostPaise: Math.round(reqQty * subUnitCost),
        bomId: subBom?.id,
        children,
      });
    }
  }
  return nodes;
}

/**
 * Flatten exploded BOM tree into aggregated raw material requirements.
 */
export function flattenMaterialRequirements(nodes: BOMExplosionNode[]): FlattenedMaterialRequirement[] {
  const agg = new Map<string, FlattenedMaterialRequirement>();
  const walk = (list: BOMExplosionNode[]) => {
    for (const node of list) {
      if (node.componentType === 'material') {
        const existing = agg.get(node.componentId);
        if (existing) {
          existing.totalRequiredQty = Math.round((existing.totalRequiredQty + node.requiredQty) * 1000) / 1000;
          existing.totalCostPaise += node.extendedCostPaise;
        } else {
          agg.set(node.componentId, {
            materialId: node.componentId,
            materialCode: node.componentCode,
            materialName: node.componentName,
            uom: node.uom,
            totalRequiredQty: node.requiredQty,
            unitCostPaise: node.unitCostPaise,
            totalCostPaise: node.extendedCostPaise,
          });
        }
      } else if (node.children.length > 0) {
        walk(node.children);
      }
    }
  };
  walk(nodes);
  return Array.from(agg.values());
}

/**
 * Validate approved unit conversion (procurement UOM -> inventory UOM).
 */
export function convertProcurementQty(qty: number, conversionFactor: number): number {
  if (!Number.isFinite(qty) || qty < 0) throw new Error('Quantity must be non-negative.');
  if (!Number.isFinite(conversionFactor) || conversionFactor <= 0) {
    throw new Error('Unit conversion factor must be positive.');
  }
  return Math.round(qty * conversionFactor * 1000) / 1000;
}
