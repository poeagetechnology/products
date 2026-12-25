import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { FileDown, Plus, Rocket } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextRef, logActivity } from '@/database/repositories/core';
import { useAppStore } from '@/stores/appStore';
import type { Quotation } from '@/types/entities';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { exportBrandedPdf } from '@/utils/exportPdf';
import { formatCapacity, formatDate, formatINR, generateId, todayISO } from '@/utils/format';

export function QuotationsPage() {
  const navigate = useNavigate();
  const { currentRole } = useAppStore();
  const quotations = useLiveQuery(() => db.quotations.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c]));

  const handleDownloadPdf = (q: Quotation) => {
    const cus = cusMap.get(q.customerId);
    exportBrandedPdf({
      title: 'Solar Proposal & Quotation (Demo)',
      subtitle: `${q.systemCategory} — ${formatCapacity(q.proposedDcKwp, 'kWp')} DC / ${formatCapacity(q.proposedAcKw, 'kW')} AC`,
      refNumber: q.refNumber,
      meta: [
        { label: 'Customer', value: cus?.name || 'Customer' },
        { label: 'Proposal Date', value: formatDate(q.proposalDate) },
        { label: 'Valid Until', value: formatDate(q.validUntilDate) },
        { label: 'Revision', value: `Rev ${q.revision}` },
      ],
      columns: ['Item / Description', 'SKU', 'Qty', 'Unit Price', 'Line Total'],
      rows: q.items.map((it) => [it.description, it.sku, `${it.quantity} ${it.unit}`, formatINR(it.unitPricePaise), formatINR(it.lineTotalPaise)]),
      summaryLines: [
        { label: 'Subtotal', value: formatINR(q.subtotalPaise) },
        { label: 'Demo Tax', value: formatINR(q.taxPaise) },
        { label: 'Total Proposal Value', value: formatINR(q.totalPaise) },
      ],
      filename: `${q.refNumber}-proposal.pdf`,
    });
    toast.success(`Downloaded ${q.refNumber} PDF proposal.`);
  };

  const handleConvertToProject = async (q: Quotation) => {
    if (q.status === 'Converted') {
      toast.info('Already converted to a project.');
      return;
    }
    const cus = cusMap.get(q.customerId);
    const prjRef = await generateNextRef('project');
    const prjId = generateId();
    const now = new Date().toISOString();
    await db.transaction('rw', [db.installationProjects, db.quotations], async () => {
      await db.installationProjects.add({
        id: prjId,
        refNumber: prjRef,
        name: `${cus?.name || 'Solar'} — ${q.proposedDcKwp} kWp Project`,
        customerId: q.customerId,
        siteId: q.siteId,
        quotationId: q.id,
        branchId: q.branchId,
        systemCategory: q.systemCategory,
        plannedDcKwp: q.proposedDcKwp,
        plannedAcKw: q.proposedAcKw,
        plannedStartDate: todayISO(),
        targetCompletionDate: todayISO(),
        contractValuePaise: q.totalPaise,
        estimatedMaterialCostPaise: Math.round(q.totalPaise * 0.62),
        estimatedLabourCostPaise: Math.round(q.totalPaise * 0.12),
        estimatedOtherCostPaise: Math.round(q.totalPaise * 0.06),
        materialReadiness: 'Not Ready',
        documentationReadiness: 'Pending',
        progressPct: 10,
        status: 'Approved',
        milestones: [
          { id: generateId(), name: 'Customer requirements confirmed', weight: 20, status: 'Completed', dueDate: todayISO() },
          { id: generateId(), name: 'Documentation review', weight: 20, status: 'Pending', dueDate: todayISO() },
          { id: generateId(), name: 'Material allocation', weight: 25, status: 'Pending', dueDate: todayISO() },
          { id: generateId(), name: 'Installation progress', weight: 25, status: 'Pending', dueDate: todayISO() },
          { id: generateId(), name: 'Handover complete', weight: 10, status: 'Pending', dueDate: todayISO() },
        ],
        scope: q.scopeOfWork,
        createdAt: now,
        updatedAt: now,
      });
      await db.quotations.update(q.id, { status: 'Converted', updatedAt: now });
    });
    await logActivity({ role: currentRole, module: 'Projects', action: 'Created', recordRef: prjRef, description: `Converted quotation ${q.refNumber} to project ${prjRef}.`, linkPath: `/projects/${prjId}` });
    toast.success(`Project ${prjRef} created from ${q.refNumber}.`);
    navigate(`/projects/${prjId}`);
  };

  const rows = quotations.map((q) => ({ ...q, customerName: cusMap.get(q.customerId)?.name || '—' }));
  type Row = (typeof rows)[number];

  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: 'refNumber', header: 'Quotation #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer', cell: ({ row }) => <span className="font-medium">{row.original.customerName}</span> },
    { accessorKey: 'systemCategory', header: 'Category' },
    { accessorKey: 'proposedDcKwp', header: 'DC / AC', cell: ({ row }) => <span className="tabular-nums">{formatCapacity(row.original.proposedDcKwp, 'kWp', 1)} / {formatCapacity(row.original.proposedAcKw, 'kW', 0)}</span> },
    { accessorKey: 'totalPaise', header: 'Total Value', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.totalPaise)}</span> },
    { accessorKey: 'proposalDate', header: 'Date', cell: ({ row }) => formatDate(row.original.proposalDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={(e) => { e.stopPropagation(); handleDownloadPdf(row.original); }}>
            <FileDown className="h-3 w-3" /> PDF
          </Button>
          {row.original.status !== 'Converted' && (
            <Button variant="default" size="sm" className="h-7 text-xs" onClick={(e) => { e.stopPropagation(); handleConvertToProject(row.original); }}>
              <Rocket className="h-3 w-3" /> Project
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Proposals & Quotations"
        description="Manage solar proposals, export branded demonstration A4 PDFs, and convert approved quotes to installation projects."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Proposals & Quotations' }]}
        actions={<Button onClick={() => navigate('/solar-estimates/new')}><Plus className="h-4 w-4" /> New Proposal via Estimator</Button>}
      />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search quotation #, customer..." />
    </div>
  );
}
