import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Columns2, Eye, Fuel, Gauge, Settings2 } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { Badge, Button, Card, GradeBadge, Input, PageHeader, Select, StatusBadge } from '@/components/ui/Primitives';
import { formatCurrency, formatOdometer } from '@/utils/format';
import { toast } from 'sonner';

export function CataloguePage() {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const compareIds = useAppStore((s) => s.compareVehicleIds);
  const toggleCompare = useAppStore((s) => s.toggleCompareVehicle);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [fuel, setFuel] = useState('all');
  const [maxPrice, setMaxPrice] = useState('all');
  const [onlyReady, setOnlyReady] = useState(true);

  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (branchId !== 'all' && v.branchId !== branchId) return false;
      if (onlyReady && v.status !== 'Ready for Sale' && v.status !== 'Reserved') return false;
      if (category !== 'all' && v.category !== category) return false;
      if (fuel !== 'all' && v.fuelType !== fuel) return false;
      if (maxPrice !== 'all' && v.askingPrice > Number(maxPrice)) return false;
      if (
        q &&
        !`${v.brand} ${v.model} ${v.variant} ${v.stockRef}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [vehicles, branchId, search, category, fuel, maxPrice, onlyReady]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Internal Showroom Catalogue"
        description="Sales consultant view of eligible pre-owned vehicles with filtering, condition disclosures, and quick comparison."
        actions={
          <Button
            size="sm"
            variant={compareIds.length > 0 ? 'primary' : 'outline'}
            onClick={() => navigate('/comparison')}
          >
            <Columns2 className="h-3.5 w-3.5" /> Compare ({compareIds.length}/4)
          </Button>
        }
      />

      <Card className="p-3 flex flex-wrap items-center gap-2.5">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search make, model, stock ID…"
          className="h-8 text-xs w-full sm:w-56"
        />
        <Select value={category} onChange={(e) => setCategory(e.target.value)} className="h-8 text-xs w-40">
          <option value="all">All Categories</option>
          <option>Hatchback</option><option>Sedan</option><option>Compact SUV</option>
          <option>SUV</option><option>MPV</option><option>Luxury Car</option>
          <option>Electric Vehicle</option><option>Motorcycle</option><option>Scooter</option>
          <option>Commercial Vehicle</option>
        </Select>
        <Select value={fuel} onChange={(e) => setFuel(e.target.value)} className="h-8 text-xs w-32">
          <option value="all">All Fuel</option>
          <option>Petrol</option><option>Diesel</option><option>Electric</option><option>CNG</option>
        </Select>
        <Select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="h-8 text-xs w-36">
          <option value="all">Any Budget</option>
          <option value="500000">Up to ₹5L</option>
          <option value="1000000">Up to ₹10L</option>
          <option value="1500000">Up to ₹15L</option>
          <option value="2500000">Up to ₹25L</option>
        </Select>
        <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer ml-auto">
          <input type="checkbox" checked={onlyReady} onChange={(e) => setOnlyReady(e.target.checked)} />
          Ready / Reserved only
        </label>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((v) => {
          const isCompared = compareIds.includes(v.id);
          return (
            <Card key={v.id} className="overflow-hidden flex flex-col hover:border-primary/40 transition-all">
              <div className="relative bg-[#182226] aspect-[16/9]">
                <img src={v.thumbnailUrl} alt={`${v.brand} ${v.model}`} className="w-full h-full object-cover" />
                <div className="absolute top-2 right-2 flex gap-1">
                  <GradeBadge grade={v.conditionGrade} />
                </div>
                {v.ownershipClass === 'Consignment-Owned' && (
                  <Badge className="absolute top-2 left-2 bg-[#34424A]/90 text-white border-0">Consignment</Badge>
                )}
              </div>
              <div className="p-3.5 flex-1 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-heading font-bold text-sm text-foreground truncate">
                      {v.brand} {v.model}
                    </h3>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {v.variant} • {v.manufacturingYear} • <span className="font-mono-id">{v.stockRef}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Gauge className="h-3 w-3" /> {formatOdometer(v.odometerKm)}</span>
                  <span className="inline-flex items-center gap-1"><Fuel className="h-3 w-3" /> {v.fuelType}</span>
                  <span className="inline-flex items-center gap-1"><Settings2 className="h-3 w-3" /> {v.transmission}</span>
                </div>
                <div className="flex items-center justify-between pt-2 mt-auto border-t border-border/60">
                  <div className="text-base font-heading font-bold text-primary tabular-nums">
                    {formatCurrency(v.askingPrice)}
                  </div>
                  <StatusBadge status={v.status} />
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <Button size="xs" variant="outline" onClick={() => navigate(`/inventory/${v.id}`)}>
                    <Eye className="h-3 w-3" /> Details
                  </Button>
                  <Button
                    size="xs"
                    variant={isCompared ? 'primary' : 'outline'}
                    onClick={() => {
                      toggleCompare(v.id);
                      toast.success(isCompared ? 'Removed from comparison' : 'Added to comparison');
                    }}
                  >
                    <Columns2 className="h-3 w-3" /> {isCompared ? 'Added' : 'Compare'}
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
