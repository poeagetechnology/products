import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { QRCodeSVG } from 'qrcode.react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { formatDate, formatINR } from '@/utils/format';
import type { ComputerAsset } from '@/types/models';

export function ComputersPage() {
  const { activeBranchId } = useAppStore();
  const pcs = useLiveQuery(() => db.computers.toArray(), []) ?? [];
  const labs = useLiveQuery(() => db.labs.toArray(), []) ?? [];
  const [selected, setSelected] = useState<ComputerAsset | null>(null);

  const filtered = pcs.filter((p) => activeBranchId === 'ALL' || p.branchId === activeBranchId);

  const cols: ColumnDef<ComputerAsset>[] = [
    { key: 'assetId', header: 'Asset ID', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.assetId}</span> },
    { key: 'code', header: 'Computer Code', render: (r) => <span className="font-mono-num text-xs">{r.code}</span> },
    { key: 'labId', header: 'Lab', render: (r) => labs.find((l) => l.id === r.labId)?.code ?? r.labId },
    { key: 'processor', header: 'Processor', render: (r) => <span className="text-xs">{r.processor}</span> },
    { key: 'ramGB', header: 'RAM', render: (r) => <span className="font-mono-num">{r.ramGB} GB</span> },
    { key: 'storageGB', header: 'Storage', render: (r) => <span className="font-mono-num">{r.storageGB} GB</span> },
    { key: 'warrantyExpiry', header: 'Warranty', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.warrantyExpiry)}</span> },
    { key: 'condition', header: 'Condition' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Computer & Workstation Inventory" subtitle="180 recorded desktop/workstation assets across Salem, Erode, and Coimbatore." />
      <DataTable data={filtered} columns={cols} onRowClick={setSelected} exportFilename="poeage-computer-assets" />

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.code ?? 'Asset Details'} subtitle={selected?.assetId}>
        {selected && (
          <div className="flex flex-col sm:flex-row gap-5 items-start">
            <div className="rounded-xl border bg-white p-3 shrink-0">
              <QRCodeSVG value={`POEAGE-ASSET:${selected.assetId}:${selected.code}`} size={110} />
              <p className="mt-1 text-center font-mono-num text-[10px] text-slate-600">{selected.assetId}</p>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs flex-1">
              <dt className="text-[var(--text-secondary)]">Manufacturer</dt><dd className="font-medium">{selected.manufacturer} {selected.model}</dd>
              <dt className="text-[var(--text-secondary)]">Processor</dt><dd>{selected.processor}</dd>
              <dt className="text-[var(--text-secondary)]">RAM / Storage</dt><dd className="font-mono-num">{selected.ramGB} GB / {selected.storageGB} GB {selected.storageType}</dd>
              <dt className="text-[var(--text-secondary)]">Graphics</dt><dd>{selected.graphics}</dd>
              <dt className="text-[var(--text-secondary)]">OS Reference</dt><dd>{selected.os}</dd>
              <dt className="text-[var(--text-secondary)]">Serial No (Demo)</dt><dd className="font-mono-num">{selected.serialNo}</dd>
              <dt className="text-[var(--text-secondary)]">Purchase Cost</dt><dd className="font-mono-num">{formatINR(selected.purchaseCostPaise)}</dd>
              <dt className="text-[var(--text-secondary)]">Status</dt><dd><StatusBadge status={selected.status} /></dd>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
