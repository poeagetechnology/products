import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { addDays, format } from 'date-fns';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { Card, CardContent } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR } from '@/utils/money';
import { todayIsoDate } from '@/utils/format';

export const MedicineInventoryPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { selectedBranchId, settings } = useAppContext();
  const [tab, setTab] = useState<'catalogue' | 'batches' | 'expiry'>(
    searchParams.get('tab') === 'expiry' ? 'expiry' : 'catalogue'
  );

  const data = useLiveQuery(async () => {
    const [items, batches] = await Promise.all([
      db.inventoryItems.filter((i) => i.kind === 'Medicine').toArray(),
      db.inventoryBatches.toArray(),
    ]);
    return { items, batches };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const today = todayIsoDate();
  const horizon = format(addDays(new Date(), settings.inventory.expiryReminderDays), 'yyyy-MM-dd');
  const items = data.items.filter((i) => selectedBranchId === 'all' || i.branchId === selectedBranchId);
  const itemMap = new Map(items.map((i) => [i.id, i]));
  const batches = data.batches.filter((b) => itemMap.has(b.itemId));
  const expiryBatches = batches.filter(
    (b) => b.availableQuantity > 0 && b.expiryDate && b.expiryDate <= horizon
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Medicine Inventory & Batch Expiry Monitoring"
        description="Fictional medicine catalogue, batch stock levels, reorder alerts, and expiry monitoring."
      />

      <div className="flex gap-1 border-b border-border pb-1">
        {(
          [
            ['catalogue', `Medicine Catalogue (${items.length})`],
            ['batches', `All Batches (${batches.length})`],
            ['expiry', `Expiring / Expired (${expiryBatches.length})`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              tab === k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-surface'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'catalogue' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 text-left">SKU</th>
                  <th className="py-2 text-left">Medicine Name (Fictional)</th>
                  <th className="py-2 text-left">Category</th>
                  <th className="py-2 text-right">Available</th>
                  <th className="py-2 text-right">Reorder</th>
                  <th className="py-2 text-right">Selling Price</th>
                  <th className="py-2 text-left">Stock State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {items.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2 font-mono">{m.sku}</td>
                    <td className="py-2 font-medium">{m.name}</td>
                    <td className="py-2">{m.category}</td>
                    <td className="py-2 text-right font-semibold">{m.availableQuantity}</td>
                    <td className="py-2 text-right">{m.reorderLevel}</td>
                    <td className="py-2 text-right">{formatINR(m.sellingPricePaise)}</td>
                    <td className="py-2">
                      <StatusBadge
                        status={m.availableQuantity <= m.reorderLevel ? 'Low Stock' : 'Active'}
                        tone={m.availableQuantity <= m.reorderLevel ? 'warning' : 'success'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {(tab === 'batches' || tab === 'expiry') && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 text-left">Batch #</th>
                  <th className="py-2 text-left">Medicine</th>
                  <th className="py-2 text-left">Expiry Date</th>
                  <th className="py-2 text-right">Available</th>
                  <th className="py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {(tab === 'expiry' ? expiryBatches : batches).map((b) => {
                  const expired = Boolean(b.expiryDate && b.expiryDate < today);
                  return (
                    <tr key={b.id}>
                      <td className="py-2 font-mono">{b.batchNumber}</td>
                      <td className="py-2 font-medium">{itemMap.get(b.itemId)?.name ?? b.itemId}</td>
                      <td className="py-2">{b.expiryDate || '—'}</td>
                      <td className="py-2 text-right font-semibold">{b.availableQuantity}</td>
                      <td className="py-2">
                        <StatusBadge status={expired ? 'Expired' : b.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
