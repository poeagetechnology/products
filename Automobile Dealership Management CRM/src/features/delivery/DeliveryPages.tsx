import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Download, FileCheck2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { completeDeliveryTransactional } from '@/database/transactions';
import { useAppStore } from '@/stores/appStore';
import { formatDate, formatINR, nowISO } from '@/lib/utils';
import { exportReportPdf } from '@/lib/exporters';
import { PageHeader } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/dialogs/Modal';
import type { DeliveryRecord, PDIRecord } from '@/types/models';

export function DeliveriesPage() {
  const { selectedBranchId, simulatedStaffName, simulatedRole } = useAppStore();
  const [target, setTarget] = useState<DeliveryRecord | null>(null);
  const [odo, setOdo] = useState('28');
  const deliveries = (useLiveQuery(() => db.deliveries.toArray(), []) ?? []).filter(
    (d) => selectedBranchId === 'all' || d.branchId === selectedBranchId
  );
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];

  const handleComplete = async () => {
    if (!target) return;
    try {
      await completeDeliveryTransactional(target.id, Number(odo) || 25, {
        userName: simulatedStaffName,
        role: simulatedRole,
      });
      toast.success(`Delivery ${target.deliveryRef} completed! Stock updated, warranty & service reminder created.`);
      setTarget(null);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const downloadHandover = async (d: DeliveryRecord) => {
    const model = models.find((m) => m.id === d.modelId)?.name ?? 'Vehicle';
    await exportReportPdf({
      title: `Vehicle Handover Document — ${d.deliveryRef}`,
      subtitle: `${d.customerName} • ${model}`,
      headers: ['Checklist Item', 'Details'],
      rows: [
        ['Customer Name', d.customerName],
        ['Vehicle Model', model],
        ['Demonstration VIN', d.demoVin],
        ['Delivery Bay', d.deliveryBay],
        ['Scheduled Date', formatDate(d.scheduledDate)],
        ['Actual Handover Date', formatDate(d.actualDeliveryDate)],
        ['Odometer Reading (Demo)', `${d.odometerKm ?? 25} km`],
        ['Keys Handed Over', `${d.keyCountHandedOver ?? 2} keys`],
        ['Status', d.status],
      ],
      filename: `${d.deliveryRef}-handover.pdf`,
      disclaimer: 'DEMONSTRATION HANDOVER DOCUMENT — LOCAL WORKFLOW',
    });
    toast.success(`Downloaded ${d.deliveryRef}-handover.pdf`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Vehicle Delivery Management" subtitle="Transactional handover workflow: updates physical stock once, registers warranty & schedules service reminder" />
      <DataTable<DeliveryRecord>
        data={deliveries}
        exportFilename="deliveries"
        columns={[
          { key: 'deliveryRef', header: 'Delivery #', render: (r) => <span className="font-code text-[12px] font-semibold">{r.deliveryRef}</span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'model', header: 'Vehicle', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
          { key: 'demoVin', header: 'Demo VIN', render: (r) => <span className="font-code text-[11px]">{r.demoVin}</span> },
          { key: 'scheduledDate', header: 'Date', render: (r) => formatDate(r.scheduledDate) },
          { key: 'deliveryBay', header: 'Bay' },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Actions',
            sortable: false,
            render: (r) => (
              <div className="flex items-center gap-2">
                {r.status !== 'Delivered' && r.status !== 'Cancelled' && (
                  <button type="button" onClick={() => setTarget(r)} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-emerald-600 hover:underline">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                  </button>
                )}
                <button type="button" onClick={() => downloadHandover(r)} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                  <Download className="h-3.5 w-3.5" /> PDF
                </button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={!!target} onClose={() => setTarget(null)} title={`Complete Handover ${target?.deliveryRef ?? ''}`}>
        {target && (
          <div className="space-y-4 text-[13px]">
            <p className="text-muted-foreground">
              This will transactionally mark <strong className="font-code text-foreground">{target.demoVin}</strong> as <strong className="text-foreground">Delivered</strong>, complete the booking, create a 3-year demonstration warranty, and schedule the first service reminder.
            </p>
            <div>
              <label className="block font-medium mb-1">Handover Odometer Reading (km, Demo)</label>
              <input type="number" value={odo} onChange={(e) => setOdo(e.target.value)} className="w-full h-9 px-3 rounded-md border border-input bg-background" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTarget(null)} className="h-9 px-4 rounded-md border border-border">Cancel</button>
              <button type="button" onClick={handleComplete} className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium">Confirm Handover</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function PDIPage() {
  const { selectedBranchId } = useAppStore();
  const [selected, setSelected] = useState<PDIRecord | null>(null);
  const pdis = (useLiveQuery(() => db.pdiRecords.toArray(), []) ?? []).filter(
    (p) => selectedBranchId === 'all' || p.branchId === selectedBranchId
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Pre-Delivery Inspection (PDI)" subtitle="Demonstration inspection checklists — does not certify roadworthiness or statutory compliance" />
      <DataTable<PDIRecord>
        data={pdis}
        exportFilename="pdi-records"
        onRowClick={setSelected}
        columns={[
          { key: 'pdiNumber', header: 'PDI #', render: (r) => <span className="font-code text-[12px] font-semibold">{r.pdiNumber}</span> },
          { key: 'demoVin', header: 'Demo VIN', render: (r) => <span className="font-code text-[11px]">{r.demoVin}</span> },
          { key: 'inspectorName', header: 'Inspector' },
          { key: 'inspectionDate', header: 'Date', render: (r) => formatDate(r.inspectionDate) },
          { key: 'odometerKm', header: 'Odo (km)', align: 'right' },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            sortable: false,
            render: (r) => (
              <button type="button" onClick={() => setSelected(r)} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                <FileCheck2 className="h-3.5 w-3.5" /> Checklist
              </button>
            ),
          },
        ]}
      />
      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? `PDI Checklist — ${selected.pdiNumber}` : ''} subtitle={selected?.demoVin} size="lg">
        {selected && (
          <div className="space-y-4 text-[12.5px]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {selected.checklist.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-surface/60">
                  <div>
                    <div className="text-[10.5px] text-muted-foreground">{item.group}</div>
                    <div className="font-medium">{item.item}</div>
                  </div>
                  <StatusBadge status={item.passed ? 'Passed' : 'Defect Identified'} />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              {selected.status !== 'Passed' && (
                <button
                  type="button"
                  onClick={async () => {
                    await db.pdiRecords.update(selected.id, { status: 'Passed', updatedAt: nowISO() });
                    toast.success(`${selected.pdiNumber} marked Passed.`);
                    setSelected(null);
                  }}
                  className="h-9 px-4 rounded-md bg-emerald-600 text-white font-medium"
                >
                  Mark PDI Passed
                </button>
              )}
              <button type="button" onClick={() => setSelected(null)} className="h-9 px-4 rounded-md border border-border">Close</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
