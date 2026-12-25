import { useLiveQuery } from 'dexie-react-hooks';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { calculateInvoiceProfitability } from '@/domain/costing/profitabilityEngine';
import { getVehicleAgeingInfo } from '@/domain/inventory/ageingEngine';
import { exportToCsv, exportToExcel, exportToPdf } from '@/utils/export';
import { Button, Card, PageHeader } from '@/components/ui/Primitives';

export function ReportsCentrePage() {
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) || [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const acquisitions = useLiveQuery(() => db.acquisitions.toArray(), []) || [];
  const jobs = useLiveQuery(() => db.workshopJobs.toArray(), []) || [];
  const consignments = useLiveQuery(() => db.consignments.toArray(), []) || [];
  const transfers = useLiveQuery(() => db.ownershipTransfers.toArray(), []) || [];

  const reports = [
    {
      title: 'Owned Vehicle Inventory',
      category: 'Inventory',
      count: vehicles.filter((v) => v.ownershipClass === 'Dealership-Owned').length,
      fn: () => ({
        filename: 'owned-inventory-report',
        rows: vehicles.filter((v) => v.ownershipClass === 'Dealership-Owned'),
        cols: [
          { header: 'Stock Ref', accessor: (r: any) => r.stockRef },
          { header: 'Vehicle', accessor: (r: any) => `${r.brand} ${r.model} ${r.manufacturingYear}` },
          { header: 'Grade', accessor: (r: any) => r.conditionGrade },
          { header: 'Age (Days)', accessor: (r: any) => getVehicleAgeingInfo(r).physicalAge },
          { header: 'Asking Price', accessor: (r: any) => r.askingPrice },
          { header: 'Status', accessor: (r: any) => r.status },
        ],
      }),
    },
    {
      title: 'Vehicle Acquisition Register',
      category: 'Acquisition',
      count: acquisitions.length,
      fn: () => ({
        filename: 'acquisition-register',
        rows: acquisitions,
        cols: [
          { header: 'Ref', accessor: (r: any) => r.reference },
          { header: 'Seller', accessor: (r: any) => r.sellerName },
          { header: 'Agreed', accessor: (r: any) => r.agreedAmount },
          { header: 'Paid', accessor: (r: any) => r.amountPaid },
          { header: 'Source', accessor: (r: any) => r.source },
        ],
      }),
    },
    {
      title: 'Per-Vehicle Realised Profitability',
      category: 'Financial',
      count: invoices.filter((i) => i.ownershipClassSnapshot === 'Dealership-Owned').length,
      fn: () => ({
        filename: 'profitability-report',
        rows: invoices.filter((i) => i.ownershipClassSnapshot === 'Dealership-Owned'),
        cols: [
          { header: 'Invoice', accessor: (r: any) => r.invoiceNumber },
          { header: 'Stock Ref', accessor: (r: any) => r.stockRef },
          { header: 'Net Revenue', accessor: (r: any) => calculateInvoiceProfitability(r).netRevenue },
          { header: 'Cost Basis', accessor: (r: any) => calculateInvoiceProfitability(r).costBasis },
          { header: 'Gross Profit', accessor: (r: any) => calculateInvoiceProfitability(r).grossProfit },
        ],
      }),
    },
    {
      title: 'Refurbishment & Workshop Spending',
      category: 'Refurbishment',
      count: jobs.length,
      fn: () => ({
        filename: 'workshop-spending-report',
        rows: jobs,
        cols: [
          { header: 'Job Ref', accessor: (r: any) => r.reference },
          { header: 'Stock Ref', accessor: (r: any) => r.stockRef },
          { header: 'Workshop', accessor: (r: any) => r.workshopName },
          { header: 'Estimated', accessor: (r: any) => r.estimatedCost },
          { header: 'Actual', accessor: (r: any) => r.actualCost },
          { header: 'Status', accessor: (r: any) => r.status },
        ],
      }),
    },
    {
      title: 'Consignment Agreements',
      category: 'Consignment',
      count: consignments.length,
      fn: () => ({
        filename: 'consignment-report',
        rows: consignments,
        cols: [
          { header: 'Ref', accessor: (r: any) => r.reference },
          { header: 'Owner', accessor: (r: any) => r.ownerName },
          { header: 'Vehicle', accessor: (r: any) => r.vehicleLabel },
          { header: 'Listing Price', accessor: (r: any) => r.approvedListingPrice },
          { header: 'Status', accessor: (r: any) => r.status },
        ],
      }),
    },
    {
      title: 'Ownership Transfer Tracker',
      category: 'Documentation',
      count: transfers.length,
      fn: () => ({
        filename: 'ownership-transfers-report',
        rows: transfers,
        cols: [
          { header: 'Ref', accessor: (r: any) => r.reference },
          { header: 'Stock Ref', accessor: (r: any) => r.stockRef },
          { header: 'Buyer', accessor: (r: any) => r.buyerName },
          { header: 'Expected', accessor: (r: any) => r.expectedCompletionDate },
          { header: 'Status', accessor: (r: any) => r.status },
        ],
      }),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Report Centre"
        description="Export actual filtered local datasets directly to CSV, Excel (.xlsx), or branded PDF reports."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reports.map((rep) => (
          <Card key={rep.title} className="p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-wide text-primary">{rep.category}</div>
              <h3 className="font-heading font-bold text-sm mt-0.5">{rep.title}</h3>
              <p className="text-xs text-muted-foreground mt-1">{rep.count} live records in local database</p>
            </div>
            <div className="flex items-center gap-1.5 pt-2 border-t border-border">
              <Button size="xs" variant="outline" onClick={() => {
                const { filename, rows, cols } = rep.fn();
                exportToCsv(filename, cols, rows);
                toast.success(`${rep.title} exported to CSV`);
              }}><Download className="h-3 w-3" /> CSV</Button>
              <Button size="xs" variant="outline" onClick={async () => {
                const { filename, rows, cols } = rep.fn();
                await exportToExcel(filename, rep.title, cols, rows);
                toast.success(`${rep.title} exported to Excel`);
              }}>Excel</Button>
              <Button size="xs" variant="primary" onClick={async () => {
                const { filename, rows, cols } = rep.fn();
                await exportToPdf(filename, rep.title, `${rows.length} records`, cols, rows);
                toast.success(`${rep.title} exported to PDF`);
              }}>PDF</Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
