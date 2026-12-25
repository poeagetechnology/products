import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Printer } from 'lucide-react';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { formatGrams } from '@/utils/format';
import { PageHeader, Card, Button, Select, Input } from '@/components/ui/primitives';
import { BarcodeView } from '@/components/printing/BarcodeView';

export const BarcodesPage: React.FC = () => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const [preset, setPreset] = useState<'50x25' | '60x30' | '65x15'>('50x25');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(18);

  const items = useLiveQuery(() => db.jewelleryItems.toArray(), [], []);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((i) => i.status === 'AVAILABLE' && (branchId === 'ALL' || i.branchId === branchId))
      .filter((i) => !q || i.sku.toLowerCase().includes(q) || i.barcode.toLowerCase().includes(q) || i.name.toLowerCase().includes(q))
      .slice(0, limit);
  }, [items, branchId, search, limit]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Barcode & Label Printing"
        subtitle="Browser-generated CODE128 barcodes. Internal purchase cost is strictly excluded from customer tags."
        actions={
          <Button size="sm" onClick={() => window.print()} className="no-print">
            <Printer className="h-3.5 w-3.5" /> Print Label Sheet
          </Button>
        }
      />

      <Card className="p-4 flex flex-wrap items-center gap-3 no-print">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by SKU, barcode or name…"
          className="max-w-xs h-8 text-xs"
        />
        <Select value={preset} onChange={(e) => setPreset(e.target.value as any)} className="w-36 h-8 text-xs">
          <option value="50x25">50 × 25 mm</option>
          <option value="60x30">60 × 30 mm</option>
          <option value="65x15">65 × 15 mm</option>
        </Select>
        <Select value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="w-32 h-8 text-xs">
          <option value={12}>12 labels</option>
          <option value={18}>18 labels</option>
          <option value={30}>30 labels</option>
        </Select>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="rounded-lg border border-dashed border-border bg-white text-[#1a1a1a] p-3 text-center print-avoid-break"
          >
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#651D32]">
              Poeage Jewellery
            </div>
            <div className="text-[11px] font-semibold truncate mt-0.5">{item.name}</div>
            <div className="flex justify-center my-1">
              <BarcodeView value={item.barcode} height={preset === '65x15' ? 24 : 32} width={1.2} />
            </div>
            <div className="flex justify-center gap-2 text-[10px] tabular-nums text-gray-700">
              <span className="font-mono">{item.sku}</span>
              <span>•</span>
              <span>{item.purityLabel}</span>
            </div>
            <div className="text-[10px] tabular-nums text-gray-600 mt-0.5">
              G: {formatGrams(item.grossWeightMg)} | N: {formatGrams(item.netWeightMg)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
