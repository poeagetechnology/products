import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { getVehicleAgeingInfo, type AgeingBand } from '@/domain/inventory/ageingEngine';
import { DataTable } from '@/components/tables/DataTable';
import { Card, GradeBadge, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatCurrency } from '@/utils/format';
import type { VehicleStock } from '@/types/models';

const BANDS: AgeingBand[] = ['0–15 Days', '16–30 Days', '31–60 Days', '61–90 Days', 'Over 90 Days'];

export function StockAgeingPage() {
  const navigate = useNavigate();
  const [selectedBand, setSelectedBand] = useState<string>('all');
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) || [];

  const activeOwned = useMemo(
    () =>
      vehicles
        .filter((v) => v.ownershipClass === 'Dealership-Owned' && v.status !== 'Sold' && v.status !== 'Archived')
        .map((v) => ({ ...v, ageing: getVehicleAgeingInfo(v) })),
    [vehicles]
  );

  const filtered = useMemo(
    () => (selectedBand === 'all' ? activeOwned : activeOwned.filter((v) => v.ageing.band === selectedBand)),
    [activeOwned, selectedBand]
  );

  const columns = useMemo<ColumnDef<(VehicleStock & { ageing: ReturnType<typeof getVehicleAgeingInfo> }), any>[]>(
    () => [
      { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
      { id: 'vehicle', header: 'Vehicle', accessorFn: (r) => `${r.brand} ${r.model} ${r.manufacturingYear}` },
      { accessorKey: 'conditionGrade', header: 'Grade', cell: ({ getValue }) => <GradeBadge grade={getValue()} /> },
      {
        id: 'physicalAge',
        header: 'Age (Days)',
        accessorFn: (r) => r.ageing.physicalAge,
        cell: ({ getValue }) => {
          const d = getValue() as number;
          return <span className={`font-mono-id font-bold ${d > 90 ? 'text-[#C84242]' : d > 60 ? 'text-[#A97018]' : ''}`}>{d}d</span>;
        },
      },
      { id: 'band', header: 'Band', accessorFn: (r) => r.ageing.band },
      { accessorKey: 'askingPrice', header: 'Asking Price', cell: ({ getValue }) => <span className="tabular-nums">{formatCurrency(getValue())}</span> },
      { accessorKey: 'enquiryCount', header: 'Enquiries' },
      {
        id: 'suggestion',
        header: 'Explainable Suggestion',
        accessorFn: (r) => r.ageing.suggestions[0],
        cell: ({ getValue }) => <span className="text-xs text-muted-foreground max-w-[260px] truncate block">{getValue()}</span>,
      },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    []
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Stock Ageing & Price Review"
        description="Dealership-owned inventory holding duration analysis with explainable review suggestions. No automatic price reductions are applied."
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <Card
          onClick={() => setSelectedBand('all')}
          className={`p-3 cursor-pointer transition-colors ${selectedBand === 'all' ? 'border-primary bg-primary/5' : ''}`}
        >
          <div className="text-[11px] text-muted-foreground">All Active</div>
          <div className="text-xl font-heading font-bold">{activeOwned.length}</div>
        </Card>
        {BANDS.map((band) => {
          const count = activeOwned.filter((v) => v.ageing.band === band).length;
          return (
            <Card
              key={band}
              onClick={() => setSelectedBand(band)}
              className={`p-3 cursor-pointer transition-colors ${selectedBand === band ? 'border-primary bg-primary/5' : ''}`}
            >
              <div className="text-[11px] text-muted-foreground">{band}</div>
              <div className={`text-xl font-heading font-bold ${band === 'Over 90 Days' ? 'text-[#C84242]' : ''}`}>{count}</div>
            </Card>
          );
        })}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        onRowClick={(r) => navigate(`/inventory/${r.id}`)}
        exportFilename="poeage-stock-ageing"
        exportTitle="Stock Ageing Analysis"
        exportColumns={[
          { header: 'Stock Ref', accessor: (r) => r.stockRef },
          { header: 'Vehicle', accessor: (r) => `${r.brand} ${r.model}` },
          { header: 'Age (Days)', accessor: (r) => r.ageing.physicalAge },
          { header: 'Band', accessor: (r) => r.ageing.band },
          { header: 'Asking Price', accessor: (r) => r.askingPrice },
          { header: 'Suggestion', accessor: (r) => r.ageing.suggestions[0] },
        ]}
      />
    </div>
  );
}
