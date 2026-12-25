import { useLiveQuery } from 'dexie-react-hooks';
import { FileDown, FileSpreadsheet, Download } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { aggregatePerformance } from '@/domain/campaignAnalytics';
import { calculateClientProfitability } from '@/domain/finance';
import { formatCompactNumber, formatINRFromPaise, formatPercent } from '@/utils/format';
import { exportTableToExcel, exportTableToPDF } from '@/utils/export';
import { downloadCSV, toCSV } from '@/utils/csv';
import { PageHeader } from '@/components/common/PageHeader';

export function ReportsPage() {
  const data = useLiveQuery(async () => {
    const [clients, campaigns, snapshots, invoices, payments, timesheets, expenses, deliverables, leads] =
      await Promise.all([
        db.clients.toArray(),
        db.campaigns.toArray(),
        db.performanceSnapshots.where('reportingLevel').equals('campaign').toArray(),
        db.invoices.toArray(),
        db.clientPayments.toArray(),
        db.timesheets.toArray(),
        db.agencyExpenses.toArray(),
        db.creativeDeliverables.toArray(),
        db.leads.toArray(),
      ]);
    return { clients, campaigns, snapshots, invoices, payments, timesheets, expenses, deliverables, leads };
  }, []);

  if (!data) return <div className="h-40 rounded-xl bg-card animate-pulse" />;

  const perf = aggregatePerformance(data.snapshots, 'campaign');

  const exportProfitability = async (format: 'pdf' | 'xlsx' | 'csv') => {
    const headers = ['Client', 'Service Revenue (INR)', 'Ad Fund Deposits (INR)', 'Labour Cost (INR)', 'Contribution (INR)'];
    const rows = data.clients.map((c) => {
      const p = calculateClientProfitability(c.id, data.invoices, data.payments, data.timesheets, data.expenses);
      return [
        c.businessName,
        Math.round(p.agencyServiceRevenuePaise / 100),
        Math.round(p.clientAdFundDepositsPaise / 100),
        Math.round(p.approvedLabourCostPaise / 100),
        Math.round(p.serviceGrossContributionPaise / 100),
      ];
    });
    if (format === 'pdf') {
      exportTableToPDF({ title: 'Client Profitability Report', headers, rows, filename: 'poeage-profitability-report' });
    } else if (format === 'xlsx') {
      await exportTableToExcel({ sheetName: 'Profitability', headers, rows, filename: 'poeage-profitability-report' });
    } else {
      const objs = rows.map((r) => ({ client: r[0], revenue: r[1], adFunds: r[2], labour: r[3], contribution: r[4] }));
      downloadCSV(
        'poeage-profitability-report',
        toCSV(objs, [
          { key: 'client', header: headers[0] },
          { key: 'revenue', header: headers[1] },
          { key: 'adFunds', header: headers[2] },
          { key: 'labour', header: headers[3] },
          { key: 'contribution', header: headers[4] },
        ]),
      );
    }
    toast.success(`Exported ${format.toUpperCase()} report`);
  };

  const cards = [
    { title: 'Campaign Performance Summary', metric: `${formatCompactNumber(perf.impressions)} impr. • CTR ${formatPercent(perf.ctr)}`, desc: 'Aggregated strictly at campaign reporting level.' },
    { title: 'Agency Sales Pipeline', metric: `${data.leads.length} leads`, desc: 'Business development enquiries & won rate.' },
    { title: 'Original Creative Output', metric: `${data.deliverables.length} deliverables`, desc: 'Posters, reels, carousels & captions tracked separately from placements.' },
    { title: 'Client Profitability', metric: `${data.clients.length} accounts`, desc: 'Service revenue minus labour & direct costs (excl. ad funds).' },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Analytics Centre"
        description="Export live filtered datasets to PDF, Excel (.xlsx) and CSV with formula-injection protection."
        badge="Demo Analytics"
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((c) => (
          <div key={c.title} className="rounded-xl border border-border bg-card p-5 space-y-3 shadow-sm">
            <div>
              <h3 className="font-heading text-lg font-bold">{c.title}</h3>
              <p className="text-[12px] text-muted-foreground mt-0.5">{c.desc}</p>
            </div>
            <div className="font-metric text-xl font-bold text-primary">{c.metric}</div>
            <div className="flex items-center gap-2 pt-2 border-t border-border">
              <button type="button" onClick={() => void exportProfitability('pdf')} className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-[12px] hover:bg-secondary">
                <FileDown className="h-3.5 w-3.5 text-rose-600" /> PDF
              </button>
              <button type="button" onClick={() => void exportProfitability('xlsx')} className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-[12px] hover:bg-secondary">
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> Excel
              </button>
              <button type="button" onClick={() => void exportProfitability('csv')} className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-[12px] hover:bg-secondary">
                <Download className="h-3.5 w-3.5 text-primary" /> CSV
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-border bg-card p-4 text-[12.5px] text-muted-foreground">
        <strong>Ad Spend Separation Note:</strong> Total recorded client media spend ({formatINRFromPaise(perf.spendPaise)}) is reported separately from agency service fee revenue.
      </div>
    </div>
  );
}
