import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { calculateProfitability } from '@/domain/calculations';
import { formatDate, formatINR, formatPercent } from '@/lib/utils';
import { exportReportExcel, exportReportPdf } from '@/lib/exporters';
import { PageHeader, KpiCard } from '@/components/ui/Primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { BarChart3, BadgeIndianRupee, TrendingUp, Wallet } from 'lucide-react';

export function ReportViewPage({ reportKey }: { reportKey: string }) {
  const { selectedBranchId } = useAppStore();
  const byBranch = <T extends { branchId: string }>(rows: T[]) =>
    selectedBranchId === 'all' ? rows : rows.filter((r) => r.branchId === selectedBranchId);

  const invoices = byBranch(useLiveQuery(() => db.invoices.toArray(), []) ?? []);
  const expenses = byBranch(useLiveQuery(() => db.expenses.toArray(), []) ?? []);
  const leads = byBranch(useLiveQuery(() => db.leads.toArray(), []) ?? []);
  const stock = byBranch(useLiveQuery(() => db.vehicleStock.toArray(), []) ?? []);
  const bookings = byBranch(useLiveQuery(() => db.bookings.toArray(), []) ?? []);
  const deliveries = byBranch(useLiveQuery(() => db.deliveries.toArray(), []) ?? []);
  const financeRequests = byBranch(useLiveQuery(() => db.financeRequests.toArray(), []) ?? []);
  const exchanges = byBranch(useLiveQuery(() => db.exchangeEnquiries.toArray(), []) ?? []);
  const warranties = byBranch(useLiveQuery(() => db.warranties.toArray(), []) ?? []);
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];

  const profit = useMemo(() => calculateProfitability(invoices, expenses), [invoices, expenses]);

  const config = useMemo(() => {
    switch (reportKey) {
      case 'leads':
        return {
          title: 'Lead Conversion Reports',
          headers: ['Lead Ref', 'Customer', 'Source', 'Stage', 'Priority', 'Est. Value'],
          rows: leads.map((l) => ({
            id: l.id, c1: l.leadRef, c2: l.customerName, c3: l.source, c4: l.stage, c5: l.priority, c6: formatINR(l.estimatedValuePaise),
          })),
        };
      case 'inventory':
        return {
          title: 'Vehicle Inventory Reports',
          headers: ['Stock #', 'Demo VIN', 'Colour', 'Received', 'Cost', 'Status'],
          rows: stock.map((s) => ({
            id: s.id, c1: s.stockNumber, c2: s.demoVin, c3: s.colour, c4: formatDate(s.receivingDate), c5: formatINR(s.acquisitionCostPaise), c6: s.status,
          })),
        };
      case 'bookings':
        return {
          title: 'Vehicle Booking Reports',
          headers: ['Booking #', 'Customer', 'Date', 'Advance', 'On-Road', 'Status'],
          rows: bookings.map((b) => ({
            id: b.id, c1: b.bookingNumber, c2: b.customerName, c3: formatDate(b.bookingDate), c4: formatINR(b.advancePaidPaise), c5: formatINR(b.agreedOnRoadPaise), c6: b.status,
          })),
        };
      case 'finance':
        return {
          title: 'Finance Coordination Reports',
          headers: ['Request #', 'Customer', 'Loan Amount', 'Rate %', 'EMI (Est.)', 'Status'],
          rows: financeRequests.map((f) => ({
            id: f.id, c1: f.requestRef, c2: f.customerName, c3: formatINR(f.loanAmountPaise), c4: `${f.interestRatePct}%`, c5: formatINR(f.estimatedEmiPaise), c6: f.status,
          })),
        };
      case 'exchange':
        return {
          title: 'Vehicle Exchange Reports',
          headers: ['Exchange #', 'Customer', 'Vehicle', 'Year', 'Expected', 'Status'],
          rows: exchanges.map((e) => ({
            id: e.id, c1: e.exchangeRef, c2: e.customerName, c3: `${e.existingBrand} ${e.existingModel}`, c4: String(e.year), c5: formatINR(e.expectedValuePaise), c6: e.status,
          })),
        };
      case 'delivery':
        return {
          title: 'Delivery Performance Reports',
          headers: ['Delivery #', 'Customer', 'Demo VIN', 'Scheduled', 'Bay', 'Status'],
          rows: deliveries.map((d) => ({
            id: d.id, c1: d.deliveryRef, c2: d.customerName, c3: d.demoVin, c4: formatDate(d.scheduledDate), c5: d.deliveryBay, c6: d.status,
          })),
        };
      case 'after-sales':
        return {
          title: 'After-Sales & Warranty Reports',
          headers: ['Warranty #', 'Customer', 'Demo VIN', 'Start', 'End', 'Status'],
          rows: warranties.map((w) => ({
            id: w.id, c1: w.warrantyRef, c2: w.customerName, c3: w.demoVin, c4: formatDate(w.startDate), c5: formatDate(w.endDate), c6: w.status,
          })),
        };
      case 'staff':
        return {
          title: 'Sales Consultant Performance',
          headers: ['Consultant', 'Leads', 'Bookings', 'Delivered', 'Target', 'Status'],
          rows: staff.filter((s) => s.role === 'sales_consultant').map((c) => {
            const cl = leads.filter((l) => l.consultantId === c.id);
            const cb = bookings.filter((b) => b.consultantId === c.id && b.status !== 'Cancelled');
            const cd = deliveries.filter((d) => d.consultantId === c.id && d.status === 'Delivered');
            return {
              id: c.id, c1: c.name, c2: String(cl.length), c3: String(cb.length), c4: String(cd.length), c5: String(c.monthlyUnitTarget || 6), c6: cb.length >= (c.monthlyUnitTarget || 6) ? 'Active' : 'Warm',
            };
          }),
        };
      case 'branch':
        return {
          title: 'Branch Performance Comparison',
          headers: ['Branch', 'City', 'Invoices', 'Net Revenue', 'Available Stock', 'Status'],
          rows: branches.map((b) => {
            const bi = invoices.filter((i) => i.branchId === b.id && i.status !== 'Reversed');
            const bs = stock.filter((s) => s.branchId === b.id && s.status === 'Available');
            return {
              id: b.id, c1: b.shortName, c2: b.city, c3: String(bi.length), c4: formatINR(bi.reduce((s, i) => s + i.netSalesPaise, 0)), c5: String(bs.length), c6: 'Active',
            };
          }),
        };
      case 'profitability':
      case 'sales':
      default:
        return {
          title: reportKey === 'profitability' ? 'Profitability Analysis Report' : 'Sales Reports',
          headers: ['Invoice #', 'Customer', 'Date', 'Net Sales', 'Gross Profit Est.', 'Status'],
          rows: invoices.map((i) => ({
            id: i.id,
            c1: i.invoiceNumber,
            c2: i.customerName,
            c3: formatDate(i.invoiceDate),
            c4: formatINR(i.netSalesPaise),
            c5: formatINR(i.netSalesPaise - i.acquisitionCostPaise),
            c6: i.status,
          })),
        };
    }
  }, [reportKey, leads, stock, bookings, financeRequests, exchanges, deliveries, warranties, staff, branches, invoices]);

  const exportPdf = async () => {
    await exportReportPdf({
      title: config.title,
      headers: config.headers,
      rows: config.rows.map((r) => [r.c1, r.c2, r.c3, r.c4, r.c5, r.c6]),
      filename: `poeage-${reportKey}-report.pdf`,
      disclaimer: 'DEMONSTRATION REPORT — FICTIONAL LOCAL DATA',
    });
    toast.success('PDF report exported.');
  };

  const exportXlsx = async () => {
    await exportReportExcel({
      sheetName: config.title,
      headers: config.headers,
      rows: config.rows.map((r) => [r.c1, r.c2, r.c3, r.c4, r.c5, r.c6]),
      filename: `poeage-${reportKey}-report.xlsx`,
    });
    toast.success('Excel report exported.');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={config.title}
        subtitle="Filtered demonstration analytics matching on-screen totals with PDF, Excel & CSV exports"
        actions={
          <>
            <button type="button" onClick={exportXlsx} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-border bg-card hover:bg-surface text-[12.5px] font-medium">
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> Excel
            </button>
            <button type="button" onClick={exportPdf} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md bg-primary text-primary-foreground hover:bg-primary-hover text-[12.5px] font-medium">
              <Download className="h-3.5 w-3.5" /> PDF
            </button>
          </>
        }
      />

      {(reportKey === 'profitability' || reportKey === 'sales') && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <KpiCard label="Net Sales (Excl. Tax)" value={formatINR(profit.netRevenueExclTaxPaise, { compact: true })} icon={BadgeIndianRupee} accent="primary" />
          <KpiCard label="Gross Profit Est." value={formatINR(profit.grossProfitPaise, { compact: true })} sub={`${formatPercent(profit.grossMarginPct)} margin`} icon={TrendingUp} accent="success" />
          <KpiCard label="Operating Expenses" value={formatINR(profit.operatingExpensesPaise, { compact: true })} icon={Wallet} accent="warning" />
          <KpiCard label="Operating Result" value={formatINR(profit.operatingResultPaise, { compact: true })} icon={BarChart3} accent={profit.operatingResultPaise >= 0 ? 'success' : 'danger'} />
        </div>
      )}

      <DataTable
        data={config.rows}
        exportFilename={`poeage-${reportKey}-report`}
        columns={[
          { key: 'c1', header: config.headers[0], render: (r) => <span className="font-code text-[12px] font-medium">{r.c1}</span> },
          { key: 'c2', header: config.headers[1] },
          { key: 'c3', header: config.headers[2] },
          { key: 'c4', header: config.headers[3] },
          { key: 'c5', header: config.headers[4] },
          { key: 'c6', header: config.headers[5], render: (r) => <StatusBadge status={r.c6} /> },
        ]}
      />
    </div>
  );
}
