import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, X, Eye } from 'lucide-react';
import { db } from '@/database/db';
import { matchBuyerToVehicles } from '@/domain/buyer-matching/matchingEngine';
import { Badge, Button, Card, GradeBadge, PageHeader, Select } from '@/components/ui/Primitives';
import { formatCurrency, formatOdometer } from '@/utils/format';

export function BuyerMatchingPage() {
  const navigate = useNavigate();
  const buyers = useLiveQuery(() => db.buyers.toArray(), []) || [];
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) || [];
  const [buyerId, setBuyerId] = useState('');

  const buyer = useMemo(
    () => buyers.find((b) => b.id === buyerId) || buyers[0],
    [buyers, buyerId]
  );

  const matches = useMemo(
    () => (buyer ? matchBuyerToVehicles(buyer, vehicles) : []),
    [buyer, vehicles]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Explainable Buyer-to-Vehicle Matching"
        description="Deterministic preference filtering and weighted matching against eligible showroom inventory. Does not bias recommendations by dealer margin."
      />

      <Card className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="w-full md:max-w-sm">
          <label className="text-xs font-medium text-muted-foreground block mb-1">Select Buyer Profile</label>
          <Select value={buyer?.id || ''} onChange={(e) => setBuyerId(e.target.value)}>
            {buyers.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code}) — {formatCurrency(b.budgetMin, true)} to {formatCurrency(b.budgetMax, true)}
              </option>
            ))}
          </Select>
        </div>
        {buyer && (
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge className="bg-surface-secondary text-foreground border-border">
              Budget: {formatCurrency(buyer.budgetMin, true)} – {formatCurrency(buyer.budgetMax, true)}
            </Badge>
            <Badge className="bg-surface-secondary text-foreground border-border">
              Category: {buyer.preferredCategories.join(', ') || 'Any'}
            </Badge>
            <Badge className="bg-surface-secondary text-foreground border-border">
              Fuel: {buyer.preferredFuel.join(', ') || 'Any'}
            </Badge>
            <Badge className="bg-surface-secondary text-foreground border-border">
              Min Year: {buyer.minYear || 'Any'}
            </Badge>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {matches.length === 0 ? (
          <Card className="p-8 text-center text-xs text-muted-foreground lg:col-span-2">
            No eligible ready-for-sale vehicles match this buyer&apos;s hard budget and year filters.
          </Card>
        ) : (
          matches.slice(0, 12).map(({ vehicle: v, score, matched, unmatched }) => (
            <Card key={v.id} className="p-4 flex flex-col sm:flex-row gap-4">
              <img
                src={v.thumbnailUrl}
                alt={`${v.brand} ${v.model}`}
                className="w-full sm:w-40 h-28 rounded-lg object-cover border border-border shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-heading font-bold text-sm truncate">
                      {v.brand} {v.model} {v.variant}
                    </h3>
                    <div className="text-[11px] text-muted-foreground">
                      <span className="font-mono-id">{v.stockRef}</span> • {v.manufacturingYear} • {formatOdometer(v.odometerKm)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-heading font-bold text-primary leading-none">{score}%</div>
                    <div className="text-[10px] text-muted-foreground">Match Score</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold tabular-nums">{formatCurrency(v.askingPrice)}</span>
                  <GradeBadge grade={v.conditionGrade} />
                </div>

                <div className="flex flex-wrap gap-1">
                  {matched.map((m) => (
                    <span key={m} className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-[#16834D]/10 text-[#16834D]">
                      <Check className="h-2.5 w-2.5" /> {m}
                    </span>
                  ))}
                  {unmatched.map((u) => (
                    <span key={u} className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-[#A97018]/10 text-[#A97018]">
                      <X className="h-2.5 w-2.5" /> {u}
                    </span>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <Button size="xs" variant="outline" onClick={() => navigate(`/inventory/${v.id}`)}>
                    <Eye className="h-3 w-3" /> View Vehicle
                  </Button>
                  <Button size="xs" variant="primary" onClick={() => navigate('/test-drives')}>
                    Schedule Test Drive
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
