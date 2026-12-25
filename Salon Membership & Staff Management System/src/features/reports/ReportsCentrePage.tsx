import React, { useState } from 'react';
import { FileBarChart, FileSpreadsheet, FileText, Download } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { downloadCSV, formatCurrency, formatDate } from '@/utils/format';
import { exportTableToExcel, exportTableToPDF } from '@/utils/exportDocs';
import { Button, Card, PageHeader, Tabs } from '@/components/ui/primitives';

interface ReportDef {
  id: string;
  title: string;
  category: 'Membership' | 'Customer' | 'Appointment' | 'Workforce' | 'Finance' | 'Inventory';
}

const REPORT_DEFS: ReportDef[] = [
  { id: 'r1', title: 'Active Membership Report', category: 'Membership' },
  { id: 'r2', title: 'New Enrollment Report', category: 'Membership' },
  { id: 'r3', title: 'Membership Renewal Report', category: 'Membership' },
  { id: 'r4', title: 'Expiring Membership Report', category: 'Membership' },
  { id: 'r5', title: 'Expired Membership Report', category: 'Membership' },
  { id: 'r6', title: 'Frozen Membership Report', category: 'Membership' },
  { id: 'r7', title: 'Plan Performance Report', category: 'Membership' },
  { id: 'r8', title: 'Family Membership Report', category: 'Membership' },
  { id: 'r9', title: 'Service Credit Balance', category: 'Membership' },
  { id: 'r10', title: 'Membership Retention', category: 'Membership' },
  { id: 'r11', title: 'Customer Directory Report', category: 'Customer' },
  { id: 'r12', title: 'Customer Segmentation Report', category: 'Customer' },
  { id: 'r13', title: 'Customer Feedback Summary', category: 'Customer' },
  { id: 'r14', title: 'Follow-Up Performance', category: 'Customer' },
  { id: 'r15', title: 'Daily Appointment Register', category: 'Appointment' },
  { id: 'r16', title: 'Walk-In Queue Report', category: 'Appointment' },
  { id: 'r17', title: 'Cancellation & No-Show Report', category: 'Appointment' },
  { id: 'r18', title: 'Station Utilization Report', category: 'Appointment' },
  { id: 'r19', title: 'Employee Directory Report', category: 'Workforce' },
  { id: 'r20', title: 'Staff Skill Matrix Report', category: 'Workforce' },
  { id: 'r21', title: 'Weekly Roster Report', category: 'Workforce' },
  { id: 'r22', title: 'Attendance Register Report', category: 'Workforce' },
  { id: 'r23', title: 'Leave Requests Report', category: 'Workforce' },
  { id: 'r24', title: 'Commission Register Report', category: 'Workforce' },
  { id: 'r25', title: 'Staff Payment Report', category: 'Workforce' },
  { id: 'r26', title: 'Training Completion Report', category: 'Workforce' },
  { id: 'r27', title: 'Invoice Register Report', category: 'Finance' },
  { id: 'r28', title: 'Customer Payment Register', category: 'Finance' },
  { id: 'r29', title: 'Operating Expense Report', category: 'Finance' },
  { id: 'r30', title: 'Cash Closing Report', category: 'Finance' },
  { id: 'r31', title: 'Gift Voucher Balance Report', category: 'Finance' },
  { id: 'r32', title: 'Refunds & Adjustments Report', category: 'Finance' },
  { id: 'r33', title: 'Supplier Bills & Payables', category: 'Finance' },
  { id: 'r34', title: 'Current Stock Report', category: 'Inventory' },
  { id: 'r35', title: 'Low Stock Replenishment', category: 'Inventory' },
  { id: 'r36', title: 'Batch & Expiry Report', category: 'Inventory' },
  { id: 'r37', title: 'Product Consumption Report', category: 'Inventory' },
  { id: 'r38', title: 'Stock Transfers Report', category: 'Inventory' },
  { id: 'r39', title: 'Purchase Orders Report', category: 'Inventory' },
  { id: 'r40', title: 'Goods Receipts Report', category: 'Inventory' },
];

