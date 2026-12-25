import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Calculator, Plus, Trash2 } from 'lucide-react';
import { db } from '@/database/db';
import { calculateTreatmentProgress } from '@/domain/calculations';
import { formatINR, calcLineTotalsPaise } from '@/utils/money';
import { formatDateDisplay, nowISO, todayISO } from '@/utils/date';
import { generateId } from '@/utils/id';
import { logActivity, nextReference } from '@/domain/services';
import { DataTable } from '@/components/data-table/DataTable';
import {
  Button, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle,
  Input, Label, NativeSelect, PageHeader, StatusBadge,
} from '@/components/ui/primitives';
import { toast } from 'sonner';
import type { TreatmentPlanItem } from '@/types/models';

export const TreatmentPlansPage: React.FC = () => {
  const [params] = useSearchParams();
  const [open, setOpen] = useState(params.get('new') === '1');
  const [patientId, setPatientId] = useState(params.get('patientId') || '');
  const [dentistId, setDentistId] = useState('');
  const [title, setTitle] = useState('Comprehensive Dental Plan — Demo');
  const [draftItems, setDraftItems] = useState<{ procedureId: string; toothNumber: string; discountRupees: number }[]>([
    { procedureId: '', toothNumber: params.get('tooth') || '16', discountRupees: 0 },
  ]);

  const data = useLiveQuery(async () => {
    const [plans, items, patients, dentists, procedures] = await Promise.all([
      db.treatmentPlans.toArray(),
      db.treatmentPlanItems.toArray(),
      db.patients.toArray(),
      db.dentists.toArray(),
      db.procedures.where('status').equals('Active').toArray(),
    ]);
    return { plans, items, patients, dentists, procedures };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const patMap = new Map(data.patients.map((p) => [p.id, p.fullName]));
    const denMap = new Map(data.dentists.map((d) => [d.id, d.name]));
    return data.plans.map((p) => {
      const pItems = data.items.filter((i) => i.planId === p.id);
      return {
        ...p,
        patientName: patMap.get(p.patientId) || 'Unknown',
        dentistName: denMap.get(p.dentistId) || 'Unknown',
        itemCount: pItems.length,
        progress: calculateTreatmentProgress(pItems),
      };
    });
  }, [data]);

  const handleSavePlan = async () => {
    if (!data) return;
    const pid = patientId || data.patients[0]?.id;
    const did = dentistId || data.dentists[0]?.id;
    if (!pid || !did) return;
    const ref = await nextReference('treatment_plan', 'TP', true);
    const planId = generateId();
    const ts = nowISO();
    const builtItems: TreatmentPlanItem[] = draftItems.map((di, idx) => {
      const proc = data.procedures.find((p) => p.id === di.procedureId) || data.procedures[0];
      const discPaise = Math.max(0, Math.round((di.discountRupees || 0) * 100));
      const calc = calcLineTotalsPaise(1, proc.pricePaise, discPaise, 0);
      return {
        id: generateId(),
        planId,
        patientId: pid,
        procedureId: proc.id,
        procedureName: proc.name,
        category: proc.category,
        toothNumber: di.toothNumber ? Number(di.toothNumber) : undefined,
        plannedSessions: 1,
        completedSessions: 0,
        unitPricePaise: proc.pricePaise,
        quantity: 1,
        discountPaise: calc.discountPaise,
        estimatedAmountPaise: calc.totalPaise,
        sortOrder: idx,
        status: 'Proposed',
        createdAt: ts,
        updatedAt: ts,
      };
    });
    const total = builtItems.reduce((s, i) => s + i.estimatedAmountPaise, 0);
    await db.transaction('rw', [db.treatmentPlans, db.treatmentPlanItems], async () => {
      await db.treatmentPlans.add({
        id: planId,
        referenceNumber: ref,
        branchId: data.patients.find((p) => p.id === pid)?.branchId || 'br-erode',
        patientId: pid,
        dentistId: did,
        title,
        description: 'Manually entered demonstration treatment plan.',
        startDate: todayISO(),
        estimatedTotalPaise: total,
        status: 'Proposed',
        createdAt: ts,
        updatedAt: ts,
      });
      await db.treatmentPlanItems.bulkAdd(builtItems);
    });
    await logActivity('Treatment Plans', 'Create', `Created treatment plan ${title}`, ref);
    toast.success(`Created treatment plan ${ref}.`);
    setOpen(false);
  };

  const generateEstimateFromPlan = async (planId: string) => {
    if (!data) return;
    const plan = data.plans.find((p) => p.id === planId);
    if (!plan) return;
    const items = data.items.filter((i) => i.planId === planId);
    const ref = await nextReference('estimate', 'EST', true);
    const ts = nowISO();
    const estItems = items.map((it) => ({
      id: generateId(),
      planItemId: it.id,
      procedureId: it.procedureId,
      description: it.procedureName,
      toothNumber: it.toothNumber,
      quantity: it.quantity,
      unitPricePaise: it.unitPricePaise,
      discountPaise: it.discountPaise,
      taxRatePercent: 0,
      lineTotalPaise: it.estimatedAmountPaise,
      accepted: true,
      invoiced: false,
    }));
    const subtotal = estItems.reduce((s, i) => s + i.unitPricePaise * i.quantity, 0);
    const discount = estItems.reduce((s, i) => s + i.discountPaise, 0);
    await db.estimates.add({
      id: generateId(),
      referenceNumber: ref,
      branchId: plan.branchId,
      patientId: plan.patientId,
      dentistId: plan.dentistId,
      planId: plan.id,
      validUntil: todayISO(),
      items: estItems,
      subtotalPaise: subtotal,
      discountPaise: discount,
      taxPaise: 0,
      totalPaise: subtotal - discount,
      notes: `Generated from ${plan.referenceNumber}. Demo only.`,
      status: 'Accepted — Demo',
      createdAt: ts,
      updatedAt: ts,
    });
    toast.success(`Created Estimate ${ref} from ${plan.referenceNumber}.`);
  };

  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'referenceNumber', header: 'Plan ID', cell: ({ row }) => <span className="font-mono text-xs font-semibold text-primary">{row.original.referenceNumber}</span> },
    { accessorKey: 'patientName', header: 'Patient' },
    { accessorKey: 'title', header: 'Plan Title', cell: ({ row }) => <span className="text-xs font-medium">{row.original.title}</span> },
    { accessorKey: 'itemCount', header: 'Items', cell: ({ row }) => <span className="tabular-nums text-xs">{row.original.itemCount}</span> },
    { accessorKey: 'estimatedTotalPaise', header: 'Est. Amount', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold">{formatINR(row.original.estimatedTotalPaise)}</span> },
    {
      accessorKey: 'progress',
      header: 'Progress',
      cell: ({ row }) => (
        <div className="flex items-center gap-2 min-w-[90px]">
          <div className="h-1.5 flex-1 rounded-full bg-border overflow-hidden">
            <div className="h-full bg-primary rounded-full" style={{ width: `${row.original.progress}%` }} />
          </div>
          <span className="text-[11px] tabular-nums">{row.original.progress}%</span>
        </div>
      ),
    },
    { accessorKey: 'startDate', header: 'Start Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDateDisplay(row.original.startDate)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Estimate',
      cell: ({ row }) => (
        <Button variant="outline" size="xs" onClick={(e) => { e.stopPropagation(); generateEstimateFromPlan(row.original.id); }}>
          <Calculator className="h-3 w-3" /> Estimate
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Treatment Plan Management"
        description="Manually entered multi-item dental treatment plans with progress tracking and estimate generation."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New Treatment Plan</Button>}
      />
      <DataTable data={rows as Record<string, unknown>[]} columns={columns as ColumnDef<Record<string, unknown>, unknown>[]} searchPlaceholder="Search plan ID, patient, title..." exportTitle="Treatment Plans — Demo" exportFilename="poeage-dental-treatment-plans" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="lg">
          <DialogHeader><DialogTitle>Create Treatment Plan (Manual Entry)</DialogTitle></DialogHeader>
          <DialogBody className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div><Label>Patient</Label><NativeSelect value={patientId} onChange={(e) => setPatientId(e.target.value)}>{(data?.patients || []).slice(0, 100).map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}</NativeSelect></div>
              <div><Label>Dentist</Label><NativeSelect value={dentistId} onChange={(e) => setDentistId(e.target.value)}>{(data?.dentists || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</NativeSelect></div>
              <div className="sm:col-span-2"><Label>Plan Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between"><Label className="mb-0">Treatment Items</Label><Button size="xs" variant="outline" onClick={() => setDraftItems([...draftItems, { procedureId: '', toothNumber: '', discountRupees: 0 }])}><Plus className="h-3 w-3" /> Add Item</Button></div>
              {draftItems.map((di, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_90px_100px_36px] gap-2 items-center">
                  <NativeSelect value={di.procedureId} onChange={(e) => { const n = [...draftItems]; n[idx].procedureId = e.target.value; setDraftItems(n); }}>
                    {(data?.procedures || []).map((p) => <option key={p.id} value={p.id}>{p.name} ({formatINR(p.pricePaise)})</option>)}
                  </NativeSelect>
                  <Input placeholder="FDI" value={di.toothNumber} onChange={(e) => { const n = [...draftItems]; n[idx].toothNumber = e.target.value; setDraftItems(n); }} />
                  <Input type="number" placeholder="Disc ₹" value={di.discountRupees} onChange={(e) => { const n = [...draftItems]; n[idx].discountRupees = Number(e.target.value); setDraftItems(n); }} />
                  <Button variant="ghost" size="icon" disabled={draftItems.length === 1} onClick={() => setDraftItems(draftItems.filter((_, i) => i !== idx))}><Trash2 className="h-3.5 w-3.5 text-danger" /></Button>
                </div>
              ))}
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSavePlan}>Save Treatment Plan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
