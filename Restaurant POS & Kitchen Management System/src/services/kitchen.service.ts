import { db, broadcastDataChange } from "@/database/db";
import { uid } from "@/lib/utils";
import type { KitchenOrderTicket, KOTLine, Order, OrderLine, ServingRecord } from "@/types";

/**
 * Generates station-specific KOTs ONLY for unsent quantities on an order.
 * Prevents duplicate KOT generation for already-sent quantities.
 */
export async function generateKOTsForOrder(
  order: Order,
  priority: "normal" | "rush" | "vip" = "normal",
  isSupplementary = false
): Promise<KitchenOrderTicket[]> {
  const unsentLines = order.lines.filter(
    (l) => l.requiresKitchen && l.quantity - l.sentQuantity - l.cancelledQuantity > 0
  );
  if (unsentLines.length === 0) return [];

  // Group by kitchen station
  const byStation = new Map<string, { stationName: string; lines: OrderLine[] }>();
  for (const line of unsentLines) {
    const existing = byStation.get(line.stationId);
    if (existing) existing.lines.push(line);
    else byStation.set(line.stationId, { stationName: line.stationNameSnapshot, lines: [line] });
  }

  const now = new Date().toISOString();
  const createdKOTs: KitchenOrderTicket[] = [];
  const existingCount = await db.kots.count();

  await db.transaction("rw", db.kots, db.orders, db.notifications, async () => {
    let idx = 1;
    for (const [stationId, group] of byStation.entries()) {
      const kotLines: KOTLine[] = group.lines.map((l) => ({
        id: uid("kl"),
        orderLineId: l.id,
        menuItemId: l.menuItemId,
        itemName: l.itemNameSnapshot,
        variationName: l.variationNameSnapshot,
        quantity: l.quantity - l.sentQuantity - l.cancelledQuantity,
        modifiers: l.modifiers,
        notes: l.notes,
        status: "new",
      }));

      const kot: KitchenOrderTicket = {
        id: uid("kot"),
        kotNumber: `KOT-${String(existingCount + idx).padStart(4, "0")}`,
        orderId: order.id,
        orderNumber: order.orderNumber,
        branchId: order.branchId,
        tableId: order.tableId,
        tableNumber: order.tableNumberSnapshot,
        orderType: order.orderType,
        stationId,
        stationName: group.stationName,
        waiterName: order.waiterNameSnapshot,
        priority,
        isSupplementary,
        lines: kotLines,
        status: "new",
        createdAt: now,
        updatedAt: now,
      };
      await db.kots.put(kot);
      createdKOTs.push(kot);

      await db.notifications.put({
        id: uid("notif"),
        branchId: order.branchId,
        title: `New ${isSupplementary ? "Supplementary " : ""}KOT ${kot.kotNumber}`,
        message: `${order.tableNumberSnapshot ? `Table ${order.tableNumberSnapshot}` : order.orderType.toUpperCase()} • ${kotLines.length} item(s) → ${group.stationName}`,
        type: "kot",
        route: "/kitchen",
        read: false,
        createdAt: now,
        updatedAt: now,
      });
      idx++;
    }

    // Mark order lines as sent (idempotent delta)
    const updatedLines = order.lines.map((l) => {
      if (!l.requiresKitchen) return l;
      const unsent = l.quantity - l.sentQuantity - l.cancelledQuantity;
      if (unsent <= 0) return l;
      return {
        ...l,
        sentQuantity: l.sentQuantity + unsent,
        itemStatus: "sent" as const,
      };
    });

    await db.orders.update(order.id, {
      lines: updatedLines,
      status: order.status === "draft" || order.status === "held" || order.status === "confirmed" ? "sent_to_kitchen" : order.status,
      updatedAt: now,
    });
  });

  broadcastDataChange("kitchen");
  broadcastDataChange("orders");
  return createdKOTs;
}

