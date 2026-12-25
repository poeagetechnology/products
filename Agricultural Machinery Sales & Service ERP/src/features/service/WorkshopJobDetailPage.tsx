import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Receipt, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { createId, nextReferenceCode } from '@/database/numbering';
import { calculateDocumentTotals } from '@/domain/calculations';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatINR } from '@/utils/currency';
import { daysFromNowISO, formatDate, todayISO } from '@/utils/dates';
import type { WorkshopJobCard } from '@/types/erp';

const STATUS_FLOW: WorkshopJobCard['status'][] = [
  'Received', 'Assessment Pending', 'Estimate Prepared', 'Awaiting Approval',
  'Approved', 'In Progress', 'Awaiting Parts', 'Review Pending',
  'Ready for Collection', 'Delivered', 'Closed',
];

export function WorkshopJobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<'concerns' | 'estimate' | 'tasks' | 'billing'>('concerns');

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const job = await db.workshopJobCards.get(id);
    if (!job) return null;
    const [customer, asset, mechanic, bay] = await Promise.all([
      db.customers.get(job.customerId),
      db.customerEquipment.get(job.assetId),
      job.mechanicId ? db.employees.get(job.mechanicId) : undefined,
      job.bayId ? db.workshopBays.get(job.bayId) : undefined,
    ]);
    return { job, customer, asset, mechanic, bay };
  }, [id]);

  if (!data) {
    return (
      <div className="space-y-4">
        <Link to="/workshop-jobs" className="inline-flex items-center gap-1.5 text-[13px] text-primary hover:underline"><ArrowLeft className="h-4 w-4" /> Back to Job Cards</Link>
        <div className="rounded-[8px] border border-border bg-surface p-8 text-center text-text-secondary">Job card not found or loading…</div>
      </div>
    );
  }

  const { job, customer, asset, mechanic, bay } = data;

  const updateStatus = async (status: WorkshopJobCard['status']) => {
    await db.workshopJobCards.update(job.id, { status, updatedAt: new Date().toISOString() });
    toast.success(`${job.jobCode} moved to ${status}`);
  };

  const generateServiceInvoice = async () => {
    if (job.invoicedId) {
      toast.info('Service invoice already generated for this job card.');
      return;
    }
    const items = [
      { id: createId(), description: `Workshop Labour (${job.jobCode})`, quantity: 1, unitPricePaise: job.estimatedLabourPaise, discountPaise: 0, taxPercent: 18, totalPaise: Math.round(job.estimatedLabourPaise * 1.18) },
      { id: createId(), description: 'Spare Parts Consumed (Demo)', quantity: 1, unitPricePaise: job.estimatedPartsPaise, discountPaise: 0, taxPercent: 18, totalPaise: Math.round(job.estimatedPartsPaise * 1.18) },
    ];
    const totals = calculateDocumentTotals(items);
    const invCode = await nextReferenceCode('POEAGE-INV');
    const invId = createId();
    const now = new Date().toISOString();
    await db.transaction('rw', db.invoices, db.workshopJobCards, async () => {
      await db.invoices.add({
        id: invId,
        invoiceCode: invCode,
        type: 'Workshop Service',
        customerId: job.customerId,
        branchId: job.branchId,
        sourceType: 'JobCard',
        sourceId: job.id,
        sourceCode: job.jobCode,
        invoiceDate: todayISO(),
        dueDate: daysFromNowISO(7),
        items,
        subtotalPaise: totals.subtotalPaise,
        discountPaise: 0,
        taxPaise: totals.taxPaise,
        exchangeCreditPaise: 0,
        roundOffPaise: totals.roundOffPaise,
        totalPaise: totals.totalPaise,
        paidPaise: 0,
        creditNotePaise: 0,
        paymentTerms: 'Net 7 Days',
        status: 'Unpaid',
        createdAt: now,
        updatedAt: now,
      });
      await db.workshopJobCards.update(job.id, { invoicedId: invId, updatedAt: now });
    });
    toast.success(`Generated service invoice ${invCode}`);
  };

  return (
    <div className="space-y-4">
      <Link to="/workshop-jobs" className="inline-flex items-center gap-1.5 text-[12px] text-primary hover:underline"><ArrowLeft className="h-3.5 w-3.5" /> Back to Workshop Job Cards</Link>
      <PageHeader
        title={`Job Card ${job.jobCode}`}
        subtitle={`${customer?.name ?? 'Customer'} · ${asset?.model ?? 'Equipment'} (${asset?.serialNumber ?? ''})`}
        badge={job.status}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={job.status}
              onChange={(e) => updateStatus(e.target.value as WorkshopJobCard['status'])}
              className="rounded-[6px] border border-border bg-surface px-2.5 py-1.5 text-[12px] font-medium"
            >
              {STATUS_FLOW.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            {!job.invoicedId && (
              <button type="button" onClick={generateServiceInvoice} className="inline-flex items-center gap-1.5 rounded-[6px] bg-primary px-3 py-1.5 text-[12px] font-semibold text-primary-foreground">
                <Receipt className="h-3.5 w-3.5" /> Generate Invoice
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[13px]">
        <div className="rounded-[8px] border border-border bg-surface p-3"><div className="text-[11px] uppercase text-text-muted font-semibold">Workshop Bay</div><div className="font-semibold mt-0.5">{bay?.name ?? 'Unassigned'}</div></div>
        <div className="rounded-[8px] border border-border bg-surface p-3"><div className="text-[11px] uppercase text-text-muted font-semibold">Assigned Mechanic</div><div className="font-semibold mt-0.5">{mechanic?.name ?? 'Unassigned'}</div></div>
        <div className="rounded-[8px] border border-border bg-surface p-3"><div className="text-[11px] uppercase text-text-muted font-semibold">Recorded Hours</div><div className="font-semibold tabular-nums mt-0.5">{job.recordedHours} hrs</div></div>
        <div className="rounded-[8px] border border-border bg-surface p-3"><div className="text-[11px] uppercase text-text-muted font-semibold">Est. Completion</div><div className="font-semibold tabular-nums mt-0.5">{formatDate(job.expectedCompletionDate)}</div></div>
      </div>

      <div className="flex items-center gap-1 border-b border-border overflow-x-auto">
        {[
          { key: 'concerns', label: 'Reported Concerns' },
          { key: 'estimate', label: 'Work Estimate' },
          { key: 'tasks', label: `Assigned Tasks (${job.tasks.length})` },
          { key: 'billing', label: 'Billing' },
        ].map((t) => (
          <button key={t.key} type="button" onClick={() => setTab(t.key as typeof tab)} className={`px-3.5 py-2 text-[13px] font-medium border-b-2 ${tab === t.key ? 'border-primary text-primary' : 'border-transparent text-text-secondary'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-[8px] border border-border bg-surface p-4 text-[13px]">
        {tab === 'concerns' && (
          <div className="space-y-2">
            <div><span className="text-text-muted font-medium">Customer-Reported Complaint:</span> {job.reportedComplaint}</div>
            <div><span className="text-text-muted font-medium">Approved Work Scope:</span> {job.approvedWorkScope ?? 'Pending review'}</div>
            <div className="rounded-[6px] bg-warm border border-amber/30 px-3 py-2 text-[12px] text-[#704A00] dark:text-[#F4BE4F] mt-2">
              Note: Recorded completion notes are administrative records and do not constitute a certification of safe machinery operation.
            </div>
          </div>
        )}
        {tab === 'estimate' && (
          <div className="space-y-2 max-w-md">
            <div className="flex justify-between"><span>Estimated Labour</span><span className="tabular-nums font-medium">{formatINR(job.estimatedLabourPaise)}</span></div>
            <div className="flex justify-between"><span>Estimated Spare Parts</span><span className="tabular-nums font-medium">{formatINR(job.estimatedPartsPaise)}</span></div>
            <div className="flex justify-between border-t border-border pt-2 font-bold"><span>Total Estimate (Excl. Tax)</span><span className="tabular-nums">{formatINR(job.estimatedLabourPaise + job.estimatedPartsPaise)}</span></div>
          </div>
        )}
        {tab === 'tasks' && (
          <div className="space-y-2">
            {job.tasks.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-[6px] border border-border p-2.5 bg-background/50">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className={`h-4 w-4 ${t.status === 'Completed' ? 'text-[#15803D]' : 'text-text-muted'}`} />
                  <span>{t.description}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums text-[12px] text-text-secondary">{formatINR(t.labourPaise)}</span>
                  <StatusBadge status={t.status} />
                </div>
              </div>
            ))}
          </div>
        )}
        {tab === 'billing' && (
          <div className="space-y-2">
            <div>Warranty Covered: <span className="font-semibold">{job.warrantyCovered ? 'Yes (Indicative Demo)' : 'No'}</span></div>
            <div>Invoice Status: <span className="font-semibold">{job.invoicedId ? 'Generated' : 'Not yet invoiced'}</span></div>
            {job.invoicedId && <Link to="/invoices" className="text-primary font-semibold hover:underline inline-block mt-1">Open Invoices →</Link>}
          </div>
        )}
      </div>
    </div>
  );
}