async function buildReportPayload(r: ReportDef): Promise<{ headers: string[]; rows: (string | number)[][] }> {
  switch (r.category) {
    case 'Membership': {
      const data = await db.memberships.toArray();
      const filtered =
        r.id === 'r1' ? data.filter((m) => m.status === 'Active')
        : r.id === 'r5' ? data.filter((m) => m.status === 'Expired')
        : r.id === 'r6' ? data.filter((m) => m.status === 'Frozen')
        : r.id === 'r8' ? data.filter((m) => m.isFamily)
        : data;
      return {
        headers: ['Member ID', 'Plan', 'Activation', 'Expiry', 'Credits Avail', 'Paid', 'Status'],
        rows: filtered.map((m) => [m.refNumber, m.planSnapshotName, formatDate(m.activationDate), formatDate(m.expiryDate), m.availableCredits, formatCurrency(m.paidAmountPaise), m.status]),
      };
    }
    case 'Customer': {
      const data = await db.customers.toArray();
      return {
        headers: ['ID', 'Name', 'City', 'Segment', 'Visits', 'Total Spent', 'Loyalty'],
        rows: data.map((c) => [c.refNumber, c.name, c.city, c.segment, c.totalVisits, formatCurrency(c.totalSpentPaise), c.loyaltyPoints]),
      };
    }
    case 'Appointment': {
      const data = await db.appointments.toArray();
      return {
        headers: ['Appt ID', 'Service', 'Date', 'Time', 'Charge', 'Status'],
        rows: data.map((a) => [a.refNumber, a.serviceName, formatDate(a.date), a.startTime, formatCurrency(a.estimatedPricePaise), a.status]),
      };
    }
    case 'Workforce': {
      if (r.id === 'r24') {
        const data = await db.commissionRecords.toArray();
        return {
          headers: ['Ref', 'Source', 'Eligible', 'Rate %', 'Commission', 'Status'],
          rows: data.map((c) => [c.refNumber, c.sourceType, formatCurrency(c.eligibleAmountPaise), c.ratePct, formatCurrency(c.commissionAmountPaise), c.status]),
        };
      }
      const data = await db.employees.toArray();
      return {
        headers: ['Emp ID', 'Name', 'Department', 'Designation', 'Duty Status', 'Base Pay'],
        rows: data.map((e) => [e.refNumber, e.name, e.department, e.designation, e.dutyStatus, formatCurrency(e.baseSalaryPaise)]),
      };
    }
    case 'Finance': {
      if (r.id === 'r29') {
        const data = await db.expenses.toArray();
        return {
          headers: ['Ref', 'Category', 'Description', 'Date', 'Amount', 'Status'],
          rows: data.map((e) => [e.refNumber, e.category, e.description, formatDate(e.date), formatCurrency(e.amountPaise), e.status]),
        };
      }
      const data = await db.invoices.toArray();
      return {
        headers: ['Invoice #', 'Type', 'Date', 'Total', 'Paid', 'Outstanding', 'Status'],
        rows: data.map((i) => [i.refNumber, i.invoiceType, formatDate(i.invoiceDate), formatCurrency(i.grandTotalPaise), formatCurrency(i.paidAmountPaise), formatCurrency(i.outstandingPaise), i.status]),
      };
    }
    case 'Inventory': {
      const data = await db.products.toArray();
      const filtered = r.id === 'r35' ? data.filter((p) => p.availableStock < p.minStock) : data;
      return {
        headers: ['SKU', 'Product', 'Category', 'Stock', 'Min Stock', 'Cost', 'Retail', 'Status'],
        rows: filtered.map((p) => [p.sku, p.name, p.category, p.availableStock, p.minStock, formatCurrency(p.costPricePaise), formatCurrency(p.retailPricePaise), p.status]),
      };
    }
  }
}

export function ReportsCentrePage() {
  const [tab, setTab] = useState('All');
  const filtered = REPORT_DEFS.filter((r) => tab === 'All' || r.category === tab);

  const runExport = async (r: ReportDef, format: 'pdf' | 'xlsx' | 'csv') => {
    const payload = await buildReportPayload(r);
    const filename = r.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (format === 'csv') {
      downloadCSV(filename, payload.headers, payload.rows);
    } else if (format === 'xlsx') {
      await exportTableToExcel({ title: r.title, filename, headers: payload.headers, rows: payload.rows });
    } else {
      await exportTableToPDF({ title: r.title, filename, headers: payload.headers, rows: payload.rows });
    }
    toast.success(`${r.title} exported as ${format.toUpperCase()}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Reports Centre" description="Dynamic reports generated directly from your local IndexedDB records with PDF, Excel, and CSV export." />
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'All', label: 'All Reports', count: REPORT_DEFS.length },
          { key: 'Membership', label: 'Membership' },
          { key: 'Customer', label: 'Customer' },
          { key: 'Appointment', label: 'Appointments' },
          { key: 'Workforce', label: 'Workforce' },
          { key: 'Finance', label: 'Finance' },
          { key: 'Inventory', label: 'Inventory' },
        ]}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((r) => (
          <Card key={r.id} className="p-4 flex flex-col justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0"><FileBarChart className="w-4 h-4" /></div>
              <div>
                <div className="font-heading text-sm font-semibold">{r.title}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">{r.category} · Live DB Query</div>
              </div>
            </div>
            <div className="flex gap-1.5 pt-2 border-t border-border">
              <Button size="sm" variant="outline" className="flex-1 justify-center" onClick={() => runExport(r, 'pdf')}>
                <FileText className="w-3 h-3" /> PDF
              </Button>
              <Button size="sm" variant="outline" className="flex-1 justify-center" onClick={() => runExport(r, 'xlsx')}>
                <FileSpreadsheet className="w-3 h-3" /> Excel
              </Button>
              <Button size="sm" variant="outline" className="flex-1 justify-center" onClick={() => runExport(r, 'csv')}>
                <Download className="w-3 h-3" /> CSV
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
