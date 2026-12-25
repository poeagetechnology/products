import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Trash2, X } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { Button, Card, GradeBadge, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { exportToPdf } from '@/utils/export';
import { formatCurrency, formatOdometer } from '@/utils/format';
import { toast } from 'sonner';

export function VehicleComparisonPage() {
  const navigate = useNavigate();
  const compareIds = useAppStore((s) => s.compareVehicleIds);
  const toggleCompare = useAppStore((s) => s.toggleCompareVehicle);
  const clearCompare = useAppStore((s) => s.clearCompareVehicles);

  const allVehicles = useLiveQuery(() => db.vehicles.toArray(), []) || [];
  const selected = useMemo(() => {
    const picked = allVehicles.filter((v) => compareIds.includes(v.id));
    return picked.length > 0 ? picked : allVehicles.slice(0, 3);
  }, [allVehicles, compareIds]);

  const handleExport = async () => {
    await exportToPdf(
      'poeage-vehicle-comparison',
      'Used Vehicle Comparison Sheet',
      `Comparing ${selected.length} vehicles`,
      [
        { header: 'Attribute', accessor: (r) => r.label },
        ...selected.map((v) => ({
          header: `${v.brand} ${v.model} (${v.stockRef})`,
          accessor: (r: any) => r.fn(v),
        })),
      ],
      [
        { label: 'Asking Price', fn: (v: any) => formatCurrency(v.askingPrice) },
        { label: 'Year', fn: (v: any) => v.manufacturingYear },
        { label: 'Odometer', fn: (v: any) => formatOdometer(v.odometerKm) },
        { label: 'Fuel / Trans', fn: (v: any) => `${v.fuelType} / ${v.transmission}` },
        { label: 'Ownership', fn: (v: any) => `${v.ownershipCount} Owner` },
        { label: 'Condition Grade', fn: (v: any) => `Grade ${v.conditionGrade}` },
        { label: 'Status', fn: (v: any) => v.status },
      ]
    );
    toast.success('Comparison PDF exported');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Used Vehicle Comparison"
        description="Side-by-side comparison of up to 4 eligible vehicles. Condition grades reflect observed condition only and do not imply objective safety rankings."
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => navigate('/catalogue')}>Add Vehicles</Button>
            {compareIds.length > 0 && (
              <Button size="sm" variant="outline" onClick={clearCompare}><Trash2 className="h-3.5 w-3.5" /> Clear</Button>
            )}
            <Button size="sm" onClick={handleExport}><Download className="h-3.5 w-3.5" /> Export PDF</Button>
          </>
        }
      />

      <Card className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs min-w-[680px]">
          <thead>
            <tr className="border-b border-border">
              <th className="p-3 w-44 text-[11px] uppercase text-muted-foreground">Attribute</th>
              {selected.map((v) => (
                <th key={v.id} className="p-3 align-top border-l border-border">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="font-heading font-bold text-sm text-foreground">{v.brand} {v.model}</div>
                    {compareIds.includes(v.id) && (
                      <button type="button" onClick={() => toggleCompare(v.id)} className="text-muted-foreground hover:text-[#C84242]">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <img src={v.thumbnailUrl} alt={v.model} className="w-full h-28 object-cover rounded-md border border-border" />
                  <div className="font-mono-id text-[10.5px] text-muted-foreground mt-1">{v.stockRef}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {[
              { label: 'Asking Price', render: (v: any) => <span className="font-bold text-primary tabular-nums">{formatCurrency(v.askingPrice)}</span> },
              { label: 'Manufacturing Year', render: (v: any) => v.manufacturingYear },
              { label: 'Odometer Reading', render: (v: any) => formatOdometer(v.odometerKm) },
              { label: 'Fuel Type', render: (v: any) => v.fuelType },
              { label: 'Transmission', render: (v: any) => v.transmission },
              { label: 'Color', render: (v: any) => v.color },
              { label: 'Recorded Owners', render: (v: any) => `${v.ownershipCount} Owner` },
              { label: 'Condition Grade', render: (v: any) => <GradeBadge grade={v.conditionGrade} /> },
              { label: 'Availability', render: (v: any) => <StatusBadge status={v.status} /> },
              { label: 'Disclosure', render: (v: any) => <span className="text-muted-foreground whitespace-normal">{v.conditionDisclosure}</span> },
            ].map((row) => (
              <tr key={row.label}>
                <td className="p-3 font-medium text-muted-foreground bg-surface-secondary/30">{row.label}</td>
                {selected.map((v) => (
                  <td key={v.id} className="p-3 border-l border-border">{row.render(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