export async function consumeStockForOrderLine(order: Order, orderLine: OrderLine, qtyToConsume: number) {
  if (!orderLine.recipeId || qtyToConsume <= 0) return;
  const alreadyConsumed = orderLine.stockConsumedQty || 0;
  const remainingAllowed = orderLine.quantity - orderLine.cancelledQuantity - alreadyConsumed;
  const safeQty = Math.min(qtyToConsume, Math.max(0, remainingAllowed));
  if (safeQty <= 0) return;

  const recipe = await db.recipes.get(orderLine.recipeId);
  if (!recipe) return;

  const now = new Date().toISOString();
  await db.transaction("rw", db.ingredients, db.inventoryTransactions, db.orders, async () => {
    for (const comp of recipe.components) {
      const ing = await db.ingredients.get(comp.ingredientId);
      if (!ing) continue;
      const deduct = Number((comp.baseUnitQuantity * safeQty).toFixed(3));
      const nextStock = Number((ing.currentStock - deduct).toFixed(3));
      await db.ingredients.update(ing.id, { currentStock: Math.max(0, nextStock), updatedAt: now });
      await db.inventoryTransactions.put({
        id: uid("itx"),
        ingredientId: ing.id,
        ingredientName: ing.name,
        branchId: order.branchId,
        type: "recipe_consumption",
        quantity: -deduct,
        baseUnit: ing.baseUnit,
        unitCost: ing.standardCost,
        referenceId: order.id,
        referenceLabel: order.orderNumber,
        recordedBy: "System (Recipe)",
        txDate: now,
        notes: `${orderLine.itemNameSnapshot} × ${safeQty}`,
        createdAt: now,
        updatedAt: now,
      });
    }

    const latestOrder = await db.orders.get(order.id);
    if (latestOrder) {
      const nextLines = latestOrder.lines.map((l) =>
        l.id === orderLine.id ? { ...l, stockConsumedQty: (l.stockConsumedQty || 0) + safeQty } : l
      );
      await db.orders.update(order.id, { lines: nextLines, updatedAt: now });
    }
  });

  broadcastDataChange("inventory");
}

export async function markKOTLineServed(
  kot: KitchenOrderTicket,
  kotLine: KOTLine,
  servedBy: string
): Promise<void> {
  const now = new Date().toISOString();
  await db.transaction("rw", db.kots, db.servingRecords, db.orders, async () => {
    const nextLines = kot.lines.map((l) =>
      l.id === kotLine.id ? { ...l, status: "served" as const, servedAt: now } : l
    );
    const allServed = nextLines.every((l) => l.status === "served" || l.status === "cancelled");
    await db.kots.update(kot.id, {
      lines: nextLines,
      status: allServed ? "completed" : kot.status,
      completedAt: allServed ? now : kot.completedAt,
      updatedAt: now,
    });

    const record: ServingRecord = {
      id: uid("srv"),
      orderId: kot.orderId,
      orderNumber: kot.orderNumber,
      kotId: kot.id,
      kotLineId: kotLine.id,
      branchId: kot.branchId,
      tableNumber: kot.tableNumber,
      itemName: kotLine.itemName,
      quantityServed: kotLine.quantity,
      servedBy,
      servedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    await db.servingRecords.put(record);

    const order = await db.orders.get(kot.orderId);
    if (order) {
      const nextOrderLines = order.lines.map((ol) =>
        ol.id === kotLine.orderLineId
          ? {
              ...ol,
              servedQuantity: Math.min(ol.quantity, (ol.servedQuantity || 0) + kotLine.quantity),
              itemStatus:
                (ol.servedQuantity || 0) + kotLine.quantity >= ol.quantity - ol.cancelledQuantity
                  ? ("served" as const)
                  : ol.itemStatus,
            }
          : ol
      );
      const allOrderServed = nextOrderLines.every(
        (ol) => ol.servedQuantity >= ol.quantity - ol.cancelledQuantity || ol.itemStatus === "cancelled"
      );
      await db.orders.update(order.id, {
        lines: nextOrderLines,
        status: allOrderServed ? "served" : "partially_served",
        updatedAt: now,
      });
    }
  });
  broadcastDataChange("kitchen");
  broadcastDataChange("orders");
}

export function deriveKOTStatus(lines: KOTLine[]): KitchenOrderTicket["status"] {
  const active = lines.filter((l) => l.status !== "cancelled");
  if (active.length === 0) return "cancelled";
  if (active.every((l) => l.status === "served")) return "completed";
  if (active.every((l) => l.status === "ready" || l.status === "served")) return "ready";
  if (active.some((l) => l.status === "ready" || l.status === "served")) return "partially_ready";
  if (active.some((l) => l.status === "preparing")) return "preparing";
  return "accepted";
}
