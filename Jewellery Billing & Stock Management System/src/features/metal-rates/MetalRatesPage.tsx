import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { TrendingUp, TrendingDown, Plus } from 'lucide-react';
import { db, logActivity } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { rupeesToPaise } from '@/domain/pricing';
import { derivePurityRatePaise } from '@/domain/weights';
import { formatINR, formatDate } from '@/utils/format';
import { createId, todayDateOnly } from '@/utils/id';
import type { MetalRate } from '@/types';
import {
  PageHeader,
  Button,
  Badge,
  Modal,
  Label,
  Input,
  Select,
  Card,
} from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { toast } from 'sonner';

export const MetalRatesPage: React.FC = () => {
  const { activeUserName, activeRoleId } = useUIStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [purityId, setPurityId] = useState('pur-g24');
  const [rateRupees, setRateRupees] = useState('8280');
  const [autoConvert, setAutoConvert] = useState(true);
  const [note, setNote] = useState('');

  const rates = useLiveQuery(() => db.metalRates.toArray(), [], []);
  const purities = useLiveQuery(() => db.metalPurities.toArray(), [], []);

  const activeRates = useMemo(
    () => rates.filter((r) => r.isActive).sort((a, b) => a.metal.localeCompare(b.metal) || b.fineness - a.fineness),
    [rates]
  );

  const sortedHistory = useMemo(
    () => [...rates].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 120),
    [rates]
  );

  const columns = useMemo<ColumnDef<MetalRate>[]>(
    () => [
      { header: 'Metal', accessorKey: 'metal' },
      { header: 'Purity', accessorKey: 'purityLabel' },
      {
        header: 'Rate / Gram',
        accessorKey: 'ratePerGramPaise',
        cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span>,
      },
      {
        header: 'Previous',
        accessorKey: 'previousRatePerGramPaise',
        cell: ({ getValue }) => <span className="text-muted-foreground tabular-nums">{formatINR(getValue<number>())}</span>,
      },
      {
        header: 'Change',
        id: 'diff',
        cell: ({ row }) => {
          const diff = row.original.ratePerGramPaise - row.original.previousRatePerGramPaise;
          const up = diff >= 0;
          return (
            <span className={`inline-flex items-center gap-1 tabular-nums text-xs font-medium ${up ? 'text-[var(--poeage-success)]' : 'text-[var(--poeage-danger)]'}`}>
              {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {up ? '+' : ''}{formatINR(diff, false)}
            </span>
          );
        },
      },
      {
        header: 'Effective Date',
        accessorKey: 'effectiveDate',
        cell: ({ row }) => `${formatDate(row.original.effectiveDate)} ${row.original.effectiveTime}`,
      },
      { header: 'Updated By', accessorKey: 'updatedBy' },
      {
        header: 'Status',
        accessorKey: 'isActive',
        cell: ({ getValue }) =>
          getValue<boolean>() ? <Badge tone="success">ACTIVE</Badge> : <Badge tone="archived">HISTORICAL</Badge>,
      },
    ],
    []
  );

  const handleSaveRate = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetPurity = purities.find((p) => p.id === purityId);
    if (!targetPurity) return;
    const newRatePaise = rupeesToPaise(Number(rateRupees));
    if (newRatePaise <= 0) {
      toast.error('Enter a valid positive rate per gram.');
      return;
    }

    const now = new Date();
    const dateStr = todayDateOnly();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    await db.transaction('rw', [db.metalRates, db.activityLogs], async () => {
      const toUpdate =
        autoConvert && targetPurity.code === '24K'
          ? purities.filter((p) => p.metal === 'GOLD')
          : [targetPurity];

      for (const pur of toUpdate) {
        const current = await db.metalRates
          .filter((r) => r.purityId === pur.id && r.isActive)
          .first();
        if (current) {
          await db.metalRates.update(current.id, { isActive: false });
        }
        const computedPaise =
          pur.id === targetPurity.id
            ? newRatePaise
            : derivePurityRatePaise(newRatePaise, pur.fineness, 999);
        await db.metalRates.add({
          id: createId(),
          metal: pur.metal,
          purityId: pur.id,
          purityLabel: `${pur.code} / ${pur.fineness}`,
          fineness: pur.fineness,
          ratePerGramPaise: computedPaise,
          previousRatePerGramPaise: current?.ratePerGramPaise ?? computedPaise,
          effectiveDate: dateStr,
          effectiveTime: timeStr,
          branchId: 'ALL',
          updatedBy: activeUserName,
          note: note || 'Manual demo rate update',
          isActive: true,
          isManualOverride: pur.id === targetPurity.id,
          createdAt: now.toISOString(),
        });
      }

      await logActivity({
        userName: activeUserName,
        roleId: activeRoleId,
        action: 'UPDATE_METAL_RATE',
        module: 'Metal Rates',
        entityRef: targetPurity.code,
        branchId: 'ALL',
        updatedSummary: `Updated ${targetPurity.displayName} to ${formatINR(newRatePaise)}/g`,
      });
    });

    setModalOpen(false);
    setNote('');
    toast.success('Demo metal rate updated. Historical invoices remain unchanged.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Demo Metal Rates"
        subtitle="Configure illustrative precious metal pricing. Previously finalised invoices keep their original rate snapshots."
        badge={<Badge tone="gold">Illustrative Rates Only</Badge>}
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Update Metal Rate
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {activeRates.map((r) => (
          <Card key={r.id} className="p-3.5 border-t-2 border-t-gold">
            <div className="text-[11px] font-semibold text-muted-foreground">{r.purityLabel}</div>
            <div className="text-lg font-bold font-heading tabular-nums mt-1">
              {formatINR(r.ratePerGramPaise, false)}
              <span className="text-[10px] font-normal text-muted-foreground">/g</span>
            </div>
          </Card>
        ))}
      </div>

      <DataTable
        data={sortedHistory}
        columns={columns}
        searchPlaceholder="Search rate history…"
        exportTitle="Demo Metal Rate History"
        exportHeaders={['Metal', 'Purity', 'Rate/g (₹)', 'Date', 'Updated By', 'Status']}
        exportRowMapper={(r) => [
          r.metal,
          r.purityLabel,
          (r.ratePerGramPaise / 100).toFixed(2),
          r.effectiveDate,
          r.updatedBy,
          r.isActive ? 'ACTIVE' : 'HISTORICAL',
        ]}
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Update Demo Metal Rate"
        description="Updates active rate for future estimates & POS bills only."
      >
        <form onSubmit={handleSaveRate} className="space-y-4">
          <div>
            <Label required>Metal &amp; Purity</Label>
            <Select value={purityId} onChange={(e) => setPurityId(e.target.value)}>
              {purities.map((p) => (
                <option key={p.id} value={p.id}>{p.displayName}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label required>New Rate per Gram (₹)</Label>
            <Input
              type="number"
              step="1"
              min="1"
              value={rateRupees}
              onChange={(e) => setRateRupees(e.target.value)}
              required
            />
          </div>
          {purityId === 'pur-g24' && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={autoConvert}
                onChange={(e) => setAutoConvert(e.target.checked)}
              />
              Auto-derive 22K / 20K / 18K / 14K gold rates using fineness ratio
            </label>
          )}
          <div>
            <Label>Adjustment Note</Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Morning demo update…" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Active Rate</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
