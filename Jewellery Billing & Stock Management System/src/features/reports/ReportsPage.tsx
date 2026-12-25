import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { formatINR, formatGrams, formatDate, formatPercent } from '@/utils/format';
import { PageHeader, Card, CardHeader, CardTitle, CardContent, StatCard, Badge } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';

export type ReportKind =
  | 'sales'
  | 'inventory'
  | 'purchases'
  | 'profitability'
  | 'customers'
  | 'exchange'
  | 'workshop'
  | 'branches';

export const ReportsPage: React.FC<{ kind: ReportKind }> = ({ kind }) => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const invoices = useLiveQuery(() => db.salesInvoices.toArray(), [], []);
  const items = useLiveQuery(() => db.jewelleryItems.toArray(), [], []);
  const purchases = useLiveQuery(() => db.purchaseInvoices.toArray(), [], []);
  const exchanges = useLiveQuery(() => db.goldExchanges.toArray(), [], []);
  const jobs = useLiveQuery(() => db.jobWorkOrders.toArray(), [], []);
  const expenses = useLiveQuery(() => db.expenses.toArray(), [], []);
  const branches = useLiveQuery(() => db.branches.toArray(), [], []);

  const scopedInv = useMemo(
    () => invoices.filter((i) => (branchId === 'ALL' || i.branchId === branchId) && i.invoiceStatus !== 'VOIDED'),
    [invoices, branchId]
  );
  const scopedItems = useMemo(
    () => items.filter((i) => branchId === 'ALL' || i.branchId === branchId),
    [items, branchId]
  );
  const scopedExp = useMemo(
    () => expenses.filter((e) => branchId === 'ALL' || e.branchId === branchId),
    [expenses, branchId]
  );

  const profitStats = useMemo(() => {
    const netSales = scopedInv.reduce((s, i) => s + i.taxableAmountPaise, 0);
    const cogs = scopedInv.reduce((s, i) => s + i.totalAcquisitionCostPaise, 0);
    const grossProfit = netSales - cogs;
    const opExp = scopedExp.reduce((s, e) => s + e.amountPaise, 0);
    const marginPct = netSales > 0 ? (grossProfit / netSales) * 100 : 0;
    return { netSales, cogs, grossProfit, opExp, opResult: grossProfit - opExp, marginPct };
  }, [scopedInv, scopedExp]);

  const titles: Record<ReportKind, { title: string; subtitle: string }> = {
    sales: { title: 'Sales Reports', subtitle: 'Managerial demonstration sales summary derived from finalised invoices.' },
    inventory: { title: 'Inventory Valuation Report', subtitle: 'Acquisition-cost valuation separated by metal and stock status.' },
    purchases: { title: 'Purchase Reports', subtitle: 'Supplier procurement summary and outstanding payables.' },
    profitability: { title: 'Profitability Report', subtitle: 'Uses historical acquisition-cost snapshots — not current gold rates.' },
    customers: { title: 'Customer Reports', subtitle: 'Repeat customer purchase volume and outstanding balances.' },
    exchange: { title: 'Old Gold Exchange Report', subtitle: 'Valuation weights, approved credits, and remaining unused balances.' },
    workshop: { title: 'Workshop Reports', subtitle: 'Goldsmith metal issue, finished recovery, and variance monitoring.' },
    branches: { title: 'Branch Performance Report', subtitle: 'Consolidated multi-branch revenue, inventory, and invoice comparison.' },
  };

  if (kind === 'profitability') {
    return (
      <div className="space-y-5">
        <PageHeader title={titles[kind].title} subtitle={titles[kind].subtitle} badge={<Badge tone="gold">Managerial Demo Summary</Badge>} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard label="Net Sales (Excl. Tax)" value={formatINR(profitStats.netSales)} tone="primary" />
          <StatCard label="Acquisition Cost (COGS)" value={formatINR(profitStats.cogs)} tone="default" />
          <StatCard label="Gross Profit Estimate" value={formatINR(profitStats.grossProfit)} sublabel={`Margin: ${formatPercent(profitStats.marginPct)}`} tone="success" />
          <StatCard label="Operating Expenses" value={formatINR(profitStats.opExp)} tone="warning" />
          <StatCard label="Demo Operating Result" value={formatINR(profitStats.opResult)} tone={profitStats.opResult >= 0 ? 'gold' : 'danger'} />
        </div>
        <DataTable
          data={scopedInv}
          columns={[
            { header: 'Invoice #', accessorKey: 'invoiceNumber' },
            { header: 'Date', accessorKey: 'billingDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
            { header: 'Net Sales', accessorKey: 'taxableAmountPaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>())}</span> },
            { header: 'Acq. Cost', accessorKey: 'totalAcquisitionCostPaise', cell: ({ getValue }) => <span className="tabular-nums text-muted-foreground">{formatINR(getValue<number>())}</span> },
            { header: 'Gross Profit', id: 'gp', cell: ({ row }) => <span className="font-semibold tabular-nums text-[var(--poeage-success)]">{formatINR(row.original.taxableAmountPaise - row.original.totalAcquisitionCostPaise)}</span> },
          ]}
          exportTitle="Profitability Report"
          exportHeaders={['Invoice #', 'Date', 'Net Sales (₹)', 'COGS (₹)', 'Gross Profit (₹)']}
          exportRowMapper={(i) => [i.invoiceNumber, formatDate(i.billingDate), (i.taxableAmountPaise / 100).toFixed(2), (i.totalAcquisitionCostPaise / 100).toFixed(2), ((i.taxableAmountPaise - i.totalAcquisitionCostPaise) / 100).toFixed(2)]}
        />
      </div>
    );
  }

  if (kind === 'branches') {
    const branchRows = branches.map((b) => {
      const bInvs = invoices.filter((i) => i.branchId === b.id && i.invoiceStatus !== 'VOIDED');
      const bItems = items.filter((i) => i.branchId === b.id && i.status === 'AVAILABLE');
      return {
        id: b.id,
        name: b.name,
        city: b.city,
        invoiceCount: bInvs.length,
        revenue: bInvs.reduce((s, i) => s + i.taxableAmountPaise, 0),
        goldNetMg: bItems.filter((i) => i.metal === 'GOLD').reduce((s, i) => s + i.netWeightMg, 0),
        stockValue: bItems.reduce((s, i) => s + i.acquisitionCostPaise, 0),
      };
    });
    return (
      <div className="space-y-5">
        <PageHeader title={titles[kind].title} subtitle={titles[kind].subtitle} />
        <DataTable
          data={branchRows}
          columns={[
            { header: 'Branch', accessorKey: 'name' },
            { header: 'City', accessorKey: 'city' },
            { header: 'Invoices', accessorKey: 'invoiceCount' },
            { header: 'Net Sales', accessorKey: 'revenue', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span> },
            { header: 'Gold Avail.', accessorKey: 'goldNetMg', cell: ({ getValue }) => <span className="tabular-nums">{formatGrams(getValue<number>())}</span> },
            { header: 'Stock Acq. Value', accessorKey: 'stockValue', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>(), false)}</span> },
          ]}
          exportTitle="Branch Performance"
          exportHeaders={['Branch', 'City', 'Invoices', 'Net Sales (₹)', 'Gold Avail (g)']}
          exportRowMapper={(r) => [r.name, r.city, r.invoiceCount, (r.revenue / 100).toFixed(2), formatGrams(r.goldNetMg, false)]}
        />
      </div>
    );
  }

  if (kind === 'inventory') {
    const avail = scopedItems.filter((i) => i.status === 'AVAILABLE');
    const goldMg = avail.filter((i) => i.metal === 'GOLD').reduce((s, i) => s + i.netWeightMg, 0);
    const silverMg = avail.filter((i) => i.metal === 'SILVER').reduce((s, i) => s + i.netWeightMg, 0);
    const acq = avail.reduce((s, i) => s + i.acquisitionCostPaise, 0);
    return (
      <div className="space-y-5">
        <PageHeader title={titles[kind].title} subtitle={titles[kind].subtitle} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label="Available Gold (Net)" value={formatGrams(goldMg)} tone="gold" />
          <StatCard label="Available Silver (Net)" value={formatGrams(silverMg)} tone="default" />
          <StatCard label="Acquisition Valuation" value={formatINR(acq, false)} tone="primary" />
        </div>
        <DataTable
          data={avail}
          columns={[
            { header: 'SKU', accessorKey: 'sku' },
            { header: 'Name', accessorKey: 'name' },
            { header: 'Metal', accessorKey: 'metal' },
            { header: 'Purity', accessorKey: 'purityLabel' },
            { header: 'Net (g)', accessorKey: 'netWeightMg', cell: ({ getValue }) => <span className="tabular-nums">{formatGrams(getValue<number>())}</span> },
            { header: 'Acq. Cost', accessorKey: 'acquisitionCostPaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>(), false)}</span> },
          ]}
          exportTitle="Inventory Valuation"
          exportHeaders={['SKU', 'Name', 'Metal', 'Purity', 'Net (g)', 'Acq Cost (₹)']}
          exportRowMapper={(i) => [i.sku, i.name, i.metal, i.purityLabel, formatGrams(i.netWeightMg, false), (i.acquisitionCostPaise / 100).toFixed(2)]}
        />
      </div>
    );
  }

  if (kind === 'purchases') {
    return (
      <div className="space-y-5">
        <PageHeader title={titles[kind].title} subtitle={titles[kind].subtitle} />
        <DataTable
          data={purchases}
          columns={[
            { header: 'Purchase #', accessorKey: 'purchaseNumber' },
            { header: 'Supplier', accessorKey: 'supplierName' },
            { header: 'Date', accessorKey: 'invoiceDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
            { header: 'Total', accessorKey: 'totalAmountPaise', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(getValue<number>())}</span> },
            { header: 'Outstanding', accessorKey: 'outstandingPaise', cell: ({ getValue }) => <span className="tabular-nums text-[var(--poeage-danger)]">{formatINR(getValue<number>())}</span> },
          ]}
          exportTitle="Purchase Report"
          exportHeaders={['Purchase #', 'Supplier', 'Date', 'Total (₹)', 'Outstanding (₹)']}
          exportRowMapper={(p) => [p.purchaseNumber, p.supplierName, formatDate(p.invoiceDate), (p.totalAmountPaise / 100).toFixed(2), (p.outstandingPaise / 100).toFixed(2)]}
        />
      </div>
    );
  }

  if (kind === 'exchange') {
    return (
      <div className="space-y-5">
        <PageHeader title={titles[kind].title} subtitle={titles[kind].subtitle} />
        <DataTable
          data={exchanges}
          columns={[
            { header: 'Exchange #', accessorKey: 'exchangeNumber' },
            { header: 'Customer', accessorKey: 'customerName' },
            { header: 'Net Wt', accessorKey: 'acceptedNetWeightMg', cell: ({ getValue }) => <span className="tabular-nums">{formatGrams(getValue<number>())}</span> },
            { header: 'Approved', accessorKey: 'approvedValuePaise', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(getValue<number>())}</span> },
            { header: 'Unused Credit', accessorKey: 'availableCreditPaise', cell: ({ getValue }) => <span className="tabular-nums text-[var(--poeage-success)]">{formatINR(getValue<number>())}</span> },
          ]}
          exportTitle="Old Gold Exchange Report"
          exportHeaders={['Exchange #', 'Customer', 'Net Wt (g)', 'Approved (₹)', 'Unused Credit (₹)']}
          exportRowMapper={(e) => [e.exchangeNumber, e.customerName, formatGrams(e.acceptedNetWeightMg, false), (e.approvedValuePaise / 100).toFixed(2), (e.availableCreditPaise / 100).toFixed(2)]}
        />
      </div>
    );
  }

  if (kind === 'workshop') {
    return (
      <div className="space-y-5">
        <PageHeader title={titles[kind].title} subtitle={titles[kind].subtitle} />
        <DataTable
          data={jobs}
          columns={[
            { header: 'Job #', accessorKey: 'jobNumber' },
            { header: 'Goldsmith', accessorKey: 'goldsmithName' },
            { header: 'Issued Fine', accessorKey: 'issuedFineWeightMg', cell: ({ getValue }) => <span className="tabular-nums">{formatGrams(getValue<number>())}</span> },
            { header: 'Status', accessorKey: 'status' },
          ]}
          exportTitle="Workshop Report"
          exportHeaders={['Job #', 'Goldsmith', 'Issued Fine (g)', 'Status']}
          exportRowMapper={(j) => [j.jobNumber, j.goldsmithName, formatGrams(j.issuedFineWeightMg, false), j.status]}
        />
      </div>
    );
  }

  // Default: sales or customers
  return (
    <div className="space-y-5">
      <PageHeader title={titles[kind].title} subtitle={titles[kind].subtitle} />
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-sm">Summary Metrics</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm tabular-nums">
          <div><div className="text-xs text-muted-foreground">Invoice Count</div><div className="text-xl font-bold">{scopedInv.length}</div></div>
          <div><div className="text-xs text-muted-foreground">Net Sales (Excl. Tax)</div><div className="text-xl font-bold text-primary">{formatINR(profitStats.netSales)}</div></div>
          <div><div className="text-xs text-muted-foreground">Gross Margin Estimate</div><div className="text-xl font-bold text-[var(--poeage-success)]">{formatPercent(profitStats.marginPct)}</div></div>
        </CardContent>
      </Card>
      <DataTable
        data={scopedInv}
        columns={[
          { header: 'Invoice #', accessorKey: 'invoiceNumber' },
          { header: 'Customer', accessorKey: 'customerName' },
          { header: 'Date', accessorKey: 'billingDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
          { header: 'Net Sales', accessorKey: 'taxableAmountPaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>())}</span> },
          { header: 'Tax', accessorKey: 'taxAmountPaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>())}</span> },
          { header: 'Total', accessorKey: 'invoiceTotalPaise', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(getValue<number>())}</span> },
        ]}
        exportTitle={titles[kind].title}
        exportHeaders={['Invoice #', 'Customer', 'Date', 'Net Sales (₹)', 'Total (₹)']}
        exportRowMapper={(i) => [i.invoiceNumber, i.customerName, formatDate(i.billingDate), (i.taxableAmountPaise / 100).toFixed(2), (i.invoiceTotalPaise / 100).toFixed(2)]}
      />
    </div>
  );
};
