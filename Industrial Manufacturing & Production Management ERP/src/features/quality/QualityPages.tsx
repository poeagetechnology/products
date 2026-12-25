import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowRight } from 'lucide-react';
import { db } from '@/database/db';
import type {
  BatchRecord,
  CorrectiveAction,
  NonConformanceReport,
  QualityInspection,
  ReworkOrder,
  ScrapRecord,
} from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatDate, formatINR } from '@/utils/format';

function InspectionListView({ type, title, subtitle }: { type: QualityInspection['type']; title: string; subtitle: string }) {
  const inspections = useLiveQuery(() => db.qualityInspections.where('type').equals(type).toArray(), [type]) ?? [];
  const columns: ColumnDef<QualityInspection, unknown>[] = [
    { accessorKey: 'inspectionNumber', header: 'Inspection #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'itemName', header: 'Item' },
    { accessorKey: 'batchNumber', header: 'Batch / Lot', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'supplierOrOrderRef', header: 'Source' },
    { accessorKey: 'receivedOrInputQty', header: 'Qty', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'acceptedQty', header: 'Accepted', cell: ({ getValue }) => <span className="font-tabular text-emerald-700 dark:text-emerald-400">{String(getValue())}</span> },
    { accessorKey: 'heldQty', header: 'Hold', cell: ({ getValue }) => <span className="font-tabular text-violet-700 dark:text-violet-400">{String(getValue())}</span> },
    { accessorKey: 'rejectedQty', header: 'Rejected', cell: ({ getValue }) => <span className="font-tabular text-red-600 dark:text-red-400">{String(getValue())}</span> },
    { accessorKey: 'inspectionDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'disposition', header: 'Disposition', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title={title} subtitle={subtitle} />
      <DataTable
        data={inspections as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename={`poeage-qa-${type}`}
        exportTitle={title}
        statusFilterKey="disposition"
        statusOptions={['Accepted', 'Quality Hold', 'Rejected', 'Review Required']}
      />
    </div>
  );
}

export const IncomingInspectionPage = () => (
  <InspectionListView
    type="incoming"
    title="Incoming Quality Inspection"
    subtitle="Demonstration material receipt inspection logs. Held stock is excluded from available production reservations."
  />
);

export const InProcessInspectionPage = () => (
  <InspectionListView
    type="in_process"
    title="In-Process Quality Inspection"
    subtitle="Operation-level simulated inspection records linked to production orders and batches."
  />
);

export const FinalInspectionPage = () => (
  <InspectionListView
    type="final"
    title="Final Quality Inspection"
    subtitle="Final documented product release review (fictional demo records — not legal safety certification)."
  />
);

export function NCRPage() {
  const ncrs = useLiveQuery(() => db.ncrs.toArray(), []) ?? [];
  const columns: ColumnDef<NonConformanceReport, unknown>[] = [
    { accessorKey: 'ncrNumber', header: 'NCR #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'itemName', header: 'Product / Material' },
    { accessorKey: 'batchNumber', header: 'Batch', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'recordedIssue', header: 'Recorded Issue' },
    { accessorKey: 'affectedQty', header: 'Affected Qty', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'severity', header: 'Severity', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Non-Conformance Reports (NCR)" subtitle="Track quarantined lots, recorded issues, and explicit disposition approvals." />
      <DataTable
        data={ncrs as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-ncr"
        exportTitle="Non-Conformance Reports"
        statusFilterKey="status"
        statusOptions={['Open', 'Under Review', 'Disposition Pending', 'Rework Approved', 'Scrap Approved', 'Supplier Return Approved', 'Resolved', 'Closed']}
      />
    </div>
  );
}

export function CorrectiveActionsPage() {
  const capas = useLiveQuery(() => db.correctiveActions.toArray(), []) ?? [];
  const columns: ColumnDef<CorrectiveAction, unknown>[] = [
    { accessorKey: 'capaNumber', header: 'CAPA #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'ncrNumber', header: 'NCR #', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'recordedIssue', header: 'Issue' },
    { accessorKey: 'proposedAction', header: 'Proposed Action' },
    { accessorKey: 'assignedOwner', header: 'Owner' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Corrective Actions (CAPA)" subtitle="User-entered cause assessments and administrative follow-up actions." />
      <DataTable data={capas as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-capa" exportTitle="Corrective Actions" />
    </div>
  );
}

export function ReworkPage() {
  const rework = useLiveQuery(() => db.reworkOrders.toArray(), []) ?? [];
  const columns: ColumnDef<ReworkOrder, unknown>[] = [
    { accessorKey: 'reworkNumber', header: 'Rework #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'batchNumber', header: 'Batch', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'reworkQty', header: 'Rework Qty', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'recoveredQty', header: 'Recovered', cell: ({ getValue }) => <span className="font-tabular text-emerald-700 dark:text-emerald-400">{String(getValue())}</span> },
    { accessorKey: 'actualCostPaise', header: 'Actual Cost', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number)}</span> },
    { accessorKey: 'plannedDate', header: 'Planned Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Rework Management" subtitle="Track controlled rework recovery and additional cost without double-counting new production output." />
      <DataTable data={rework as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-rework" exportTitle="Rework Orders" />
    </div>
  );
}

export function ScrapPage() {
  const scrap = useLiveQuery(() => db.scrapRecords.toArray(), []) ?? [];
  const columns: ColumnDef<ScrapRecord, unknown>[] = [
    { accessorKey: 'scrapNumber', header: 'Scrap #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'scrapCategory', header: 'Category' },
    { accessorKey: 'itemName', header: 'Item' },
    { accessorKey: 'batchNumber', header: 'Batch', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'quantity', header: 'Qty', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'estimatedCostPaise', header: 'Est. Loss', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number)}</span> },
    { accessorKey: 'approvalStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Scrap Management" subtitle="Separate ledger for raw material scrap, WIP rejection, finished rejection, and approved recoverable material." />
      <DataTable data={scrap as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-scrap" exportTitle="Scrap Ledger" />
    </div>
  );
}

export function TraceabilityPage() {
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const [filter, setFilter] = useState('');
  const filtered = batches.filter(
    (b) =>
      !filter.trim() ||
      b.batchNumber.toLowerCase().includes(filter.toLowerCase()) ||
      b.itemName.toLowerCase().includes(filter.toLowerCase()) ||
      b.parentBatches.some((p) => p.toLowerCase().includes(filter.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Batch & Serial Traceability"
        subtitle="Forward and backward genealogy linking raw material lots, production batches, and finished goods."
      />
      <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search batch number, product name, or parent raw material lot..." className="max-w-md" />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filtered.map((b: BatchRecord) => (
          <Card key={b.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="font-mono text-sm">{b.batchNumber}</CardTitle>
                <StatusBadge status={b.qualityStatus} />
              </div>
              <CardDescription>{b.itemName} ({b.itemCode}) • {b.batchType.replace('_', ' ')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>Source: <span className="font-mono text-foreground">{b.sourceRefNumber}</span></span>
                <span className="font-tabular">Qty: {b.quantity}</span>
              </div>
              {b.parentBatches.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 rounded bg-secondary/50 p-2">
                  <span className="text-[10px] font-semibold uppercase text-muted-foreground">Genealogy:</span>
                  {b.parentBatches.map((p) => (
                    <span key={p} className="inline-flex items-center gap-1 font-mono text-[11px] rounded bg-background border border-border px-1.5 py-0.5">
                      {p} <ArrowRight className="h-2.5 w-2.5 opacity-60" />
                    </span>
                  ))}
                  <span className="font-mono text-[11px] font-semibold text-primary">{b.batchNumber}</span>
                </div>
              )}
              {b.serialNumbers && b.serialNumbers.length > 0 && (
                <div className="text-[11px] text-muted-foreground">
                  Serials: <span className="font-mono text-foreground">{b.serialNumbers.join(', ')}</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
