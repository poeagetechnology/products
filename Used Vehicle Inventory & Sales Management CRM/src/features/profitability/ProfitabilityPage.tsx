import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { calculateInvoiceProfitability, calculateConsignmentSettlement } from '@/domain/costing/profitabilityEngine';
import { DataTable } from '@/components/tables/DataTable';
import { Card, DemoNotice, KpiCard, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatCurrency, formatDate } from '@/utils/format';
import { TrendingUp, IndianRupee, Handshake, ShieldCheck } from 'lucide-react';
import type { SalesInvoice } from '@/types/models';

export function ProfitabilityPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const consignments = useLiveQuery(() => db.consignments.toArray(), []) || [];

  const ownedInvoices = useMemo(
    () => invoices.filter((i) => i.ownershipClassSnapshot === 'Dealership-Owned'),
    [invoices]
  );

  const totals = useMemo(() => {
    let revenue = 0;
    let costBasis = 0;
    let grossProfit = 0;
    let tradingContrib = 0;
    ownedInvoices.forEach((inv) => {
      const p = calculateInvoiceProfitability(inv);
      revenue += p.netRevenue;
      costBasis += p.costBasis;
      grossProfit += p.grossProfit;
      tradingContrib += p.tradingContribution;
    });

    const consignmentCommission = consignments
      .filter((c) => c.status === 'Sold' || c.status === 'Settlement Pending' || c.status === 'Settled')
      .reduce((s, c) => s + calculateConsignmentSettlement(c, c.approvedListingPrice).dealerCommissionRevenue, 0);

    return { revenue, costBasis, grossProfit, tradingContrib, consignmentCommission };
  }, [ownedInvoices, consignments]);

  const columns = useMemo<ColumnDef<SalesInvoice, any>[]>(
    () => [
      { accessorKey: 'invoiceNumber', header: 'Invoice', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
      { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
      { accessorKey: 'vehicleLabel', header: 'Vehicle' },
      { accessorKey: 'invoiceDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
      {
        id: 'netRev',
        header: 'Net Revenue',
        accessorFn: (r) => calculateInvoiceProfitability(r).netRevenue,
        cell: ({ getValue }) => <span className="tabular-nums">{formatCurrency(getValue())}</span>,
      },
      {
        id: 'costBasis',
        header: 'Cost Basis',
        accessorFn: (r) => calculateInvoiceProfitability(r).costBasis,
        cell: ({ getValue }) => <span className="tabular-nums">{formatCurrency(getValue())}</span>,
      },
      {
        id: 'grossProfit',
        header: 'Gross Profit',
        accessorFn: (r) => calculateInvoiceProfitability(r).grossProfit,
        cell: ({ getValue }) => {
          const val = getValue() as number;
          return <span className={`tabular-nums font-semibold ${val >= 0 ? 'text-[#16834D] dark:text-[#5FD195]' : 'text-[#C84242]'}`}>{formatCurrency(val)}</span>;
        },
      },
      {
        id: 'margin',
        header: 'Margin %',
        accessorFn: (r) => calculateInvoiceProfitability(r).grossMarginPct,
        cell: ({ getValue }) => <span className="tabular-nums">{(getValue() as number).toFixed(1)}%</span>,
      },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    []
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vehicle-Level Profitability Engine"
        description="Realised dealership-owned profit computed from immutable invoice cost snapshots. Consignment commission revenue is accounted separately."
      />

      <DemoNotice text="Managerial demonstration summary based on fictional transaction snapshots. Unsold inventory appreciation is never counted as realised income." />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Realised Net Revenue" value={formatCurrency(totals.revenue, true)} sublabel={`${ownedInvoices.length} owned units sold`} icon={<IndianRupee className="h-4 w-4" />} accentColor="#087E79" />
        <KpiCard label="Final Cost Basis" value={formatCurrency(totals.costBasis, true)} sublabel="Acquisition + capitalised refurb" icon={<ShieldCheck className="h-4 w-4" />} accentColor="#3268A8" />
        <KpiCard label="Realised Gross Profit" value={formatCurrency(totals.grossProfit, true)} sublabel={totals.revenue > 0 ? `${((totals.grossProfit / totals.revenue) * 100).toFixed(1)}% blended margin` : '—'} icon={<TrendingUp className="h-4 w-4" />} accentColor="#16834D" />
        <KpiCard label="Consignment Commission" value={formatCurrency(totals.consignmentCommission, true)} sublabel="Separate agency revenue" icon={<Handshake className="h-4 w-4" />} accentColor="#B77745" />
      </div>

      <DataTable
        data={ownedInvoices}
        columns={columns}
        searchPlaceholder="Search invoice, stock ref, vehicle…"
        exportFilename="poeage-vehicle-profitability"
        exportTitle="Vehicle-Level Realised Profitability"
        exportColumns={[
          { header: 'Invoice', accessor: (r) => r.invoiceNumber },
          { header: 'Stock Ref', accessor: (r) => r.stockRef },
          { header: 'Vehicle', accessor: (r) => r.vehicleLabel },
          { header: 'Net Revenue', accessor: (r) => calculateInvoiceProfitability(r).netRevenue },
          { header: 'Cost Basis', accessor: (r) => calculateInvoiceProfitability(r).costBasis },
          { header: 'Gross Profit', accessor: (r) => calculateInvoiceProfitability(r).grossProfit },
          { header: 'Margin %', accessor: (r) => calculateInvoiceProfitability(r).grossMarginPct.toFixed(1) },
        ]}
      />

      <Card className="p-4">
        <h3 className="text-sm font-heading font-bold mb-2">Formula Basis (No Double-Counting)</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-muted-foreground">
          <div className="p-3 rounded-md bg-surface-secondary/50">
            <strong className="text-foreground block mb-1">Cost Basis</strong>
            Purchase Price + Brokerage + Capitalised Acquisition &amp; Actual Refurbishment Expenses
          </div>
          <div className="p-3 rounded-md bg-surface-secondary/50">
            <strong className="text-foreground block mb-1">Gross Profit</strong>
            Net Selling Revenue (excl. demo tax) − Cost Basis
          </div>
          <div className="p-3 rounded-md bg-surface-secondary/50">
            <strong className="text-foreground block mb-1">Trading Contribution</strong>
            Gross Profit − Eligible Direct Selling Expenses
          </div>
        </div>
      </Card>
    </div>
  );
}
