import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore, usePermission } from '@/stores/useAppStore';
import { calculateVehicleProfitability } from '@/domain/costing/profitabilityEngine';
import { getVehicleAgeingInfo } from '@/domain/inventory/ageingEngine';
import { DataTable } from '@/components/tables/DataTable';
import { Button, GradeBadge, PageHeader, Select, StatusBadge } from '@/components/ui/Primitives';
import { formatCurrency, formatOdometer } from '@/utils/format';
import type { VehicleStock } from '@/types/models';

export function VehicleStockPage() {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const canViewCost = usePermission('viewAcquisitionCost');

  const [ownershipFilter, setOwnershipFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const allVehicles = useLiveQuery(() => db.vehicles.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];

  const filtered = useMemo(() => {
    return allVehicles.filter((v) => {
      if (branchId !== 'all' && v.branchId !== branchId) return false;
      if (ownershipFilter !== 'all' && v.ownershipClass !== ownershipFilter) return false;
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      return true;
    });
  }, [allVehicles, branchId, ownershipFilter, statusFilter]);

  const branchName = (id: string) => branches.find((b) => b.id === id)?.city || '—';

  const columns = useMemo<ColumnDef<VehicleStock, any>[]>(() => {
    const base: ColumnDef<VehicleStock, any>[] = [
      {
        accessorKey: 'stockRef',
        header: 'Vehicle',
        cell: ({ row }) => {
          const v = row.original;
          return (
            <div className="flex items-center gap-2.5 min-w-[210px]">
              <img
                src={v.thumbnailUrl}
                alt={`${v.brand} ${v.model}`}
                className="h-10 w-16 rounded object-cover border border-border shrink-0"
              />
              <div className="min-w-0">
                <div className="font-semibold text-foreground truncate">
                  {v.brand} {v.model} <span className="font-normal text-muted-foreground">{v.variant}</span>
                </div>
                <div className="text-[11px] font-mono-id text-muted-foreground">
                  {v.stockRef} • {v.manufacturingYear}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'fuelType',
        header: 'Fuel / Trans',
        cell: ({ row }) => (
          <span className="text-xs">
            {row.original.fuelType} / {row.original.transmission}
          </span>
        ),
      },
      {
        accessorKey: 'odometerKm',
        header: 'Odometer',
        cell: ({ getValue }) => <span className="tabular-nums">{formatOdometer(getValue())}</span>,
      },
      {
        accessorKey: 'conditionGrade',
        header: 'Grade',
        cell: ({ getValue }) => <GradeBadge grade={getValue()} />,
      },
    ];

    if (canViewCost) {
      base.push(
        {
          id: 'invested',
          header: 'Invested Cost',
          accessorFn: (v) => calculateVehicleProfitability(v).totalInvestedCost,
          cell: ({ row, getValue }) =>
            row.original.ownershipClass === 'Consignment-Owned' ? (
              <span className="text-xs text-muted-foreground">Consignment</span>
            ) : (
              <span className="tabular-nums">{formatCurrency(getValue())}</span>
            ),
        },
        {
          accessorKey: 'askingPrice',
          header: 'Asking Price',
          cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatCurrency(getValue())}</span>,
        },
        {
          id: 'estMargin',
          header: 'Est. Margin',
          accessorFn: (v) => calculateVehicleProfitability(v).grossProfit,
          cell: ({ row }) => {
            if (row.original.ownershipClass === 'Consignment-Owned') {
              return <span className="text-xs text-muted-foreground">Commission</span>;
            }
            const p = calculateVehicleProfitability(row.original);
            return (
              <span className={`tabular-nums font-medium ${p.grossProfit >= 0 ? 'text-[#16834D] dark:text-[#5FD195]' : 'text-[#C84242]'}`}>
                {formatCurrency(p.grossProfit)} ({p.grossMarginPct.toFixed(1)}%)
              </span>
            );
          },
        }
      );
    } else {
      base.push({
        accessorKey: 'askingPrice',
        header: 'Asking Price',
        cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatCurrency(getValue())}</span>,
      });
    }

    base.push(
      {
        id: 'age',
        header: 'Age',
        accessorFn: (v) => getVehicleAgeingInfo(v).physicalAge,
        cell: ({ getValue }) => {
          const d = getValue() as number;
          return (
            <span className={`font-mono-id font-medium ${d > 75 ? 'text-[#C84242]' : d > 45 ? 'text-[#A97018]' : ''}`}>
              {d}d
            </span>
          );
        },
      },
      {
        id: 'branch',
        header: 'Branch',
        accessorFn: (v) => branchName(v.branchId),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ getValue }) => <StatusBadge status={getValue()} />,
      }
    );

    return base;
  }, [canViewCost, branches]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vehicle Stock Register"
        description="Individual pre-owned vehicle inventory with unique stock IDs, ownership classification, cost basis, and lifecycle status."
        actions={
          <Button size="sm" onClick={() => navigate('/seller-enquiries')}>
            <Plus className="h-3.5 w-3.5" /> New Acquisition
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search stock ID, brand, model, VIN…"
        exportFilename="poeage-autovault-vehicle-stock"
        exportTitle="Vehicle Stock Register"
        exportColumns={[
          { header: 'Stock Ref', accessor: (v) => v.stockRef },
          { header: 'Brand', accessor: (v) => v.brand },
          { header: 'Model', accessor: (v) => v.model },
          { header: 'Year', accessor: (v) => v.manufacturingYear },
          { header: 'Fuel', accessor: (v) => v.fuelType },
          { header: 'Transmission', accessor: (v) => v.transmission },
          { header: 'Odometer (km)', accessor: (v) => v.odometerKm },
          { header: 'Grade', accessor: (v) => v.conditionGrade },
          { header: 'Ownership', accessor: (v) => v.ownershipClass },
          { header: 'Asking Price', accessor: (v) => v.askingPrice },
          { header: 'Status', accessor: (v) => v.status },
        ]}
        onRowClick={(v) => navigate(`/inventory/${v.id}`)}
        toolbarExtras={
          <>
            <Select
              value={ownershipFilter}
              onChange={(e) => setOwnershipFilter(e.target.value)}
              className="h-8 text-xs w-44"
              aria-label="Filter by ownership"
            >
              <option value="all">All Ownership</option>
              <option value="Dealership-Owned">Dealership-Owned</option>
              <option value="Consignment-Owned">Consignment-Owned</option>
            </Select>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 text-xs w-44"
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              <option value="Ready for Sale">Ready for Sale</option>
              <option value="Under Refurbishment">Under Refurbishment</option>
              <option value="Awaiting Inspection">Awaiting Inspection</option>
              <option value="Under Inspection">Under Inspection</option>
              <option value="Reserved">Reserved</option>
              <option value="Sold">Sold</option>
              <option value="In Transit">In Transit</option>
            </Select>
          </>
        }
      />
    </div>
  );
}
