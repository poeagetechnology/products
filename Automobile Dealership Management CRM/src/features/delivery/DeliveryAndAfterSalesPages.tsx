import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, FileDown } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { completeDeliveryTransactional } from '@/database/transactions';
import { useAppStore } from '@/stores/appStore';
import { PageHeader } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/dialogs/Modal';
import { exportReportPdf } from '@/lib/exporters';
import { formatDate, formatINR, nowISO } from '@/lib/utils';
import type { DeliveryRecord, PDIRecord } from '@/types/models';

export function PDIPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [selected, setSelected] = useState<PDIRecord | null>(null);
  const recs = useLiveQuery(() => db.pdiRecords.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);

  const markPassed = async (pdi: PDIRecord) => {
    await db.pdiRecords.update(pdi.id, { status: 'Passed', updatedAt: nowISO() });
    toast.success(`PDI ${pdi.pdiNumber} marked Passed`);
    setSelected(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Pre-Delivery Inspection (PDI)" subtitle="Fictional dealership inspection checklists (not a statutory roadworthiness certification)" />
      <DataTable
        data={rows}
        exportFilename="pdi-records"
        onRowClick={(r) => setSelected(r)}
        columns={[
          { key: 'pdiNumber', header: 'PDI #', render: (r) => <span className="font-code text-[12px]">{r.pdiNumber}</span>, accessor: (r) => r.pdiNumber },
          { key: 'demoVin', header: 'Demo VIN', render: (r) => <span className="font-code text-[11px]">{r.demoVin}</span>, accessor: (r) => r.demoVin },
          { key: 'inspectionDate', header: 'Date', render: (r) => formatDate(r.inspectionDate), accessor: (r) => r.inspectionDate },
          { key: 'inspectorName', header: 'Inspector', accessor: (r) => r.inspectorName },
          { key: 'odometerKm', header: 'Odo (km)', align: 'right', accessor: (r) => r.odometerKm },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} />, accessor: (r) => r.status },
        ]}
      />
      <Modal open={!!selected} onClose={() => setSelected(null)} title={`PDI Checklist — ${selected?.pdiNumber ?? ''}`} subtitle={selected?.demoVin}>
        {selected && (
          <div className="space-y-3">
            <div className="max-h-[50vh] overflow-y-auto divide-y divide-border border border-border rounded-lg">
              {selected.checklist.map((item, idx) => (
                <div key={idx} className="px-3 py-2 flex items-center justify-between text-[12.5px]">
                  <span><span className="text-[11px] text-muted-foreground mr-2">[{item.group}]</span>{item.item}</span>
                  <CheckCircle2 className={`h-4 w-4 ${item.passed ? 'text-emerald-600' : 'text-rose-500'}`} />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setSelected(null)} className="h-9 px-4 rounded-md border border-border text-[13px]">Close</button>
              {selected.status !== 'Passed' && (
                <button onClick={() => markPassed(selected)} className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-[13px] font-medium">Mark PDI Passed</button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function PreparationPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.preparations.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Vehicle Preparation" subtitle="Cleaning, accessory fitting, document pack, and delivery bay readiness" />
      <DataTable
        data={rows}
        exportFilename="vehicle-preparation"
        columns={[
          { key: 'prepRef', header: 'Ref', render: (r) => <span className="font-code text-[12px]">{r.prepRef}</span>, accessor: (r) => r.prepRef },
          { key: 'demoVin', header: 'Demo VIN', render: (r) => <span className="font-code text-[11px]">{r.demoVin}</span>, accessor: (r) => r.demoVin },
          { key: 'deliveryBay', header: 'Bay', accessor: (r) => r.deliveryBay },
          { key: 'assignedStaff', header: 'Staff', accessor: (r) => r.assignedStaff },
          { key: 'tasks', header: 'Completed', align: 'center', accessor: (r) => `${r.tasks.filter((t) => t.done).length}/${r.tasks.length}` },
          { key: 'plannedDate', header: 'Planned Date', render: (r) => formatDate(r.plannedDate), accessor: (r) => r.plannedDate },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} />, accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function DeliveryCalendarPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.deliveries.toArray(), []) ?? [];
  const rows = (branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId))
    .slice()
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  return (
    <div className="space-y-5">
      <PageHeader title="Delivery Calendar" subtitle="Scheduled vehicle handovers organised by bay, date, and coordinator" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {rows.slice(0, 24).map((d) => (
          <div key={d.id} className="panel-card p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-code text-[11.5px] text-primary font-medium">{d.deliveryRef}</span>
              <StatusBadge status={d.status} />
            </div>
            <div className="font-semibold text-[13.5px]">{d.customerName}</div>
            <div className="text-[12px] text-muted-foreground font-code">{d.demoVin}</div>
            <div className="text-[12px] text-muted-foreground pt-1 border-t border-border">
              {formatDate(d.scheduledDate)} • {d.scheduledTime} • {d.deliveryBay}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DeliveriesPage() {
  const { selectedBranchId: branchId, simulatedRole, simulatedStaffName } = useAppStore();
  const [completing, setCompleting] = useState<DeliveryRecord | null>(null);
  const [odo, setOdo] = useState('28');
  const recs = useLiveQuery(() => db.deliveries.toArray(), []) ?? [];
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);

  const handleComplete = async () => {
    if (!completing) return;
    try {
      await completeDeliveryTransactional(completing.id, Number(odo) || 25, { userName: simulatedStaffName, role: simulatedRole });
      toast.success(`Delivery ${completing.deliveryRef} completed! Stock updated, warranty & service reminder created.`);
      setCompleting(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delivery failed');
    }
  };

  const downloadHandover = async (d: DeliveryRecord) => {
    await exportReportPdf({
      title: `Customer Handover Certificate — ${d.deliveryRef}`,
      subtitle: d.customerName,
      headers: ['Field', 'Recorded Value'],
      rows: [
        ['Customer Name', d.customerName],
        ['Vehicle Model', models.find((m) => m.id === d.modelId)?.name ?? 'Vehicle'],
        ['Demonstration VIN', d.demoVin],
        ['Delivery Date', formatDate(d.actualDeliveryDate ?? d.scheduledDate)],
        ['Delivery Bay', d.deliveryBay],
        ['Odometer Observation', `${d.odometerKm ?? 25} km`],
        ['Keys Handed Over', String(d.keyCountHandedOver ?? 2)],
        ['Coordinator', d.coordinatorName],
      ],
      filename: `${d.deliveryRef}-handover.pdf`,
      disclaimer: 'DEMONSTRATION HANDOVER RECORD — NOT A STATUTORY DOCUMENT',
    });
    toast.success(`Downloaded ${d.deliveryRef} handover PDF`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Vehicle Delivery Management" subtitle="Transactional handover workflow updating inventory, booking, warranty, and service reminders" />
      <DataTable
        data={rows}
        exportFilename="deliveries"
        columns={[
          { key: 'deliveryRef', header: 'Ref', render: (d) => <span className="font-code text-[12px]">{d.deliveryRef}</span>, accessor: (d) => d.deliveryRef },
          { key: 'customerName', header: 'Customer', accessor: (d) => d.customerName },
          { key: 'demoVin', header: 'Demo VIN', render: (d) => <span className="font-code text-[11px]">{d.demoVin}</span>, accessor: (d) => d.demoVin },
          { key: 'scheduledDate', header: 'Date', render: (d) => formatDate(d.scheduledDate), accessor: (d) => d.scheduledDate },
          { key: 'deliveryBay', header: 'Bay', accessor: (d) => d.deliveryBay },
          { key: 'status', header: 'Status', render: (d) => <StatusBadge status={d.status} />, accessor: (d) => d.status },
          {
            key: 'act', header: 'Actions', sortable: false,
            render: (d) => (
              <div className="flex items-center gap-2.5">
                {d.status !== 'Delivered' && (
                  <button onClick={() => setCompleting(d)} className="text-[11.5px] font-medium text-emerald-600 hover:underline">Complete</button>
                )}
                <button onClick={() => downloadHandover(d)} className="text-[11.5px] font-medium text-primary hover:underline inline-flex items-center gap-1">
                  <FileDown className="h-3 w-3" /> PDF
                </button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={!!completing} onClose={() => setCompleting(null)} title={`Complete Handover — ${completing?.deliveryRef ?? ''}`} subtitle="Marks stock Delivered once, creates active warranty & 6-month service reminder.">
        <div className="space-y-3">
          <div>
            <label className="text-[12px] font-medium block mb-1">Odometer Observation (km)</label>
            <input type="number" value={odo} onChange={(e) => setOdo(e.target.value)} className="w-full h-9 px-3 rounded-md border border-input bg-background text-[13px]" />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setCompleting(null)} className="h-9 px-4 rounded-md border border-border text-[13px]">Cancel</button>
            <button onClick={handleComplete} className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-[13px] font-medium">Confirm Delivery</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function WarrantiesPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.warranties.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Warranty Registry" subtitle="Demonstration vehicle warranties automatically registered upon completed delivery" />
      <DataTable
        data={rows}
        exportFilename="warranty-registry"
        columns={[
          { key: 'warrantyRef', header: 'Ref', render: (w) => <span className="font-code text-[12px]">{w.warrantyRef}</span>, accessor: (w) => w.warrantyRef },
          { key: 'customerName', header: 'Customer', accessor: (w) => w.customerName },
          { key: 'demoVin', header: 'Demo VIN', render: (w) => <span className="font-code text-[11px]">{w.demoVin}</span>, accessor: (w) => w.demoVin },
          { key: 'startDate', header: 'Start', render: (w) => formatDate(w.startDate), accessor: (w) => w.startDate },
          { key: 'endDate', header: 'End', render: (w) => formatDate(w.endDate), accessor: (w) => w.endDate },
          { key: 'extended', header: 'Extended', accessor: (w) => (w.extended ? 'Yes' : 'Standard') },
          { key: 'status', header: 'Status', render: (w) => <StatusBadge status={w.status} />, accessor: (w) => w.status },
        ]}
      />
    </div>
  );
}

export function ServiceAppointmentsPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.serviceAppointments.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Service Appointments" subtitle="Customer after-sales maintenance bookings and check-ins" />
      <DataTable
        data={rows}
        exportFilename="service-appointments"
        columns={[
          { key: 'appointmentRef', header: 'Ref', render: (s) => <span className="font-code text-[12px]">{s.appointmentRef}</span>, accessor: (s) => s.appointmentRef },
          { key: 'customerName', header: 'Customer', accessor: (s) => s.customerName },
          { key: 'category', header: 'Category', accessor: (s) => s.category },
          { key: 'date', header: 'Date', render: (s) => formatDate(s.date), accessor: (s) => s.date },
          { key: 'advisorName', header: 'Advisor', accessor: (s) => s.advisorName },
          { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} />, accessor: (s) => s.status },
        ]}
      />
    </div>
  );
}

export function JobCardsPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.jobCards.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Workshop Job Cards" subtitle="Customer-owned service records kept separate from dealership sale stock" />
      <DataTable
        data={rows}
        exportFilename="workshop-job-cards"
        columns={[
          { key: 'jobCardRef', header: 'Job Card #', render: (j) => <span className="font-code text-[12px]">{j.jobCardRef}</span>, accessor: (j) => j.jobCardRef },
          { key: 'customerName', header: 'Customer', accessor: (j) => j.customerName },
          { key: 'technicianName', header: 'Technician', accessor: (j) => j.technicianName },
          { key: 'partsCostPaise', header: 'Parts', align: 'right', render: (j) => formatINR(j.partsCostPaise), accessor: (j) => j.partsCostPaise },
          { key: 'labourCostPaise', header: 'Labour', align: 'right', render: (j) => formatINR(j.labourCostPaise), accessor: (j) => j.labourCostPaise },
          { key: 'estimatedTotalPaise', header: 'Total Est.', align: 'right', render: (j) => formatINR(j.estimatedTotalPaise), accessor: (j) => j.estimatedTotalPaise },
          { key: 'status', header: 'Status', render: (j) => <StatusBadge status={j.status} />, accessor: (j) => j.status },
        ]}
      />
    </div>
  );
}

export function ServiceRemindersPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.serviceReminders.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Service Reminders" subtitle="Locally computed service reminders based on illustrative dealership intervals" />
      <DataTable
        data={rows}
        exportFilename="service-reminders"
        columns={[
          { key: 'reminderRef', header: 'Ref', render: (r) => <span className="font-code text-[12px]">{r.reminderRef}</span>, accessor: (r) => r.reminderRef },
          { key: 'customerName', header: 'Customer', accessor: (r) => r.customerName },
          { key: 'demoVin', header: 'Demo VIN', render: (r) => <span className="font-code text-[11px]">{r.demoVin}</span>, accessor: (r) => r.demoVin },
          { key: 'lastServiceDate', header: 'Last Service', render: (r) => formatDate(r.lastServiceDate), accessor: (r) => r.lastServiceDate },
          { key: 'nextServiceDate', header: 'Next Due', render: (r) => formatDate(r.nextServiceDate), accessor: (r) => r.nextServiceDate },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} />, accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function ComplaintsPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.complaints.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);

  const resolve = async (id: string) => {
    await db.complaints.update(id, { status: 'Resolved', resolutionNotes: 'Resolved in demonstration workflow.', updatedAt: nowISO() });
    toast.success('Complaint marked Resolved');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Customer Complaints" subtitle="Track escalation priority, target resolution SLAs, and closure notes" />
      <DataTable
        data={rows}
        exportFilename="customer-complaints"
        columns={[
          { key: 'complaintNumber', header: 'Complaint #', render: (c) => <span className="font-code text-[12px]">{c.complaintNumber}</span>, accessor: (c) => c.complaintNumber },
          { key: 'customerName', header: 'Customer', accessor: (c) => c.customerName },
          { key: 'category', header: 'Category', accessor: (c) => c.category },
          { key: 'priority', header: 'Priority', render: (c) => <StatusBadge status={c.priority} />, accessor: (c) => c.priority },
          { key: 'targetResolutionDate', header: 'Target Date', render: (c) => formatDate(c.targetResolutionDate), accessor: (c) => c.targetResolutionDate },
          { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} />, accessor: (c) => c.status },
          {
            key: 'act', header: 'Action', sortable: false,
            render: (c) => c.status !== 'Resolved' ? (
              <button onClick={() => resolve(c.id)} className="text-[11.5px] font-medium text-emerald-600 hover:underline">Resolve</button>
            ) : <span className="text-[11px] text-muted-foreground">Closed</span>,
          },
        ]}
      />
    </div>
  );
}

export function FeedbackPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.feedbacks.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Customer Feedback (Demonstration)" subtitle="All ratings and comments shown below are fictional demonstration entries" />
      <DataTable
        data={rows}
        exportFilename="customer-feedback"
        columns={[
          { key: 'feedbackRef', header: 'Ref', render: (f) => <span className="font-code text-[12px]">{f.feedbackRef}</span>, accessor: (f) => f.feedbackRef },
          { key: 'customerName', header: 'Customer', accessor: (f) => f.customerName },
          { key: 'salesRating', header: 'Sales', align: 'center', accessor: (f) => `${f.salesRating}/5` },
          { key: 'deliveryRating', header: 'Delivery', align: 'center', accessor: (f) => `${f.deliveryRating}/5` },
          { key: 'serviceRating', header: 'Service', align: 'center', accessor: (f) => `${f.serviceRating}/5` },
          { key: 'comments', header: 'Comments', accessor: (f) => f.comments },
        ]}
      />
    </div>
  );
}

export function RetentionPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.retentionActivities.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Customer Retention Activities" subtitle="Anniversary outreach, upgrade checks, warranty expiry, and referral touchpoints" />
      <DataTable
        data={rows}
        exportFilename="retention-activities"
        columns={[
          { key: 'activityRef', header: 'Ref', render: (r) => <span className="font-code text-[12px]">{r.activityRef}</span>, accessor: (r) => r.activityRef },
          { key: 'customerName', header: 'Customer', accessor: (r) => r.customerName },
          { key: 'type', header: 'Activity Type', accessor: (r) => r.type },
          { key: 'dueDate', header: 'Due Date', render: (r) => formatDate(r.dueDate), accessor: (r) => r.dueDate },
          { key: 'assignedStaff', header: 'Owner', accessor: (r) => r.assignedStaff },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} />, accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}
